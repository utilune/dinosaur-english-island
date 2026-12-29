'use strict';
const game=document.querySelector('#game'), frame=document.querySelector('#frame');
const key='skyenglish.ten.v1', nest='nest.webp';
const dragon=(id,pose=0)=>'pet'+id+'-'+pose+'.webp';
const snack=id=>'food'+id+'.webp';
const img=(src,cls='',style='')=>'<img draggable="false" alt="" class="'+cls+'" style="'+style+'" src="'+src+'">';
const xy=(x,y)=>'left:'+x+'px;top:'+y+'px;';
const button=(action,cls,label,content,style='',disabled=false)=>
  '<button type="button" data-do="'+action+'" class="'+cls+'" aria-label="'+label+'" style="'+style+'"'+(disabled?' disabled':'')+'>'+content+'</button>';
const circle=(act,label,name,x=20,y=25)=>button(act,'a round',label,icon(name,26),xy(x,y));
const homeBtn=()=>circle('home','回家','home');
const closeBtn=()=>circle('home','关闭','close',324,29);
const backBtn=()=>circle('map','回地图','back');
const totalFood=()=>state.bag.reduce((a,b)=>a+b,0);
const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const lessonIndex=(c,k)=>5*c+k;
function openChapter(){
  const first=state.tests.findIndex(t=>t.length<5);
  return first<0?9:first;
}
const passed=c=>state.tests[c].length===5;
const done=(c,k)=>state.steps[lessonIndex(c,k)]===3;
const pending=id=>id>0 && passed(id-1) && !state.owned.includes(id);
function readState(){
  const fresh={first:true,pet:0,owned:[0],bag:foods.map(()=>0),chapter:0,
    wordRewards:{},steps:times(50,()=>0),tests:times(10,()=>[]),recent:[],resume:{},cursor:0,lastInvite:0};
  try{
    const current=JSON.parse(localStorage.getItem(key));
    if(current && current.steps?.length===50 && current.tests?.length===10 && current.bag?.length===6){
      // The previous fourth stop contained two sets of three practice cards.
      for(const position of Object.values(current.resume||{})){
        if(position.k===3 && position.step>=3){position.k=4;position.step-=3}
      }
      return {...fresh,...current};
    }
    const old=JSON.parse(localStorage.getItem('skyenglish.v1'));
    if(!old)return fresh;
    const island=old.island||{};
    const earned=(island.checks||[]).filter(c=>Number.isInteger(c)&&c>=0&&c<10);
    fresh.first=!(earned.length||old.passed?.length||old.echoed?.length||island.owned?.length);
    for(const c of earned)fresh.tests[c]=[0,1,2,3,4];
    for(const c of [...(island.owned||old.built||[]),...earned]){
      if(Number.isInteger(c)&&c>=0&&c<10&&!fresh.owned.includes(c+1))fresh.owned.push(c+1);
    }
    if(fresh.owned.includes(island.pet+1))fresh.pet=island.pet+1;
    if(!fresh.first && island.bag)fresh.bag=[island.bag[0],island.bag[2],island.bag[1],0,0,0].map(n=>Number.isInteger(n)&&n>0?n:0);
    for(let i=0;i<50;i++){
      if(old.passed?.includes(i)||earned.includes(Math.floor(i/5))){
        fresh.steps[i]=3;
        fresh.recent.push(i*3,i*3+1,i*3+2);
      }else for(let j=0;j<2;j++)if(old.echoed?.includes(i*2+j))fresh.recent.push(i*3+j+1);
    }
    while(fresh.chapter<9&&earned.includes(fresh.chapter))fresh.chapter++;
  }catch{notify('暂时无法读取进度')}
  return fresh;
}
let noticeTimer;
function notify(msg){
  const el=document.querySelector('#notice');
  clearTimeout(noticeTimer);el.textContent=msg;
  noticeTimer=setTimeout(()=>el.textContent='',2400);
}
const state=readState();
function save(){
  try{localStorage.setItem(key,JSON.stringify(state))}
  catch{notify('浏览器无法保存进度')}
}
let timers=[], busy=false, invite=null, selected=null, drag=null;
const delay=(callback,ms)=>timers.push(setTimeout(callback,ms));
const landscape=matchMedia('(orientation: landscape)');
function layout(){
  const wide=landscape.matches;
  frame.classList.toggle('wide',wide);
  const style=getComputedStyle(frame);
  const width=frame.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
  const height=frame.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
  sizeMovieFrame(width,height);
  const scale=Math.min(width/(wide?780:400),height/(wide?436:866));
  if(scale<=0)return;
  game.style.setProperty('--scale',scale);
  // Use the same portrait size for the collection when the device rotates.
  if(wide)game.style.setProperty('--collection-scale',Math.min(width/866,height/400)/scale);
  game.style.setProperty('--extra-x',Math.max(0,(width/scale-(wide?780:400))/2)+'px');
  game.style.setProperty('--extra-y',Math.max(0,(height/scale-(wide?436:866))/2)+'px');
}
// Fit the largest 16:9 frame between the two navigation buttons or below them.
function sizeMovieFrame(width,height){
  const short=Math.min(width,height);
  const gap=Math.max(10,Math.min(24,short*.022));
  const rim=Math.max(4,Math.min(8,short*.009));
  const back=Math.max(46,Math.min(64,short*.072));
  const availableW=width-2*(gap+rim);
  const availableH=height-2*(gap+rim)-6;
  const beside=Math.min(availableW-2*(back+10),availableH*16/9);
  const below=Math.min(availableW,(availableH-back-16)*16/9);
  const w=Math.max(0,Math.max(beside,below));
  const x=(width-w-2*rim)/2;
  const y=Math.max((height-w*9/16-2*rim-6)/2,gap+(beside>below?0:back+16));
  for(const [name,value] of Object.entries({gap,rim,back,w,x,y})){
    game.style.setProperty('--film-'+name,value+'px');
  }
}
new ResizeObserver(layout).observe(frame);
window.addEventListener('resize',layout);
landscape.addEventListener('change',layout);
layout();
let requestedScene=-1;
function setScene(bg){
  if(bg===requestedScene)return;
  requestedScene=bg;
  const picture=new Image();
  picture.src='land'+bg+'.webp';
  picture.decode().then(()=>{
    if(requestedScene===bg){
      document.body.style.setProperty('--scene','url('+picture.src+')');
      game.dataset.background=bg;
    }
  }).catch(()=>{if(requestedScene===bg)requestedScene=-1});
}
function show(page,content,bg=0){
  leaveMovie();
  timers.forEach(clearTimeout);timers=[];
  stopMic();stopVoice();
  document.querySelector('#notice').textContent='';
  busy=false;drag=null;
  game.dataset.page=page;
  setScene(bg);
  game.innerHTML=content;
  document.body.scrollTop=0;
}
function starter(){
  show('starter',title()+startEgg(359)+button('first','mid egg-hit','孵化第一只恐龙','','top:340px'));
}
function hatchFirst(){
  if(!state.first)return;
  state.first=false;
  state.bag[0]+=2;
  save();
  home(1,false);
  delay(()=>home(),1100);
}
function header(){
  const n=pets.filter((_,i)=>pending(i)).length;
  return button('pets','a round eggicon','我的恐龙',img(nest)+(n?div('count','',n):''))+title();
}
function home(pose=0,auto=true){
  invite=null;selected=null;
  const happy=pose===1;
  show('home',header()+sh(564,237,196)+
    button('pat','a','摸摸'+pets[state.pet].name,img(dragon(state.pet,pose),'pet','width:100%'),happy?'top:285px;left:40px;width:304px':'top:285px;left:28px;width:333px')+
    (happy?hearts:'')+food(totalFood())+button('basket','a basket-hit','食物篮 '+totalFood(),'')+
    button('map','mid row mainbtn','继续学习',icon('play',35)+(state.recent.length?'继续':'开始')));
  for(const p of [1,2,3]){const preload=new Image();preload.src=dragon(state.pet,p)}
  if(auto&&state.recent.length&&Date.now()-state.lastInvite>=60000)
    delay(()=>{if(!document.hidden)talk(true)},4500);
}
function pat(){
  home(1,false);
  delay(()=>state.recent.length?talk(false):home(),760);
}
function basket(){
  const dishes=foods.map((name,i)=>{
    const n=state.bag[i];
    return button('choose:'+i,n?'dish':'dish empty',name+' '+n+(n?'，喂食':'，跟读获得'),
      img(snack(i))+div('count','',n)+(n?'':div('earn-mic','',icon('mic',16))));
  }).join('');
  show('basket',header()+sh(478,201)+pet(dragon(state.pet),266,60,259)+
    mid('panel meals',559,dishes)+circle('home','关闭','close',321,514));
}
function prepareFood(i){
  if(!state.bag[i])return;
  selected=i;
  const {x,y}=pets[state.pet], mx=-3+323*x, my=269+323*y;
  const route='M200 609 Q350 525 '+(mx+14)+' '+(my+24);
  const trail='<svg class="a food-trail" style="left:0;top:0" width="400" height="866">'+
    '<path d="'+route+'" fill="none" stroke="#84520d88" stroke-width="11" stroke-linecap="round" stroke-dasharray="2 16"/>'+
    '<path d="'+route+'" fill="none" stroke="white" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 16"/>'+
    '<path transform="translate('+mx+' '+my+')" d="M10 40L12 19L34 25" fill="none" stroke="white" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  show('feeding',header()+sh(544,232,155)+button('feed','a receiver','喂给恐龙',img(dragon(state.pet,2),'pet','width:100%'),'left:-3px;top:269px;width:323px')+
    trail+button('serve','mid glass row heroFood','喂'+foods[i],img(snack(i)),'top:631px')+hand(211,680)+circle('home','取消','close',316,743));
}
function feed(){
  if(busy||selected===null||!state.bag[selected]||game.dataset.page!=='feeding')return;
  busy=true;
  state.bag[selected]--;save();
  const {x,y,size}=pets[state.pet];
  const plate=game.querySelector('.heroFood');
  plate.style.display='none';
  game.querySelector('.food-trail').remove();
  game.querySelector('.hand').remove();
  game.insertAdjacentHTML('beforeend',img(snack(selected),'a',xy(-3+323*(x+size*.4),269+323*y)+'width:'+size*323+'px;transform:translate(-50%,-50%);pointer-events:none'));
  selected=null;
  delay(()=>{home(1,false);delay(()=>home(0,false),1300)},450);
}
function pointer(e){
  const rect=game.getBoundingClientRect(),scale=rect.width/400;
  return [(e.clientX-rect.left)/scale,(e.clientY-rect.top)/scale];
}
game.addEventListener('pointerdown',e=>{
  const el=e.target.closest('.heroFood');
  if(!el||busy||!e.isPrimary||e.button!==0)return;
  el.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,el,start:pointer(e)};
});
game.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  const [x,y]=pointer(e);
  if(Math.hypot(x-drag.start[0],y-drag.start[1])>8)drag.moved=true;
  if(drag.moved){drag.el.classList.add('moving');drag.el.style.cssText=xy(x,y-49)}
});
function release(e){
  if(drag?.id!==e.pointerId)return;
  const moved=drag.moved;
  drag.el.classList.remove('moving');drag.el.style.cssText='top:631px';drag=null;
  const target=game.querySelector('.receiver').getBoundingClientRect();
  const inside=e.clientX>=target.left&&e.clientX<=target.right&&e.clientY>=target.top&&e.clientY<=target.bottom;
  if(e.type==='pointerup'&&(!moved||inside))feed();
}
game.addEventListener('pointerup',release);
game.addEventListener('pointercancel',release);

const phraseById=id=>{
  const {focus,words}=lessons[Math.floor(id/3)];
  return [focus,...words][id%3];
};
function followButton(text,mode='',position='',foodId=state.cursor%foods.length){
  const listening=mode==='listening';
  const label=listening?'在听':mode==='retry'?'再读':'跟读';
  const prize=img(snack(foodId),'word-prize');
  return button('mic',position+'row mainbtn word-mic'+(listening?' listening':''),label+' '+text,
    icon('mic',32)+label+(listening?'…':prize),'',listening);
}
let requestedFood;
function talk(auto,foodId){
  if(!state.recent.length && foodId===undefined)return;
  requestedFood=foodId;
  if(auto){state.lastInvite=Date.now();save()}
  const pool=Math.random()<.8?state.recent.slice(-9):state.recent;
  // A new child can ask for food before completing their first lesson.
  invite=pool.length?pool[Math.floor(Math.random()*pool.length)]:0;
  const text=phraseById(invite)[0];
  show('talk',header()+sh(555,242,180)+pet(dragon(state.pet,3),319,25,281)+
    button('replay','mid panel bubble row','再听一次 '+text,
      div('speak','',icon('sound',28))+'<span lang="en" class="speech-text">'+text+'</span>',
      'top:207px;font-size:'+(text.length>18?21:text.length>13?23:text.length>10?27:32)+'px')+
    food(totalFood())+button('basket','a basket-hit','食物篮 '+totalFood(),'')+
    followButton(text,'','mid ',foodId));
  speak(text);
  dismissSoon();
}
function dismissSoon(){
  timers.forEach(clearTimeout);timers=[];
  delay(()=>home(0,false),16000);
}
function giveFood(foodId){
  const i=foodId??(state.cursor++%foods.length);
  state.bag[i]++;
  save();
  return i;
}
function microphone(){
  const lesson=game.dataset.page==='learn';
  if(recognition || (lesson ? !game.querySelector('.word-mic') : invite===null))return;
  timers.forEach(clearTimeout);timers=[];
  stopVoice();
  if(!(window.SpeechRecognition||window.webkitSpeechRecognition)){
    if(lesson)return wordActions('unavailable','这里不能识别语音');
    home(0,false);notify('这里不能识别语音，可以继续学习');return;
  }
  if(!consent){
    const modal=document.querySelector('#permission');
    if(modal)return;
    game.insertAdjacentHTML('beforeend','<div id="permission" role="dialog" aria-modal="true" aria-label="请家长确认">'+
      div('cover','')+mid('panel consent',290,'请家长确认<p>跟读时，浏览器可能将语音发送到语音识别服务。游戏不保存录音。仅本次打开期间有效。</p>'+
      div('row','',button('later','later','暂不开启','暂不开启')+button('agree','','允许跟读','允许跟读')))+'</div>');
    game.querySelector('[data-do=later]').focus();
    return;
  }
  if(lesson)return repeatWord();
  const text=phraseById(invite)[0];
  const setFollow=mode=>{game.querySelector('.word-mic').outerHTML=followButton(text,mode,'mid ',requestedFood)};
  setFollow('listening');
  listen(text,()=>{
    if(invite===null)return;
    invite=null;
    prepareFood(giveFood(requestedFood));
  },msg=>{
    setFollow('retry');
    notify(msg||'再听一遍');
    if(!msg)speak(text,true);
    dismissSoon();
  });
}
function tile(id){
  const current=id===state.pet,egg=pending(id),locked=!egg&&!state.owned.includes(id);
  const action=locked?'study-pet:':egg?'hatch:':'pet:';
  const label=current?'当前首页伙伴，':locked?'开始学习，解锁':egg?'孵化':'选择';
  const badge=current?div('count','',icon('check',20)):egg?img(nest,'egg-badge'):'';
  return button(action+id,'tile'+(current?' sel':locked?' locked':egg?' pending':''),label+pets[id].name,
    img(dragon(id))+badge);
}
function collection(){
  show('pets',button('home','backdrop','返回首页','')+title('我的恐龙',127)+closeBtn()+
    mid('panel list many',222,pets.map((_,id)=>tile(id)).join('')+
      '<div class="tile mystery" aria-hidden="true">?</div>'));
}
function studyForPet(id){
  // A later partner still requires completing the earlier chapters first.
  const c=Math.min(id-1,openChapter());
  state.chapter=c;
  const next=points.findIndex((_,k)=>!done(c,k));
  if(next<0){save();return exam()}
  const resume=state.resume[c];
  enterLesson(resume&&!done(c,resume.k)?resume.k:next);
}
function hatch(id){
  if(!pending(id))return;
  state.owned.push(id);save();
  show('pair',title('跟谁回家？',97)+closeBtn()+aura(132)+sh(456,256)+
    pet(dragon(id,1),280,61,200)+sparks(-115)+
    mid('panel list',568,tile(state.pet)+tile(id))+at('marker',283,710,'新伙伴','pointer-events:none'),id-1);
}
function prize(c){
  const id=c+1;
  if(c<9){const next=new Image();next.src='land'+(c+1)+'.webp'}
  if(!pending(id))return map();
  show('prize',homeBtn()+mid('chip',68,'第 '+id+' 章')+title('新恐龙蛋',134)+startEgg(349)+
    button('hatch:'+id,'mid egg-hit','孵化'+pets[id].name,'','top:333px'),c);
}
const points=[[86,305],[300,391],[86,477],[300,563],[86,649]];
function map(c=state.chapter){
  if(c<0||c>openChapter())return;
  state.chapter=c;save();
  const finished=passed(c);
  const resume=state.resume[c];
  const next=resume ? resume.k : points.findIndex((_,k)=>!done(c,k));
  const ready=points.every((_,k)=>done(c,k));
  const turn=(dir,label)=>button('chapter:'+(c+dir),'a round turn '+(dir<0?'prev':'next'),label,icon('back',25));
  let body=homeBtn()+mid('chip',39,'第 '+(c+1)+' 章')+title(chapters[c],108)+
    (c>0?turn(-1,'上一章'):'')+(c<openChapter()?turn(1,'下一章'):'')+road+wideRoad;
  points.forEach(([x,y],k)=>{
    const ok=done(c,k),active=k===next;
    const enabled=ok||active||k===0||done(c,k-1);
    body+=button('lesson:'+k,'a node '+(active?'active':ok?'done':enabled?'':'fade'),
      '第 '+(k+1)+' 关 '+episodes[lessonIndex(c,k)].title+(ok?' 已学':''),ok&&!active?icon('check',39)+div('num','',k+1):k+1,xy(x,y),!enabled);
    if(active)body+=pet(dragon(state.pet),105,x-53,y-133,'pointer-events:none');
  });
  const egg=pending(c+1);
  body+=div('finish-flag','',flag)+button('exam','a nest-end '+(!ready?'fade':finished&&!egg?'':'lit'),
    egg?'孵化新蛋':finished?'再次测验':'章末测验',
    img(finished&&!egg?dragon(c+1):nest)+(finished&&!egg?div('doneBadge','',icon('check',21)):''),
    xy(231,632),!ready&&!finished);
  show('map',body,c);
  const nodes=[[-98,472],[20,532],[140,472],[260,532],[380,472]];
  game.querySelectorAll('.node').forEach((node,i)=>{
    const [x,y]=nodes[i];
    node.style.setProperty('--x',x+'px');node.style.setProperty('--y',y+'px');
    if(i===next){
      game.style.setProperty('--active-x',x+'px');
      game.style.setProperty('--active-y',y+'px');
    }
  });
}
function picture([text,meaning,sign],small=false){
  if(/^[1-6]$/.test(sign)){
    const count=Number(sign),size=small?(count>3?41:46):(count>3?47:69);
    return div('apples','--cols:'+Math.min(count,3)+';--apple:'+size+'px',img(snack(0)).repeat(count));
  }
  return div('symbol','',sign)+div('meaning','',meaning);
}
function wordBar(text){
  return button('again','mid panel row word','再听一遍 '+text,div('speak','',icon('sound',28))+
    div('phrase','font-size:'+(text.length>15?23:text.length>11?27:32)+'px',text),'top:126px');
}
let study=null, sample=null;
function enterLesson(k){
  const c=state.chapter,index=lessonIndex(c,k);
  const resume=state.resume[c];
  if(resume?.k===k && resume.mode==='learn' && resume.episode===index)return learn(k,resume.step);
  const step=resume?.k===k?resume.step:state.steps[index]%3;
  movie(k,step);
}
// The player stays inside the game viewport. No browser fullscreen calls.
let movieSession=null;
function leaveMovie(){
  if(!movieSession)return;
  movieSession.dispose();
  movieSession=null;
}
function movie(k,step,playing=false){
  const c=state.chapter,index=lessonIndex(c,k);
  const episode=episodes[index];
  study={c,k,step,id:index*3+step};
  state.resume[c]={k,step,mode:'movie'};
  save();
  const back=button('map','round movie-nav movie-back','返回地图',icon('back',25));
  const skip=button('skip-video','round movie-nav movie-skip','跳过视频，进入学习',icon('back',25));
  const poster=button('watch','movie-poster','播放动画 '+episode.title,
    div('cover-label','',episode.title)+div('poster-play','',icon('play',44))+
    div('duration','',episode.time));
  show('movie',back+skip+div('movie-frame','',playing?div('movie-screen',''):poster),c);
  if(!playing){
    const target=game.querySelector('.movie-poster');
    const src=videoCovers[episode.bvid];
    if(src){
      const cover=new Image();
      cover.className='episode-cover';
      cover.alt='';
      cover.referrerPolicy='no-referrer';
      cover.onload=()=>target.querySelector('.cover-label')?.remove();
      cover.onerror=()=>cover.remove();
      target.prepend(cover);
      cover.src=src;
    }
    return;
  }
  const screen=game.querySelector('.movie-screen');
  const finish=()=>{
    if(!screen.isConnected||movieSession?.screen!==screen)return;
    learn(k,step);
  };
  movieSession=startEpisode(screen,episode,finish);
}
function wordActions(mode='',message=''){
  const area=game.querySelector('.lesson-actions');
  if(!area)return;
  const index=lessonIndex(study.c,study.k);
  const earned=state.wordRewards[index];
  const next=button('advance','row mainbtn','下一步','下一步'+icon('go',31));
  if(study.step!==0 || (earned!==undefined && mode!=='success')){
    area.innerHTML=next;
    return;
  }
  let action;
  if(mode==='success'){
    const prize=img(snack(earned),'word-prize');
    game.querySelector('.pet').src=dragon(state.pet,1);
    action=button('advance','row mainbtn word-won','获得一份'+foods[earned]+'，下一步',
      icon('check',30)+prize+icon('go',30));
  }else if(mode==='unavailable'){
    action=next;
  }else{
    action=followButton(sample,mode);
    if(mode==='error')action+=button('advance','round','继续学习',icon('go',25));
  }
  area.innerHTML=(message?div('word-hint','',message):'')+action;
}
function repeatWord(){
  const index=lessonIndex(study.c,study.k);
  if(study.step!==0||state.wordRewards[index]!==undefined)return;
  wordActions('listening');
  listen(sample,()=>{
    if(state.wordRewards[index]!==undefined)return;
    state.wordRewards[index]=state.cursor%foods.length;
    giveFood();
    wordActions('success');
  },msg=>{
    if(!msg){
      wordActions('retry');
      speak(sample,true);
    }else wordActions('error',msg);
  });
}
function cancelWordMic(){
  if(!game.querySelector('.word-mic.listening'))return;
  stopMic();
  wordActions();
}
function learn(k,step){
  const c=state.chapter,id=lessonIndex(c,k)*3+step;
  study={c,k,step,id};
  state.resume[c]={k,step,mode:'learn',episode:lessonIndex(c,k)};save();
  const entry=phraseById(id);
  sample=entry[0];
  show('learn',backBtn()+progress(step,3)+circle('rewatch','回看动画','film',324,25)+wordBar(sample)+sh(492,224)+
    pet(dragon(state.pet,3),279,58,243)+
    button('meaning','mid panel row context','听中文 '+entry[1],picture(entry),'top:542px')+
    '<div class="mid row lesson-actions" aria-live="polite"></div>',c);
  wordActions();
  speak(sample);
}
function advance(){
  const {id,c,k,step}=study;
  const i=Math.floor(id/3);
  state.steps[i]=Math.max(state.steps[i],id%3+1);
  state.recent=state.recent.filter(r=>r!==id);
  state.recent.push(id);
  if(step+1<3)learn(k,step+1);
  else{delete state.resume[c];save();map()}
}
function randomOrder(items){
  const a=[...items];
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
let quiz;
function exam(){
  const c=state.chapter;
  if(pending(c+1))return prize(c);
  if(!passed(c)&&points.some((_,k)=>!done(c,k)))return;
  const replay=passed(c), correct=replay?[]:state.tests[c];
  quiz={c,replay,correct,queue:times(5,i=>i).filter(i=>!correct.includes(i))};
  ask();
}
function ask(){
  const {c,queue,correct}=quiz, n=queue[0], index=5*c+n;
  const target=lessons[index].focus;
  sample=target[0];
  const numbers=Number(target[2]);
  const other=numbers?(numbers===3?[1,2]:[numbers===5?6:5,4]).map(v=>['',String(v),String(v)]):
    randomOrder(lessons.slice(5*c,5*c+5).map(l=>l.focus).filter(f=>f!==target&&!Number(f[2]))).slice(0,2);
  const choices=randomOrder([target,...other]);
  quiz.answer=choices.indexOf(target);
  const cards=choices.map((entry,i)=>button('pick:'+i,'a glass row question',entry[1],picture(entry,true),
    xy(...[[29,436],[209,436],[119,609]][i]))).join('');
  show('quiz',backBtn()+progress(correct.length,5)+wordBar(sample)+pet(dragon(state.pet),166,117,249)+cards,c);
  speak(sample);
}
function answer(i){
  if(busy)return;
  busy=true;
  const {c,queue,answer,correct,replay}=quiz;
  const cards=game.querySelectorAll('.question');
  cards.forEach(card=>card.disabled=true);
  const n=queue.shift();
  if(i!==answer){
    cards[i].classList.add('retry');
    cards[answer].classList.add('correct');
    queue.push(n);
    speak(sample,true);
    delay(ask,2500);
    return;
  }
  cards[i].classList.add('correct');
  game.querySelector('.pet').src=dragon(state.pet,1);
  correct.push(n);
  if(!replay){
    if(!queue.length){
      delete state.resume[c];
      state.chapter=Math.min(c+1,9);
    }
    save();
  }
  delay(()=>queue.length?ask():replay?map(c):prize(c),650);
}

game.addEventListener('click',event=>{
  const el=event.target.closest('button[data-do]');
  if(!el || el.disabled || !game.contains(el))return;
  const [act,raw]=el.dataset.do.split(':'),i=Number(raw);
  if(game.querySelector('#permission')&&!['later','agree'].includes(act))return;
  switch(act){
    case 'first':hatchFirst();break;
    case 'home':home();break;
    case 'pets':collection();break;
    case 'pet':if(state.owned.includes(i)){state.pet=i;save();home()}break;
    case 'study-pet':studyForPet(i);break;
    case 'hatch':hatch(i);break;
    case 'pat':pat();break;
    case 'basket':basket();break;
    case 'choose':if(state.bag[i])prepareFood(i);else talk(false,i);break;
    case 'feed':feed();break;
    case 'serve':if(event.detail===0)feed();break;
    case 'mic':microphone();break;
    case 'later':
      if(game.dataset.page==='learn'){
        game.querySelector('#permission').remove();
        wordActions('unavailable');
      }else home(0,false);
      break;
    case 'agree':consent=true;game.querySelector('#permission').remove();microphone();break;
    case 'replay':
      if(invite!==null && !recognition){speak(phraseById(invite)[0]);dismissSoon()}
      break;
    case 'map':map();break;
    case 'chapter':map(i);break;
    case 'lesson':enterLesson(i);break;
    case 'watch':case 'rewatch':movie(study.k,study.step,true);break;
    case 'skip-video':learn(study.k,study.step);break;
    case 'again':cancelWordMic();speak(sample,true);break;
    case 'meaning':cancelWordMic();speak(phraseById(study.id)[1],false,'zh-CN');break;
    case 'advance':advance();break;
    case 'exam':exam();break;
    case 'pick':answer(i);break;
  }
});
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  const page=game.dataset.page;
  if(page==='learn'||page==='quiz'||page==='movie')map();
  else if(page!=='starter')home(0,false);
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    cancelWordMic();stopMic();stopVoice();
    if(game.dataset.page==='talk')home(0,false);
  }
});
window.addEventListener('pagehide',()=>{cancelWordMic();stopMic();stopVoice()});
if(state.first)starter();else home();
