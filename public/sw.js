'use strict';
const CACHE='dietmate-v4-shell-3', BASE=self.registration.scope, HOME=new URL('index.html',BASE).href;
const ASSETS=['index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable.png','shop-assist.js?v=42'].map(x=>new URL(x,BASE).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('dietmate-v')&&k.includes('-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin)return;if(r.mode==='navigate'&&(u.href===BASE||u.href===HOME||u.pathname===new URL(HOME).pathname)){e.respondWith(fetch(r).then(async x=>{if(x.ok){const c=await caches.open(CACHE);await c.put(HOME,x.clone())}return x}).catch(()=>caches.match(HOME)));return}if(ASSETS.includes(u.href)){e.respondWith(caches.match(r).then(x=>x||fetch(r)));}});
