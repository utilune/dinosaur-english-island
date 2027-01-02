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
// Load each expansion during its first video or when resuming a practice card.
const lessonTracks=new Map();
function prepareTrack(pack){
  if(HomeAssets.local)return Promise.resolve(pack.url);
  if(!lessonTracks.has(pack)){
    const track={};
    track.pending=HomeAssets.blob(pack.url)
      .then(blob=>track.source=URL.createObjectURL(blob.slice(0,blob.size,'audio/mpeg')))
      .catch(()=>{lessonTracks.delete(pack);return null});
    lessonTracks.set(pack,track);
  }
  return lessonTracks.get(pack).pending;
}
const prepareBlue=()=>prepareTrack(bluePack);
const prepareLemon=()=>prepareTrack(lemonPack);
const trackURL=pack=>lessonTracks.get(pack)?.source||pack.url;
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
// The short word recordings are only needed for practice, never for home chat.
let wordSource,wordDownload,restorePhrase;
function prepareWords(){
  if(typeof wordPackURL==='undefined')return Promise.resolve(null);
  if(HomeAssets.local)wordSource=wordPackURL;
  if(wordSource)return Promise.resolve(wordSource);
  return wordDownload??=HomeAssets.blob(wordPackURL)
    .then(blob=>wordSource=URL.createObjectURL(blob))
    .catch(()=>{wordDownload=null;return null});
}
let voiceRun = 0, voiceTimer, recognition, micTimer, consent = false;
function guideVoice(active){
  Motion.voice(active);
}
function stopVoice() {
  guideVoice(false);
  ++voiceRun;
  clearInterval(voiceTimer);
  restorePhrase?.();
  restorePhrase=null;
  playerVoice.onloadedmetadata = playerVoice.onerror = playerVoice.onended = null;
  playerVoice.pause();
  window.speechSynthesis?.cancel();
}
// Highlight the shared spelling when the whole word comes back after blending.
function showFamily(lesson,text){
  const line=game.querySelector('.phrase');
  if(!line||!phonicsPack.blends[text])return;
  line.dataset.blend=text;
  const family=[lesson.focus,...lesson.words.slice(0,2)].map(card=>card[0]);
  const suffix=family[0].slice(1);
  const pattern=lesson.pattern||(family.every(w=>w.endsWith(suffix))?suffix:lesson.phonics?.split('-').pop());
  if(!pattern)return;
  const first=text.search(pattern.replace('_','.'));
  if(first<0)return;
  line.replaceChildren(...Array.from(text,(letter,i)=>{
    const part=pattern[i-first];
    if(!part||part==='_')return letter;
    const mark=document.createElement('mark');
    mark.textContent=letter;
    return mark;
  }));
}
// Play sounds or words, then the original recording. The microphone always
// assesses the full text. Never pass spelling or sound IDs to speech synthesis.
function playBlend(text,slow,line){
  const blend=phonicsPack.blends[text];
  prepareTrack(phonicsPack);
  const row=document.createElement('span');
  row.className='blend';
  row.style.setProperty('--blend-size',Math.min(32,Math.floor(225/(text.length*.74+blend.length*.64)))+'px');
  const parts=[];
  for(const [letters,sound] of blend){
    const cell=document.createElement('span');
    cell.textContent=letters;
    if(!sound)cell.className=letters===' '?'space':'silent';
    else parts.push({cell,range:phonicsPack.sounds[sound]});
    row.append(cell);
  }
  return playParts(text,slow,line,parts,()=>trackURL(phonicsPack),({cell})=>{
    if(!line)return;
    line.replaceChildren(row);
    row.querySelector('.active')?.classList.remove('active');
    cell.classList.add('active');
  });
}
function demonstrate(text,slow=false){
  const line=game.querySelector('.phrase,.speech-text');
  if(line?.dataset.blend===text&&phonicsPack.blends[text])return playBlend(text,slow,line);
  const words=Array.from(text.matchAll(/[a-z]+(?:['’][a-z]+)*/gi));
  if(words.length<2||typeof wordSegments==='undefined')return speak(text,slow);
  const parts=words.map(word=>{
    const key=word[0].toLowerCase().replace('’',"'");
    const pack=wordSegments[key]?null:bluePack.words[key]?bluePack:lemonPack;
    return {word,pack,range:wordSegments[key]||pack.words[key]};
  });
  if(parts.some(p=>!p.range))return speak(text,slow);
  for(const pack of new Set(parts.map(p=>p.pack)))pack?prepareTrack(pack):prepareWords();
  return playParts(text,slow,line,parts,p=>p.pack?trackURL(p.pack):(wordSource||wordPackURL),({word})=>{
    if(!line)return;
    const mark=document.createElement('mark');
    mark.textContent=word[0];
    line.replaceChildren(text.slice(0,word.index),mark,text.slice(word.index+word[0].length));
  });
}
function playParts(text,slow,line,parts,source,highlight,includeWhole=true){
  stopVoice();
  const token=voiceRun;
  if(line){
    // Keep pronunciation feedback and the separate translation intact.
    const saved=Array.from(line.childNodes);
    restorePhrase=()=>line.replaceChildren(...saved);
  }
  const whole=()=>{if(token===voiceRun)speak(text,slow)};
  let index=0;
  function next(){
    if(token!==voiceRun)return;
    if(index===parts.length)return includeWhole?whole():stopVoice();
    const part=parts[index];
    playSegment(source(part),part.range,1,()=>highlight(part),()=>{
      index++;
      guideVoice(false);
      voiceTimer=setTimeout(next,index===parts.length?320:slow?195:100);
    },whole).catch(whole);
  }
  next();
}
async function playSegment(source,[start,end],rate,onStart,onEnd,onError){
  const token=voiceRun;
  playerVoice.onerror=onError;
  if(playerVoice.getAttribute('src')!==source)playerVoice.src=source;
  playerVoice.playbackRate=rate;
  // Some mobile players discard a seek made before metadata is available.
  playerVoice.onloadedmetadata=()=>{
    playerVoice.onloadedmetadata=null;
    if(token===voiceRun&&Math.abs(playerVoice.currentTime-start)>.1)playerVoice.currentTime=start;
  };
  playerVoice.currentTime=start;
  // A hanging range request must also leave a way to hear the phrase.
  if(onError)voiceTimer=setTimeout(onError,4500);
  await playerVoice.play();
  if(token!==voiceRun)return;
  clearTimeout(voiceTimer);
  guideVoice(true);
  onStart?.();
  function finish(){
    if(token!==voiceRun)return;
    clearInterval(voiceTimer);
    playerVoice.onloadedmetadata=playerVoice.onended=playerVoice.onerror=null;
    playerVoice.pause();
    onEnd();
  }
  playerVoice.onended=finish;
  voiceTimer=setInterval(()=>{
    if(token===voiceRun&&!playerVoice.seeking&&playerVoice.currentTime>=end)finish();
  },15);
}
function speak(text, slow=false, lang='en-US', {gate=false}={}) {
  stopVoice();
  const token=voiceRun;
  const extra=lang==='en-US'&&homeSpeech[text];
  const group=lang==='zh-CN'?'chinese':'english';
  const pack=phonicsPack[group][text]?phonicsPack:bluePack[group][text]?bluePack:lemonPack;
  const addition=pack[group][text];
  if(addition&&!extra)prepareTrack(pack);
  const source=extra?homeSource:addition?trackURL(pack):packSource;
  const range=extra?[extra.start,extra.end]:addition?addition:lang==='zh-CN' && typeof meaningSegments!=='undefined'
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
    line.onend=()=>{if(run===voiceRun)guideVoice(false)};
    line.onerror=()=>{
      if(run!==voiceRun)return;
      guideVoice(false);
      notify('语音未播放，请点喇叭再试');
    };
    speechSynthesis.speak(line);
  }
  if(!range)return gate?Promise.reject(new Error('Missing greeting')):fallback();
  const rate=slow ? .76 : 1;
  const play=src=>{
    if(token!==voiceRun)return;
    if(!src)return fallback();
    return playSegment(src,range,rate,null,stopVoice,gate?null:fallback);
  };
  const started=play(source);
  if(gate)return started;
  started.catch(e=>{if(e.name!=='AbortError')fallback()});
}
function stopMic(){
  clearTimeout(micTimer);
  const prev=recognition;
  recognition=null;
  if(prev) {
    prev.onresult=prev.onend=prev.onerror=prev.onnomatch=null;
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
    .replace(/\b10\b/g,'ten')
    .replace(/\b[0-9]\b/g,n=>['zero','one','two','three','four','five','six','seven','eight','nine'][n])
    .replace(/[^a-z ]/g,'').trim().replace(/ +/g,' ');
}
// Game similarity, not a calibrated probability. The alignment cost uses
// 1 - cosine similarity plus timing penalties, averaged over the longer clip.
function soundSimilarity(audio){
  if(audio?.mismatch)return 0;
  if(!Number.isFinite(audio?.distance))return null;
  return Math.max(0,Math.min(100,100-100*audio.distance));
}
// Count matching words in order, so a partial sentence can earn credit.
function wordSimilarity(target,line){
  const expected=normalize(target).split(' '),spoken=line.split(' ');
  const row=new Array(expected.length+1).fill(0);
  for(const word of spoken){
    let diagonal=0;
    for(let j=1;j<row.length;j++){
      const previous=row[j];
      row[j]=word===expected[j-1]?diagonal+1:Math.max(previous,row[j-1]);
      diagonal=previous;
    }
  }
  return 100*row[expected.length]/Math.max(expected.length,spoken.length);
}
function similarityStars(percent){
  if(percent>=60)return 3;
  if(percent>=30)return 2;
  if(percent>=10)return 1;
  return 0;
}
function gradeSpeech(target,result,audio){
  if(audio?.silent)return null;
  const transcript=result?.transcript?.trim()||'';
  const sound=soundSimilarity(audio);
  if(!transcript&&sound===null&&!audio?.heard)return null;
  let similarity=sound??0;
  if(transcript){
    const words=wordSimilarity(target,normalize(transcript));
    // Use recognition confidence only as a fallback without acoustic data.
    const confidence=result.confidence;
    const fallback=confidence>0&&confidence<=1?100*confidence:words;
    similarity=Math.min(words,sound??fallback);
  }
  // Even below 10%, a detected attempt earns one encouragement star.
  return Math.max(1,similarityStars(similarity));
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
  return gradeSpeech('',null,audio);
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
    let audio=rec.capture?await Promise.race([
      rec.capture.finish(text,local).catch(()=>null),
      new Promise(resolve=>setTimeout(()=>resolve(null),local?5000:1800))
    ]):null;
    if(rec!==recognition)return;
    // A delayed or missing pronunciation guide must not erase a detected attempt.
    if(!audio&&rec.capture?.heard)audio={heard:true};
    if(local&&!audio)return retry(Pronunciation.load()?'没听清，再试试':'示范音加载中，请重试',true);
    const stars=local?localStars(audio):gradeSpeech(text,result,audio);
    stopMic();
    if(stars===null)onRetry('没听清，再试试');
    else onScore(stars,stars<2?practiceRange(text,result,audio):null);
  }
  function useRecording(){
    if(!active())return;
    local=true;
    rec.onresult=rec.onerror=rec.onend=rec.onnomatch=null;
    try{rec.abort?.()}catch{}
    if(!rec.capture?.ended)return retry('请用 Safari 或 Chrome 打开',true);
    rec.capture.ended.then(error=>{
      if(!active())return;
      if(error==='denied')return retry('请允许使用麦克风',true);
      if(error)return retry('麦克风不可用，请换浏览器',true);
      finish(null);
    });
  }
  micTimer=setTimeout(()=>{
    if(!local&&active()&&rec.capture){
      local=true;
      return finish(null);
    }
    retry('请检查麦克风，再试试',true);
  },12000);
  rec.capture=Pronunciation.capture();
  if(local)return useRecording();
  rec.lang='en-US';rec.continuous=false;rec.interimResults=false;rec.maxAlternatives=1;
  rec.onresult=e=>{
    if(!active()||local)return;
    const result=e.results?.[0]?.[0];
    if(!result?.transcript?.trim())return noTranscript();
    return finish(result);
  };
  rec.onerror=e=>{
    if(!active()||local)return;
    if(['not-allowed','service-not-allowed','network','audio-capture','language-not-supported'].includes(e.error)){
      serviceBlocked=true;
      return useRecording();
    }
    noTranscript();
  };
  function noTranscript(){
    if(!active()||local)return;
    if(rec.capture?.ended)return useRecording();
    retry('没听清，再试试');
  }
  rec.onnomatch=rec.onend=noTranscript;
  try{rec.start()}catch{serviceBlocked=true;useRecording()}
}
