'use strict';
// One full-body animation on the stage, including the active stop on the map.
// Unrelated actions never share a timeline. Only keep the current character decoded.
const Motion=(()=>{
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const poses=['idle','happy','eat','talk','hungry'];
  const duration=[2000,1180,1440,850,2000];
  const frameCounts=[60,48,48,36,60];
  // Each video clip is one transparent, six-row sheet. Keep the original
  // assets available for comparison and as a fallback on a partial update.
  const params=new URLSearchParams(location.search);
  const guideVersion=params.get('guide');
  const previousGuide=[
    {size:576,count:54,ms:3000},
    {size:544,count:24,ms:duration[1],hatch:.7},
    {size:576,count:36,ms:duration[2],bite:7},
    {size:640,count:30,ms:1060,rests:[5,10,17,18,29]},
    {size:512,count:54,ms:3200}
  ];
  const alignedGuide=[
    {size:576,count:54,ms:2250},
    {size:576,count:36,ms:duration[1],hatch:0},
    {size:576,count:36,ms:duration[2],bite:10},
    {size:640,count:24,ms:960,rests:[0,5,12,23]},
    {size:528,count:60,ms:2600}
  ];
  const trex=[
    {size:528,count:54,ms:2400},
    {size:576,count:36,ms:duration[1],hatch:0},
    {size:576,count:36,ms:duration[2],bite:7},
    {size:608,count:48,ms:1920,rests:[10,11,19,20,27,28,44,47]},
    {size:528,count:54,ms:2600}
  ];
  const triceratops=[
    {size:528,count:54,ms:2400},
    {size:576,count:36,ms:duration[1],hatch:0},
    {size:576,count:36,ms:duration[2],bite:7},
    {size:608,count:30,ms:1320,rests:[3,4,5,6,19,20,27,29]},
    {size:528,count:54,ms:2600}
  ];
  const stegosaurus=[
    {size:512,count:48,ms:2200},
    {size:576,count:36,ms:duration[1],hatch:0},
    {size:576,count:36,ms:duration[2],bite:10},
    {size:608,count:30,ms:1050,rests:[0,1,24,25,26,27,28,29]},
    {size:528,count:54,ms:2600}
  ];
  const brachiosaurus=[
    {size:544,count:54,ms:2500},
    {size:576,count:36,ms:duration[1],hatch:0},
    {size:576,count:36,ms:duration[2],bite:11},
    {size:640,count:48,ms:1920,rests:[8,9,10,11,15,16,17,26,27,43,44,45,47]},
    {size:528,count:54,ms:2600}
  ];
  const velociraptor=[
    {size:512,count:48,ms:2200},
    {size:576,count:36,ms:duration[1],hatch:0},
    {size:576,count:42,ms:duration[2],bite:11},
    {size:640,count:42,ms:1750,rests:[5,6,12,13,14,18,19,24,25,30,31,32,40,41]},
    {size:528,count:48,ms:2300}
  ];
  const ankylosaurus=[
    {size:512,count:48,ms:2800},
    {size:576,count:36,ms:duration[1],hatch:0},
    {size:576,count:42,ms:duration[2],bite:11},
    {size:640,count:36,ms:1500,rests:[0,1,2,3,7,13,14,15,24,25,26,27,28,29,30,31,32,33,34,35]},
    {size:528,count:48,ms:2500}
  ];
  const parasaurolophus=[
    {size:512,count:48,ms:2800},
    {size:576,count:36,ms:duration[1],hatch:0},
    {size:576,count:42,ms:duration[2],bite:11},
    {size:640,count:30,ms:1250,rests:[0,8,9,10,11,18,19,20,21,29]},
    {size:528,count:48,ms:2500}
  ];
  const clips=[
    guideVersion==='classic'?null:guideVersion==='previous'?previousGuide:alignedGuide,
    params.get('trex')==='classic'?null:trex,
    params.get('triceratops')==='classic'?null:triceratops,
    params.get('stegosaurus')==='classic'?null:stegosaurus,
    params.get('brachiosaurus')==='classic'?null:brachiosaurus,
    params.get('velociraptor')==='classic'?null:velociraptor,
    params.get('ankylosaurus')==='classic'?null:ankylosaurus,
    params.get('parasaurolophus')==='classic'?null:parasaurolophus
  ];
  const fallback=new Set();
  function clipFor(id,pose){
    const clip=clips[id]?.[pose];
    return fallback.has(clip)?null:clip;
  }
  const mouths=[[.68,.35],[.72,.35],[.76,.46],[.79,.37],[.75,.27],[.79,.34],
    [.81,.46],[.72,.28],[.73,.40],[.70,.37],[.80,.28]];
  const originalMouths=mouths.slice();
  if(clips[0]===alignedGuide)mouths[0]=[.685,.4];
  if(clips[1]===trex)mouths[1]=[.695,.39];
  if(clips[2]===triceratops)mouths[2]=[.76,.49];
  if(clips[3]===stegosaurus)mouths[3]=[.794,.435];
  if(clips[4]===brachiosaurus)mouths[4]=[.804,.337];
  if(clips[5]===velociraptor)mouths[5]=[.804,.422];
  if(clips[6]===ankylosaurus)mouths[6]=[.774,.514];
  if(clips[7]===parasaurolophus)mouths[7]=[.78,.37];
  let current=null,raf=0,activeId=-1;
  const sheets=new Map();
  // Use the same detailed frames on high-density phones and larger displays.
  function file(id,pose,quick){
    const base='actions/'+id+'-'+poses[pose];
    if(quick)return base+'-start.webp';
    if(!clipFor(id,pose))return base+'.webp?v=2';
    return base+(clips[id]===alignedGuide?'-jm2.webp?v=1':'-jm.webp?v=1');
  }
  function markup(id,pose=0,width='100%',left,top){
    const placed=left!==undefined;
    const style=placed?'width:'+width+'px;left:'+left+'px;top:'+top+'px':'width:'+width;
    return '<span class="pet actor'+(placed?' a':'')+'" data-actor="'+id+'" data-pose="'+poses[pose]+'" style="'+style+'" aria-hidden="true">'+
      (reduced.matches?still(id,pose):'')+'</span>';
  }
  function still(id,pose){
    if(pose===4)return '<span class="hungry"><img alt="" draggable="false" src="hungry.webp" style="left:-'+(id%4)*100+'%;top:-'+Math.floor(id/4)*100+'%"></span>';
    return '<img draggable="false" alt="" src="pet'+id+'-'+pose+'.webp">';
  }
  function releaseSheets(){
    if(current?.sheet)current.sheet=null;
    for(const item of sheets.values()){
      if(!item.loaded)item.image.removeAttribute('src');
      item.bitmap?.close();
    }
    sheets.clear();
  }
  // Small previews and detailed frames share the same normalized timeline.
  function sheet(id,pose,quick,priority){
    if(activeId!==id){releaseSheets();activeId=id}
    const key=file(id,pose,quick);
    const cached=sheets.get(key);
    if(cached){
      if(priority==='high')cached.image.fetchPriority=priority;
      return cached;
    }
    const image=new Image();
    const clip=quick?null:clipFor(id,pose);
    const size=clip?.size??(quick?160:(id?304:362));
    const count=clip?.count??(quick?(id?10:12):frameCounts[pose]);
    const cols=quick?(id?5:4):count/6;
    const item={image,size,cols,count,quick,pose,clip};
    sheets.set(key,item);
    image.decoding='async';
    image.fetchPriority=priority;
    item.ready=(async()=>{
      let url;
      try{
        if(!quick&&location.protocol!=='file:'&&typeof HomeAssets!=='undefined'){
          const data=await HomeAssets.blob(key,f=>item.progress?.(f));
          if(sheets.get(key)!==item)return false;
          // Pin the decoded pixels until the child changes pets. Large <img>
          // sheets can otherwise get decoded again on the first bite or jump.
          if(typeof createImageBitmap==='function'){
            try{item.bitmap=await createImageBitmap(data)}catch{/* use the image decoder below */}
            if(sheets.get(key)!==item){item.bitmap?.close();return false}
          }
          if(!item.bitmap)url=URL.createObjectURL(data);
        }
        if(!item.bitmap){
          image.src=url||key;
          await image.decode();
        }
      }finally{if(url)URL.revokeObjectURL(url)}
      // Each pose omits an equal amount of transparent space on both sides.
      const band=(item.bitmap?.width??image.naturalWidth)/cols;
      if(!Number.isInteger(band)||band>size||band<size/3||(item.bitmap?.height??image.naturalHeight)!==count/cols*size)
        throw Error('Wrong action sheet');
      item.band=band;
      item.loaded=true;
      return true;
    })().catch(()=>{
      if(sheets.get(key)===item){
        sheets.delete(key);
        item.bitmap?.close();
        if(item.bitmap||image.src.startsWith('blob:'))HomeAssets.discard(key);
      }
      return false;
    });
    return item;
  }
  // Both the first visible frame and preloading must agree on the same fallback.
  async function detailSheet(id,pose,priority,progress){
    let item=sheet(id,pose,false,priority);
    if(progress)item.progress=progress;
    if(!await item.ready){
      if(!item.clip||activeId!==id||reduced.matches)return null;
      fallback.add(item.clip);
      if(pose===2)mouths[id]=originalMouths[id];
      item=sheet(id,pose,false,priority);
      if(progress)item.progress=progress;
      if(!await item.ready)return null;
    }
    item.progress=null;
    return item;
  }
  // All five poses stay available across feeds and page changes. Switching
  // partners releases the previous set in sheet(), never midway through a bite.
  let preparedStill=-1;
  function prepared(id){
    if(reduced.matches)return preparedStill===id;
    return poses.every((_,pose)=>sheets.get(file(id,pose,false))?.loaded);
  }
  function prepare(id,progress){
    return Promise.all(poses.map(async(_,pose)=>{
      if(reduced.matches){
        const image=new Image();
        image.src=pose===4?'hungry.webp':'pet'+id+'-'+pose+'.webp';
        await image.decode();
      }else{
        const item=await detailSheet(id,pose,'high',f=>progress(pose,f));
        if(!item)throw Error('Missing action '+id+'/'+pose);
      }
      progress(pose,1);
    })).then(()=>{if(reduced.matches)preparedStill=id});
  }
  function newborn(id){
    // The hatch and the happy animation share the same download.
    const item=sheets.get(file(id,1,false))||sheet(id,1,true,'high');
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=item.size;
    canvas.className='newborn';
    const ctx=canvas.getContext('2d');
    item.ready.then(ok=>{
      if(ok&&ctx){
        draw({sheet:item,ctx,last:-1},item.clip?.hatch??(id ? .5 : 1/3));
      }else{
        const image=new Image();
        image.alt='';
        image.className='newborn';
        image.src='pet'+id+'-1.webp';
        if(canvas.isConnected)canvas.replaceWith(image);
        else canvas.fallback=image;
      }
    });
    return canvas;
  }
  function cancelPending(){
    cancelAnimationFrame(raf);
    if(!current)return;
    clearTimeout(current.poster);
    clearTimeout(current.upgrade);
    clearTimeout(current.retry);
  }
  function mount(){
    cancelPending();
    const previous=current;
    current=null;
    const node=document.querySelector('#game [data-actor]');
    if(!node)return;
    const id=Number(node.dataset.actor);
    current={id,node,pose:poses.indexOf(node.dataset.pose),serial:0};
    // Keep the last painted frame while a new pose for the same pet arrives.
    if(!reduced.matches&&previous?.id===id&&previous.canvas){
      current.canvas=previous.canvas;
      node.replaceChildren(current.canvas);
    }
    play(current);
  }
  function play(run){
    cancelPending();
    const {node,id,pose}=run,serial=++run.serial;
    run.canvas?.removeAttribute('data-quality');
    const live=()=>current===run&&node.isConnected&&run.serial===serial&&!reduced.matches;
    run.start=performance.now();
    run.last=-1;
    run.sheet=null;
    run.release=null;
    if(reduced.matches){
      node.innerHTML=still(id,pose);
      return;
    }
    function poster(){
      if(live()&&!run.sheet)node.innerHTML=still(id,pose);
    }
    function use(item){
      if(!live()||!item.loaded||run.sheet===item||run.sheet?.quick===false)return;
      const canvas=run.canvas||(run.canvas=document.createElement('canvas'));
      const ctx=canvas.getContext('2d');
      if(!ctx){poster();return}
      if(!run.sheet&&(pose===0||pose===4))run.start=performance.now();
      clearTimeout(run.poster);
      clearTimeout(run.retry);
      run.sheet=item;
      run.ctx=ctx;
      if(canvas.width!==item.size||canvas.height!==item.size)canvas.width=canvas.height=item.size;
      canvas.dataset.quality=item.quick?'start':'full';
      run.last=-1;
      cancelAnimationFrame(raf);
      if(document.hidden)draw(run,0);
      else tick(performance.now());
      if(live()&&canvas.parentNode!==node)node.replaceChildren(canvas);
    }
    const full=sheets.get(file(id,pose,false));
    if(full?.loaded){use(full);return}
    // The initial home screen stays covered until the complete current pose is drawn.
    // Skip the preview sheet and static fallback while the loader is visible.
    if(document.getElementById('loading')&&node.closest('[data-page=home]')){
      run.ready=detailSheet(id,pose,'high').then(detail=>{
        if(detail)use(detail);
        return live()&&run.sheet===detail&&run.last>=0;
      });
      return;
    }
    // Do not wait for window.load, background art, other poses or the voice pack.
    const first=sheet(id,pose,true,'high');
    let upgrading=false;
    function upgrade(){
      if(!live()||upgrading)return;
      upgrading=true;
      detailSheet(id,pose,'low').then(detail=>{
        if(detail)return use(detail);
        if(!live()||run.sheet)return;
        // One fresh attempt if neither size was available. The still
        // portrait remains usable even when the connection is lost.
        run.retry=setTimeout(()=>{
          if(!live()||run.sheet)return;
          const retry=sheet(id,pose,true,'high');
          retry.ready.then(ok=>{if(ok)use(retry)});
        },2000);
      });
    }
    function begin(ok){
      if(!live())return;
      if(!ok){poster();upgrade();return}
      use(first);
      if(!live())return;
      clearTimeout(run.upgrade);
      run.upgrade=setTimeout(upgrade,100);
    }
    if(first.loaded)begin(true);
    else{
      // Recover even if a CDN request stalls without an error.
      run.poster=setTimeout(poster,700);
      run.upgrade=setTimeout(upgrade,1600);
      first.ready.then(begin);
    }
  }
  function draw(run,phase){
    const {size,cols,image,count,band}=run.sheet;
    const n=Math.min(count-1,Math.floor(phase*count));
    if(run.last===n)return;
    run.ctx.clearRect(0,0,size,size);
    run.ctx.drawImage(run.sheet.bitmap||image,n%cols*band,Math.floor(n/cols)*size,band,size,(size-band)/2,0,band,size);
    run.last=n;
  }
  function tick(now){
    const run=current;
    if(!run?.node.isConnected||!run.sheet||document.hidden)return;
    const {pose,id}=run;
    const elapsed=Math.max(0,now-run.start);
    let t=elapsed/(run.sheet.clip?.ms??duration[pose]);
    if(run.release){
      // Finish the nearest part of the syllable when the audio stops mid-frame.
      const f=(now-run.release.time)/run.release.length;
      if(f>=1){set(0);return}
      const from=run.release.phase;
      const end=run.release.end??(from<.5?0:1);
      t=from+(end-from)*Math.max(0,f);
    }else if(pose===1||pose===2){
      if(t>=1){set(0);return}
      // Food arrives at 450 ms. All ten sheets put the wide jaw at different keys.
      if(pose===2){
        const bite=run.sheet.clip?run.sheet.clip.bite/run.sheet.count:[.23,.33,.50,.50,.31,.33,.17,.33,.33,.17,.5][id];
        t=elapsed<450?bite*elapsed/450:bite+(1-bite)*(elapsed-450)/(duration[2]-450);
      }
    }else t%=1;
    draw(run,t);
    raf=requestAnimationFrame(tick);
  }
  function set(pose){
    const run=current;
    if(!run?.node.isConnected)return;
    if(run.pose===pose&&(pose===0||pose===3||pose===4)){run.release=null;return}
    run.release=null;
    run.pose=pose;
    run.node.dataset.pose=poses[pose];
    play(run);
  }
  function voice(active){
    if(!current||!['home','talk','learn','quiz'].includes(document.querySelector('#game').dataset.page))return;
    if(active)set(fullness(current.id)<=1?4:3);
    else if(current.pose===3&&!current.release){
      if(!current.sheet||document.hidden)return set(0);
      const phase=current.last/current.sheet.count;
      if(current.sheet.clip){
        // Finish the current mouth movement without rewinding the whole gesture.
        const next=current.sheet.clip.rests.find(n=>n>=current.last);
        current.release={phase,end:next/current.sheet.count,time:performance.now(),
          length:Math.min(160,Math.max(45,(next-current.last)*32))};
        return;
      }
      current.release={phase,time:performance.now(),length:Math.max(40,Math.min(phase,1-phase)*360)};
    }
  }
  document.addEventListener('visibilitychange',()=>{
    cancelAnimationFrame(raf);
    if(!document.hidden&&current?.sheet)raf=requestAnimationFrame(tick);
  });
  reduced.addEventListener('change',()=>{
    if(reduced.matches)releaseSheets();
    mount();
  });
  function ready(){
    return current?.ready??Promise.resolve(!current||reduced.matches||!!current.sheet);
  }
  return {markup,mount,newborn,set,voice,duration,mouths,ready,prepare,prepared};
})();
