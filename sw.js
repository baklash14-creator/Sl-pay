// Network first, cached copy when offline.
const CACHE="slpay-v32",FILES=["./","index.html","css/style.css","config.js","js/logos.js","js/qr.js","js/app.js","loans.js","kyc.js","manifest.json","icons/icon-192.png","img/hero.jpg","img/s1.jpg","img/s2.jpg","img/s3.jpg","img/s4.jpg","img/s5.jpg"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener("fetch",e=>{if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return r}).catch(()=>caches.match(e.request)))});
