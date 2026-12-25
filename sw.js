const C='akademi-iran-v196';
const CORE=['./','index.html','manifest.json','icon-192.png','icon-512.png'];

self.addEventListener('install',e=>{
  e.waitUntil(
    caches.open(C)
      .then(c=>Promise.all(CORE.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{}))))
      .then(()=>self.skipWaiting())
  );
});

self.addEventListener('activate',e=>{
  e.waitUntil(
    caches.keys()
      .then(k=>Promise.all(k.filter(x=>x.startsWith('akademi-iran-')&&x!==C).map(x=>caches.delete(x))))
      .then(()=>self.clients.claim())
  );
});

// HTML/navigation: network-first so updates always show; other assets: cache-first
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  const isNav=e.request.mode==='navigate'||url.pathname.endsWith('.html')||url.pathname.endsWith('/');
  if(isNav){
    e.respondWith(
      fetch(e.request).then(r=>{
        if(r&&r.ok){const c=r.clone();caches.open(C).then(cache=>cache.put(e.request,c)).catch(()=>{})}
        return r;
      }).catch(async()=>{
        const c=await caches.open(C);
        return (await c.match(e.request,{ignoreSearch:true}))||(await c.match('index.html',{ignoreSearch:true}))||(await c.match('./',{ignoreSearch:true}))||Response.error();
      })
    );
    return;
  }
  e.respondWith(
    caches.open(C).then(async c=>{
      const m=await c.match(e.request,{ignoreSearch:true});
      const net=fetch(e.request).then(r=>{
        if(r&&r.ok&&url.origin===location.origin)c.put(e.request,r.clone());
        return r;
      }).catch(()=>null);
      if(m){e.waitUntil(net);return m}
      const r=await net;
      return r||Response.error();
    })
  );
});
