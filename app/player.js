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
    stage.classList.remove('movie-quiet');
    clearTimeout(hideTimer);
    // Pointer events inside an interactive iframe cannot wake hidden exit controls.
    if(stage.querySelector('.movie-screen:not(.movie-start):not(.movie-loading):not(.cinema-player)')){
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
    for(const type of ['pointermove','pointerdown','focusin'])node.addEventListener(type,reveal);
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

// Use the selected audio version's own runtime for the cover and both timers.
function episodeTiming(episode){
  const [minutes,seconds]=episode.time.split(':').map(Number);
  const total=minutes*60+seconds;
  const intro=episode.title.startsWith('Yakka Dee ·')&&total>38?38:0;
  const start=episode.resumeAt>=intro&&episode.resumeAt<total-2?episode.resumeAt:intro;
  const length=total-start;
  return {start,duration:length*1000,label:Math.floor(length/60)+':'+String(length%60).padStart(2,'0')};
}

function episodePlayerURL(episode,mobile=nativeMovieStart){
  // Bilibili's licensed series use the season and episode IDs, not the upload player.
  const source=episode.episodeId?
    'seasonId='+episode.seasonId+'&episodeId='+episode.episodeId:
    'bvid='+episode.bvid+'&p='+episode.page+(episode.cid?'&cid='+episode.cid:'');
  const {start}=episodeTiming(episode);
  return 'https://player.bilibili.com/player.html?'+source+(start?'&t='+start:'')+
    '&high_quality=1&danmaku=0&muted=0'+(mobile?'&autoplay=0&poster=1':'&autoplay=1');
}

function episodeFrame(episode){
  const player=document.createElement('iframe');
  player.title=episode.title;
  player.referrerPolicy='strict-origin-when-cross-origin';
  player.src=episodePlayerURL(episode);
  return player;
}

// The embedded player owns pause, seeking and playback speed. Wall time
// cannot tell us when this episode finishes or where a seek landed.
function startCinemaPlayer(screen,episode){
  const player=episodeFrame(episode);
  screen.classList.add('cinema-player');
  // Keep links and app-opening prompts from navigating the game away.
  player.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');
  player.allow='autoplay; fullscreen; picture-in-picture';
  player.allowFullscreen=true;
  screen.append(player);
  MovieView.reveal();
  return {screen,dispose(){player.remove()},canSkip:true};
}

// Only lessons count foreground time after launch or the mobile player's first tap.
function startEpisode(screen,episode,finish,onSkipReady){
  const player=episodeFrame(episode);
  // Word Families needs the embedded speed menu. Keep the lesson timer and
  // navigation separate from the free-viewing player.
  const interactive=episode.title.startsWith('Word Families ·');
  if(interactive){
    screen.classList.add('cinema-player');
    player.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');
  }else{
    player.tabIndex=-1;
    player.inert=!nativeMovieStart;
  }
  if(episode.aspect==='4:3')player.className='classic';
  if(nativeMovieStart)screen.classList.add('movie-loading');
  screen.oncontextmenu=event=>event.preventDefault();
  player.allow="autoplay; fullscreen 'none'; picture-in-picture 'none'";
  const {duration}=episodeTiming(episode);
  const skipDelay=60_000;
  let elapsed=0,skipReady=false;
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
    if(delta>0 && delta<1500)elapsed+=delta;
    if(elapsed>=duration){
      dispose();
      finish();
    }else if(!skipReady&&elapsed>=skipDelay){
      skipReady=true;
      onSkipReady?.();
    }
  }
  function begin(){
    started=true;
    resetClock();
    if(interactive){
      screen.classList.remove('movie-start');
      MovieView.reveal();
    }else if(nativeMovieStart){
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
  return {screen,dispose,get canSkip(){return skipReady&&!disposed}};
}
