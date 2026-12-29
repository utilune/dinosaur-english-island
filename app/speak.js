'use strict';
// One shared Kokoro track. Invalidate pending callbacks before changing pages or starting the mic.
const playerVoice = new Audio('voice-pack.mp3?v=3');
playerVoice.preload = 'metadata';
let voiceRun = 0, voiceTimer, recognition, micTimer, consent = false;
function stopVoice() {
  ++voiceRun;
  clearInterval(voiceTimer);
  playerVoice.onerror = playerVoice.onended = null;
  playerVoice.pause();
  window.speechSynthesis?.cancel();
}
function speak(text, slow=false, lang='en-US') {
  stopVoice();
  const token=voiceRun, range=lang==='en-US' && voiceSegments[samples[text]];
  function fallback() {
    if(token!==voiceRun) return;
    stopVoice();
    if(!window.speechSynthesis) return notify('请点喇叭再试');
    const line=new SpeechSynthesisUtterance(text);
    line.lang=lang;
    line.rate=slow ? 0.72 : 0.9;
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
    try{prev.abort()}catch{}
  }
}
function normalize(text){
  return text.toLowerCase().replace(/’/g,"'").replace(/\bi'm\b/g,'i am')
    .replace(/\byou're\b/g,'you are').replace(/\bwhat's\b/g,'what is')
    .replace(/\bit's\b/g,'it is').replace(/\bhow's\b/g,'how is')
    .replace(/\bdon't\b/g,'do not').replace(/\bokay\b/g,'ok')
    .replace(/\b(3|5|6)\b/g,n=>({3:'three',5:'five',6:'six'})[n])
    .replace(/[^a-z ]/g,'').trim().replace(/ +/g,' ');
}
// Only match complete phrases. No audio storage or numerical pronunciation grade.
function listen(text,onMatch,onRetry){
  const Engine=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Engine){onRetry('这里不能识别语音，可以继续学习');return}
  stopMic();
  stopVoice();
  try{
    const rec=recognition=new Engine();
    rec.lang='en-US';
    rec.continuous=false;
    rec.interimResults=false;
    rec.maxAlternatives=1;
    function finish(msg){
      if(rec!==recognition)return;
      stopMic();
      if(msg===true)onMatch();
      else onRetry(msg);
    }
    rec.onresult=e=>{
      const line=e.results?.[0]?.[0]?.transcript;
      finish(!line?'没听清，再试试':normalize(line)===normalize(text));
    };
    rec.onerror=e=>finish(({
      'not-allowed':'麦克风未开启，可以继续学习',
      'service-not-allowed':'语音服务不可用，可以继续学习',
      'network':'语音服务连接不上，稍后再试',
      'audio-capture':'请检查麦克风'
    })[e.error]||'没听清，再试试');
    rec.onend=()=>finish('没听清，再试试');
    micTimer=setTimeout(()=>finish('再点一次麦克风'),12000);
    rec.start();
  }catch{stopMic();onRetry('麦克风暂时不可用')}
}
