const cache='matcut-3.0.1'
const assets=['./','./index.html','./app.js?v=301','./quick.js?v=301','./film.js?v=301','./film.css?v=301','./voice.js','./editor.html','./shared.js','./tts.css','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png','./icon-maskable-512.png','./sample-ko.mp3','./natural.mp3','./news.mp3','./warm.mp3','./lively.mp3','./0.jpg','./1.jpg','./2.jpg','./3.jpg'].map(s=>new URL(s,self.registration.scope).href)
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(async c=>{await Promise.allSettled(assets.map(a=>c.add(a)));await self.skipWaiting()})))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('matcut-')&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const r=e.request
 if(r.method!=='GET'||!assets.includes(r.url))return
 e.respondWith(fetch(r).then(async response=>{if(response.ok&&!response.redirected){let cp=response.clone();await caches.open(cache).then(c=>c.put(r,cp)).catch(()=>{})}return response}).catch(()=>caches.match(r)))
})


