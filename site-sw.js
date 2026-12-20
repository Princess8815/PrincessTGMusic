const CACHE="ptg-public-v12";
const SHELL=["/app.html","/pages/mobile-games.html","/script/mobile-player.js","/script/mobile-player.js?v=playlist-view-2","/script/mobile-core.mjs?v=app-view-1","/script/app-audio-priority.js","/script/music-preroll.js","/script/music-upgrade-promo.js","/script/site-music-tabs.mjs","/script/mobile-core.mjs","/script/offline-membership.mjs","/script/membership-presentation.mjs","/script/membership-schedule.mjs","/script/membership-tiers.mjs","/script/firebase.js","/script/firebase-mode.js","/site.webmanifest","/ptg-app-icon-192.png","/ptg-app-icon-512.png","/ptg-app-icon-192.png?v=2","/ptg-app-icon-512.png?v=2"];
const SDK=["app","auth","firestore","functions","messaging"].map(n=>"https://www.gstatic.com/firebasejs/13.2.0/firebase-"+n+".js");
self.addEventListener("install",e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE);await c.addAll(SHELL);
  // Warm the SDK on the first online install, even before the page is controlled.
  await Promise.allSettled(SDK.map(async url=>{const r=await fetch(url,{mode:"cors"});if(r.ok&&!/private|no-store/i.test(r.headers.get("cache-control")||""))await c.put(url,r)}));
  await self.skipWaiting();
})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith("ptg-public-")&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener("fetch",e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=="GET"||r.headers.has("range")||r.headers.has("authorization")||(u.search&&!(u.origin===self.location.origin&&SHELL.includes(u.pathname+u.search))))return;
  const alias=u.origin===self.location.origin&&u.pathname==="/app";
  const shell=u.origin===self.location.origin&&(SHELL.includes(u.pathname+u.search)||alias);
  // Only immutable Firebase SDK JavaScript is cached across origins, never account requests or arbitrary pages.
  const sdk=u.origin==="https://www.gstatic.com"&&/^\/firebasejs\/13\.2\.0\/[\w.-]+\.js$/.test(u.pathname);
  if(!shell&&!sdk)return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    try{const v=await fetch(r);if(v.ok&&["basic","cors"].includes(v.type)&&!/private|no-store/i.test(v.headers.get("cache-control")||""))await c.put(r,v.clone());return v}
    catch{const cached=await c.match(r)||(alias?await c.match("/app.html"):null);if(cached)return alias||cached.redirected?new Response(await cached.blob(),{headers:cached.headers,status:200}):cached;return new Response("Offline resource unavailable.",{status:503,headers:{"Content-Type":"text/plain"}})}
  })());
});
self.addEventListener("push",e=>{let p;try{p=e.data.json()}catch{return}const n=p.data||p.notification||{};e.waitUntil((async()=>{
  // An open app shows the foreground message itself, avoiding duplicate banners.
  const windows=await self.clients.matchAll({type:"window",includeUncontrolled:true});
  if(windows.some(c=>c.visibilityState==="visible"&&/^\/app(?:\.html)?$/.test(new URL(c.url).pathname))) {
    for(const c of windows)if(c.visibilityState==="visible"&&/^\/app(?:\.html)?$/.test(new URL(c.url).pathname))c.postMessage({type:"ptg-push",title:n.title||"PrincessTG Creations",body:n.body||""});
    return;
  }
  await self.registration.showNotification(n.title||"PrincessTG Creations",{body:n.body||"",icon:"/ptg-app-icon-192.png",data:{url:"/app.html"}});
})())});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil((async()=>{const windows=await self.clients.matchAll({type:"window",includeUncontrolled:true});for(const c of windows)if(/^\/app(?:\.html)?$/.test(new URL(c.url).pathname)){await c.focus();return}await self.clients.openWindow("/app.html")})())});
