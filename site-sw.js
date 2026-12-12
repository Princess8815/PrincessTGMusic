const CACHE="ptg-public-v2";
const SHELL=["/app.html","/script/mobile-player.js","/script/mobile-core.mjs","/script/firebase.js","/script/firebase-mode.js","/site.webmanifest","/ptg-app-icon.svg"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL))));
self.addEventListener("activate",e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith("ptg-public-")&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener("fetch",e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=="GET"||r.headers.has("range")||r.headers.has("authorization")||u.search)return;
  const shell=u.origin===self.location.origin&&SHELL.includes(u.pathname);
  // Only immutable Firebase SDK JavaScript is cached across origins, never account requests or arbitrary pages.
  const sdk=u.origin==="https://www.gstatic.com"&&/^\/firebasejs\/13\.2\.0\/[\w.-]+\.js$/.test(u.pathname);
  if(!shell&&!sdk)return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    try{const v=await fetch(r);if(v.ok&&["basic","cors"].includes(v.type)&&!/private|no-store/i.test(v.headers.get("cache-control")||""))await c.put(r,v.clone());return v}
    catch{return await c.match(r)||new Response("Offline resource unavailable.",{status:503,headers:{"Content-Type":"text/plain"}})}
  })());
});
self.addEventListener("push",e=>{let p;try{p=e.data.json()}catch{return}const n=p.data||p.notification||{};e.waitUntil((async()=>{
  // An open app shows the foreground message itself, avoiding duplicate banners.
  const windows=await self.clients.matchAll({type:"window",includeUncontrolled:true});
  if(windows.some(c=>c.visibilityState==="visible"&&/^\/app(?:\.html)?$/.test(new URL(c.url).pathname))) {
    for(const c of windows)if(c.visibilityState==="visible"&&/^\/app(?:\.html)?$/.test(new URL(c.url).pathname))c.postMessage({type:"ptg-push",title:n.title||"PrincessTG Creations",body:n.body||""});
    return;
  }
  await self.registration.showNotification(n.title||"PrincessTG Creations",{body:n.body||"",icon:"/ptg-app-icon.svg",data:{url:"/app.html"}});
})())});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil((async()=>{const windows=await self.clients.matchAll({type:"window",includeUncontrolled:true});for(const c of windows)if(/^\/app(?:\.html)?$/.test(new URL(c.url).pathname)){await c.focus();return}await self.clients.openWindow("/app.html")})())});
