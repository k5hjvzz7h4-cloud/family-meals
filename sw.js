// Offline support: keeps the app files on the device.
// Uses the newest version when the connection is good, and the saved copy when it is off or slow.
const CACHE='meals-v12';
const FILES=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
const WAIT=3000; // milliseconds to wait for the network before using the saved copy
self.addEventListener('install',e=>{
  // each file is saved separately, so one missing file doesn't stop the rest
  e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(FILES.map(f=>c.add(new Request(f,{cache:'reload'}))))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('meals-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  const u=new URL(r.url);
  const font=u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com';
  if(u.origin!==location.origin&&!font)return; // cloud sign-in and data are never touched
  const saved=()=>caches.match(r,{ignoreSearch:u.origin===location.origin}).then(m=>m||(r.mode==='navigate'?caches.match('./index.html'):undefined));
  const net=fetch(r).then(res=>{
    if(res&&(res.ok||(font&&res.type==='opaque'))){const cp=res.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(r,cp)));}
    return res;
  });
  e.waitUntil(net.catch(()=>{}));
  e.respondWith(
    Promise.race([net,new Promise((_,no)=>setTimeout(no,WAIT))])
      .catch(()=>saved().then(m=>m||net))
  );
});
