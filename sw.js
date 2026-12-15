const VERSION='quenty-static-8-1'
const root='/Physics/',pub=root+'Astra/public/'
const files=[root,root+'index.html',root+'manifest.webmanifest',...['icon-180','icon-192','icon-512','maskable-512'].map(x=>root+x+'.png?v=q8'),
...['index.html','privacy.html','clouds-portrait.webp','style.css?v=q8','config.js?v=q8','app.js?v=q8','space.js?v=q8','mark.svg?v=q8','mark.svg','mark.svg?v=q2','terrain.js?v=3','latin.woff2','cyrillic.woff2','katex.min.css','katex.min.js'].map(x=>pub+x)]
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(cache=>cache.addAll(files.map(f=>new Request(f,{cache:'reload'}))))))
self.addEventListener('message',e=>{if(e.data==='update')self.skipWaiting()})
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('quenty-static-')&&key!==VERSION)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url)
 if(r.method!=='GET'||u.origin!==location.origin)return
 const path=u.pathname+u.search
 if(!files.includes(path))return
 e.respondWith(caches.open(VERSION).then(async c=>(await c.match(path))||fetch(r)))
})
