'use strict';
// One full-body animation on the stage, including the active stop on the map.
// Unrelated actions never share a timeline. Only keep the current character decoded.
const Motion=(()=>{
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const poses=['idle','happy','eat','talk','hungry'];
  const duration=[2000,1180,1440,850,2000];
  const frameCounts=[60,48,48,36,60];
  // One six-row sheet per pose. A constant scale pivots around the feet,
  // preserving jumps, head movement and the timing of each full-body clip.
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
    {size:576,count:36,ms:duration[1],scale:0.95,hatch:0},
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
  const dilophosaurus=[
    {size:512,count:48,ms:2580},
    {size:576,count:48,ms:duration[1],scale:0.96,hatch:0},
    {size:576,count:48,ms:duration[2],bite:11},
    {size:640,count:48,ms:1740,rests:[0,1,2,3,4,20,21,22,23,24,25,26,27,28,44,45,46,47]},
    {size:528,count:48,ms:2500}
  ];
  const spinosaurus=[
    {size:512,count:48,ms:2500},
    {size:576,count:48,ms:duration[1],hatch:0},
    {size:576,count:48,ms:duration[2],bite:11},
    {size:640,count:48,ms:1780,rests:[0,1,2,3,11,12,23,24,25,26,27,28,46,47]},
    {size:528,count:48,ms:2550}
  ];
  const diplodocus=[
    {size:512,count:48,ms:2520},
    {size:576,count:42,ms:duration[1],hatch:0},
    {size:576,count:42,ms:duration[2],bite:12},
    {size:640,count:48,ms:1760,rests:[0,1,2,13,14,15,30,31,32,33,34,35,36,37,38,39,40,47]},
    {size:528,count:48,ms:2600}
  ];
  const clips=[alignedGuide,trex,triceratops,stegosaurus,brachiosaurus,
    velociraptor,ankylosaurus,parasaurolophus,dilophosaurus,spinosaurus,diplodocus];
  const mouths=[[.685,.4],[.695,.39],[.76,.49],[.794,.435],[.804,.337],[.804,.422],
    [.774,.514],[.78,.37],[.74,.42],[.76,.41],[.82,.31],
    [.78,.36],[.79,.54],[.76,.46],[.76,.31],[.81,.43],[.76,.265],
    [.84,.478],[.73,.44],[.835,.57],[.72,.42],
    [.81,.60],[.825,.54],[.716,.76],[.80,.615],[.80,.62],
    [.767,.85],[.812,.614],[.80,.66],[.76,.66],[.824,.60]];
  // Local full-body clips use a single parabolic lift between takeoff and landing.
  const jumpHeight=[.155,.116,.17,.14,.168,.175,.11,.19,.12,.165,
    .17,.145,.15,.15,.18,.16,.16,.17,.17,.19];
  const localClip=[
    {size:352,count:48,ms:2150},{size:352,count:48,ms:duration[1],hatch:21/48},
    {size:352,count:36,ms:duration[2],bite:12},
    {size:352,count:30,ms:1170,rests:[0,10,25,29]},{size:352,count:48,ms:2400}
  ];
  const ground=id=>id===0 ? .916 : clips[id]||id>=11 ? .924 : .947;
  // Portraits have different padding. [scale, original foot line] in
  // thousandths, measured against the visible area of the matching clip.
  const portraits=[
    [[954,913],[760,993],[800,972],[938,914],[1013,881]],
    [[910,933],[782,991],[835,978],[863,957],[947,898]],
    [[940,914],[810,987],[923,924],[940,913],[1006,884]],
    [[971,893],[831,961],[908,905],[923,896],[1019,862]],
    [[800,989],[804,970],[832,951],[879,951],[841,948]],
    [[875,946],[803,986],[857,921],[893,932],[878,912]],
    [[805,918],[899,888],[877,883],[934,864],[892,890]],
    [[921,933],[830,962],[835,954],[810,987],[927,903]],
    [[868,943],[775,989],[839,937],[903,937],[916,909]],
    [[767,968],[892,925],[873,907],[846,921],[815,923]],
    [[782,989],[880,936],[842,930],[863,925],[826,942]]
  ];
  let current=null,raf=0,activeId=-1;
  const sheets=new Map();
  // Retire only our obsolete animation downloads after the first scene is ready.
  document.addEventListener('island-ready',async()=>{
    if(location.protocol==='file:'||!('caches' in window))return;
    try{
      const cache=await caches.open('dino-island-home-v1');
      const dir=new URL('actions/',document.baseURI).href;
      for(const request of await cache.keys()){
        if(!request.url.startsWith(dir))continue;
        const name=request.url.slice(dir.length).split('?')[0];
        if(/^(1[1-9]|20)-(idle|happy|eat|talk|hungry)\.webp$/.test(name)&&request.url.endsWith('?v=2'))
          await cache.delete(request);
        const match=/^(10|[0-9])-(idle|happy|eat|talk|hungry)(-jm|-start)?\.webp$/.exec(name);
        if(!match)continue;
        const [,id,,suffix]=match;
        if(suffix==='-start'||(!suffix&&clips[id])||(suffix==='-jm'&&id==='0'))
          await cache.delete(request);
      }
    }catch{/* Storage may be unavailable in private browsing. */}
  },{once:true});
  // Use the same detailed frames on high-density phones and larger displays.
  function file(id,pose){
    const base='actions/'+id+'-'+poses[pose];
    return base+(id===0?'-jm2.webp?v=1':clips[id]?'-jm.webp?v=1':id>=11?'.webp?v=jump1':'.webp?v=2');
  }
  function markup(id,pose=0,width='100%',left,top){
    const placed=left!==undefined;
    const style=placed?'width:'+width+'px;left:'+left+'px;top:'+top+'px':'width:'+width;
    return '<span class="pet actor'+(placed?' a':'')+'" data-actor="'+id+'" data-pose="'+poses[pose]+'" style="'+style+'" aria-hidden="true">'+
      (reduced.matches?still(id,pose):'')+'</span>';
  }
  const portraitFile=(id,pose)=>pose===4&&id<11?'hungry.webp':'pet'+id+'-'+pose+'.webp'+(id>=11?'?v=jump1':'');
  function still(id,pose){
    if(id>=11)return '<img draggable="false" alt="" src="'+portraitFile(id,pose)+'">';
    const [factor,foot]=portraits[id][pose],scale=factor/1000;
    const shift=ground(id)-foot/1000*scale;
    const style='transform-origin:50% 0;transform:translateY('+shift*100+'%) scale('+scale+')';
    if(pose===4)return '<span class="hungry" style="'+style+'"><img alt="" draggable="false" src="hungry.webp" style="left:-'+(id%4)*100+'%;top:-'+Math.floor(id/4)*100+'%"></span>';
    return '<img draggable="false" alt="" style="'+style+'" src="'+portraitFile(id,pose)+'">';
  }
  function releaseSheets(){
    if(current?.sheet)current.sheet=null;
    for(const item of sheets.values()){
      if(!item.loaded)item.image.removeAttribute('src');
      item.bitmap?.close();
    }
    sheets.clear();
  }
  function sheet(id,pose,retryData){
    if(activeId!==id){releaseSheets();activeId=id}
    const key=file(id,pose);
    if(sheets.has(key))return sheets.get(key);
    const image=new Image();
    const clip=id>=11?localClip[pose]:clips[id]?.[pose];
    const size=clip?.size??304,count=clip?.count??frameCounts[pose],cols=count/6;
    const scale=clip?.scale??1;
    const item={image,size,cols,count,clip,scale,top:Math.round(size*ground(id)*(1-scale))};
    sheets.set(key,item);
    image.decoding='async';
    image.fetchPriority='high';
    item.ready=(async()=>{
      let url;
      try{
        if(location.protocol!=='file:'&&typeof HomeAssets!=='undefined'){
          const data=retryData||await HomeAssets.blob(key,f=>item.progress?.(f));
          if(sheets.get(key)!==item)return false;
          // Pin the decoded pixels until the child changes pets. Large <img>
          // sheets can otherwise get decoded again on the first bite or jump.
          if(!retryData&&typeof createImageBitmap==='function'){
            try{item.bitmap=await createImageBitmap(data)}catch{/* use the image decoder below */}
            if(sheets.get(key)!==item){item.bitmap?.close();return false}
            if(item.bitmap)item.source=data;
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
    })().catch(async()=>{
      if(sheets.get(key)!==item)return false;
      item.bitmap?.close();
      item.bitmap=null;
      if(typeof HomeAssets!=='undefined')await HomeAssets.discard(key);
      if(sheets.get(key)!==item)return false;
      // A missing download must not block hatching or switch animation sets.
      try{
        image.src=portraitFile(id,pose);
        await image.decode();
        if(sheets.get(key)!==item)return false;
        item.still=true;
        item.loaded=true;
        return true;
      }catch{
        if(sheets.get(key)===item)sheets.delete(key);
        return false;
      }
    });
    return item;
  }
  // All five poses stay available across feeds and page changes. Switching
  // partners releases the previous set in sheet(), never midway through a bite.
  let preparedStill=-1;
  function prepared(id){
    if(reduced.matches)return preparedStill===id;
    return poses.every((_,pose)=>sheets.get(file(id,pose))?.loaded);
  }
  function prepare(id,progress){
    return Promise.all(poses.map(async(_,pose)=>{
      if(reduced.matches){
        const image=new Image();
        image.src=portraitFile(id,pose);
        await image.decode();
      }else{
        const item=sheet(id,pose);
        item.progress=f=>progress(pose,f);
        const ok=await item.ready;
        item.progress=null;
        if(!ok)throw Error('Missing action '+id+'/'+pose);
      }
      progress(pose,1);
    })).then(()=>{if(reduced.matches)preparedStill=id});
  }
  function newborn(id){
    // The hatch and the happy animation share the same download.
    const item=sheet(id,1);
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=item.size;
    canvas.className='newborn';
    const ctx=canvas.getContext('2d');
    item.ready.then(ok=>{
      if(!ok||!ctx||item.still||!draw({sheet:item,ctx,last:-1},item.clip?.hatch??(id ? .5 : 1/3))){
        const image=document.createElement('span');
        image.className='actor newborn';
        image.innerHTML=still(id,1);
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
  }
  function restoreCanvas(event){
    const run=current;
    if(!run?.node.isConnected||reduced.matches)return;
    if(run.spare===event.currentTarget)run.spare=null;
    if(run.canvas!==event.currentTarget)return;
    run.canvas=null;
    run.node.innerHTML=still(run.id,run.pose);
    play(run);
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
      current.spare=previous.spare;
      node.replaceChildren(current.canvas);
    }
    play(current);
  }
  function play(run){
    cancelPending();
    const {node,id,pose}=run,serial=++run.serial;
    const live=()=>current===run&&node.isConnected&&run.serial===serial&&!reduced.matches;
    run.start=performance.now();
    if(id>=11&&run.canvas)run.canvas.style.transform='';
    run.last=-1;
    run.sheet=null;
    run.release=null;
    run.ready=null;
    if(reduced.matches){
      node.innerHTML=still(id,pose);
      return;
    }
    let item=sheet(id,pose);
    function poster(){
      if(live()&&!run.sheet)node.innerHTML=still(id,pose);
    }
    function fallback(){
      if(!live())return false;
      run.sheet=null;
      poster();
      if(pose===1||pose===2)run.poster=setTimeout(()=>{if(live())set(0)},duration[pose]);
      return true;
    }
    function recover(){
      if(!live())return false;
      run.sheet=null;
      // Some mobile decoders return a correctly sized bitmap that paints
      // transparent pixels. Retry once with an <img> from the same WebP bytes.
      const key=file(id,pose);
      if(!item.bitmap||sheets.get(key)!==item)return fallback();
      if(!node.firstChild||run.last>=0)poster();
      item.bitmap.close();
      sheets.delete(key);
      item=sheet(id,pose,item.source);
      return item.ready.then(ok=>ok?use():fallback());
    }
    function use(){
      if(!live())return false;
      clearTimeout(run.poster);
      // Paint the first frame off screen. Never resize or clear the visible
      // canvas until the next action has produced a real frame.
      const canvas=run.spare||document.createElement('canvas');
      if(!run.spare)canvas.addEventListener('contextlost',restoreCanvas);
      const ctx=canvas.getContext('2d');
      if(!ctx||item.still)return fallback();
      if(pose===0||pose===4||(id>=11&&pose===1))run.start=performance.now();
      run.sheet=item;
      run.ctx=ctx;
      if(canvas.width!==item.size||canvas.height!==item.size)canvas.width=canvas.height=item.size;
      canvas.dataset.quality='full';
      canvas.style.transform='';
      if(!draw(run,0))return recover();
      run.spare=run.canvas;
      run.canvas=canvas;
      run.recover=recover;
      node.replaceChildren(canvas);
      if(!document.hidden)raf=requestAnimationFrame(tick);
      return true;
    }
    if(item.loaded){run.ready=Promise.resolve(use());return}
    if(!node.firstChild&&!document.getElementById('loading'))run.poster=setTimeout(poster,700);
    run.ready=item.ready.then(ok=>ok?use():fallback());
  }
  function draw(run,phase){
    const {size,cols,image,count,band,scale=1,top=0}=run.sheet;
    const n=Math.min(count-1,Math.floor(phase*count));
    // Keep the feet planted through anticipation and landing. Only the
    // flight between keys 12 and 30 moves the whole canvas off the ground.
    if(run.id>=11&&run.pose===1&&run.canvas){
      const t=(phase*count-12)/18;
      const lift=t>0&&t<1?4*t*(1-t)*jumpHeight[run.id-11]:0;
      run.canvas.style.transform=lift?'translate3d(0,'+(-100*lift)+'%,0)':'';
    }
    if(run.last===n)return true;
    const width=band*scale;
    try{
      run.ctx.clearRect(0,0,size,size);
      run.ctx.drawImage(run.sheet.bitmap||image,n%cols*band,Math.floor(n/cols)*size,band,size,(size-width)/2,top,width,size*scale);
      // Every full-body clip crosses the center column. Read just that
      // column once per action, never on the regular animation loop.
      if(run.last<0&&location.protocol!=='file:'&&!run.ctx.getImageData(size>>1,0,1,size).data.some(v=>v))return false;
    }catch{return false}
    run.last=n;
    return true;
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
      // Food arrives at 450 ms, synchronized to the open jaw.
      if(pose===2){
        const bite=run.sheet.clip?run.sheet.clip.bite/run.sheet.count:.5;
        t=elapsed<450?bite*elapsed/450:bite+(1-bite)*(elapsed-450)/(duration[2]-450);
      }
    }else t%=1;
    if(!draw(run,t)){run.recover();return}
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
  // Load one loop per fighter without evicting the home pet's five sheets.
  async function arenaLoop(id,node,pose=0){
    node.innerHTML=still(id,pose);
    if(reduced.matches)return;
    let item=sheets.get(file(id,pose));
    if(item){
      if(!await item.ready||item.still)return;
    }else{
      const image=new Image();
      image.src=file(id,pose);
      try{await image.decode()}catch{return}
      const clip=id>=11?localClip[pose]:clips[id][pose];
      const {size,count,scale=1}=clip,cols=count/6;
      item={clip,image,size,count,scale,cols,band:image.naturalWidth/cols,top:Math.round(size*ground(id)*(1-scale))};
    }
    if(!node.isConnected)return;
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=item.size;
    const run={id,pose,canvas,sheet:item,ctx:canvas.getContext('2d'),last:-1};
    const start=performance.now();
    function loop(now){
      if(!node.isConnected||reduced.matches||!draw(run,(Math.max(0,now-start)/item.clip.ms)%1)){
        if(node.isConnected)node.innerHTML=still(id,pose);
        return;
      }
      if(!canvas.isConnected)node.replaceChildren(canvas);
      requestAnimationFrame(loop);
    }
    loop(start);
  }
  return {markup,mount,newborn,set,voice,duration,mouths,ready,prepare,prepared,arenaLoop,still};
})();
