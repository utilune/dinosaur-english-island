'use strict';
const $=s=>document.querySelector(s), dialog=$('#box'), inner=$('#inner');
const drawings={album:puzzleIcon,
star:'<path fill="#ffbd19" stroke="#ef8d0c" stroke-width="1" d="M10.6 2.8Q12 0 13.4 2.8L16 8l5.5.7q3 .6.8 2.7l-4 4 .9 5.6q.4 2.5-2 1.2L12 19.6l-5.2 2.6q-2.4 1.3-2-1.2l.9-5.6-4-4q-2.2-2.1.8-2.7L8 8Z"/><path fill="#ffeb60" d="M12 3l.1 10.1-8.8-3 5.7-1z"/><path fill="#ffdc2d" d="m12 13 8.7-2.7-4.2 4.2 1.1 5.7z"/>',
sound:'<path fill="currentColor" d="M2 9h4l6-5v16l-6-5H2z"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>',
mute:'<path fill="currentColor" d="M2 9h4l6-5v16l-6-5H2z"/><path d="m16 9 6 6m0-6-6 6"/>',
gear:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M10 1h4l.7 2.8 2 .8 2.6-1.2 2.8 3-1.5 2.4.9 1.9L24 11v3l-2.7.7-.7 2 1.1 2.3-3 2.8-2.3-1.4-2 .8L14 24h-4l-.5-2.9-2-.8-2.4 1.3-2.8-2.9 1.2-2.4-.8-2L0 14v-4l2.8-.6.8-2-1.4-2.2 3-2.9 2.3 1.3 2-.8z M12 7.8a4.3 4.3 0 1 0 .01 0Z"/>',
lock:'<path d="M6.8 11V8a5.2 5.2 0 1 1 10.4 0v3" stroke-width="3"/><rect stroke="none" fill="currentColor" x="3" y="10" width="18" height="13" rx="3"/><path stroke="#396e9c" d="M12 15v3" stroke-width="3"/>',
list:'<path fill="#ffe6a2" stroke="#bf7314" stroke-width="1.3" d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3z"/><path fill="#49c890" stroke="none" d="M3 6l5-2v8l-5 3zm13 10 5-4v6l-5 2z"/><path d="M5 17c6-12 5 7 12-8" stroke-dasharray="1 3" stroke="#a36d16" stroke-width="1.6"/><path fill="#ff7154" stroke="#cd4938" stroke-width="1" d="M17 13Q8 3 17 2q9 1 0 11"/><circle cx="17" cy="6" r="1.65" fill="white" stroke="none"/>',
words:'<path d="M2 5q4-3 10 0 6-3 10 0v16q-5-2-10 0-5-2-10 0z" fill="#4faaf6" stroke="#2375b7" stroke-width="1.3"/><path d="M4 3q4-2 8 1v14q-4-2-8-1zm8 1q4-3 8-1v14q-4-1-8 1z" fill="#fff" stroke="#7ac6e7" stroke-width="1"/><path d="M6 13l2-6 2 6m-3-2h2m5-3h4m-4 4h3" stroke="#327acf" stroke-width="1.5"/><path fill="#ff7861" stroke="none" d="M15 14h4v8l-2-2-2 2z"/>',
passport:'<path d="M6 5H1q0 9 8 9m9-9h5q0 9-8 9" stroke="#e88605"/><path d="M5 2h14q0 12-6 13v3h3l2 3H6l2-3h3v-3Q5 14 5 2Z" fill="#ffcf33" stroke="#ea8c0b" stroke-width="1.2"/><path d="m12 4 1.3 3 3.2.1-2.4 2 .8 3-2.9-1.6-2.9 1.6.8-3-2.4-2 3.2-.1z" fill="#fff6b8" stroke="none"/><path d="M6 22h12" stroke="#a95816" stroke-width="3"/>',
prev:'<path d="m15 5-7 7 7 7" stroke-width="4"/>',next:'<path d="m9 5 7 7-7 7" stroke-width="4"/>',close:'<path d="m6 6 12 12M6 18 18 6" stroke-width="3"/>',play:'<path d="M6 4q0-2 2-1l13 8q2 1 0 2L8 21q-2 1-2-1z" fill="currentColor" stroke="none"/>',file:'<path d="M2 5h7l2 3h11v12H2z"/><path d="m10 12 4 2-4 2z"/>',tick:'<path d="m4 12 5 5L20 6" stroke-width="3.5"/>'
};
function icon(id){return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="'+(id==="star"?"none":"currentColor")+'" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">'+drawings[id]+'</svg>'}
const btn=(act,label,cls='soft',attr='')=>'<button type="button" data-do="'+act+'" class="'+cls+'" '+attr+'>'+label+'</button>';
const key='skyenglish.v1',total=lessons.length;
let state={seen:[],echoed:[],dialoguePassed:[],archiveWeak:[],archivePassed:[],oldLocal:[],built:[],fitted:{},passed:[],watched:[],weak:[],active:0,free:false,sound:true,slow:true,local:[],started:[]},persist=true;
try{Object.assign(state,JSON.parse(localStorage.getItem(key)||'{}'))}catch{persist=false}
const has=(k,n)=>state[k].includes(n),add=(k,n)=>{if(!has(k,n))state[k].push(n)},del=(k,n)=>{state[k]=state[k].filter(v=>v!==n)};
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{persist=false}}
if(!state.talkVersion){
 state.talkVersion=1;state.archivePassed=[...state.passed];state.archiveWeak=[...state.weak];state.weak=[];
 state.oldLocal=[...state.local];state.local=[];state.started=[];save()
}
function frontier(){let x=lessons.findIndex(l=>!has('passed',l.index));return x<0?total-1:x}
function unlocked(n){return state.free||n<=frontier()||has('passed',n)}
let chapter=Math.floor(frontier()/5),current=0,q=null,noticeTimer,url='',storeDB,sessionFiles=new Map(),view='',version=0;
const medals=['🌈','🏡','🚒','🌷','🌙','🛠️','🐑','🏖️','💗','🌦️','⛺','🍓','🐨','🎹','🕰️','⭐','🏁','⛄','🦕','🌋','🚘','🌳','✈️','💎','🪁','🎪','🌌','⛸️','🏰','🌏'];
const colorMap={red:'#ff343e',blue:'#1475ff',white:'#fff',black:'#212b3d',green:'#1eca69',yellow:'#ffd62d',orange:'#ff8800',purple:'#a850de',pink:'#ff92d1',brown:'#a56639'};
function art(w){return '<span class="art">'+(colorMap[w[0]]?'<i class="ball" style="--c:'+colorMap[w[0]]+'"></i>':w[2])+'</span>'}

const coords=()=>matchMedia('(orientation:portrait)').matches?[[21,41],[77,41],[49,57],[21,74],[79,74]]:[[14.5,65],[32,49],[50,67],[68,49],[85.5,65]];
const chDone=c=>state.passed.filter(i=>Math.floor(i/5)==c).length;
function paint(){
let count=state.passed.length,rank=['恐龙小队员','丛林探险家','恐龙训练师','恐龙研究员','恐龙大师'][count>=150?4:count>=60?3:count>=20?2:count>=5?1:0];
$('#rank').textContent=rank;$('#progress').innerHTML='<meter value="'+chDone(chapter)+'" max="5"></meter> '+chDone(chapter)+' / 5 关';
$('#sound').innerHTML=icon(state.sound?'sound':'mute');$('#sound').ariaPressed=String(state.sound);$('#score').innerHTML=icon('star')+count*3;
$('#setting').innerHTML=icon('gear');$('#world').textContent='第 '+(chapter+1)+' 章';$('h1').textContent=chapters[chapter];$('h1').dataset.t=chapters[chapter];
for(let dir of ['prev','next']){let a=$('[data-do="'+dir+'"]');a.innerHTML=icon(dir);a.disabled=chapter==(dir=='prev'?0:chapters.length-1)}
let pos=coords(),rect=$('#map').getBoundingClientRect(),x=i=>pos[i][0]*rect.width/100,y=i=>pos[i][1]*rect.height/100;
let d='M'+x(0)+' '+y(0);
for(let i=1;i<5;i++){let dx=(x(i)-x(i-1))*.49;d+=' C'+(x(i-1)+dx)+' '+y(i-1)+' '+(x(i)-dx)+' '+y(i)+' '+x(i)+' '+y(i)}
$('#map').innerHTML='<svg id="path" aria-hidden="true" fill="none" stroke-linecap="round"><path d="'+d+'" stroke="#b9742c7d" stroke-width="26"/><path d="'+d+'" stroke="#f8c76b" stroke-width="21"/><path d="'+d+'" stroke="white" stroke-width="5" stroke-dasharray="9 13"/></svg>'+pos.map(([x,y],i)=>{
let n=chapter*5+i,l=lessons[n],ok=has('passed',n),open=unlocked(n),focus=n==frontier()&&!ok||state.free&&!ok&&Math.floor(frontier()/5)!=chapter&&i==0,cls=ok?'done':focus?'current':open?'free':'locked';
return '<div class="place '+cls+'" style="--x:'+x+'%;--y:'+y+'%">'+btn('go:'+n,'<img draggable="false" class="land" src="nest.webp" alt="">'+(focus?'<img draggable="false" src="rex.webp" class="pilot" alt="">':'')+'<span class="coin">'+(open?(n+1):icon('lock'))+'</span>'+(ok?'<span class="earned">'+icon('star').repeat(3)+'</span>':'')+'<span class="ribbon">'+(focus?icon('play')+(has('seen',n)?'继续练习':has('started',n)?'继续闯关':'开始闯关'):('第 '+(n+1)+' 关'))+'</span>','spot','aria-label="第'+(n+1)+'关 '+l.title+(open?'':' 未解锁')+'"')+'</div>'}).join('');
$('#prize').innerHTML=mapPrize(chapter);$('nav').innerHTML=[['list','探险地图'],['album','恐龙图鉴'],['words','单词本']].map(([k,n])=>btn(k,icon(k)+n,'')).join('')
}
function notify(msg){let f=$('#notice');(dialog.open?inner:document.body).prepend(f);f.textContent=msg;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>f.textContent='',2750)}
function clean(){
version++;leavePractice();stopVoice();dialog.querySelectorAll('.floating').forEach(el=>el.remove());
let f=$('#notice');if(f){document.body.append(f);f.textContent=''}
let player=$('video');if(player){player.pause();player.onended=player.onerror=null;player.removeAttribute("src");player.load()}if(url){URL.revokeObjectURL(url);url=''}
}
function show(type,title,body,back=''){
clean();view=type;inner.innerHTML='<div class="dhead">'+(back?btn(back,icon('prev'),'round','aria-label="返回"'):'<span></span>')+'<h2 id="boxtitle">'+title+'</h2>'+btn('close',icon('close'),'round','aria-label="关闭"')+'</div>'+body;
if(!dialog.open)dialog.showModal();inner.scrollTop=0;
}
function closeBox(){clean();dialog.close();view='';paint()}
const recorded=["red","blue","bus","wheel","apple","sky","mix","color","Hello!","Goodbye!","Thank you!","You're welcome!","I'm sorry.","It's OK.","Good morning!","breakfast","brush","teeth","car","family","police car","police officer","fire truck","fire","white","ambulance","help","circle","green","leaf","yellow","sun","orange","an orange","pink","flower","purple","grapes","Good afternoon!","afternoon","I'm sleepy.","sleep","Good night!","night","What's your name?","name","How old are you?","I'm six.","caterpillar","dig","change","truck","garbage","water","tractor","seed","farm","cow","black","sheep","dog","farmer","three","kitten","monkey","jump","cat","cloud","brown","bear","doctor","hospital","slide","down","How are you?","I'm fine.","Nice to meet you!","friend","I love you.","hug","Are you ready?","I'm ready!","Can you do it?","Yes, I can!","weather","sunny","Hurry up!","late","hot","cold","It's raining.","It's snowing.","rain","umbrella","Watch out!","stop","Can I help you?","Yes, please.","more","No, thank you.","I like it.","I don't like it.","I'm hungry.","I'm full.","happy","sad","big","small","long","short","yummy","yucky","fun","boring","smell","It smells good.","pretty","mirror","koala","two","badge","A","B","head","foot","clap","finger","in","out","ten","one","clock","mouse","bridge","spider","up","boat","row","star","egg","fall","bed","robot","spaceship","excavator","dump truck","heavy","light","siren","road","train","station","hall","decorate","Christmas","bell","snow","quiet","gift","Who am I?","dinosaur","chef","cook","alive","parade","walk","where","go","move","T. rex","bone","airplane","fly","tree","toy","shop","rainbow","hole","paint","land","mountain","rock","animal","stamp","bolt","milk","hide","find","treasure","map","play","park","left","right","five","kite","shadow","dance","dress","princess","sled","camera","movie","lake","monster","lost","home","drum","pyramid","run","ice","skate","gorilla","music","circus","time","paper","fold","ship","sea","tower","sweet","castle","door","sing","bird","feather","wall","party","elephant"];
let playerVoice=new Audio('voice-pack.mp3'), voiceTimer=null, voiceRun=0;
playerVoice.preload='auto';
function stopVoice(){
 ++voiceRun;clearInterval(voiceTimer);voiceTimer=null;
 playerVoice.onended=playerVoice.onerror=null;playerVoice.pause();
 if('speechSynthesis'in window)speechSynthesis.cancel()
}
function voiceRange(text){
 const key=samples[text]||(recorded.includes(text)?'audio/'+recorded.indexOf(text)+'.mp3':null);
 return key?voiceSegments[key]:null
}
function playPacked(text,finished,failed){
 const range=voiceRange(text);if(!range)return false;
 stopVoice();const token=voiceRun,[start,end]=range;
 const fail=()=>{if(token!==voiceRun)return;stopVoice();failed?.()};
 const finish=()=>{if(token!==voiceRun)return;stopVoice();finished?.()};
 playerVoice.onerror=fail;playerVoice.onended=finish;
 try{
  playerVoice.playbackRate=state.slow?.88:1;
  playerVoice.currentTime=start;
  const playing=playerVoice.play();
  Promise.resolve(playing).then(()=>{
   if(token!==voiceRun)return;
   voiceTimer=setInterval(()=>{if(playerVoice.currentTime>=end)finish()},20)
  }).catch(e=>{if(e.name!=='AbortError')fail()})
 }catch{fail()}
 return true
}
function speak(text,lang='en-US',manual=false){
 if(!state.sound){if(manual)notify('声音已关闭，回地图点喇叭可以打开');return}
 stopVoice();const v=version;
 if(lang==='en-US'&&playPacked(text,null,()=>{if(version===v)deviceVoice(text,lang,manual)}))return;
 deviceVoice(text,lang,manual)
}
function deviceVoice(text,lang='en-US',manual=false){
if(!state.sound){if(manual)notify('声音已关闭，回地图点喇叭可以打开');return}
if(!('speechSynthesis'in window)){if(manual)notify('这台设备暂时无法朗读，可以看图和文字答题');return}
speechSynthesis.cancel();
let speech=new SpeechSynthesisUtterance(text),arr=speechSynthesis.getVoices();speech.lang=lang;speech.rate=state.slow?.76:.96;speech.voice=arr.find(v=>v.lang.replace('_','-')==lang)||arr.find(v=>v.lang.startsWith(lang.slice(0,2)))||null;let tag=version;
speech.onerror=e=>{if(manual&&tag===version&&!['canceled','interrupted'].includes(e.error))notify('没有可用的朗读声音，试试看图选答案')};speechSynthesis.speak(speech)
}
function openDB(){
if(!storeDB)storeDB=new Promise((resolve,reject)=>{let r=indexedDB.open('skyEnglishFiles',1);r.onupgradeneeded=()=>r.result.createObjectStore('episodes');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error())});return storeDB}
async function fileDB(n,act='get',file){
n=n<0?-n-1:'talk:'+n;let db=await openDB();return new Promise((ok,fail)=>{let tr=db.transaction('episodes',act=='get'?'readonly':'readwrite'),s=tr.objectStore('episodes'),r=act=='put'?s.put(file,n):s[act](n);tr.oncomplete=()=>ok(r.result);tr.onabort=tr.onerror=()=>fail(tr.error)})}
function wordButton(w,id){return btn('say:'+id,art(w)+'<b>'+w[0]+' '+icon('sound')+'</b><span class="sub">'+w[1]+'</span>','word')}
function openLesson(n){
if(n<0||n>=total)return;
if(!unlocked(n)){show('locked','还差一点点','<div class="stack"><div class="quiz">'+icon('lock')+'第 '+(n+1)+' 关</div><h3>'+lessons[n].title+'</h3><p>先完成第 '+(frontier()+1)+' 关，就能继续探险啦！</p>'+btn('go:'+frontier(),'回到第 '+(frontier()+1)+' 关','cta')+'</div>');return}
current=n;chapter=Math.floor(n/5);paint();watch()
}
async function watch(){
let n=current;show('watch','第 '+(n+1)+' 关 · '+chapters[chapter],watchHead(n));
let v=version,local=sessionFiles.get(n);
if(!local&&has('local',n)){try{local=await fileDB(n)}catch{}}
if(v!=version||!local)return;
url=URL.createObjectURL(local);$('#player').innerHTML='<video controls playsinline preload="metadata"></video><div class="spread"><span class="sub">本地播放 · 结束后自动跟读</span>'+btn('remove','取消关联','small soft')+'</div>';
let player=$('video');player.onended=()=>{if(v===version)afterVideo()};player.onplay=()=>{stopVoice();add('started',n);save()};player.onerror=()=>notify('视频无法播放，请换用可播放的 MP4 文件');player.src=url;
}
$('#file').onchange=async e=>{
let file=e.target.files[0];e.target.value='';if(!file)return;let n=current,v=version;
sessionFiles.set(n,file);let kept=false;
try{await fileDB(n,'put',file);add('local',n);kept=true}catch{del('local',n)}
save();if(v===version){await watch();if(view=='watch'){notify(kept?'视频已保存在本机浏览器':'本次可以播放，关闭网页后需重选');$('video')?.play().catch(()=>{})}}};
const allWords=lessons.flatMap(l=>l.words).concat(lessons.map(l=>[...l.focus,'🔎']));
const shuffled=arr=>{arr=[...arr];for(let i=arr.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr};
function choices(l,i){
const pair=l.words,ans=pair[i%2],isColor=!!colorMap[ans[0]],group=allWords.slice(Math.floor(l.index/5)*10,Math.floor(l.index/5)*10+10);
let options=[ans];
function take(w){const root=v=>v.toLowerCase().replace(/[^a-z]/g,'').replace('whatis','whats').replace('whois','whos').replace('whereis','wheres').replace('today','').replace('thankyou','thanks').replace('mayi','cani');
if(options.length<3&&!options.some(a=>root(a[0])===root(w[0]))&&!options.some(a=>a[0].toLowerCase()==w[0].toLowerCase()||a[1]==w[1]||a[2]==w[2]))options.push(w)}
take(pair[1-i%2]);if(isColor)shuffled(allWords.filter(w=>!!colorMap[w[0]])).forEach(take);
shuffled(group).forEach(take);if(options.length<3)shuffled(allWords).forEach(take);return shuffled(options)
}
function startQuiz(){
q={step:0,hit:false,miss:new Set()};question()
}
function question(){
let l=lessons[current],reverse=q.step==2,i=q.step,w=reverse?l.focus:l.words[i];q.word=w;q.answer=reverse?total*2+current:current*2+i;q.opts=reverse?keywordOptions(l):choices(l,i);q.hit=false;
let title=reverse?'关键词 · 选英语':'听一听，选一选';
show('quiz',title,'<div class="stack">' + '<div class="dots">'+[0,1,2].map(j=>'<i class="'+(q.step>j?'on':q.step==j?'now':'')+'"></i>').join('')+'</div><div class="sub">第 '+(current+1)+' 关　·　第 '+(q.step+1)+' / 3 题</div><div class="quiz">'+(reverse?btn('listen',icon('sound')+w[1],''):btn('listen',icon('sound')+w[0],''))+'</div><div class="answers">'+q.opts.map((o,j)=>{const opt=btn('pick:'+j,reverse?o[0]:art(o)+'<span>'+o[1]+'</span>','','id="ans'+j+'"');return reverse?'<div class="listenOpt">'+opt+btn('option:'+j,icon('sound')+'试听','playOpt')+'</div>':opt}).join('')+'</div><div class="feedback" role="status">'+(reverse?'听听每个选项，再点上面的英文':'点喇叭可以再听一遍')+'</div></div>','watch');listen()
}
function listen(manual=false){let rev=q.step===2;speak(q.word[rev?1:0],rev?'zh-CN':'en-US',manual)}
function pick(j){
if(q.hit)return;let a=$('#ans'+j),f=$('.feedback'),w=q.opts[j];
if(w!==q.word){a.classList.add('no');a.disabled=true;q.miss.add(q.answer);add('weak',q.answer);save();f.innerHTML='<span class="warn">'+w[0]+' 是“'+w[1]+'”，再试试！</span>';speak(w[0]);return}
q.hit=true;a.classList.add('yes');speak(w[0]);f.innerHTML='<b>答对啦！ '+w[0]+' · '+w[1]+'</b>'+btn('advance',q.step==2?'领取星星':'下一题','primary small');f.querySelector('button').focus({preventScroll:true});f.scrollIntoView({block:'nearest'})
}
function finish(){
let n=current,old=has('passed',n);add('passed',n);add('dialoguePassed',n);for(let i of [n*2,n*2+1,2*total+n])if(!q.miss.has(i))del('weak',i);save();paint();
let final=state.passed.length===total,master=chDone(chapter)==5,go=n+1<total&&unlocked(n+1)?n+1:frontier();
show('finish',final?'你是恐龙大师！':master?'获得章节勋章！':'闯关成功！','<div class="stack celebrate">'+finishPrize(chapter)+'<div class="stars">'+icon('star').repeat(3)+'</div><h3>'+(master?medals[chapter]+' '+chapters[chapter]+' · 全部完成':old?'复习完成，真棒！':'拿到 3 颗星星！')+'</h3><p>'+lessons[n].words.map(w=>w[0]+' '+w[1]).join('　')+'</p>'+finishActions(chapter,final,go)+'</div>');
rainStars()}
function rainStars(){for(let i=0;i<27;i++){let el=document.createElement('i');el.className='confetti';el.style.cssText='left:'+Math.random()*100+'%;background:'+['#ffc21e','#18c9d7','#fa8176','#8d73fd'][i%4]+';--drift:'+(Math.random()-.5)*220+'px;animation-delay:'+Math.random()*.47+'s;';$('.celebrate').append(el)}
}

function route(){
show('list','恐龙探险地图','<div class="stack"><p>30 章 · 150 关　'+(state.free?'自由选集已开启':'每一站都有新故事')+'</p><input id="find" type="search" placeholder="搜索动画、单词或关卡号" aria-label="搜索动画、单词或关卡号"><div class="row">'+btn('go:'+frontier(),'继续第 '+(frontier()+1)+' 关','primary small')+btn('parent','家长设置','soft small')+'</div><div id="results" class="listgrid"></div></div>');
const filter=()=>{let k=$('#find').value.trim().toLowerCase();
$('#results').innerHTML=!k?chapters.map((a,i)=>btn('chapter:'+i,'<i>'+medals[i]+'</i><span><strong>'+(i+1)+' · '+a+'</strong><span class="sub">'+chDone(i)+' / 5 关</span></span>','item '+(chapter===i?'active':unlocked(i*5)?'':'locked'))).join(''):lessons.filter(l=>[l.title,l.series,...l.words.flat(),...l.focus].join(' ').toLowerCase().includes(k)||String(l.index+1)==k).map(l=>btn('go:'+l.index,'<i>'+(!unlocked(l.index)?icon('lock'):l.words[0][2])+'</i><span>'+l.title+'<small class="sub">第 '+(l.index+1)+' 关</small></span>','item')).join('')||'<p>换个词找找看</p>'};$('#find').oninput=filter;filter()
}
function words(weak=false){
let ids=weak?[...state.weak]:[...state.dialoguePassed].sort((a,b)=>b-a).flatMap(n=>[n*2,n*2+1]),seen=new Set();
ids=ids.filter(i=>{let k=allWords[i].slice(0,2).join();if(seen.has(k))return false;seen.add(k);return true});
show('words','我的单词本','<div class="stack"><div class="row">'+btn('words','短句',weak?'soft small':'primary small')+btn('keywords','关键词','soft small')+((state.archivePassed.length||state.archiveWeak.length)?btn('archive','旧版记录','soft small'):'')+btn('weak','再练练 '+state.weak.length,weak?'primary small':'soft small')+'</div>'+(ids.length?'<p>点卡片听英语，点关卡号重练。</p><div class="preview">'+ids.map(i=>{let n=i>=total*2?i-total*2:Math.floor(i/2);return '<div>'+wordButton(allWords[i],i)+btn('review:'+n,'第 '+(n+1)+' 关 · 练习','review')+'</div>'}).join('')+'</div>':'<div class="quiz">'+icon('words')+'</div><p>'+(weak?'暂时没有需要再练的词':'完成新版小测，就能收集新短句啦！')+'</p>'+btn('go:'+frontier(),'去闯关','cta'))+'</div>')
}
function passport(){
show('passport','我的勋章墙','<div class="stack"><div class="hero"><img src="rex.webp" alt=""><div><h3>'+$('#rank').textContent+'</h3><p>'+state.passed.length+' / 150 关　·　'+state.passed.length*3+' 颗星</p></div></div><p>每章完成 5 关，就能点亮一枚勋章。</p>'+btn('album','打开恐龙图鉴')+'<div class="listgrid">'+chapters.map((c,i)=>btn('chapter:'+i,'<i>'+(chDone(i)==5?medals[i]:icon('lock'))+'</i><span>'+c+'<span class="sub">'+dinos[i][0]+' · '+chDone(i)+' / 5 关</span></span>','item '+(chDone(i)==5?'active':'locked'))).join('')+'</div></div>')}
function parent(){
show('parent','家长设置','<div class="stack settings"><div class="hero"><div><h3>恐龙英语岛</h3><p>每看一集领一块恐龙拼图，集齐五块就能拼出一只恐龙。每关学两个表达，答三道题。第 1 关从 Hello 和 Goodbye 开始。每句示范两遍。跟读时前 50 关显示中文，以后点按查看。片名句型依据分集标题整理，搭配练习为情境造句，非逐句字幕。</p></div></div>'+[['free','自由选集','遇到会员限制或孩子想换一集时，开启后可任选关卡。'],['slow','慢速朗读','英文使用内置录音，中文点读和恐龙名字使用设备语音。'],['sound','开启朗读','仅控制学习发音，视频音量在播放器内调节。']].map(([key,a,b])=>'<label><span>'+a+'<small class="sub">'+b+'</small></span><input type="checkbox" data-pref="'+key+'" '+(state[key]?'checked':'')+'></label>').join('')+'<p>外部平台会在新页面打开，可能有广告、登录或付费要求。请陪孩子选片。本站无法检测外站进度，看完回来点“我看完了”。</p><p>支持本地可播放的 MP4、WebM 等视频，播放结束自动跟读。平台加密缓存无法直接导入。已关联 '+(state.local.length+state.oldLocal.length)+' 个视频。取消关联只移除网页内的副本。</p><p>'+(persist?'跟读录音不上传、不打分，换句即删除。学习记录和视频只保存在本设备的当前浏览器，清除网站数据后会丢失。':'本浏览器暂时无法保存进度，请允许网站存储。')+'</p><div class="row">'+btn('records','已关联视频','soft small')+btn('reset','重置学习进度','soft small')+'</div>'+btn('close','回到地图','primary')+'</div>');
inner.querySelectorAll('[data-pref]').forEach(el=>el.onchange=()=>{state[el.dataset.pref]=el.checked;save();paint();if(!state.sound&&'speechSynthesis'in window)speechSynthesis.cancel()})
}
function records(){
let ids=[...new Set([...state.local,...sessionFiles.keys(),...state.oldLocal.map(n=>-n-1)])];show('records','已关联视频','<div class="stack">'+(ids.length?ids.map(n=>'<div class="spread"><span>'+(n<0?'旧版 · '+legacy[-n-1][0]:'第 '+(n+1)+' 关 · '+lessons[n].title)+'</span>'+btn('unpair:'+n,'取消关联','soft small')+'</div>').join(''):'<p>还没有本地视频，进入任一关即可选择视频。</p>')+'</div>','parent')}
function unpair(n){
let was=view==='watch';show('unpair','取消视频关联？','<div class="stack"><p>只移除这集视频的浏览器副本，原文件会保留。</p>'+btn('erase:'+n+':'+(was?1:0),'确认移除','soft')+btn(was?'watch':'records','保留视频','primary')+'</div>')}
async function erase(n,was){let v=version;
try{await fileDB(n,'delete')}catch{if(n<0||has('local',n)){notify('移除失败，请稍后重试');return}}
sessionFiles.delete(n);if(n<0)del('oldLocal',-n-1);else del('local',n);save();if(v==version){if(was)watch();else records()}}
function act(a){
let [k,val,extra]=a.split(':'),i=Number(val);
switch(k){
case 'puzzle':puzzle(i,extra);break;case 'album':album();break;case 'rebuild':puzzle(i,'replay');break;case 'resume':practice();break;case 'saurus':speak(dinos[i][1],'en-US',true);break;case 'visit': stopVoice();add('started',current);save();paint();break;
case 'chapter': chapter=i;closeBox();break;
case 'prev': case 'next':chapter=Math.min(chapters.length-1,Math.max(0,chapter+(k=='prev'?-1:1)));paint();break;
case 'parent':parent();break;
case 'sound':state.sound=!state.sound;save();paint();if(state.sound)speak('Hello!');else stopVoice();notify(state.sound?'朗读已开启':'朗读已关闭');break;
case 'list':route();break;
case 'go':openLesson(i);break;
case 'watch':watch();break;
case 'say':speak(allWords[i][0],'en-US',true);break;
case 'watched':afterVideo();break;
case 'warm':lessonMode=false;practiceLine=0;practice();break;
case 'focus':speak(lessons[i].focus[0],'en-US',true);break;
case 'gloss':meaning();break;
case 'line':practiceLine=i;practice();break;
case 'skip':startQuiz();break;
case 'spoken':spoken();break;
case 'record':recordLine();break;
case 'playback':playMine();break;
case 'again':demonstrate();break;
case 'archive':archiveBook();break;
case 'keywords':keywords();break;
case 'oldword':speak(legacy[Math.floor(i/2)][1][i%2][0],'en-US',true);break;
case 'advance':if(!q?.hit||view!=='quiz')break;if(q.step==2)finish();else{q.step++;question()}break;
case 'option':speak(q.opts[i][0],'en-US',true);break;case 'pick':pick(i);break;
case 'listen':listen(true);break;
case 'passport':passport();break;
case 'words':words();break;
case 'weak':words(true);break;
case 'review':if(unlocked(i)){current=i;chapter=Math.floor(i/5);lessonMode=true;practiceLine=0;practice()}else openLesson(i);break;
case 'file':$('#file').click();break;
case 'records':records();break;
case 'unpair':unpair(i);break;
case 'remove':unpair(current);break;
case 'erase':erase(i,+extra);break;
case 'reset':show('reset','确定重置进度？','<div class="stack"><p>会清除所有拼图、星星、单词和答题记录，保留本地视频关联。此操作无法撤销。</p>'+btn('parent','保留我的进度','primary')+btn('clear','确认清空学习记录','soft')+'</div>');break;
case 'clear':state.dialoguePassed=[];state.archivePassed=[];state.archiveWeak=[];state.echoed=[];state.seen=[];state.built=[];state.fitted={};state.passed=[];state.weak=[];state.watched=[];state.started=[];state.free=false;save();chapter=0;closeBox();break;
case 'close':closeBox();break}}
document.addEventListener('click',e=>{let b=e.target.closest('[data-do]');if(b&&!b.disabled)act(b.dataset.do)});
dialog.addEventListener('cancel',e=>{e.preventDefault();closeBox()});
window.addEventListener('resize',paint);window.addEventListener('pageshow',paint);
if('speechSynthesis'in window)speechSynthesis.getVoices();
paint();
