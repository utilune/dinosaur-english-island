'use strict';
// Only the public entry HTML is cached here, never saves, recordings or embeds.
const home=self.registration.scope;
const cacheName='dino-startup-v1';
const timeout=ms=>new Promise(resolve=>setTimeout(resolve,ms));

async function remember(response){
  if(!response?.ok||response.redirected||!response.headers.get('content-type')?.includes('text/html'))return;
  const copy=response.clone();
  const cache=await caches.open(cacheName);
  await cache.put(home,copy);
}
self.addEventListener('install',event=>{
  event.waitUntil(fetch(home,{cache:'force-cache'}).then(remember).catch(()=>{}));
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.mode!=='navigate'||request.method!=='GET'||
     (request.url!==home&&request.url!==home+'index.html'))return;
  const network=fetch(request);
  event.waitUntil(network.then(remember).catch(()=>{}));
  // Explicit reloads always use the server. On a slow revisit, display the
  // previous loader while the new HTML is saved for the following visit.
  if(request.cache==='reload'||request.cache==='no-cache'){
    event.respondWith(network);
    return;
  }
  event.respondWith((async()=>{
    const fast=await Promise.race([network.catch(()=>null),timeout(900)]);
    if(fast?.ok)return fast;
    const cached=await caches.match(home,{cacheName}).catch(()=>null);
    return cached||network;
  })());
});
