const CACHE='tunnel-dip-v6-20261231a';
const PREFIX='tunnel-dip-v6-';
const ASSETS=['./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('message',event=>{if(event.data==='SKIP_WAITING')self.skipWaiting();});
self.addEventListener('message',event=>{
  if(event.data==='GET_VERSION'&&event.ports[0])event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    let files=await Promise.all(ASSETS.map(url=>cache.match(url)));
    if(!files.every(Boolean)){
      try{
        await cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})));
        files=await Promise.all(ASSETS.map(url=>cache.match(url)));
      }catch(e){ /* No connection. Keep the remaining files intact. */ }
    }
    event.ports[0].postMessage(files.every(Boolean)?CACHE:'');
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin)return;
  if(request.mode==='navigate'){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      const cached=await cache.match('./index.html');
      return cached||fetch(request);
    })());
  }else if(ASSETS.some(asset=>new URL(asset,self.registration.scope).pathname===url.pathname)){
    event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(request,{ignoreSearch:true}))||fetch(request)));
  }
});
