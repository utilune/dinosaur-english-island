'use strict';

// The external player exposes no reliable end event to this page.
// Count visible time after the frame loads, never a seek position in the player.
function startEpisode(screen,episode,finish){
  const player=document.createElement('iframe');
  player.title=episode.title;
  if(episode.aspect==='4:3')player.className='classic';
  // The game handles navigation. Keep focus and gestures out of the embedded controls.
  player.tabIndex=-1;
  player.inert=true;
  screen.oncontextmenu=event=>event.preventDefault();
  player.allow="autoplay; fullscreen 'none'; picture-in-picture 'none'";
  player.referrerPolicy='strict-origin-when-cross-origin';
  player.src='https://player.bilibili.com/player.html?bvid='+episode.bvid+
    '&p='+episode.page+'&autoplay=1&danmaku=0&muted=0';

  const [minutes,seconds]=episode.time.split(':').map(Number);
  let remaining=(minutes*60+seconds)*1000;
  let loaded=false,previous=null,interval=null,disposed=false;
  function resetClock(){
    previous=loaded && !document.hidden && navigator.onLine ? performance.now() : null;
  }
  function tick(){
    if(disposed||!screen.isConnected)return;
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
  function ready(){
    if(disposed||loaded)return;
    loaded=true;
    resetClock();
    interval=setInterval(tick,250);
  }
  function dispose(){
    if(disposed)return;
    disposed=true;
    clearInterval(interval);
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
