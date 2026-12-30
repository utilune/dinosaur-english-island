'use strict';
// One full-body animation on the stage. The album and path use still portraits.
// Unrelated actions never share a timeline. Only keep the current character decoded.
const Motion=(()=>{
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const poses=['idle','happy','eat','talk','hungry'];
  const duration=[1650,1180,1440,850,1880];
  const mouths=[[.68,.35],[.72,.35],[.76,.46],[.79,.37],[.75,.27],[.79,.34],
    [.81,.46],[.72,.28],[.73,.40],[.70,.37],[.80,.28]];
  let current=null,asset=null,raf=0;
  function markup(id,pose=0,width='100%',left,top){
    const placed=left!==undefined;
    const style=placed?'width:'+width+'px;left:'+left+'px;top:'+top+'px':'width:'+width;
    return '<span class="pet actor'+(placed?' a':'')+'" data-actor="'+id+'" data-pose="'+poses[pose]+'" style="'+style+'" aria-hidden="true">'+
      still(id,pose)+'</span>';
  }
  function still(id,pose){
    if(pose===4)return '<span class="hungry" style="background-position:'+((id%4)*100/3)+'% '+(Math.floor(id/4)*50)+'%"></span>';
    return '<img draggable="false" alt="" src="pet'+id+'-'+pose+'.webp">';
  }
  function warm(id){
    if(reduced.matches)return;
    if(asset?.id===id)return asset;
    const image=new Image();
    const compact=id===0&&matchMedia('(pointer:coarse) and (max-width:1024px)').matches;
    const entry=asset={id,image,size:compact?192:id?304:288};
    image.decoding='async';
    image.fetchPriority='low';
    image.src=compact?'guide-phone.webp?v=1':'motion'+id+'.webp?v=1';
    entry.ready=image.decode().then(()=>{
      if(image.naturalWidth!==entry.size*(id?13:14)||image.naturalHeight!==entry.size*(id?12:13))throw Error('Unexpected atlas');
      entry.loaded=true;return true;
    }).catch(()=>{if(entry===asset)asset=null;return false});
    return entry;
  }
  function mount(){
    cancelAnimationFrame(raf);
    current=null;
    const node=document.querySelector('#game [data-actor]');
    if(!node)return;
    const id=Number(node.dataset.actor);
    const run=current={id,node,pose:poses.indexOf(node.dataset.pose),last:-1,start:performance.now()};
    if(reduced.matches)return;
    // Keep the initial still responsive while the first screen loads.
    if(document.readyState!=='complete'&&!asset){
      window.addEventListener('load',()=>{if(current===run&&node.isConnected)mount()},{once:true});
      return;
    }
    const entry=warm(id);
    function ready(ok){
      if(!ok||current!==run||!node.isConnected||reduced.matches)return;
      const canvas=document.createElement('canvas');
      const size=entry.size;
      canvas.width=canvas.height=size;
      run.ctx=canvas.getContext('2d');
      if(!run.ctx)return;
      run.image=entry.image;
      run.size=size;
      run.cols=id?13:14;
      run.count=id?30:36;
      run.start=performance.now();
      draw(run,0);
      node.replaceChildren(canvas);
      raf=requestAnimationFrame(tick);
    }
    if(entry.loaded)ready(true);
    else entry.ready.then(ready);
  }
  function draw(run,frame){
    const n=run.pose*run.count+frame;
    if(run.last===n)return;
    const {size,cols,ctx}=run;
    ctx.clearRect(0,0,size,size);
    ctx.drawImage(run.image,n%cols*size,Math.floor(n/cols)*size,size,size,0,0,size,size);
    run.last=n;
  }
  function tick(now){
    const run=current;
    if(!run?.node.isConnected||document.hidden)return;
    const {pose,count,id}=run;
    const elapsed=Math.max(0,now-run.start);
    let t=elapsed/duration[pose];
    if(run.release){
      // Finish the nearest part of the syllable when the audio stops mid-frame.
      const f=(now-run.release.time)/run.release.length;
      if(f>=1){set(0);return}
      const from=run.release.phase;
      t=from+((from<.5?0:1)-from)*Math.max(0,f);
    }else if(pose===1||pose===2){
      if(t>=1){set(0);return}
      // Food arrives at 450 ms. All ten sheets put the wide jaw at different keys.
      if(pose===2){
        const bite=[.23,.33,.50,.50,.31,.33,.17,.33,.33,.17,.5][id];
        t=elapsed<450?bite*elapsed/450:bite+(1-bite)*(elapsed-450)/(duration[2]-450);
      }
    }else if(pose===0){
      // One quiet breath between blinks, using the actual resting drawings.
      t%=2;
      if(t>=1)t=(1-Math.cos(2*Math.PI*(t-1)))*.16;
      else if(id && t>.33 && t<.67)t=.5+.17*Math.sin(Math.PI*(t-.5)/.34);
    }else t%=1;
    draw(run,Math.min(count-1,Math.floor(t*count)));
    raf=requestAnimationFrame(tick);
  }
  function set(pose){
    const run=current;
    if(!run?.node.isConnected)return;
    if(run.pose===pose&&(pose===0||pose===3||pose===4)){run.release=null;return}
    run.release=null;
    run.pose=pose;
    run.node.dataset.pose=poses[pose];
    run.start=performance.now();
    if(!run.ctx){
      run.node.innerHTML=still(run.id,pose);
      return;
    }
    cancelAnimationFrame(raf);
    draw(run,0);
    raf=requestAnimationFrame(tick);
  }
  function voice(active){
    if(!current||!['talk','learn','quiz'].includes(document.querySelector('#game').dataset.page))return;
    if(active)set(3);
    else if(current.pose===3&&!current.release){
      if(!current.ctx||document.hidden)return set(0);
      const phase=(current.last%current.count)/current.count;
      current.release={phase,time:performance.now(),length:Math.max(40,Math.min(phase,1-phase)*360)};
    }
  }
  document.addEventListener('visibilitychange',()=>{
    cancelAnimationFrame(raf);
    if(!document.hidden&&current?.ctx)raf=requestAnimationFrame(tick);
  });
  reduced.addEventListener('change',()=>{
    if(current)current.node.innerHTML=still(current.id,current.pose);
    if(reduced.matches)asset=null;
    mount();
  });
  return {markup,mount,warm,set,voice,duration,mouths};
})();
