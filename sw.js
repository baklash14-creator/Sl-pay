// Maintenance: delete the saved app and load from the internet only.
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.map(k=>caches.delete(k)));
 await self.clients.claim();
 const tabs=await self.clients.matchAll({type:"window"});
 tabs.forEach(t=>t.navigate(t.url).catch(()=>{}));
})()));

/* phone notifications */
self.addEventListener("push",e=>{let d={};try{d=e.data.json()}catch(x){}
 e.waitUntil(self.registration.showNotification(d.title||"SL Pay",{body:d.body||"You have a new notification.",tag:d.tag}))});
self.addEventListener("notificationclick",e=>{e.notification.close();
 e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(w=>w.length?w[0].focus():clients.openWindow("./")))});
