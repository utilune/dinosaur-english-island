'use strict';
// Both languages share a track and cancel each other on replay or microphone start.
const playerVoice = new Audio();
playerVoice.preload = 'none';
let packSource=voicePackURL,packDownload;
function prepareVoice(progress){
  if(HomeAssets.local)return Promise.resolve();
  return packDownload??=HomeAssets.blob(voicePackURL,progress).then(data=>{
    // Keep one complete, seekable local source for English and Chinese.
    packSource=URL.createObjectURL(data);
  });
}
// Optional home-only speech is cached separately so it cannot block a lesson.
let homeSource=homeVoiceURL,homeDownload;
function prepareHomeVoice(){
  if(HomeAssets.local)return;
  homeDownload??=HomeAssets.blob(homeVoiceURL)
    .then(data=>{homeSource=URL.createObjectURL(data)})
    .catch(()=>{homeDownload=null});
}
function greet(){
  stopVoice();
  playerVoice.src='welcome.mp3';
  playerVoice.playbackRate=1;
  return playerVoice.play();
}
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
function speak(text, slow=false, lang='en-US', {gate=false,onLine}={}) {
  stopVoice();
  const token=voiceRun;
  const extra=lang==='en-US'&&homeSpeech[text];
  const source=extra?homeSource:packSource;
  const range=extra?[extra.start,extra.end]:lang==='zh-CN' && typeof meaningSegments!=='undefined'
    ? meaningSegments[text]
    : lang==='en-US' && voiceSegments[samples[text]];
  function fallback() {
    if(token!==voiceRun) return;
    stopVoice();
    if(!window.speechSynthesis) return notify('请点喇叭再试');
    const line=new SpeechSynthesisUtterance(extra?.next?text+' '+extra.next:text);
    if(extra?.next)line.onboundary=e=>{
      if(run===voiceRun&&e.charIndex>text.length)onLine?.(extra.next);
    };
    line.lang=lang;
    line.rate=slow ? 0.72 : 0.9;
    const run=voiceRun;
    line.onstart=()=>{if(run===voiceRun)guideVoice(true)};
    line.onend=line.onerror=()=>{if(run===voiceRun)guideVoice(false)};
    speechSynthesis.speak(line);
  }
  if(!range)return gate?Promise.reject(new Error('Missing greeting')):fallback();
  const [start,end]=range;
  if(!gate)playerVoice.onerror=fallback;
  try {
    if(playerVoice.getAttribute('src')!==source)playerVoice.src=source;
    playerVoice.playbackRate=slow ? 0.76 : 1;
    playerVoice.currentTime=start;
    const started=playerVoice.play().then(()=>{
      if(token!==voiceRun) return;
      guideVoice(true);
      playerVoice.onended=stopVoice;
      voiceTimer=setInterval(()=>{
        if(token!==voiceRun||playerVoice.seeking)return;
        if(extra?.next&&onLine&&playerVoice.currentTime>=extra.change){
          onLine(extra.next);
          onLine=null;
        }
        if(playerVoice.currentTime>=end)stopVoice();
      },15);
    });
    if(gate)return started;
    started.catch(e=>{if(e.name!=='AbortError')fallback()});
  } catch (e) { if(gate)return Promise.reject(e);fallback() }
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
  const heard=result?normalize(result.transcript).split(' '):[];
  let offset=0;
  for(const w of result?words:[]){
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
let serviceBlocked=false;
function preferLocal(){
  const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||
    (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  return Pronunciation.canRecord()&&(apple||serviceBlocked||/MicroMessenger/i.test(navigator.userAgent)||
    !(window.SpeechRecognition||window.webkitSpeechRecognition));
}
function localStars(audio){
  if(!audio||audio.silent||!Number.isFinite(audio.distance))return null;
  if(audio.mismatch||audio.ratio<.4||audio.ratio>2.6||audio.distance>.60)return 0;
  if(audio.issue||audio.ratio<.55||audio.ratio>2||audio.distance>.53)return 1;
  return audio.distance<=.36?3:2;
}
function listen(text,onScore,onRetry){
  stopMic();stopVoice();
  const Engine=window.SpeechRecognition||window.webkitSpeechRecognition;
  let local=preferLocal(),rec,final=false;
  if(!local&&Engine){
    try{rec=new Engine()}catch{local=true}
  }
  if(!rec){local=true;rec={}}
  recognition=rec;
  const active=()=>rec===recognition&&!final;
  function retry(msg,unavailable=false){
    if(rec!==recognition)return;
    stopMic();onRetry(msg,unavailable);
  }
  async function finish(result){
    if(!active())return;
    final=true;
    clearTimeout(micTimer);
    const audio=rec.capture?await Promise.race([
      rec.capture.finish(text,local).catch(()=>null),
      new Promise(resolve=>setTimeout(()=>resolve(null),local?5000:1800))
    ]):null;
    if(rec!==recognition)return;
    if(local&&!audio)return retry(Pronunciation.load()?'没听清，再试试':'示范音加载中，请重试',true);
    const stars=local?localStars(audio):gradeSpeech(text,result,audio);
    stopMic();
    if(stars===null)onRetry('没听清，再试试');
    else onScore(stars,stars<2?practiceRange(text,result,audio):null);
  }
  function useRecording(){
    if(!active())return;
    local=true;
    rec.onresult=rec.onerror=rec.onend=null;
    try{rec.abort?.()}catch{}
    if(!rec.capture?.ended)return retry('请用 Safari 或 Chrome 打开',true);
    rec.capture.ended.then(error=>{
      if(!active())return;
      if(error==='denied')return retry('请允许使用麦克风',true);
      if(error)return retry('麦克风不可用，请换浏览器',true);
      finish(null);
    });
  }
  micTimer=setTimeout(()=>retry('请检查麦克风，再试试',true),12000);
  rec.capture=Pronunciation.capture();
  if(local)return useRecording();
  rec.lang='en-US';rec.continuous=false;rec.interimResults=false;rec.maxAlternatives=1;
  rec.onresult=e=>{
    if(!active()||local)return;
    const result=e.results?.[0]?.[0];
    if(!result?.transcript)return retry('没听清，再试试');
    return finish(result);
  };
  rec.onerror=e=>{
    if(!active()||local)return;
    if(['not-allowed','service-not-allowed','network','audio-capture','language-not-supported'].includes(e.error)){
      serviceBlocked=true;
      return useRecording();
    }
    retry('没听清，再试试');
  };
  rec.onend=()=>{if(active()&&!local)retry('没听清，再试试')};
  try{rec.start()}catch{serviceBlocked=true;useRecording()}
}
