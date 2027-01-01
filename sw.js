// Newest version when online, saved copy when offline.
const C='gta6plan-37',F=['./','b4.woff2','b6.woff2','c6.woff2','c8i.woff2','icon-180.png','manifest.webmanifest','map-base.json','map-data.json','map.js','maplibre-gl-worker.js','maplibre-gl.css','maplibre-gl.js','photos.json','save.js','style.css','world.json'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x.startsWith('gta6plan-')||x.startsWith('gta6tiles-')&&x!=='gta6tiles-4').map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
if(u.pathname.includes('/tiles/'))return e.respondWith(caches.open('gta6tiles-4').then(c=>c.match(e.request).then(m=>m||fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r}))));
e.respondWith(fetch(e.request.url,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
