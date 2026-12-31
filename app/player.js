'use strict';

// Mobile Bilibili can wait for a tap inside its own document even with autoplay=1.
// Let the player receive that first tap directly, including on desktop-mode iPads.
const nativeMovieStart=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
  (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);

// Fullscreen belongs to our stage. The Bilibili frame stays locked, and its
// original browsing context (including playback position) is never replaced.
const MovieView=(()=>{
  let stage=null,hideTimer;
  const active=()=>document.fullscreenElement||document.webkitFullscreenElement;
  const symbol=expanded=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+
    (expanded?'M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5':'M8 3H3v5m18 0V3h-5M3 16v5h5m8 0h5v-5')+'"/></svg>';
  function updateButton(button,on){
    button.innerHTML=symbol(on);
    button.setAttribute('aria-label',on?'退出全屏':'全屏播放');
    button.setAttribute('aria-pressed',String(on));
  }
  function reveal(){
    if(!stage)return;
    stage.classList.remove('movie-quiet');
    clearTimeout(hideTimer);
    if(stage.querySelector('.movie-screen:not(.movie-start):not(.movie-loading)')){
      hideTimer=setTimeout(()=>stage?.classList.add('movie-quiet'),2800);
    }
  }
  function exitNative(node){
    if(active()!==node)return;
    const exit=document.exitFullscreen||document.webkitExitFullscreen;
    try{exit?.call(document)?.catch(()=>{})}catch{}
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
    // The in-page layout also works when system fullscreen is unavailable.
    const request=node.requestFullscreen||node.webkitRequestFullscreen;
    if(!request)return;
    try{
      request.call(node)?.then(()=>{if(stage!==node)exitNative(node)}).catch(()=>{});
    }catch{}
  }
  function changed(){
    if(stage&&active()!==stage)close();
  }
  document.addEventListener('fullscreenchange',changed);
  document.addEventListener('webkitfullscreenchange',changed);
  return {toggle,close,reveal,symbol};
})();

// The external player exposes no reliable play/end events. Count only foreground
// time after the desktop launch or the mobile player's first interaction.
function startEpisode(screen,episode,finish){
  const player=document.createElement('iframe');
  player.title=episode.title;
  if(episode.aspect==='4:3')player.className='classic';
  player.tabIndex=-1;
  player.inert=!nativeMovieStart;
  if(nativeMovieStart)screen.classList.add('movie-loading');
  screen.oncontextmenu=event=>event.preventDefault();
  player.allow="autoplay; fullscreen 'none'; picture-in-picture 'none'";
  player.referrerPolicy='strict-origin-when-cross-origin';
  player.src='https://player.bilibili.com/player.html?bvid='+episode.bvid+
    '&p='+episode.page+'&danmaku=0&muted=0'+(nativeMovieStart?'&autoplay=0&poster=1':'&autoplay=1');

  const [minutes,seconds]=episode.time.split(':').map(Number);
  let remaining=(minutes*60+seconds)*1000;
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
    if(delta>0 && delta<1500)remaining-=delta;
    if(remaining<=0){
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
        if(document.activeElement===player)player.blur();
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
  return {screen,dispose};
}
