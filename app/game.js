'use strict';
const game=document.querySelector('#game'), frame=document.querySelector('#frame');
const key='skyenglish.ten.v1';
const slotKey=id=>id===1?key:key+'.slot.'+id;
let activeSlot=1;
// Compare with the exact version we loaded, including older save formats.
let slotSnapshot=null;
const dragon=(id,pose=0)=>'pet'+id+'-'+pose+'.webp'+(id>=11?'?v=jump1':'');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
// Reuse the download, but start a fresh animation on arrival and on cracking.
const lightFile=location.protocol==='file:'?'hatch-light.webp':'hatch-light-small.webp?v=jm1';
let lightData;
function prepareLight(){
  if(reduced.matches||location.protocol==='file:')return;
  lightData??=fetch(lightFile).then(r=>r.ok?r.blob():null).catch(()=>null);
}
function playHatchLight(stage){
  if(reduced.matches)return;
  prepareLight();
  const light=new Image();
  light.alt='';
  light.className='hatch-light';
  stage.append(light);
  light.onerror=()=>light.remove();
  if(location.protocol==='file:')light.src=lightFile+'?play='+performance.now();
  else{
    lightData.then(data=>{
      if(!light.isConnected)return;
      if(!data){lightData=null;light.src=lightFile+'&play='+performance.now();return}
      const url=URL.createObjectURL(data);
      light.onload=()=>URL.revokeObjectURL(url);
      light.onerror=()=>{URL.revokeObjectURL(url);light.remove()};
      light.src=url;
    });
  }
}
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
// Keep the first 50 lessons and their practice IDs stable for existing saves.
const lessonCount=c=>c<10?5:c<20?6:7;
const chapterStarts=[0];
for(let c=0;c<chapters.length;c++)chapterStarts.push(chapterStarts[c]+lessonCount(c));
const lessonIndex=(c,k)=>chapterStarts[c]+k;
const questionCount=c=>c<10?5:10;
const cardCount=index=>1+lessons[index].words.length;
const cardId=(index,step=0)=>index<50?index*3+step:150+(index-50)*5+step;
const cardLesson=id=>id<150?Math.floor(id/3):50+Math.floor((id-150)/5);
const chapterForCard=id=>chapterStarts.findIndex(start=>start>cardLesson(id))-1;
function extendSave(data){
  if(Array.isArray(data?.steps)&&Array.isArray(data.tests)&&[10,20].includes(data.tests.length)&&
      data.steps.length===chapterStarts[data.tests.length]){
    return {...data,steps:data.steps.concat(times(lessons.length-data.steps.length,()=>0)),
      tests:data.tests.concat(times(chapters.length-data.tests.length,()=>[]))};
  }
  return data;
}
function currentCourse(data){
  if(data.course===3&&data.phonicsVersion!==1){
    // The first three cards now form a word family. Only carry over practice
    // references whose text still exists. Completion counts stay in place.
    const moves=phonicsPack.moves;
    const move=id=>id in moves?moves[id]:Number(id);
    const remap=ids=>ids.map(move).filter(id=>id!==null);
    data.recent=remap(data.recent);
    data.review=remap(data.review);
    data.misses=Object.fromEntries(Object.entries(data.misses)
      .map(([id,count])=>[move(id),count]).filter(([id])=>id!==null));
    data.arenaReview=data.arenaReview.map(q=>({...q,id:move(q.id),
      ...(q.others?{others:q.others.map(move)}:{})}))
      .filter(q=>q.id!==null&&!q.others?.includes(null));
  }
  data.phonicsVersion=1;
  if(data.course===3)return data;
  // In the previous format three readings or six answers meant completion.
  for(let i=50;i<data.steps.length;i++)if(data.steps[i]===3)data.steps[i]=cardCount(i);
  for(let c=10;c<data.tests.length;c++){
    if(data.tests[c].length===lessonCount(c)&&times(lessonCount(c),k=>k).every(k=>data.tests[c].includes(k)))
      data.tests[c]=times(questionCount(c),k=>k);
  }
  // Never prompt for an unrelated replacement word from a previous course.
  // Keep earned levels, pets, test results and inventory. Resume the changed
  // lesson at its new video, rather than in the middle of an old sentence.
  data.recent=data.recent.filter(id=>id<150);
  data.review=data.review.filter(id=>id<150);
  for(const id of Object.keys(data.misses))if(+id>=150)delete data.misses[id];
  for(const [c,r] of Object.entries(data.resume)){
    if(+c>=10)data.resume[c]={k:r.k,step:data.course===2?r.step:0,mode:'movie'};
  }
  data.course=3;
  return data;
}
function openChapter(){
  const first=state.tests.findIndex((t,c)=>t.length<questionCount(c));
  return first<0?chapters.length-1:first;
}
const passed=c=>state.tests[c].length===questionCount(c);
const done=(c,k)=>state.steps[lessonIndex(c,k)]===cardCount(lessonIndex(c,k));
const pending=id=>id>0 && passed(id-1) && !state.owned.includes(id);
const maxAttempts=2;
function deferPractice(data,id){
  delete data.misses[id];
  const text=phraseById(id)[0];
  data.review=data.review.filter(other=>phraseById(other)[0]!==text);
  data.review.push(id);
}
// Old saves could still be waiting for a third attempt.
function restorePractice(data){
  // A completed exam requires every lesson. Repair missing checkmarks without
  // granting any new exam results, rewards or pets.
  data.tests.forEach((answers,c)=>{
    const count=questionCount(c);
    if(answers.length===count&&times(count,k=>k).every(k=>answers.includes(k))){
      const start=lessonIndex(c,0);
      data.steps.fill(cardCount(start),start,start+lessonCount(c));
    }
  });
  for(const [id,count] of Object.entries(data.misses)){
    if(count<maxAttempts)continue;
    const card=Number(id),c=chapterForCard(card),resume=data.resume[c];
    deferPractice(data,card);
    if(resume?.mode==='learn'&&cardId(lessonIndex(c,resume.k),resume.step)===card){
      finishCard(data,{...resume,c,id:card});
    }
  }
  return data;
}
function phraseById(id){
  const index=cardLesson(id),{focus,words}=lessons[index];
  return [focus,...words][id-cardId(index)];
}
function newState(){
  return {course:3,phonicsVersion:1,first:true,pet:0,owned:[0],arenaScores:{},arenaReview:[],bag:foods.map(()=>0),chapter:0,
    fullness:{},wordRewards:{},misses:{},review:[],steps:times(lessons.length,()=>0),tests:times(chapters.length,()=>[]),recent:[],resume:{},cursor:0};
}
function readState(){
  const fresh=newState();
  try{
    const selected=Number(localStorage.getItem(key+'.active'));
    if(Number.isSafeInteger(selected)&&selected>1&&localStorage.getItem(slotKey(selected)))activeSlot=selected;
    const raw=localStorage.getItem(slotKey(activeSlot));
    const current=extendSave(JSON.parse(raw));
    if(current && current.steps?.length===lessons.length && current.tests?.length===chapters.length && current.bag?.length===6){
      // The previous fourth stop contained two sets of three practice cards.
      for(const position of Object.values(current.resume||{})){
        if(current.course!==3 && position.k===3 && position.step>=3){position.k=4;position.step-=3}
      }
      const restored=restorePractice(currentCourse({...fresh,...current,course:current.course,phonicsVersion:current.phonicsVersion}));
      slotSnapshot=raw;
      return restored;
    }
    if(activeSlot!==1)return fresh;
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
let state=readState();
function slotIsCurrent(){
  return localStorage.getItem(slotKey(activeSlot))===slotSnapshot;
}
function save(){
  try{
    // Even opening a map saves the chapter. An old tab must never replace a
    // newer lesson, inventory or hatch with its stale copy of the entire slot.
    if(!slotIsCurrent())return SaveFiles.conflict();
    const savedAt=Date.now(),next=JSON.stringify({...state,savedAt});
    localStorage.setItem(slotKey(activeSlot),next);
    slotSnapshot=next;
    state.savedAt=savedAt;
  }catch{setTimeout(()=>notify('进度未保存，请检查浏览器存储空间'),0)}
}
let timers=[], busy=false, invite=null;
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
  const strip=game.querySelector('.snacks');
  if(strip)foodEdges(strip);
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
  game.classList.toggle('movie-side-controls',y<gap+back+4);
  for(const [name,value] of Object.entries({gap,rim,back,w,x,y})){
    game.style.setProperty('--film-'+name,value+'px');
  }
}
new ResizeObserver(layout).observe(frame);
window.addEventListener('resize',layout);
landscape.addEventListener('change',layout);
layout();
let requestedScene=-1,sceneReady;
function setScene(bg){
  if(bg===requestedScene)return;
  requestedScene=bg;
  const picture=new Image();
  picture.className='land';
  picture.alt='';
  picture.draggable=false;
  picture.src=bg===0&&matchMedia('(max-width:600px)').matches?'land-phone.webp':'land'+bg+'.webp';
  sceneReady=picture.decode().then(()=>{
    if(requestedScene!==bg)return false;
    // Display the very image we decoded, without another CSS background request.
    const old=frame.querySelector('.land');
    if(old)old.replaceWith(picture);
    else frame.prepend(picture);
    game.dataset.background=bg;
    return true;
  }).catch(()=>{if(requestedScene===bg)requestedScene=-1;return false});
}
function show(page,content,bg=0){
  clearRating();
  HomeChat.clear();
  leaveMovie();
  timers.forEach(clearTimeout);timers=[];
  stopMic();stopVoice();
  document.querySelector('#notice').textContent='';
  busy=false;
  game.classList.remove('hatching','is-feeding','basket-open');
  afterBasket=null;
  game.dataset.page=page;
  setScene(bg>=20?bg:bg%10);
  game.innerHTML=content;
  Motion.mount();
  document.body.scrollTop=0;
}
const pageIsFull=()=>Fullscreen.active()===document.documentElement;
function homeControls(){
  const full=pageIsFull();
  return button('site-screen','a round screen-icon',full?'退出全屏':'进入全屏',Fullscreen.symbol(full))+
    button('settings','a round settings-icon','设置',icon('gear',33));
}
function syncScreenButton(){
  const el=game.querySelector('.screen-icon');
  if(!el)return;
  const full=pageIsFull();
  el.setAttribute('aria-label',full?'退出全屏':'进入全屏');
  el.innerHTML=Fullscreen.symbol(full);
}
function screenUnavailable(){
  notify('浏览器未允许网页全屏，可试试浏览器菜单');
}
function togglePageScreen(){
  if(pageIsFull())Fullscreen.exit().catch(()=>notify('请用系统返回键或 Esc 退出全屏'));
  else Fullscreen.enter(document.documentElement).catch(screenUnavailable);
}
document.addEventListener('fullscreenchange',syncScreenButton);
document.addEventListener('webkitfullscreenchange',syncScreenButton);
document.documentElement.addEventListener('webkitfullscreenerror',event=>{
  if(event.target===document.documentElement)screenUnavailable();
});
function starter(){
  show('starter',startEgg(313)+button('first','mid egg-hit','孵化第一只恐龙','','top:294px')+homeControls());
}
function revealEgg(id,done){
  if(reduced.matches)return done();
  const baby=Motion.newborn(id);
  prepareLight();
  game.classList.add('hatching');
  const stage=game.querySelector('.eggbig');
  stage.querySelector('.hatch-light')?.remove();
  const shell=stage.querySelector('.shell'),src=shell.getAttribute('src');
  const crack='<svg class="crack" viewBox="0 0 156 200"><path d="M5 104L25 86 44 108 70 84 90 106 115 84 131 104 151 90"/></svg>';
  stage.classList.add('opening');
  shell.outerHTML=div('shell','',img(src,'shell-bottom')+img(src,'shell-top')+crack);
  delay(()=>playHatchLight(stage),450);
  delay(()=>stage.append(baby.fallback||baby),680);
  delay(done,2080);
}
function hatchFirst(){
  if(!state.first)return;
  prepareLight();
  greet().catch(()=>{if(game.dataset.page==='starter')speak('Hello!')});
  preparePartner(0,()=>{
    state.first=false;
    state.bag[0]+=2;
    save();
    revealEgg(0,()=>{home(1,false);delay(()=>{home(0,false);HomeChat.welcome()},1200)});
  });
}
const hungerInterval=2*60*1000;
function fullness(id=state.pet,now=Date.now()){
  const record=state.fullness[id];
  if(!record){
    state.fullness[id]={value:3,at:now};
    save();
    return 3;
  }
  const elapsed=Math.max(0,now-record.at);
  return Math.max(0,record.value-Math.floor(elapsed/hungerInterval));
}
function idlePet(...placement){
  return Motion.markup(state.pet,fullness()>1?0:4,...placement);
}
function hungerMeter(value=fullness()){
  return '<div class="satiety row'+(value<=1?' low':'')+'" role="meter" aria-label="饱食度" aria-valuemin="0" aria-valuemax="5" aria-valuenow="'+value+'">'+
    times(5,i=>'<i aria-hidden="true" class="'+(i<value?'filled':'')+'">'+icon('heart',24)+'</i>').join('')+'</div>';
}
function updateHunger(){
  const meter=game.querySelector('.satiety');
  if(!meter)return;
  const value=fullness();
  const before=Number(meter.getAttribute('aria-valuenow'));
  if(before!==value)meter.outerHTML=hungerMeter(value);
  if(busy)return;
  if(game.querySelector('.idle-pet')){
    if(value<=1||!game.querySelector('.home-line'))Motion.set(value>1?0:4);
    if(before>1&&value<=1)HomeChat.resume();
  }else if(game.dataset.page==='talk'&&value<=1)Motion.set(4);
}
// Feeding starts a new two-minute interval, independent of page load time.
setInterval(()=>{
  if(document.hidden)return;
  const meter=game.querySelector('.satiety');
  if(meter&&Number(meter.getAttribute('aria-valuenow'))!==fullness())updateHunger();
},1000);
function header(){
  const n=pets.filter((_,i)=>pending(i)).length;
  return button('pets','a round eggicon','我的恐龙',img(eggForLevel(state.chapter+1))+(n?div('count','',n):''))+
    button('open-map','a round map-icon','关卡地图',icon('map',42))+hungerMeter();
}
let afterBasket=null;
function foodBasket(){
  const basket='<button type="button" data-do="basket" class="food-basket" aria-label="我的食物" aria-describedby="basket-total" aria-expanded="false">'+
    '<svg viewBox="0 0 100 98"><path d="M15 57C15 -11 84 -11 84 57" fill="none" stroke="#86420e" stroke-width="12"/><path d="M15 55C15 -13 84 -13 84 55" fill="none" stroke="#ffca69" stroke-width="7"/></svg>'+
    img(snack(2),'','top:6%;left:43%;transform:rotate(20deg)')+
    img(snack(3),'','top:8%;left:12%;transform:rotate(-58deg)')+
    img(snack(0),'','top:15%;left:22%')+
    '<svg viewBox="0 0 100 98"><defs><linearGradient id="weave"><stop stop-color="#bf5a0f"/><stop offset=".4" stop-color="#ffc45d"/><stop offset="1" stop-color="#b14b0d"/></linearGradient></defs>'+
    '<path fill="url(#weave)" stroke="#9f4a0d" stroke-width="3" d="M7 46Q50 59 93 46L82 82Q50 95 18 82Z"/><path d="M25 55L30 85M50 55V88M75 55L70 85M14 66Q50 78 86 66" fill="none" stroke="#924405" stroke-width="4" opacity=".55"/>'+
    '<path d="M6 47Q50 59 94 47" stroke="#884109" stroke-linecap="round" fill="none" stroke-width="14"/><path d="M6 45Q50 57 94 45" stroke="#ffb834" stroke-linecap="round" fill="none" stroke-width="10"/><path d="M6 43Q50 55 94 43" stroke="#ffdf86" stroke-linecap="round" fill="none" stroke-width="4"/></svg>'+
    '<span class="count" id="basket-total">'+totalFood()+'</span></button>';
  return div('row basket-bar','',hungerMeter()+basket);
}
function foodItems(inBasket=false){
  return foods.map((name,i)=>{
    const n=state.bag[i];
    return button('choose:'+i,n?'snack':'snack empty',name+' '+n+(n?'，点击喂食':inBasket?'':'，跟读获得'),
      img(snack(i))+div('count','',n),'',inBasket&&!n);
  }).join('');
}
function pantry(){
  return div('mid pantry','','<div class="snacks" role="group" aria-label="我的食物">'+foodItems()+'</div>');
}
function toggleBasket(){
  const basket=game.querySelector('.food-basket');
  if(!basket||busy)return;
  const open=game.classList.toggle('basket-open');
  basket.setAttribute('aria-expanded',String(open));
  if(open){
    cancelWordMic();
    stopVoice();
    clearRating();
    // A finished map no longer has an active stop or a companion on the path.
    if(!game.querySelector('.actor')){
      game.insertAdjacentHTML('beforeend',idlePet(279,58,243));
      game.lastElementChild.classList.add('basket-pet');
      Motion.mount();
    }
    Motion.set(fullness()>1?0:4);
    game.insertAdjacentHTML('beforeend','<section class="mid panel basket-panel" aria-label="喂恐龙">'+
      button('basket','round basket-close','收起食物',icon('close',23))+
      div('basket-grid','',foodItems(true))+'</section>');
    game.querySelector('.basket-close').focus({preventScroll:true});
    return;
  }
  game.querySelector('.basket-panel').remove();
  if(game.querySelector('.basket-pet')){
    game.querySelector('.basket-pet').remove();
    Motion.mount();
  }else Motion.set(game.dataset.page==='map'||fullness()>1?0:4);
  basket.focus({preventScroll:true});
  if(afterBasket){
    const next=afterBasket;
    afterBasket=null;
    next();
  }
}
let foodOffset=0;
function foodEdges(strip){
  const left=strip.scrollLeft,right=strip.scrollWidth-strip.clientWidth-left;
  strip.style.setProperty('--fade-left',left>1?'29px':'0px');
  strip.style.setProperty('--fade-right',right>1?'29px':'0px');
  foodOffset=left;
}
function positionFood(earned){
  const strip=game.querySelector('.snacks');
  if(!strip){foodOffset=0;return}
  strip.scrollLeft=foodOffset;
  if(earned!==undefined){
    const target=strip.querySelector('[data-do="choose:'+earned+'"]');
    if(target){
      strip.scrollLeft=target.offsetLeft-(strip.clientWidth-target.offsetWidth)/2;
    }
  }
  foodEdges(strip);
  // Touch uses native scrolling. Capture only deliberate mouse drags.
  let drag;
  strip.addEventListener('pointerdown',e=>{
    drag=null;
    if(e.pointerType==='mouse'&&e.button===0&&strip.scrollWidth>strip.clientWidth)
      drag={id:e.pointerId,x:e.clientX,left:strip.scrollLeft,scale:game.getBoundingClientRect().width/400};
  });
  strip.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId||!(e.buttons&1))return;
    const dx=e.clientX-drag.x;
    if(!drag.moved&&Math.abs(dx)<6)return;
    if(!drag.moved)strip.setPointerCapture(e.pointerId);
    drag.moved=true;
    strip.scrollLeft=drag.left-dx/drag.scale;
  });
  strip.addEventListener('click',e=>{
    if(drag?.moved&&e.detail)e.stopPropagation();
    drag=null;
  });
  strip.addEventListener('wheel',e=>{
    if(e.ctrlKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY)||strip.scrollWidth<=strip.clientWidth)return;
    e.preventDefault();
    strip.scrollLeft+=e.deltaY*(e.deltaMode===1?20:1);
  },{passive:false});
  strip.addEventListener('scroll',()=>{if(strip.isConnected)foodEdges(strip)},{passive:true});
}
function home(pose=0,auto=true,earned,stars){
  const fromPractice=game.dataset.page==='talk';
  if(game.dataset.page==='pair'&&!Motion.prepared(state.pet))
    return preparePartner(state.pet,()=>home(pose,auto,earned,stars));
  invite=null;
  const happy=pose===1;
  show('home',header()+homeControls()+sh(506,237)+
    button('pat',happy?'a':'a idle-pet','摸摸'+pets[state.pet].name,happy?Motion.markup(state.pet,1):idlePet(),'top:214px;left:26px;width:348px')+
    pantry()+
    button('arena','mid row mainbtn arena-entry','斗兽场',Arena.cup+'斗兽场')+
    button('cinema','mid row mainbtn cinema-entry','动画城',icon('film',32)+'动画城')+
    button('earn-food','mid row mainbtn','获得食物','获得食物'));
  positionFood(earned);
  if(stars){
    showRating(stars,earned);
    if(stars===3)celebrate();
    delay(()=>{clearRating();updateHunger();HomeChat.resume()},1600);
  }
  if(!happy&&!document.getElementById('loading')){
    if(!stars&&(auto||fromPractice))HomeChat.resume();
    else HomeChat.schedule();
  }
}
function pat(){
  if(busy||game.querySelector('[data-do=pat] [data-pose=happy]'))return;
  if(fullness()<=1)return HomeChat.pat();
  // Keep the pet and the rest of the home screen mounted during the jump.
  timers.forEach(clearTimeout);timers=[];
  clearRating();
  HomeChat.clear();
  stopVoice();
  Motion.set(1);
  delay(()=>{
    Motion.set(fullness()>1?0:4);
    HomeChat.pat();
  },reduced.matches?480:Motion.duration[1]+20);
}
function feed(i,source){
  const target=game.querySelector('.actor');
  const inBasket=game.classList.contains('basket-open');
  if(!target||busy||!state.bag[i]||(!inBasket&&!HomeChat.accepts(i)))return;
  if(!inBasket){timers.forEach(clearTimeout);timers=[]}
  HomeChat.clear();
  stopVoice();stopMic();
  busy=true;
  game.classList.add('is-feeding');
  const from=source.querySelector('img').getBoundingClientRect();
  const to=target.getBoundingClientRect(),rect=game.getBoundingClientRect();
  const scale=rect.width/400;
  const [x,y]=Motion.mouths[state.pet];
  const dx=(to.left+x*to.width-from.left-from.width/2)/scale;
  const dy=(to.top+y*to.width-from.top-from.height/2)/scale;
  state.bag[i]--;
  state.fullness[state.pet]={value:Math.min(5,fullness()+2),at:Date.now()};
  save();
  source.querySelector('.count').textContent=state.bag[i];
  source.classList.toggle('empty',!state.bag[i]);
  if(inBasket){
    game.querySelector('#basket-total').textContent=totalFood();
    source.disabled=!state.bag[i];
    source.setAttribute('aria-label',foods[i]+' '+state.bag[i]+(state.bag[i]?'，点击喂食':''));
    updateHunger();
  }
  clearRating();
  source.classList.add('served');
  Motion.set(2);
  if(!reduced.matches){
    game.insertAdjacentHTML('beforeend',img(snack(i),'flying-food',
      xy((from.left-rect.left)/scale,(from.top-rect.top)/scale)+'width:'+from.width/scale+'px'));
    const item=game.querySelector('.flying-food');
    item.animate([
      {transform:'translate(0,0)'},
      {transform:'translate('+dx*.55+'px,'+(dy*.62-60)+'px) rotate(-18deg)',offset:.5},
      {transform:'translate('+dx+'px,'+dy+'px) scale(.64)',offset:.88},
      {transform:'translate('+dx+'px,'+dy+'px) scale(0)'}
    ],{duration:465,fill:'forwards'});
  }
  if(inBasket){
    delay(()=>{
      game.querySelector('.flying-food')?.remove();
      source.classList.remove('served');
      Motion.set(1);
    },reduced.matches?100:Motion.duration[2]);
    delay(()=>{
      Motion.set(fullness()>1?0:4);
      game.classList.remove('is-feeding');
      busy=false;
    },reduced.matches?280:Motion.duration[2]+Motion.duration[1]);
    return;
  }
  delay(()=>{
    updateHunger();
    game.querySelector('.pantry').outerHTML=pantry();
    positionFood();
  },470);
  delay(()=>{home(1,false);delay(()=>{home(0,false);HomeChat.fed(i)},1250)},reduced.matches?280:Motion.duration[2]+40);
}

function followButton(text,mode='',homePractice=false){
  const listening=mode==='listening';
  const label=listening?'在听':mode==='retry'?'再读':'跟读';
  return button('mic',(homePractice?'mid ':'')+'row mainbtn word-mic'+(listening?' listening':''),label+' '+text,
    icon('mic',27)+label+(listening?'…':''),'',listening);
}
let requestedFood;
// Persist only card IDs and retry counts. No audio or transcript is stored.
function recordPractice(id,stars){
  const text=phraseById(id)[0];
  if(stars>=2){
    state.review=state.review.filter(other=>phraseById(other)[0]!==text);
    for(const other of Object.keys(state.misses)){
      if(phraseById(+other)[0]===text)delete state.misses[other];
    }
    save();
    return true;
  }
  state.misses[id]=(state.misses[id]||0)+1;
  const later=state.misses[id]>=maxAttempts;
  if(later)deferPractice(state,id);
  save();
  return later;
}
function highlightPractice(text,range){
  const line=game.querySelector('.phrase,.speech-text');
  if(!line)return;
  line.textContent=text;
  if(!range)return;
  const [start,len]=range,mark=document.createElement('mark');
  mark.textContent=text.slice(start,start+len);
  line.replaceChildren(text.slice(0,start),mark,text.slice(start+len));
}
function speechLines(text,meaning,lesson=false){
  // Keep the translation outside the span replaced by pronunciation feedback.
  const size=text.length>15?23:text.length>11?27:32;
  return div('speak','',icon('sound',28))+'<span class="speech-lines">'+
    '<span lang="en" class="'+(lesson?'phrase':'speech-text')+'"'+(lesson?' style="font-size:'+size+'px"':'')+'>'+text+'</span>'+
    (meaning?'<span lang="zh-CN" class="translation">'+meaning+'</span>':'')+'</span>';
}
function talk(foodId){
  requestedFood=foodId;
  const pool=Math.random()<.8?state.recent.slice(-9):state.recent;
  // A new child can ask for food before completing their first lesson.
  invite=state.review[0]??(pool.length?pool[Math.floor(Math.random()*pool.length)]:0);
  const [text,meaning]=phraseById(invite);
  show('talk',header()+sh(506,237)+idlePet(348,26,214)+
    button('replay','mid panel bubble row','再听一次 '+text+' '+meaning,
      speechLines(text,meaning),
      'top:118px;font-size:'+(text.length>18?21:text.length>13?23:text.length>10?27:32)+'px')+
    pantry()+
    followButton(text,'',true));
  positionFood();
  demonstrate(text);
  dismissSoon();
}
function dismissSoon(){
  timers.forEach(clearTimeout);timers=[];
  delay(()=>home(0,false),16000);
}
function rating(stars){
  const gold='<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4 30 16 44 19 34 29 36 43 24 36 12 43 14 29 4 19 18 16Z" stroke-linejoin="round" stroke-width="4"/><path d="M14 21 21 20 24 13" fill="none" stroke="#fff9" stroke-width="3" stroke-linecap="round"/></svg>';
  return '<div class="mid rating" role="status" aria-label="'+stars+' 颗星，获得 '+stars+' 份食物">'+
    div('row stars','',times(3,i=>'<span class="'+(i<stars?'gold':'')+'">'+gold+'</span>').join(''))+'</div>';
}
let finishReward;
function clearRating(){
  finishReward?.();
  game.querySelector('.rating')?.remove();
}
function showRating(stars,foodId){
  game.insertAdjacentHTML('beforeend',rating(stars));
  if(!stars||foodId==null)return;
  const score=game.querySelector('.rating');
  const basket=game.querySelector('.food-basket');
  const target=basket||game.querySelector('[data-do="choose:'+foodId+'"]');
  if(!target)return;
  const count=target.querySelector('.count');
  target.classList.remove('earned');
  // giveFood has already saved the entire reward. Animate only the visible count.
  const total=basket?totalFood():state.bag[foodId];
  count.textContent=total;
  if(reduced.matches)return;
  const gold=[...score.querySelectorAll('.gold')];
  // Launch the nearest star first so short flights don't cross one another.
  if(target.getBoundingClientRect().left>score.getBoundingClientRect().left)gold.reverse();
  const pieces=gold.map((star,i)=>{
    star.style.setProperty('--stagger',i*85+'ms');
    score.insertAdjacentHTML('beforeend',img(snack(foodId),'reward-piece'));
    return {star,image:score.lastElementChild,at:470+i*85};
  });
  score.classList.add('collecting');
  count.textContent=total-stars;
  let frame,landed=0;
  const start=performance.now();
  finishReward=()=>{
    cancelAnimationFrame(frame);
    count.textContent=total;
    finishReward=null;
  };
  function fly(now){
    const elapsed=now-start;
    if(elapsed<470){frame=requestAnimationFrame(fly);return}
    // Measure in game coordinates so rotation and a scrolling food row stay aligned.
    const box=score.getBoundingClientRect(),end=target.getBoundingClientRect();
    const scale=game.getBoundingClientRect().width/400;
    const x=(end.left+end.width/2-box.left)/scale,y=(end.top+end.height*.45-box.top)/scale;
    const origins=pieces.map(p=>p.star.getBoundingClientRect());
    pieces.forEach(({image,at},i)=>{
      const time=elapsed-at;
      if(time<0||i<landed)return;
      if(time>=690){
        image.remove();
        count.textContent=total-stars+(++landed);
        target.classList.add('earned');
        count.animate?.([{transform:'scale(1.3)'},{transform:'scale(1)'}],{duration:210});
        return;
      }
      const rect=origins[i];
      const sx=(rect.left+rect.width/2-box.left)/scale,sy=(rect.top+rect.height/2-box.top)/scale;
      const t=Math.max(0,(time-160)/530),arc=4*t*(1-t);
      const center=(sx+x)/2;
      const side=x>box.width/scale/2?1:-1;
      const control=Math.min((innerWidth-box.left)/scale-28,
        Math.max(28-box.left/scale,center+side*Math.min(230,Math.abs(y-sy)*.55)));
      const bend=basket?0:(control-center)/2;
      const lift=basket?(landscape.matches?-8:36):-42;
      const left=sx+(x-sx)*t+bend*arc,top=sy+(y-sy)*t+lift*arc;
      const size=time<160?Math.sin(time/160*Math.PI*.64)*1.12:1-.38*t-.62*Math.pow(t,12);
      image.style.transform='translate('+left+'px,'+top+'px) rotate('+(-15*arc)+'deg) scale('+size+')';
    });
    if(landed===stars)clearRating();
    else frame=requestAnimationFrame(fly);
  }
  frame=requestAnimationFrame(fly);
}
function giveFood(stars,foodId){
  const i=foodId??(state.cursor++%foods.length);
  state.bag[i]+=stars;
  save();
  return i;
}
function microphone(){
  const lesson=game.dataset.page==='learn';
  if(recognition || (lesson ? !game.querySelector('.word-mic') : invite===null))return;
  timers.forEach(clearTimeout);timers=[];
  stopVoice();
  if(!Pronunciation.canRecord()&&!(window.SpeechRecognition||window.webkitSpeechRecognition)){
    if(lesson)return wordActions('retry','请用 Safari 或 Chrome 打开');
    home(0,false);notify('请用 Safari 或 Chrome 打开');return;
  }
  if(!consent){
    const modal=document.querySelector('#permission');
    if(modal)return;
    game.insertAdjacentHTML('beforeend','<div id="permission" role="dialog" aria-modal="true" aria-label="请家长确认">'+
      div('cover','')+mid('panel consent',290,'请家长确认<p>'+(preferLocal()?'跟读只在本机对比示范发音。':'浏览器可能联网识别语音，本机对比示范发音。')+'游戏不保存录音。星级仅供练习。仅本次打开有效。</p>'+
      div('row','',button('later','later','暂不开启','暂不开启')+button('agree','','允许跟读','允许跟读')))+'</div>');
    game.querySelector('[data-do=later]').focus();
    return;
  }
  Pronunciation.prepare();
  if(lesson)return repeatWord();
  const text=phraseById(invite)[0];
  const setFollow=mode=>{game.querySelector('.word-mic').outerHTML=followButton(text,mode,true)};
  clearRating();
  setFollow('listening');
  listen(text,(stars,range)=>{
    if(invite===null)return;
    if(stars>=2&&invite===cardId(cardLesson(invite))&&state.review.includes(invite)){
      state.wordRewards[cardLesson(invite)]=requestedFood??(state.cursor%foods.length);
    }
    const proceed=recordPractice(invite,stars);
    const earned=stars?giveFood(stars,requestedFood):null;
    if(!proceed||!stars){
      highlightPractice(text,range);
      if(stars){
        game.querySelector('.pantry').outerHTML=pantry();
        positionFood(earned);
      }
      showRating(stars,earned);
      if(proceed){
        speak(text,true);
        delay(()=>home(0,false),3000);
        return;
      }
      setFollow('retry');dismissSoon();
      // The feedback and replay bubble share the space above the dinosaur.
      delay(()=>{
        clearRating();
        demonstrate(text,true);
      },1400);
      return;
    }
    home(0,false,earned,stars);
  },msg=>{
    setFollow('retry');
    notify(msg);
    dismissSoon();
  });
}
function tile(id,showName=false){
  const current=id===state.pet,egg=pending(id),locked=!egg&&!state.owned.includes(id);
  const action=locked?'pet-map':(egg?'hatch:':'pet:')+id;
  const name=pets[id].name;
  const label=locked?'Level '+id+' 恐龙蛋，打开关卡地图':egg?'孵化 Level '+id+' 恐龙蛋':
    (current?'当前首页伙伴，':'选择')+name+(showName?'，斗兽场积分 '+Arena.points(id):'');
  const image=locked||egg?img(eggForLevel(id),'collection-egg'):img(dragon(id));
  const badge=current?div('count','',icon('check',20)):egg?div('hatch-star','',icon('star',26)):'';
  const caption=showName&&!locked&&!egg?'<span class="pet-name">'+name+'</span>'+Arena.badge(id):'';
  return button(action,'tile'+(current?' sel':locked?' locked':egg?' pending':''),label,image+caption+badge);
}
function collection(){
  show('pets',button('home','backdrop','返回首页','')+title('我的恐龙',127)+closeBtn()+
    mid('panel list many',222,pets.map((_,id)=>tile(id,true)).join('')));
  const grid=game.querySelector('.many'),selected=grid.querySelector('.sel');
  if(selected){
    const first=grid.firstElementChild;
    const row=selected.offsetHeight+parseFloat(getComputedStyle(grid).rowGap);
    const above=Math.floor((grid.clientHeight-selected.offsetHeight)/2/row);
    grid.scrollTop=Math.max(0,selected.offsetTop-first.offsetTop-above*row);
  }
}
function hatch(id){
  if(!pending(id))return;
  if(game.dataset.page!=='prize')prize(id-1);
  if(!Motion.prepared(id))return preparePartner(id,()=>hatch(id));
  state.owned.push(id);fullness(id);save();
  revealEgg(id,()=>
  show('pair',title('跟谁回家？',97)+closeBtn()+aura(132)+sh(456,256)+
    Motion.markup(id,1,280,61,200)+sparks(-115)+
    mid('panel list',568,tile(state.pet)+tile(id))+at('marker',283,710,'新伙伴','pointer-events:none'),id-1));
}
const levelBadge=(c,top)=>mid('chip',top,'Level '+(c+1));
function prize(c){
  const id=c+1;
  if(!pending(id))return map();
  show('prize',homeBtn()+levelBadge(c,68)+title('新恐龙蛋',134)+startEgg(349,id)+
    button('hatch:'+id,'mid egg-hit','孵化恐龙蛋','','top:333px'),c);
  playHatchLight(game.querySelector('.eggbig'));
}
const maps={
  5:{points:[[86,305],[300,391],[86,477],[300,563],[86,649]],egg:[231,602],
    wide:[[-98,472],[20,532],[140,472],[260,532],[380,472]],path:road+wideRoad},
  6:{points:[[300,284],[86,366],[300,448],[86,530],[300,612],[86,694]],egg:[231,657],
    wide:[[-115,466],[-15,540],[85,466],[185,540],[285,466],[385,540]],path:blueRoad},
  7:{points:[[86,266],[300,342],[86,418],[300,494],[86,570],[300,646],[86,722]],egg:[231,657],
    wide:[[-131,458],[-45,548],[41,458],[127,548],[213,458],[299,548],[385,458]],path:lemonRoad}
};
function map(c=state.chapter){
  if(c<0||c>openChapter())return;
  state.chapter=c;save();
  const {points,wide:nodes,egg:eggPosition,path}=maps[lessonCount(c)];
  const finished=passed(c);
  const resume=state.resume[c];
  const next=resume ? resume.k : points.findIndex((_,k)=>!done(c,k));
  const ready=points.every((_,k)=>done(c,k));
  const turn=(dir,label)=>button('chapter:'+(c+dir),'a round turn '+(dir<0?'prev':'next'),label,icon('back',25));
  let body=homeBtn()+foodBasket()+levelBadge(c,107)+
    (c>0?turn(-1,'上一章'):'')+(c<openChapter()?turn(1,'下一章'):'')+path;
  points.forEach(([x,y],k)=>{
    const ok=done(c,k),active=k===next;
    const enabled=ok||active||k===0||done(c,k-1);
    body+=button('lesson:'+k,'a node '+(active?'active':ok?'done':enabled?'':'fade'),
      '第 '+(k+1)+' 关 '+episodes[lessonIndex(c,k)].title+(ok?' 已学':''),ok&&!active?icon('check',39)+div('num','',k+1):k+1,xy(x,y),!enabled);
    if(active){
      const size=points.length===7&&k===0?80:105;
      body+=Motion.markup(state.pet,0,size,x-Math.ceil(size/2),y-36-Math.round(.924*size));
    }
  });
  const egg=pending(c+1),hatched=finished&&!egg;
  body+=button('exam','a nest-end '+(!ready?'fade':hatched?'':'lit'),
    egg?'孵化新蛋':finished?'再次测验':'章末测验',
    img(eggPlatform,'map-nest')+(hatched
      ?img(dragon(c+1),'nest-pet')+div('doneBadge','',icon('check',21))
      :img(eggForLevel(c+1),'map-egg')),
    xy(...eggPosition),!ready&&!finished);
  show('map',body,c);

  game.querySelectorAll('.node').forEach((node,i)=>{
    const [x,y]=nodes[i];
    node.style.setProperty('--x',x+'px');node.style.setProperty('--y',y+'px');
    if(i===next){
      game.style.setProperty('--active-x',x+'px');
      game.style.setProperty('--active-y',y+'px');
    }
  });
}
const swatches={red:'#f34140',blue:'#2486ee',green:'#35b456',yellow:'#ffda17',pink:'#ff94bb',purple:'#9d57da'};
// Emoji colours vary by device. On colour cards the object itself must carry the answer.
const colourShapes={
  '👟':'<path d="M8 26Q21 36 29 22L43 36Q50 43 65 44Q75 45 75 59H6Z"/><path d="M6 56H75V64H6Z" fill="ivory"/><path d="M30 35L37 30M37 41L44 36" stroke="white"/>',
  '🧥':'<path d="M27 10L13 17L4 51L16 55L22 35L18 71H62L58 35L64 55L76 51L67 17L53 10Z"/><path d="M27 10L40 30L53 10ZM40 30V71M23 50H33M47 50H57" fill="ivory"/>',
  '👜':'<path d="M25 32V22A15 15 0 0 1 55 22V32" fill="none" stroke="currentColor" stroke-width="7"/><path d="M13 26H67L73 66Q40 74 7 66Z"/><path d="M13 26Q40 57 67 26" fill="none"/><rect x="35" y="38" width="10" height="8" rx="2" fill="ivory"/>',
  '⚽':'<circle cx="40" cy="40" r="33"/><path d="M14 60Q58 57 63 16" fill="none" stroke="white" stroke-width="5"/><ellipse cx="27" cy="22" rx="10" ry="5" transform="rotate(-35 27 22)" fill="white" opacity=".6" stroke="none"/>',
  '📘':'<rect x="14" y="7" width="52" height="66" rx="8"/><path d="M23 8V61M65 61H23Q12 64 20 71H65Z" fill="ivory"/><path d="M33 23H56M33 30H49" stroke="ivory"/>',
  '👒':'<ellipse cx="40" cy="53" rx="36" ry="13"/><path d="M17 49Q18 14 40 14T63 49Q40 60 17 49Z"/><path d="M18 39Q40 49 62 39" stroke="white" stroke-width="5" fill="none"/>',
  '👢':'<path d="M13 7H51L45 47Q71 47 71 64V71H10L14 47Z"/><path d="M11 8H53V19H11ZM10 64H71V71H10Z"/><path d="M21 26L19 45" stroke="white" opacity=".6"/>',
  '🏠':'<path d="M12 34L40 9L68 34V71H12Z"/><path d="M4 34L40 4L76 34L71 40L40 15L9 40Z"/><path d="M32 71V47H48V71" fill="ivory"/>',
  '🪑':'<path d="M15 13Q15 6 23 6H53Q61 6 61 13V42H15Z"/><path d="M17 49V73H24V49M55 49V73H62V49"/><rect x="10" y="39" width="59" height="14" rx="5"/>',
  '🚗':'<path d="M5 54V41L16 36L28 18H51L65 36Q76 37 76 54Z"/><path d="M24 35L31 23H48L58 35Z" fill="#e6f9ff"/><circle cx="21" cy="55" r="9" fill="#485662"/><circle cx="61" cy="55" r="9" fill="#485662"/>',
  '🚌':'<rect x="4" y="14" width="72" height="43" rx="8"/><path d="M10 21H70V37H10ZM25 21V37M40 21V37M55 21V37" fill="#e6f9ff"/><circle cx="20" cy="58" r="8" fill="#485662"/><circle cx="61" cy="58" r="8" fill="#485662"/>',
  '⛵':'<path d="M39 5V47H9ZM45 15V47H70ZM5 52H75L63 69H18Z"/>',
  '🦀':'<path d="M19 43L7 36L3 48M19 49L7 53L5 65M26 59L16 63L17 72M61 43L73 36L77 48M61 49L73 53L75 65M54 59L64 63L63 72" stroke="currentColor" stroke-width="5" fill="none"/><path d="M22 39Q-2 30 9 9L16 21L26 12Q34 28 22 39ZM58 39Q82 30 71 9L64 21L54 12Q46 28 58 39Z"/><ellipse cx="40" cy="45" rx="25" ry="18"/><path d="M32 39V42M48 39V42M34 50Q40 56 46 50" fill="none"/>',
  '☀️':'<path d="M40 2L49 15L66 12L65 30L78 40L65 49L68 67L50 65L40 78L31 65L13 67L15 50L2 40L15 30L12 13L30 15Z"/><circle cx="40" cy="40" r="22" stroke="white"/>',
  '🌱':'<path d="M6 68Q17 58 6 22Q26 35 29 53Q29 21 48 5Q40 26 47 53Q51 34 74 24Q60 51 69 68Z"/>'
};
function picture([text,meaning,sign,detail],small=false){
  const label=div('meaning','',meaning);
  if(detail){
    const count=Number(detail);
    if(count){
      const cols=Math.min(5,Math.ceil(count/2)+(count===2?1:0));
      const size=count>6?24:count>4?31:count>2?36:44;
      const icons=times(count,()=>'<span>'+sign+'</span>').join('');
      return div('count-pics','--cols:'+cols+';--item:'+size+'px',icons)+(small?'':label);
    }
    const chip=div('color-pic','color:'+swatches[detail],
      '<svg aria-hidden="true" width="80" height="80" viewBox="0 0 80 80" fill="currentColor" stroke="#30251977" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">'+colourShapes[sign]+'</svg>');
    return chip+(small?'':label);
  }
  if(/^(?:[1-9]|10)$/.test(sign)){
    const count=Number(sign),size=count>6?(small?27:29):small?(count>3?41:46):(count>3?47:69);
    return div('apples','--cols:'+(count>6?Math.ceil(count/2):Math.min(count,3))+';--apple:'+size+'px',img(snack(0)).repeat(count))+(small?'':label);
  }
  const color=swatches[text];
  if(color)return div('swatch','background-color:'+color)+label;
  return div('symbol','',sign)+label;
}
function wordBar(text,meaning=''){
  return button('again','mid panel row word','再听一遍 '+text+' '+meaning,speechLines(text,meaning,true),'top:126px');
}
let study=null, sample=null;
function enterLesson(k){
  const c=state.chapter,index=lessonIndex(c,k);
  const resume=state.resume[c];
  if(resume?.k===k && resume.mode==='learn' && resume.episode===index)return learn(k,resume.step);
  const step=resume?.k===k?resume.step:done(c,k)?0:state.steps[index]%cardCount(index);
  movie(k,step);
}
function backToVideo(){
  // A correct answer is saved before the reward finishes flying.
  movie(study.k,state.resume[study.c]?.step??0);
}
// Keep a single player mounted when switching between framed and fullscreen views.
let movieSession=null,film=null;
function leaveMovie(){
  MovieView.close();
  film=null;
  if(!movieSession)return;
  movieSession.dispose();
  movieSession=null;
}
function movie(k,step,playing=false){
  const c=state.chapter,index=lessonIndex(c,k);
  if(blendLesson(lessons[index]))prepareTrack(phonicsPack);
  if(c>=20)prepareLemon();
  else if(c>=10)prepareBlue();
  const episode=episodes[index];
  study={c,k,step,id:cardId(index,step)};
  if(!done(c,k)||state.resume[c]?.k===k){
    state.resume[c]={k,step,mode:'movie'};
    save();
  }
  showFilm(episode,playing,c);
}
// Both viewing modes share the same player. Only a lesson sets study and resume.
function showFilm(episode,playing,bg,library=null){
  const back=button(library?'film-back':'map','round movie-nav movie-back',library?'返回选集':'返回地图',icon('back',25));
  const skip=library&&!library.next?'':button('skip-video','round movie-nav movie-skip',library?'下一集':'跳过视频，进入学习',icon('back',25),'',true);
  const expand=button('fullscreen','movie-expand','全屏播放',Fullscreen.symbol(false));
  const english=!!(library?.english&&episode.english);
  const label=english?'换中文':'换英文';
  const language=episode.english?button('movie-language','movie-nav movie-language',label,label):'';
  const poster=button('watch','movie-poster','播放动画 '+episode.title,
    div('cover-label','',episode.title)+div('poster-play','',icon('play',44))+
    div('duration','',episodeTiming(episode).label));
  const usePlayer=playing||nativeMovieStart;
  const ratio=episode.aspect==='5:4'?' movie-classic movie-five-four':episode.aspect==='4:3'?' movie-classic':'';
  const box=div('movie-frame'+ratio,'',
    (usePlayer?div('movie-screen',''):poster)+expand);
  show('movie',div(library?'movie-stage cinema-stage':'movie-stage','',div('movie-layer','',back+language+skip+box)),bg);
  film={episode,library,english};
  if(!usePlayer){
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
  playMovie(library?.resumeAt);
}
function switchMovieLanguage(el){
  if(!film?.episode.english)return;
  // A preview-only player cannot tell us when it stopped. Keep the full English
  // episode available in the same frame without changing the child's lesson.
  film.english=!film.english;
  el.textContent=film.english?'换中文':'换英文';
  el.setAttribute('aria-label',el.textContent);
  movieSession?.dispose();
  movieSession=null;
  game.querySelector('.movie-screen,.movie-poster').outerHTML=div('movie-screen','');
  playMovie();
  MovieView.reveal();
}
function playMovie(resumeAt){
  const {episode,english,library}=film;
  const selected=english?episode.english:episode;
  const poster=game.querySelector('.movie-poster');
  if(poster)poster.outerHTML=div('movie-screen','');
  const screen=game.querySelector('.movie-screen');
  const skip=game.querySelector('.movie-skip');
  if(skip)skip.disabled=true;
  const enableSkip=()=>{
    if(!skip||!screen.isConnected||movieSession?.screen!==screen)return;
    skip.disabled=false;
    if(!library)MovieView.reveal();
  };
  if(library){
    const source=resumeAt?{...selected,resumeAt}:selected;
    movieSession=startCinemaPlayer(screen,source,time=>library.bookmark(time,english),enableSkip);
    return;
  }
  const finish=()=>{
    if(!screen.isConnected||movieSession?.screen!==screen)return;
    learn(study.k,study.step);
  };
  movieSession=startEpisode(screen,selected,finish,enableSkip);
}
function wordActions(mode='',message='',stars,foodId){
  const area=game.querySelector('.lesson-actions');
  if(!area)return;
  clearRating();
  if(stars!==undefined)showRating(stars,foodId);
  const action=mode==='complete'?'':followButton(sample,mode);
  area.innerHTML=(message?div('word-hint','',message):'')+action;
}
function celebrate(){
  Motion.set(1);
}
function repeatWord(){
  const index=lessonIndex(study.c,study.k);
  Motion.set(fullness()>1?0:4);
  wordActions('listening');
  listen(sample,(stars,range)=>{
    const proceed=recordPractice(study.id,stars);
    const foodId=giveFood(stars);
    highlightPractice(sample,range);
    if(!proceed){
      wordActions('retry','',stars,foodId);
      demonstrate(sample,true);
      return;
    }
    if(study.step===0&&stars>=2)state.wordRewards[index]=foodId;
    const {k,step}=study;
    finishCard(state,study);
    save();
    stopVoice();
    if(stars===3)celebrate();
    wordActions('complete','',stars,foodId);
    const advance=()=>step+1<cardCount(index)?learn(k,step+1):map();
    delay(()=>{
      if(game.classList.contains('basket-open'))afterBasket=advance;
      else advance();
    },1600);
  },msg=>wordActions('retry',msg));
}
function cancelWordMic(){
  if(!game.querySelector('.word-mic.listening'))return;
  stopMic();
  wordActions();
}
const blendLesson=lesson=>lesson.phonics||lesson.pattern||lesson.detailStep;
function learn(k,step){
  const c=state.chapter,id=cardId(lessonIndex(c,k),step);
  if(c>=20)prepareLemon();
  else if(c>=10)prepareBlue();
  study={c,k,step,id};
  state.resume[c]={k,step,mode:'learn',episode:lessonIndex(c,k)};save();
  const entry=phraseById(id);
  sample=entry[0];
  show('learn',circle('back-video','返回本关视频','back')+progress(step,cardCount(lessonIndex(c,k)))+foodBasket()+wordBar(sample)+sh(492,224)+
    idlePet(279,58,243)+
    button('meaning','mid panel row context','听中文 '+entry[1],picture(entry),'top:542px')+
    '<div class="mid row lesson-actions" aria-live="polite"></div>',c);
  const lesson=lessons[lessonIndex(c,k)];
  if(step<3&&blendLesson(lesson))showFamily(lesson,sample);
  wordActions();
  if(step===0&&lessons[lessonIndex(c,k)].words.some(([s])=>s.includes(' ')))prepareWords();
  demonstrate(sample);
}
function finishCard(data,{id,c,k,step}){
  const i=cardLesson(id);
  const more=step+1<cardCount(i);
  data.steps[i]=Math.max(data.steps[i],step+1);
  data.recent=data.recent.filter(r=>r!==id);
  data.recent.push(id);
  if(more)data.resume[c]={k,step:step+1,mode:'learn',episode:i};
  else delete data.resume[c];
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
  if(!passed(c)&&maps[lessonCount(c)].points.some((_,k)=>!done(c,k)))return;
  const replay=passed(c), correct=replay?[]:state.tests[c];
  quiz={c,replay,correct,queue:times(questionCount(c),i=>i).filter(i=>!correct.includes(i))};
  ask();
}
function ask(){
  const {c,queue,correct}=quiz, n=queue[0],size=lessonCount(c);
  if(c>=20)return askLemon(lemonTests[c-20][n]);
  // First check each lesson, then listen for details in four short phrases.
  const extra=n>=size;
  const index=lessonIndex(c,extra?[0,1,c===13?5:3,4][n-size]:n);
  const lesson=lessons[index];
  const target=extra||lesson.checkDetail?lesson.words[(lesson.detailStep||1)-1]:lesson.focus;
  quiz.meaning=target[1];
  sample=target[0];
  const count=questionCount(c),group=lessons.slice(lessonIndex(c,0),lessonIndex(c,size));
  const sound=extra?undefined:lesson.phonics;
  const number=Number(target[2]);
  const detail=target[3];
  const other=detail?randomOrder((Number(detail)?times(10,i=>String(i+1)):Object.keys(swatches))
    .filter(d=>d!==detail)).slice(0,2).map(d=>['',d,target[2],d]):
    number?randomOrder(times(c>=11?10:6,i=>i+1).filter(v=>v!==number&&Math.abs(v-number)<=2))
    .slice(0,2).map(v=>['',String(v),String(v)]):
    randomOrder(group.filter(l=>l!==lesson).map(l=>l.focus)).slice(0,2);
  // Early phonics: hear the word and find the initial letter. Later: complete
  // its missing vowel. Do not show the spelling until the child has answered.
  const blend=sound?.includes('-');
  const answer=sound?(blend?sample[1]:sound):target;
  // In cup and kite, c and k sound the same. Don't make them competing choices.
  const distractors=sound?randomOrder((blend?[...'aeiou']:group.map(l=>l.phonics))
    .filter(v=>v!==answer&&!('ck'.includes(answer)&&'ck'.includes(v)))).slice(0,2):other;
  const choices=randomOrder([answer,...distractors]);
  quiz.answer=choices.indexOf(answer);
  const cards=choices.map((entry,i)=>button('pick:'+i,'a glass row question',sound?entry:entry[1],
    sound?div('sound-option','',entry):picture(entry,true),
    xy(...[[29,436],[209,436],[119,609]][i]))).join('');
  const prompt=sound?button('again','mid panel row word','再听一遍',
    div('speak','',icon('sound',28))+div('sound-cue','',blend?sample[0]+' _ '+sample[2]:'_ '+sample.slice(1)),
    'top:126px'):wordBar(sample);
  show('quiz',backBtn()+progress(correct.length,count)+prompt+idlePet(166,117,249)+cards,c);
  speak(sample);
}
// Position words need the same objects in different places.
function sceneSymbol(symbol){
  const [object,position]=symbol.split(':');
  if(!position)return div('symbol','',symbol);
  if(object==='scoops'){
    return div('sundae','',times(Number(position),()=>'<i></i>').join(''));
  }
  const subject=object==='log'?'🐶':'🦷';
  return div('symbol position-pic '+position,'',div('subject','',subject)+div(object,'',''));
}
function askLemon(question){
  const {c,correct}=quiz;
  const id=cardId(lessonIndex(c,question.lesson),question.step);
  [sample,quiz.meaning]=phraseById(id);
  const order=randomOrder([0,1,2]);
  quiz.answer=order.indexOf(question.answer);
  const cards=order.map((index,i)=>{
    const [label,symbol]=question.choices[index];
    const content=question.gap?div('sound-option','',label):
      sceneSymbol(symbol)+div('meaning','',label);
    return button('pick:'+i,'a glass row question lemon-choice'+(question.step?' detail-choice':''),label,content,
      xy(...[[29,436],[209,436],[119,609]][i]));
  }).join('');
  const prompt=question.gap?button('again','mid panel row word','再听一遍',
    div('speak','',icon('sound',28))+div('sound-cue','',question.gap),'top:126px'):wordBar(sample);
  show('quiz',backBtn()+progress(correct.length,questionCount(c))+prompt+idlePet(166,117,249)+cards,c);
  speak(sample);
}
function answer(i){
  if(busy)return;
  busy=true;
  const {c,queue,answer,correct,replay}=quiz;
  const cards=game.querySelectorAll('.question');
  cards.forEach(card=>card.disabled=true);
  const n=queue.shift();
  // Reveal the translation only after the child has chosen an answer.
  game.querySelector('.word').outerHTML=wordBar(sample,quiz.meaning);
  if(i!==answer){
    cards[i].classList.add('retry');
    cards[answer].classList.add('correct');
    queue.push(n);
    speak(sample,true);
    delay(ask,2500);
    return;
  }
  cards[i].classList.add('correct');
  stopVoice();
  celebrate();
  correct.push(n);
  if(!replay){
    if(!queue.length){
      delete state.resume[c];
      state.chapter=Math.min(c+1,chapters.length-1);
    }
    save();
  }
  delay(()=>queue.length?ask():replay?map(c):prize(c),state.pet>=11?Motion.duration[1]:650);
}

game.addEventListener('click',event=>{
  if(game.matches('.hatching,.is-feeding'))return;
  if(game.classList.contains('basket-open')&&!event.target.closest('.basket-panel,.food-basket')){
    toggleBasket();
    return;
  }
  const el=event.target.closest('button[data-do]');
  if(!el || el.disabled || !game.contains(el))return;
  const [act,raw]=el.dataset.do.split(':'),i=Number(raw);
  if(game.querySelector('#permission')&&!['later','agree'].includes(act))return;
  switch(act){
    case 'first':hatchFirst();break;
    case 'home':home();break;
    case 'arena':Arena.open();break;
    case 'duel':Arena.action(raw);break;
    case 'cinema':Cinema.open();break;
    case 'series':Cinema.list(i);break;
    case 'film-season':Cinema.season(i);break;
    case 'episode':Cinema.play(i);break;
    case 'continue-film':Cinema.resume();break;
    case 'film-back':film?.library?.back();break;
    case 'pets':collection();break;
    case 'settings':SaveFiles.open();break;
    case 'basket':toggleBasket();break;
    case 'site-screen':togglePageScreen();break;
    case 'pet':if(state.owned.includes(i)){
      const choose=()=>{state.pet=i;save();home()};
      if(Motion.prepared(i))choose();
      else preparePartner(i,choose);
    }break;
    case 'pet-map':map(openChapter());break;
    case 'hatch':hatch(i);break;
    case 'pat':pat();break;
    case 'earn-food':talk((totalFood()===0?HomeChat.wanted():undefined)??Math.floor(Math.random()*foods.length));break;
    case 'choose':if(state.bag[i])feed(i,el);else talk(i);break;
    case 'replay-chat':HomeChat.replay();break;
    case 'mic':microphone();break;
    case 'later':
      if(game.dataset.page==='learn'){
        game.querySelector('#permission').remove();
        wordActions();
      }else home(0,false);
      break;
    case 'agree':consent=true;game.querySelector('#permission').remove();microphone();break;
    case 'replay':
      if(invite!==null && !recognition){demonstrate(phraseById(invite)[0]);dismissSoon()}
      break;
    case 'back-video':backToVideo();break;
    case 'map':case 'open-map':map();break;
    case 'chapter':map(i);break;
    case 'lesson':enterLesson(i);break;
    case 'fullscreen':MovieView.toggle(el);break;
    case 'movie-language':switchMovieLanguage(el);break;
    case 'watch':playMovie();break;
    case 'skip-video':
      if(!movieSession?.canSkip)break;
      if(film.library)film.library.next?.();
      else learn(study.k,study.step);
      break;
    case 'again':
      cancelWordMic();
      if(game.dataset.page==='learn')demonstrate(sample,true);
      else speak(sample,true);
      break;
    case 'meaning':cancelWordMic();speak(phraseById(study.id)[1],false,'zh-CN');break;
    case 'exam':exam();break;
    case 'pick':answer(i);break;
  }
});
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||document.querySelector('dialog[open]')||frame.hasAttribute('inert')||game.matches('.hatching,.is-feeding'))return;
  if(MovieView.close()||pageIsFull())return;
  if(game.classList.contains('basket-open'))return toggleBasket();
  const page=game.dataset.page;
  if(page==='movie'&&film?.library)film.library.back();
  else if(page==='arena')Arena.back();
  else if(page==='cinema')Cinema.back();
  else if(page==='learn')backToVideo();
  else if(page==='quiz'||page==='movie')map();
  else if(page!=='starter')home(0,false);
});
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)updateHunger();
  if(document.hidden){
    cancelWordMic();stopMic();stopVoice();
    if(game.dataset.page==='talk')home(0,false);
  }
});
window.addEventListener('pagehide',()=>{cancelWordMic();stopMic();stopVoice()});
// Leave the loading screen in charge of retrying a missing dialogue script.
if(typeof HomeChat!=='undefined'){
  if(state.first)starter();else home();
}
