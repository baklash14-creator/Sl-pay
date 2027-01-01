// Opens at once from the copy on the phone, then fetches the newest files in the background for next time.
const CACHE="slpay-v63",FILES=["./","index.html","css/style.css","config.js","js/logos.js","js/qr.js","js/app.js","js/site.js","loans.js","converter.js","tickets.js","extras.js","kyc.js","push.js","invite.js","newyear.js","img/newyear-2027.jpg","manifest.json","icons/apple-touch-icon.png","pages/about.html","pages/personal.html","pages/business.html","pages/security.html","pages/pricing.html","pages/help.html","pages/download.html","pages/sitemap.html","icons/icon-192.png","img/hero.jpg","img/app-wallet.jpg","img/app-send.jpg","img/app-qr.jpg","img/s1.jpg","img/s2.jpg","img/s3.jpg","img/s4.jpg","img/s5.jpg"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener("fetch",e=>{if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
 const cached=caches.open(CACHE).then(c=>c.match(e.request,{ignoreSearch:e.request.mode==="navigate"}));
 const fresh=fetch(e.request,{cache:"no-cache"}).then(r=>{if(!r.ok)return r;const copy=r.clone();return caches.open(CACHE).then(c=>c.put(e.request,copy)).then(()=>r)});
 e.respondWith(cached.then(r=>r||fresh));
 e.waitUntil(fresh.catch(()=>{}))});

/* phone notifications */
self.addEventListener("push",e=>{let d={};try{d=e.data.json()}catch(x){}
 e.waitUntil(self.registration.showNotification(d.title||"SL Pay",{body:d.body||"You have a new notification.",icon:"icons/icon-192.png",tag:d.tag}))});
self.addEventListener("notificationclick",e=>{e.notification.close();
 e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(w=>w.length?w[0].focus():clients.openWindow("./")))});
