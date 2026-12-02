const C='akademi-iran-v114';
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

// کش‌اول: همیشه بدون اینترنت باز می‌شود؛ با اینترنت، نسخه‌ی جدید در پس‌زمینه ذخیره می‌شود.
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(
    caches.open(C).then(async c=>{
      const m=await c.match(e.request,{ignoreSearch:true});
      const net=fetch(e.request).then(r=>{
        if(r&&r.ok&&new URL(e.request.url).origin===location.origin)c.put(e.request,r.clone());
        return r;
      }).catch(()=>null);
      if(m){e.waitUntil(net);return m}
      const r=await net;
      if(r)return r;
      if(e.request.mode==='navigate'){
        return (await c.match('index.html',{ignoreSearch:true}))||(await c.match('./',{ignoreSearch:true}))||Response.error();
      }
      return Response.error();
    })
  );
});
