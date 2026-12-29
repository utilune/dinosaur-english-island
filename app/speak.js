'use strict';
let lessonMode=false,practiceLine=0,runId=0,flowTimer,recorder=null,voiceTrack=null,clipUrl='',mine=null;
function leavePractice(){
 runId++;clearTimeout(flowTimer);playerVoice.onended=playerVoice.onerror=null;
 if(recorder&&recorder.state!=='inactive'){recorder.onstop=null;recorder.stop()}
 recorder=null;voiceTrack?.getTracks().forEach(t=>t.stop());voiceTrack=null;
 if(mine){mine.pause();mine=null}if(clipUrl)URL.revokeObjectURL(clipUrl);clipUrl=''
}
function watchHead(n){
 const l=lessons[n],seen=has('seen',n);
 let url=l.links[0][1],other=l.links[1],series=l.series;
 let search='https://v.qq.com/x/search/?q='+encodeURIComponent((l.key[0]==='D'?'迪迪狗的一天 ':l.key[0]==='L'?'跟小小孩说英文 ':'English Singsing ')+l.words[0][0]);
 let note=seen?'想再听一次，还是继续练习？':'看完请回到这里，点下方黄色按钮。';
 let more='<details class="sources"><summary>换个入口 · 腾讯视频搜索 / 本地播放</summary><div class="row">'+(other?'<a class="soft small" target="_blank" rel="noopener noreferrer" data-do="visit" href="'+other[1]+'">B站另一个版本 · P'+l.page+'</a>':'')+'<a class="soft small" target="_blank" rel="noopener noreferrer" href="'+search+'">腾讯视频搜同主题</a>'+btn('file',icon('file')+'本地视频','soft small')+'</div><p>腾讯为关键词搜索，结果可能不同。本关配套练习以 B 站指定分集为准。</p></details>';
 return '<div class="stack lesson"><div class="hero"><img src="rex.webp" alt=""><div><p>'+series+' · P'+l.page+'　'+l.time+'</p><h3>'+l.title+'</h3>'+focusButton(l)+'</div></div><div id="player"></div><div class="preview">'+l.words.map((w,i)=>wordButton(w,n*2+i)).join('')+'</div><a class="link" data-do="visit" target="_blank" rel="noopener noreferrer" href="'+url+'">'+icon('play')+'去 B 站看动画 · P'+l.page+'</a><p class="note">'+note+'</p>'+btn('watched',seen?'继续跟读':collected(n)?'我看完了，去跟读':'我看完了，领拼图跟读','cta','id="quizStart"')+'<div class="row">'+btn('warm','先练跟读','soft small')+btn('list','换一集','soft small')+(seen?btn('skip','直接答题','soft small'):'')+'</div>'+more+'</div>'
}
function focusButton(l){
 return btn('focus:'+l.index,icon('sound')+l.focus[0]+' · '+l.focus[1],'keyword')
}
function afterVideo(){
 let n=current,fresh=!collected(n);add('watched',n);add('seen',n);save();paint();
 lessonMode=true;practiceLine=0;
 if(has('echoed',2*n)&&!has('echoed',2*n+1)&&!fresh)practiceLine=1;
 practice(fresh)
}
function practice(fresh=false){
 const l=lessons[current],i=practiceLine,w=l.words[i],idx=current*2+i;
 let native=!!(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder);
 const speaker=i===0?'第一句':'第二句';
 show('practice','跟着小恐龙说','<div class="stack repeat">'+(lessonMode&&(i===0||fresh)?gift(current,fresh):'')+'<div class="pair">'+l.words.map((t,j)=>btn('line:'+j,(has('echoed',2*current+j)?icon('tick'):'')+(j?'第二句':'第一句'),j===i?'primary':'soft')).join('')+'</div><div class="model"><small>'+l.tags[i]+'　·　'+speaker+'</small>'+art(w)+btn('again',icon('sound')+w[0],'demo')+'<button class="gloss" data-do="gloss">'+(current<50?icon('sound')+w[1]:'点这里听中文')+'</button></div><div class="guide"><b id="cue" role="status">听两遍，每遍跟着说一次</b><div class="clock"><i></i></div></div><div class="tools">'+btn('again',icon('sound')+'听两遍','soft small')+(native?btn('record','录自己','soft small','id="record"')+btn('playback','听自己','soft small','id="playback" disabled'):'')+'</div><p class="private">'+(native?'录音可选，限 8 秒。离开这句就删除，不上传。':'可以直接开口跟读，本设备暂不支持录音。')+'</p>'+btn('spoken',i===0?'我说啦，下一句':lessonMode?'我说啦，去答题':'练好了，回去看动画','cta')+(lessonMode?btn('skip','跳过跟读，去答题','skip'):'')+'</div>','watch');
 if(state.sound)demonstrate();else cue('声音已关闭，点「听两遍」开启示范')
}
function cue(msg,seconds=0){
 if(view!=='practice')return;
 $('#cue').textContent=msg;
 let bar=$('.clock i');bar.style.transition='none';bar.style.width='0%';
 if(seconds){bar.offsetWidth;bar.style.transition='width '+seconds+'s linear';bar.style.width='100%'}
}
function meaning(){
 if(recorder)return;
 const w=lessons[current].words[practiceLine];
 $('.gloss').innerHTML=icon('sound')+w[1];
 haltDemo();cue('点「听两遍」继续练习');
 if(state.sound)speak(w[1],'zh-CN',true)
}
function haltDemo(){
 ++runId;clearTimeout(flowTimer);playerVoice.onended=playerVoice.onerror=null;stopVoice();mine?.pause()
}
function demonstrate(){
 if(view!=='practice'||recorder)return;
 if(!state.sound){state.sound=true;save();paint()}
 haltDemo();let token=runId,i=0,t=lessons[current].words[practiceLine][0];
 function play(){
  if(token!==runId)return;
  i++;cue('第 '+i+' / 2 遍　听小恐龙说');
  let ended=false;
  function done(){
   if(token!==runId||ended)return;
   ended=true;playerVoice.onended=null;playerVoice.onerror=null;
   let pause=Math.max(3.4,t.split(' ').length*.76+1);
   cue('轮到你啦，跟着说！',pause);
   flowTimer=setTimeout(()=>{if(token!==runId)return;if(i===1)play();else cue('练好了就点「我说啦」')},pause*1000)
  }
  function fallback(){
   if(token!==runId)return;
   if('speechSynthesis'in window){
    const a=new SpeechSynthesisUtterance(t);a.lang='en-US';a.rate=.8;a.onend=done;
    a.onerror=()=>{if(token===runId)cue('点「听两遍」再试试')};speechSynthesis.speak(a)
   }else cue('点「听两遍」再试试')
  }
  if(!playPacked(t,done,fallback))fallback()
 }
 play()
}
async function recordLine(){
 if(recorder){if(recorder.state==='recording')recorder.stop();return}
 haltDemo();const v=version,token=runId;$('#record').disabled=true;
 cue('请允许使用麦克风，或直接跟读');
 let stream;
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
  if(v!==version||token!==runId){stream.getTracks().forEach(t=>t.stop());return}
  let r=new MediaRecorder(stream),chunks=[];
  recorder=r;voiceTrack=stream;
  r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  r.onstop=()=>{
   stream.getTracks().forEach(t=>t.stop());if(v!==version)return;
   clearTimeout(flowTimer);recorder=null;voiceTrack=null;$('#record').textContent='重新录';$('#record').classList.remove('onair');
   if(!chunks.length){cue('没录到声音，可以再试一次');return}
   if(clipUrl)URL.revokeObjectURL(clipUrl);
   clipUrl=URL.createObjectURL(new Blob(chunks,{type:r.mimeType||chunks[0].type}));
   mine=new Audio(clipUrl);$('#playback').disabled=false;cue('录好啦！点「听自己」回听')
  };
  r.start();$('#record').textContent='停止录音';$('#record').classList.add('onair');$('#playback').disabled=true;cue('正在录音，说完点停止',8);
  flowTimer=setTimeout(()=>{if(r.state==='recording')r.stop()},8000)
 }catch{
  stream?.getTracks().forEach(t=>t.stop());if(v===version){recorder=null;voiceTrack=null;cue('暂时不能录音，直接开口说也可以')}
 }finally{if(v===version)$('#record').disabled=false}
}
function playMine(){
 if(!mine||recorder)return;
 haltDemo();mine.currentTime=0;cue('听听自己的声音');mine.onended=()=>cue('可以再听示范，或者继续下一句');mine.play().catch(()=>cue('回听失败，请再录一次'))
}
function spoken(){
 add('echoed',2*current+practiceLine);save();
 if(practiceLine===0){practiceLine=1;practice()}else if(lessonMode)startQuiz();else watch()
}
function keywordOptions(l){
 let opts=[l.focus];
 for(let t of shuffled(lessons.slice(l.index-l.index%5,l.index-l.index%5+5)).concat(shuffled(lessons))){
  if(opts.length===3)break;
  if(!opts.some(w=>w[0].toLowerCase()===t.focus[0].toLowerCase()||w[1]===t.focus[1]||w[0].startsWith(t.focus[0])||t.focus[0].startsWith(w[0])))opts.push(t.focus)
 }
 return shuffled(opts)
}
function archiveBook(){
 let list=[...new Set([...state.archivePassed.flatMap(i=>[i*2,i*2+1]),...state.archiveWeak])];
 show('archive','旧版学习记录','<div class="stack"><p>旧版学过的词和错题保存在这里。星星和拼图已保留。</p><div class="preview">'+list.map(i=>{let w=legacy[Math.floor(i/2)][1][i%2];return btn('oldword:'+i,art(w)+'<b>'+w[0]+icon('sound')+'</b><span>'+(state.archiveWeak.includes(i)?'再练练 · ':'')+w[1]+'</span>','word')}).join('')+'</div></div>','words')
}
function keywords(){
 let seen=new Set(),ls=state.dialoguePassed.map(n=>lessons[n]).filter(l=>!seen.has(l.focus[0])&&seen.add(l.focus[0]));
 show('keywords','我的关键词','<div class="stack">'+(ls.length?'<div class="preview">'+ls.map(l=>'<div>'+focusButton(l)+btn('go:'+l.index,'第 '+(l.index+1)+' 关','review')+'</div>').join('')+'</div>':'<p>完成对话小测后，关键词会收在这里。</p>')+'</div>','words')
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&view==='practice'){if(recorder?.state==='recording')recorder.stop();else{haltDemo();cue('点「听两遍」继续跟读')}}});
window.addEventListener('pagehide',leavePractice);

