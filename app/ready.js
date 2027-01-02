'use strict';
// Keep only public game files. Nothing from the microphone is cached.
const HomeAssets=(()=>{
  const local=location.protocol==='file:';
  let storage,controller=new AbortController();
  function cancel(){
    controller.abort();
    controller=new AbortController();
  }
  window.addEventListener('pagehide',cancel);
  document.addEventListener('island-load-error',cancel);
  const cacheKey=file=>{
    const key=new URL(file,document.baseURI);
    if(!key.search)key.search='?build=home-1';
    return key.href;
  };
  async function discard(file){
    try{if(storage)await (await storage).delete(cacheKey(file))}catch{}
  }
  async function blob(file,progress=()=>{}){
    // Cache by the pack version or by the animation build.
    const key=new URL(cacheKey(file)),signal=controller.signal;
    let cache;
    try{
      storage??=caches.open('dino-island-home-v1');
      cache=await storage;
      const hit=await cache.match(key.href);
      if(hit)return await hit.blob();
    }catch{/* Private browsing or disabled storage: keep the session copy. */}
    const response=await fetch(file,{signal});
    if(!response.ok)throw Error('Cannot load '+file);
    const size=Number(response.headers.get('Content-Length'));
    const type=response.headers.get('Content-Type')||'';
    if(type.includes('text/html'))throw Error('Unexpected page for '+file);
    let data;
    if(response.body?.getReader&&size){
      const reader=response.body.getReader(),parts=[];
      let received=0;
      for(;;){
        const {done,value}=await reader.read();
        if(done)break;
        parts.push(value);received+=value.byteLength;
        progress(Math.min(.99,received/size));
      }
      data=new Blob(parts,{type});
    }else data=await response.blob();
    if(!data.size||signal.aborted)throw Error('Incomplete '+file);
    if((file===voicePackURL||file===bluePack.url||file===lemonPack.url||file===phonicsPack.url)&&window.crypto?.subtle){
      const digest=await crypto.subtle.digest('SHA-256',await data.arrayBuffer());
      const version=Array.from(new Uint8Array(digest).slice(0,6),n=>n.toString(16).padStart(2,'0')).join('');
      if(key.searchParams.get('v')!==version)throw Error('Incomplete voice pack');
    }
    if(cache&&!signal.aborted){
      // Use bytes rather than a temporary blob URL when WebKit stores a response.
      try{
        const bytes=await data.arrayBuffer();
        if(!signal.aborted)await cache.put(key.href,new Response(bytes,{headers:{'Content-Type':data.type}}));
      }catch{/* A full or unavailable cache must not interrupt playback. */}
    }
    return data;
  }
  const images=new Map();
  // The loading screen already fetched the egg. Reuse its URL on the home screen.
  const egg=eggForLevel(1);
  function image(src){
    if(!images.has(src)){
      const img=new Image();
      img.src=src;
      images.set(src,img.decode().then(()=>img));
    }
    return images.get(src);
  }
  function prepare(id,report){
    prepareHomeVoice();
    // A progress step is complete only after decoding or validation.
    const parts=[0,0,0,0,0,0,0];
    const update=(index,value)=>{
      parts[index]=value;
      report(.32*parts[0]+.65*parts.slice(1,6).reduce((a,b)=>a+b,0)/5+.03*parts[6]);
    };
    return Promise.all([
      prepareVoice(f=>update(0,f)).then(()=>update(0,1)),
      Motion.prepare(id,(i,f)=>update(1+i,f)),
      Promise.all([image(egg),...foods.map((_,i)=>image(snack(i)))]).then(()=>update(6,1))
    ]);
  }
  return {local,blob,prepare,discard,egg};
})();
