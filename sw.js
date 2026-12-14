/* HOFFEN service worker. Caches only the public app shell.
   RULE for the backend stage: never cache /api/ responses or private report files. */
const V="hoffen-v1",SHELL=["./","index.html","offline.html","manifest.webmanifest","icons/icon-192.png","icons/icon-512.png","Hoffen-Rehab-Movement-Logo.webp"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);
if(r.method!=="GET"||u.origin!==location.origin||u.pathname.includes("/api/"))return;
if(r.mode==="navigate"){e.respondWith(fetch(r).then(x=>{const k=x.clone();caches.open(V).then(c=>c.put(r,k));return x}).catch(()=>caches.match(r).then(m=>m||caches.match("offline.html"))));return}
e.respondWith(caches.match(r).then(m=>{const n=fetch(r).then(x=>{if(x.ok){const k=x.clone();caches.open(V).then(c=>c.put(r,k))}return x}).catch(()=>m);return m||n}))});
