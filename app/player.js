'use strict';

// Mobile Bilibili can wait for a tap inside its own document even with autoplay=1.
// Let the player receive that first tap directly, including on desktop-mode iPads.
const nativeMovieStart=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
  (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);

const Fullscreen=(()=>{
  const active=()=>document.fullscreenElement||document.webkitFullscreenElement;
  async function enter(node){
    if(node.requestFullscreen)return node.requestFullscreen({navigationUI:'hide'});
    if(node.webkitRequestFullscreen)return node.webkitRequestFullscreen();
    throw new Error('Fullscreen unavailable');
  }
  async function exit(){
    if(document.exitFullscreen)return document.exitFullscreen();
    if(document.webkitExitFullscreen)return document.webkitExitFullscreen();
    throw new Error('Fullscreen exit unavailable');
  }
  const symbol=expanded=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+
    (expanded?'M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5':'M8 3H3v5m18 0V3h-5M3 16v5h5m8 0h5v-5')+'"/></svg>';
  return {active,enter,exit,symbol};
})();

// Keep the Bilibili frame mounted while changing the size of its stage.
const MovieView=(()=>{
  let stage=null,hideTimer;
  function updateButton(button,on){
    button.innerHTML=Fullscreen.symbol(on);
    button.setAttribute('aria-label',on?'退出全屏':'全屏播放');
    button.setAttribute('aria-pressed',String(on));
  }
  function reveal(){
    if(!stage)return;
    if(stage.classList.contains('cinema-stage')){
      stage.dispatchEvent(new Event('cinema-wake'));
      return;
    }
    stage.classList.remove('movie-quiet');
    clearTimeout(hideTimer);
    if(stage.querySelector('.movie-screen:not(.movie-start):not(.movie-loading):not(.movie-finished)')){
      hideTimer=setTimeout(()=>stage?.classList.add('movie-quiet'),2800);
    }
  }
  function exitNative(node){
    if(Fullscreen.active()===node)Fullscreen.exit().catch(()=>{});
  }
  function close(){
    if(!stage)return false;
    const node=stage;
    stage=null;
    clearTimeout(hideTimer);
    for(const type of ['pointermove','pointerdown','focusin'])node.removeEventListener(type,reveal);
    node.classList.remove('movie-full','movie-quiet','movie-mobile');
    updateButton(node.querySelector('.movie-expand'),false);
    if(node.classList.contains('cinema-stage'))node.dispatchEvent(new Event('cinema-wake'));
    exitNative(node);
    return true;
  }
  function toggle(button){
    if(close())return;
    const node=button.closest('.movie-stage');
    stage=node;
    node.classList.add('movie-full');
    node.classList.toggle('movie-mobile',nativeMovieStart);
    updateButton(button,true);
    if(!node.classList.contains('cinema-stage')){
      for(const type of ['pointermove','pointerdown','focusin'])node.addEventListener(type,reveal);
    }
    reveal();
    // Reuse page fullscreen so closing the video never exits the game view.
    if(Fullscreen.active())return;
    Fullscreen.enter(node).then(()=>{if(stage!==node)exitNative(node)}).catch(()=>{});
  }
  function changed(){
    if(stage&&Fullscreen.active()!==stage)close();
  }
  document.addEventListener('fullscreenchange',changed);
  document.addEventListener('webkitfullscreenchange',changed);
  return {toggle,close,reveal};
})();

const minimumWatchMs=120_000;

// The story's start is relative to its own segment in a multi-story upload.
function episodeTiming(episode){
  const [minutes,seconds]=episode.time.split(':').map(Number);
  const total=minutes*60+seconds;
  const opening=episode.title.startsWith('WordWorld ·')?80:episode.title.startsWith('Yakka Dee ·')?38:0;
  const intro=total>opening?opening:0;
  const start=episode.resumeAt>=intro&&episode.resumeAt<total-2?episode.resumeAt:intro;
  const length=total-start;
  return {intro,start,duration:length*1000,label:Math.floor(length/60)+':'+String(length%60).padStart(2,'0')};
}

// Count foreground playback time only. A start offset or seek never adds credit.
function watchGate(duration,onReady){
  const threshold=Math.min(duration,minimumWatchMs);
  let watched=0;
  return {
    get ready(){return watched>=threshold},
    advance(ms){
      const wasReady=watched>=threshold;
      watched+=ms;
      if(!wasReady&&watched>=threshold)onReady?.();
      return watched>=duration;
    }
  };
}

function episodePlayerURL(episode,mobile=nativeMovieStart,start=episodeTiming(episode).start){
  // Bilibili's licensed series use the season and episode IDs, not the upload player.
  const source=episode.episodeId?
    'seasonId='+episode.seasonId+'&episodeId='+episode.episodeId:
    'bvid='+episode.bvid+'&p='+episode.page+(episode.cid?'&cid='+episode.cid:'');
  // Cinema bookmarks and the lesson clock are relative to the chosen story.
  const position=(episode.offset||0)+start;
  return 'https://player.bilibili.com/player.html?'+source+(position?'&t='+position:'')+
    '&high_quality=1&danmaku=0&muted=0'+(mobile?'&autoplay=0&poster=1':'&autoplay=1');
}

function episodeFrame(episode,start){
  const player=document.createElement('iframe');
  if(episode.aspect==='4:3'||episode.aspect==='5:4')player.className='classic';
  player.title=episode.title;
  player.referrerPolicy='strict-origin-when-cross-origin';
  player.src=episodePlayerURL(episode,nativeMovieStart,start);
  return player;
}

// Cinema controls sleep in both the framed and full-screen layouts. The
// first tap belongs to the island, so it doesn't also pause or open a link.
function cinemaVisibility(screen,canHide){
  const node=screen.closest('.movie-stage');
  const events=new AbortController();
  const wake=document.createElement('button');
  wake.className='cinema-wake';
  wake.setAttribute('aria-label','显示播放控制');
  screen.append(wake);
  let timer;
  function reveal(){
    clearTimeout(timer);
    node.classList.remove('movie-quiet');
    if(canHide())timer=setTimeout(()=>{
      if(canHide()&&!node.querySelector('button:focus-visible,input:focus-visible')){
        node.classList.add('movie-quiet');
      }
    },2600);
  }
  for(const type of ['cinema-wake','click','focusin','focusout','input']){
    node.addEventListener(type,reveal,{signal:events.signal});
  }
  node.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse'&&(e.movementX||e.movementY))reveal();
  },{signal:events.signal});
  return {reveal,dispose(){
    events.abort();
    clearTimeout(timer);
    node.classList.remove('movie-quiet');
    wake.remove();
  }};
}

// The external player accepts a starting second but reports no clock.
// Cinema progress never marks a lesson complete.
function startCinemaPlayer(screen,episode,bookmark,onSkipReady){
  const timing=episodeTiming(episode);
  const total=timing.start+timing.duration/1000;
  let position=timing.start,mode='loading',player,lastTick,lockTimer;
  let dragging=false,disposed=false;
  screen.classList.add('cinema-player');
  screen.innerHTML='<div class="cinema-hint" role="status"></div>'+
    '<div class="cinema-bar">'+
    '<button type="button" class="cinema-toggle"></button>'+
    '<input type="range" min="0" step="1" aria-label="播放进度（估算）">'+
    '<span class="cinema-time"></span></div>';
  const hint=screen.querySelector('.cinema-hint'),toggle=screen.querySelector('.cinema-toggle');
  const seek=screen.querySelector('input'),time=screen.querySelector('.cinema-time');
  const visibility=cinemaVisibility(screen,()=>mode==='playing'&&!dragging&&position<total);
  const gate=watchGate(timing.duration,()=>{
    onSkipReady?.();
    visibility.reveal();
  });
  const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
  seek.max=total;
  function draw(seconds){
    const value=Math.floor(seconds);
    seek.value=value;
    seek.style.setProperty('--fill',100*value/total+'%');
    time.textContent='约 '+clock(value)+' / '+clock(total);
    seek.setAttribute('aria-valuetext',time.textContent);
  }
  function status(next){
    mode=next;
    const paused=mode==='paused',waiting=mode==='waiting',loading=mode==='loading';
    screen.classList.toggle('movie-loading',loading);
    screen.classList.toggle('movie-start',waiting);
    hint.textContent=paused?'已暂停':waiting?'轻点画面中央播放':'';
    toggle.disabled=waiting||loading;
    toggle.setAttribute('aria-label',paused?'继续播放':waiting?'轻点画面中央播放':loading?'正在加载':'暂停');
    toggle.innerHTML=paused||waiting?icon('play',22):
      '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="3" width="6" height="18" rx="2"/><rect x="14" y="3" width="6" height="18" rx="2"/></svg>';
    lastTick=performance.now();
    draw(position);
    visibility.reveal();
  }
  function detach(){
    clearTimeout(lockTimer);
    lockTimer=null;
    if(!player)return;
    player.onload=null;
    player.remove();
    player=null;
  }
  function load(){
    detach();
    position=Math.min(total-1,Math.floor(position));
    status('loading');
    const frame=episodeFrame(episode,position);
    player=frame;
    frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');
    frame.allow="autoplay; fullscreen 'none'; picture-in-picture 'none'";
    frame.tabIndex=-1;
    frame.inert=!nativeMovieStart;
    frame.onload=()=>{
      if(disposed||frame!==player)return;
      frame.onload=null;
      status(nativeMovieStart?'waiting':'playing');
    };
    screen.prepend(frame);
  }
  function tick(){
    if(disposed)return;
    const now=performance.now(),delta=now-lastTick;
    lastTick=now;
    if(mode==='waiting'&&document.activeElement===player&&!document.hidden&&!lockTimer){
      // Let the native mobile play gesture finish before locking the frame.
      lockTimer=setTimeout(()=>{
        player.inert=true;
        player.blur();
        status('playing');
        lockTimer=null;
      },400);
    }
    if(mode!=='playing'||document.hidden||!navigator.onLine||delta<=0||delta>=1500||position>=total)return;
    const before=Math.floor(position);
    position=Math.min(total,position+delta/1000);
    gate.advance(delta);
    if(!dragging&&Math.floor(position)!==before)draw(position);
    if(position>=total)visibility.reveal();
  }
  function save(){
    bookmark(Math.floor(position));
  }
  toggle.onclick=()=>{
    if(mode==='paused'){
      if(position>=total)position=timing.intro;
      load();
    }else if(mode==='playing'){
      tick();
      detach();
      status('paused');
      save();
    }
  };
  // A press on the thumb can end without a change event.
  seek.onpointerdown=()=>{
    dragging=true;
    visibility.reveal();
  };
  seek.onpointerup=()=>{
    dragging=false;
    visibility.reveal();
  };
  seek.oninput=()=>{
    dragging=true;
    draw(seek.valueAsNumber);
  };
  seek.onchange=()=>{
    dragging=false;
    position=Math.min(total-1,seek.valueAsNumber);
    if(mode!=='paused')load();
    else draw(position);
    save();
  };
  seek.onpointercancel=()=>{
    dragging=false;
    draw(position);
    visibility.reveal();
  };
  function visibilityChanged(){
    lastTick=performance.now();
    if(document.hidden)save();
  }
  document.addEventListener('visibilitychange',visibilityChanged);
  window.addEventListener('pagehide',save);
  load();
  save();
  const timer=setInterval(tick,150);
  return {screen,get canSkip(){return gate.ready&&!disposed},dispose(){
    disposed=true;
    clearInterval(timer);
    document.removeEventListener('visibilitychange',visibilityChanged);
    window.removeEventListener('pagehide',save);
    save();
    detach();
    visibility.dispose();
  }};
}

// Only lessons count foreground time after launch or the mobile player's first tap.
function startEpisode(screen,episode,finish,onSkipReady){
  const player=episodeFrame(episode);
  // All lessons use the same controls. Seeking is reserved for the cinema.
  player.tabIndex=-1;
  player.inert=!nativeMovieStart;
  if(nativeMovieStart)screen.classList.add('movie-loading');
  screen.oncontextmenu=event=>event.preventDefault();
  player.allow="autoplay; fullscreen 'none'; picture-in-picture 'none'";
  const {duration}=episodeTiming(episode);
  const gate=watchGate(duration,()=>{
    if(duration<=minimumWatchMs){
      // Short lessons wait for the child's tap, including in fullscreen.
      clearInterval(interval);
      screen.classList.add('movie-finished');
    }
    onSkipReady?.();
  });
  let started=false,previous=null,interval=null,disposed=false,lockTimer=null;
  function resetClock(){
    previous=started && !document.hidden && navigator.onLine ? performance.now() : null;
  }
  function tick(){
    if(disposed||!screen.isConnected)return;
    if(!started){
      // Cross-origin taps do not bubble. Only the exposed play area can focus this frame.
      if(document.hidden||document.activeElement!==player)return;
      begin();
      return;
    }
    const before=previous;
    resetClock();
    if(before===null||previous===null)return;
    // Ignore gaps caused by system sleep, background throttling or a suspended page.
    const delta=previous-before;
    if(delta<=0||delta>=1500)return;
    const ended=gate.advance(delta);
    if(ended&&duration>minimumWatchMs){
      dispose();
      finish();
    }
  }
  function begin(){
    started=true;
    resetClock();
    if(nativeMovieStart){
      // Allow the tap/click sequence to finish before disabling embedded controls.
      lockTimer=setTimeout(()=>{
        screen.classList.remove('movie-start');
        player.inert=true;
        if(document.activeElement===player){
          player.blur();
          // WebKit may leave the next key event in the now inert frame.
          if(document.activeElement===player)screen.closest('.movie-stage')?.querySelector('.movie-back')?.focus({preventScroll:true});
        }
        MovieView.reveal();
      },400);
    }
  }
  function ready(){
    if(disposed||interval!==null)return;
    if(nativeMovieStart){
      screen.classList.remove('movie-loading');
      screen.classList.add('movie-start');
    }else{begin();MovieView.reveal()}
    interval=setInterval(tick,250);
  }
  function dispose(){
    if(disposed)return;
    disposed=true;
    clearInterval(interval);
    clearTimeout(lockTimer);
    screen.oncontextmenu=null;
    player.removeEventListener('load',ready);
    document.removeEventListener('visibilitychange',resetClock);
    window.removeEventListener('offline',resetClock);
    window.removeEventListener('online',resetClock);
    window.removeEventListener('pageshow',resetClock);
  }
  document.addEventListener('visibilitychange',resetClock);
  window.addEventListener('offline',resetClock);
  window.addEventListener('online',resetClock);
  window.addEventListener('pageshow',resetClock);
  player.addEventListener('load',ready,{once:true});
  screen.append(player);
  return {screen,dispose,get canSkip(){return gate.ready&&!disposed}};
}
