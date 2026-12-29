const CACHE='skinsync-shell-v1';
self.addEventListener('install',e=>{self.skipWaiting();});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const u=new URL(req.url);
  if(u.origin!==location.origin||u.pathname.startsWith('/api/')||u.pathname.startsWith('/uploads/'))return;
  e.respondWith(
    fetch(req).then(res=>{
      if(res&&res.status===200){const cp=res.clone();caches.open(CACHE).then(c=>c.put(req,cp)).catch(()=>{});}
      return res;
    }).catch(()=>caches.match(req))
  );
});
