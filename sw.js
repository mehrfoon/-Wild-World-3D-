const CACHE='shahr-v29';
self.addEventListener('install',event=>{self.skipWaiting();});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim();})());});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;
 const path=new URL(req.url).pathname;
 if(!/\\.(glb|js|png|jpg|jpeg|webp|css|html)$/i.test(path))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  const isHtml=/\\.html$/i.test(path)||path.endsWith('/');
  const isModel=/\\.glb$/i.test(path);
  // Large 3D models use network-first: a stale or partially cached GLB
  // must never prevent GLTFLoader from receiving a complete response.
  if(isModel){
   try{
    const response=await fetch(req);
    if(response.ok&&response.type!=='opaque'){try{await cache.put(req,response.clone());}catch(e){}}
    return response;
   }catch(e){
    const cached=await cache.match(req);
    if(cached)return cached;
    throw e;
   }
  }
  if(isHtml){
   try{const response=await fetch(req);if(response.ok)await cache.put(req,response.clone());return response;}
   catch(e){const cached=await cache.match(req);if(cached)return cached;throw e;}
  }
  const cached=await cache.match(req);
  if(cached)return cached;
  const response=await fetch(req);
  if(response.ok&&response.type!=='opaque'){try{await cache.put(req,response.clone());}catch(e){}}
  return response;
 })());
});
