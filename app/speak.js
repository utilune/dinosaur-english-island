'use strict';
// Both languages share a track and cancel each other on replay or microphone start.
const playerVoice = new Audio(voicePackURL);
playerVoice.preload = 'metadata';
let voiceRun = 0, voiceTimer, recognition, micTimer, consent = false;
function guideVoice(active){
  Motion.voice(active);
}
function stopVoice() {
  guideVoice(false);
  ++voiceRun;
  clearInterval(voiceTimer);
  playerVoice.onerror = playerVoice.onended = null;
  playerVoice.pause();
  window.speechSynthesis?.cancel();
}
function speak(text, slow=false, lang='en-US') {
  stopVoice();
  const token=voiceRun;
  const range=lang==='zh-CN' && typeof meaningSegments!=='undefined'
    ? meaningSegments[text]
    : lang==='en-US' && voiceSegments[samples[text]];
  function fallback() {
    if(token!==voiceRun) return;
    stopVoice();
    if(!window.speechSynthesis) return notify('请点喇叭再试');
    const line=new SpeechSynthesisUtterance(text);
    line.lang=lang;
    line.rate=slow ? 0.72 : 0.9;
    const run=voiceRun;
    line.onstart=()=>{if(run===voiceRun)guideVoice(true)};
    line.onend=line.onerror=()=>{if(run===voiceRun)guideVoice(false)};
    speechSynthesis.speak(line);
  }
  if(!range) return fallback();
  const [start,end]=range;
  playerVoice.onerror=fallback;
  try {
    playerVoice.playbackRate=slow ? 0.76 : 1;
    playerVoice.currentTime=start;
    playerVoice.play().then(()=>{
      if(token!==voiceRun) return;
      guideVoice(true);
      playerVoice.onended=stopVoice;
      voiceTimer=setInterval(()=>{
        if(token===voiceRun && !playerVoice.seeking && playerVoice.currentTime>=end) stopVoice();
      },15);
    }).catch(e=>{if(e.name!=='AbortError')fallback()});
  } catch { fallback() }
}
function stopMic(){
  clearTimeout(micTimer);
  const prev=recognition;
  recognition=null;
  if(prev) {
    prev.onresult=prev.onend=prev.onerror=null;
    prev.capture?.cancel();
    prev.capture=null;
    try{prev.abort()}catch{}
  }
}
function normalize(text){
  return text.toLowerCase().replace(/’/g,"'").replace(/\bi'm\b/g,'i am')
    .replace(/\byou're\b/g,'you are').replace(/\bwhat's\b/g,'what is')
    .replace(/\bit's\b/g,'it is').replace(/\bhow's\b/g,'how is')
    .replace(/\bdon't\b/g,'do not').replace(/\bokay\b/g,'ok')
    .replace(/\b[0-9]\b/g,n=>['zero','one','two','three','four','five','six','seven','eight','nine'][n])
    .replace(/[^a-z ]/g,'').trim().replace(/ +/g,' ');
}
// Compare words in order. Recognition confidence alone cannot grade pronunciation.
function gradeSpeech(target,result,audio){
  const line=normalize(result?.transcript||'');
  if(!line||audio?.silent)return null;
  const words=normalize(target).split(' '),heard=line.split(' ');
  const row=Array.from({length:heard.length+1},(_,i)=>i);
  for(const word of words){
    let diagonal=row[0]++;
    for(let j=1;j<row.length;j++){
      const before=row[j];
      row[j]=Math.min(row[j]+1,row[j-1]+1,diagonal+(word!==heard[j-1]?1:0));
      diagonal=before;
    }
  }
  const coverage=1-row[heard.length]/Math.max(words.length,heard.length);
  if(coverage<.5)return 0;
  const confidence=result.confidence;
  const sound=audio?.distance;
  let stars=2;
  if(Number.isFinite(sound)){
    stars=sound<=.36?3:sound<=.53?2:1;
    if(confidence>0 && confidence<.45 && sound>.28)stars=Math.min(stars,2);
    if(audio.issue)stars=1;
  }else if(confidence>0 && confidence<=1){
    stars=confidence>=.55?2:1;
  }
  // A missed word needs a retry even if the rest was spoken clearly.
  return coverage===1?stars:1;
}
// Return offsets in the displayed phrase. Never render recognized text.
function practiceRange(target,result,audio){
  const words=Array.from(target.matchAll(/[a-z']+/gi));
  const heard=normalize(result.transcript).split(' ');
  let offset=0;
  for(const w of words){
    const parts=normalize(w[0]).split(' ');
    for(const part of parts){
      const actual=heard[offset++];
      if(part===actual)continue;
      if(/^th/i.test(w[0]) && actual && actual.slice(1)===part.slice(2))return [w.index,2];
      return [w.index,w[0].length];
    }
  }
  const issue=audio?.issue;
  if(!issue)return null;
  const w=words[issue.word];
  if(!w)return null;
  const lower=w[0].toLowerCase();
  const spelling={TH:'th',DH:'th',HH:'h',SH:'sh',CH:'ch',NG:'ng'}[issue.name]||
    (issue.name.length===1?issue.name.toLowerCase():null);
  const pos=spelling?lower.indexOf(spelling):-1;
  return pos<0?[w.index,w[0].length]:[w.index+pos,spelling.length];
}
function listen(text,onScore,onRetry){
  const Engine=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Engine){onRetry('这里不能识别语音，可以继续学习');return}
  stopMic();stopVoice();
  try{
    const rec=recognition=new Engine();
    rec.lang='en-US';
    rec.continuous=false;
    rec.interimResults=false;
    rec.maxAlternatives=1;
    let final=false;
    function retry(msg,unavailable=false){
      if(rec!==recognition||final)return;
      stopMic();onRetry(msg,unavailable);
    }
    rec.onresult=async e=>{
      if(rec!==recognition||final)return;
      const result=e.results?.[0]?.[0];
      if(!result?.transcript)return retry('没听清，再试试');
      final=true;
      clearTimeout(micTimer);
      // Wait for the local audio only briefly, and discard late results after navigation.
      const audio=rec.capture?await Promise.race([
        rec.capture.finish(text),new Promise(resolve=>setTimeout(()=>resolve(null),1800))
      ]):null;
      if(rec!==recognition)return;
      const stars=gradeSpeech(text,result,audio);
      stopMic();
      if(stars===null)onRetry('没听清，再试试');
      else onScore(stars,stars<2?practiceRange(text,result,audio):null);
    };
    rec.onerror=e=>retry(({
      'not-allowed':'麦克风未开启，可以继续学习',
      'service-not-allowed':'语音服务不可用，可以继续学习',
      'network':'语音服务连接不上，稍后再试',
      'audio-capture':'请检查麦克风'
    })[e.error]||'没听清，再试试',['not-allowed','service-not-allowed','network','audio-capture','language-not-supported'].includes(e.error));
    rec.onend=()=>retry('没听清，再试试');
    micTimer=setTimeout(()=>retry('再点一次麦克风'),12000);
    rec.capture=Pronunciation.capture();
    rec.start();
  }catch{stopMic();onRetry('麦克风暂时不可用',true)}
}
