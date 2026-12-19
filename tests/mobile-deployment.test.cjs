const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),{spawnSync}=require("node:child_process");
const root=path.resolve(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p));
test("mobile scripts parse on the supported Node runtime",()=>{
  for(const p of ["site-sw.js","script/mobile-player.js","script/mobile-core.mjs","push-functions/index.js","push-functions/push-core.cjs","audioPlayer/script/main.js","script/profile-playlists.js"]){
    const r=spawnSync(process.execPath,["--check",path.join(root,p)],{encoding:"utf8"});
    assert.equal(r.status,0,p+" "+r.stderr);
  }
});
test("manifest includes real correctly sized PNG install icons and the app shell",()=>{
  const m=JSON.parse(read("site.webmanifest"));assert.equal(m.start_url,"/app.html");assert.equal(m.scope,"/");assert.equal(m.display,"standalone");
  for(const size of [192,512]){
    const icon=m.icons.find(i=>i.sizes===size+"x"+size);assert.equal(icon.type,"image/png");
    const bytes=read(icon.src.slice(1).split("?")[0]);assert.equal(bytes.subarray(0,8).toString("hex"),"89504e470d0a1a0a");assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size);
  }
  assert.match(read("app.html").toString(),/src="\/script\/mobile-player\.js(?:\?[^"]+)?"/);
});
test("service worker does not intercept private pages, API requests or audio ranges",async()=>{
  const handlers={},origin="https://princesstg-creations.com";
  const self={location:{origin},addEventListener:(name,fn)=>handlers[name]=fn};
  vm.runInNewContext(read("site-sw.js").toString(),{self,URL,Response,caches:{open:async()=>({match:async()=>null})},fetch:async()=>{throw Error("offline")}});
  async function check(url,method="GET",headers={}){
    let response;
    handlers.fetch({request:{url,method,headers:new Headers(headers)},respondWith:p=>response=p});
    return response?await response:null;
  }
  for(const p of ["/pages/profile.html","/pages/app-playlists","/script/app-playlists-ui.js","/push-admin.html","/api/private","/audioPlayer/audio/song.mp3","/app.html?private=x"])assert.equal(await check(origin+p),null);
  assert.equal(await check(origin+"/app.html","POST"),null);
  assert.equal(await check(origin+"/app.html","GET",{Authorization:"Bearer private"}),null);
  assert.equal(await check(origin+"/app.html","GET",{Range:"bytes=0-10"}),null);
  assert.equal(await check("https://evil.example/a.js"),null);
  assert.equal((await check(origin+"/app.html")).status,503);
  assert.equal((await check(origin+"/app")).status,503);
  assert.equal((await check("https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js")).status,503);
});
test("push callables enforce authentication, owner-only deregistration and staff-only broadcasting",async()=>{
  const data=new Map(),users=new Map([["admin",{role:"admin",status:"active"}],["member",{role:"member"}]]);
  const ref=id=>({id,set:async value=>data.set(id,value),get:async()=>({data:()=>data.get(id)})});
  let sends=0;
  const db={collection:name=>name==="users"?{doc:id=>({get:async()=>({data:()=>users.get(id)})})}:{doc:ref,where:()=>({orderBy:()=>({limit:()=>({get:async()=>({empty:true})})})})},runTransaction:async fn=>fn({get:d=>d.get(),delete:d=>data.delete(d.id)})};
  class HttpsError extends Error{constructor(code,message){super(message);this.code=code}}
  const exports={};
  const actualRequire=require("node:module").createRequire(path.join(root,"push-functions/index.js"));
  const mods={"firebase-functions/v2/https":{onCall:(...args)=>args.at(-1),HttpsError},"firebase-admin/app":{initializeApp(){}}, "firebase-admin/firestore":{getFirestore:()=>db,FieldValue:{serverTimestamp:()=>0}},"firebase-admin/messaging":{getMessaging:()=>({sendEachForMulticast:()=>{sends++;throw Error("unexpected send")}})}};
  vm.runInNewContext(read("push-functions/index.js").toString(),{exports,require:n=>mods[n]||actualRequire(n),console});
  const token="test-token-".repeat(3),payload={token,preferences:["songs"]},as=(uid,data)=>({auth:{uid},data});
  await assert.rejects(exports.registerPush({data:payload}),e=>e.code==="unauthenticated");
  await assert.rejects(exports.registerPush(as("member",{token,preferences:["unknown"]})),e=>e.code==="invalid-argument");
  await exports.registerPush(as("member",payload));assert.equal(data.size,1);
  assert.equal((await exports.getPushPreferences(as("member",{token}))).preferences[0],"songs");
  assert.equal((await exports.getPushPreferences(as("admin",{token}))).preferences.length,0);
  await exports.unregisterPush(as("admin",{token}));assert.equal(data.size,1);
  await assert.rejects(exports.sendPush(as("member",{category:"songs",title:"Hi",body:"Test"})),e=>e.code==="permission-denied");
  await assert.rejects(exports.sendPush(as("admin",{category:"unknown",title:"Hi",body:"Test"})),e=>e.code==="invalid-argument");
  const result=await exports.sendPush(as("admin",{category:"songs",title:"Hi",body:"Test"}));assert.equal(result.sent,0);assert.equal(sends,0);
  await exports.unregisterPush(as("member",{token}));assert.equal(data.size,0);
});

test("mobile player starts collapsed and toggling never changes the audio or queue",()=>{
  const source=read("script/mobile-player.js").toString();
  const markup=JSON.parse(source.match(/^root\.innerHTML=(.*);$/m)[1]);
  assert.match(markup,/<div id="player-panel" hidden>/);
  assert.match(markup,/aria-expanded="false" aria-controls="player-panel"/);
  assert.equal((markup.match(/<audio\b/g)||[]).length,1);
  assert.match(markup,/id="mini-play"/);assert.match(markup,/id="mini-next"/);
  const els=Object.fromEntries(["player-panel","player-toggle","player-chevron","player-close"].map(id=>[id,{hidden:true,attrs:{},setAttribute(k,v){this.attrs[k]=v},focus(){this.focused=true}}]));
  const audio={paused:false,src:"song.mp3"},queue=["song.mp3"];
  const segment=source.slice(source.indexOf("function setPlayerExpanded("),source.indexOf("function togglePlayback("));
  vm.runInNewContext(segment,{$:id=>els[id],audio,queue});
  els["player-toggle"].onclick();assert.equal(els["player-panel"].hidden,false);assert.equal(els["player-toggle"].attrs["aria-expanded"],"true");
  els["player-close"].onclick();assert.equal(els["player-panel"].hidden,true);assert.equal(els["player-toggle"].attrs["aria-expanded"],"false");assert.equal(els["player-toggle"].focused,true);
  assert.equal(audio.paused,false);assert.equal(audio.src,"song.mp3");assert.deepEqual(queue,["song.mp3"]);
});

test("download failures expose reasons and the progress UI is outside the collapsed player",()=>{const s=read("script/mobile-player.js").toString();const m=JSON.parse(s.match(/^root\.innerHTML=(.*);$/m)[1]);for(const id of ["download-meter","download-resume","download-cancel","download-view","download-result"])assert.ok(m.includes('id="'+id+'"'));assert.match(s,/j\.failed\.push\(\{\.\.\.t,error:/);assert.match(s,/check Firebase Storage CORS/);assert.match(s,/Offline encryption failed/);assert.match(s,/Offline storage write failed/);assert.match(s,/if\(offlineUrls\.has\(t\.url\)\)continue/);});

test("playlist song lists default closed and each row can request its own download",()=>{const h=read("pages/profile.html").toString(),s=read("script/profile-playlists.js").toString();assert.match(h,/<details id="profile-playlist-track-section" class="playlist-track-section">/);assert.ok(s.includes('download.addEventListener("click",()=>requestPlaylistDownload(playlist))'));assert.ok(s.includes('const keys=p.tracks.filter(k=>audioPaths.includes(k))'));assert.ok(s.includes('if(!playlist||!$("profile-playlist-track-section").open)return;'));});

test("mobile games menu lists all game categories and links to existing pages",()=>{const h=read("pages/mobile-games.html").toString();assert.match(read("app.html").toString(),/data-page="\/pages\/mobile-games.html">Games/);for(const href of [...h.matchAll(/href="(\/[^"]+\.html)"/g)].map(m=>m[1]))assert.ok(read(href.slice(1)).length);assert.equal((h.match(/class="game"/g)||[]).length,16);assert.equal((h.match(/<section>/g)||[]).length,7);assert.match(h,/Idle Games.*axolotl-civilisation\.html.*Alpha 0\.0\.1/);});

test("app playlist page uses the shared library without loading unrelated profile tools",()=>{
 const {appPlaylistPage}=require("../build-site.cjs");
 const html=appPlaylistPage(read("pages/profile.html").toString());
 assert.match(read("app.html").toString(),/data-page="\/pages\/app-playlists">My Playlists/);
 assert.match(html,/<h2>My Playlists<\/h2>/);
 assert.match(html,/id="profile-playlist-refresh"/);
 assert.match(html,/src="\.\.\/script\/app-playlists-ui\.js"/);
 assert.doesNotMatch(html,/profile-tabs\.js|src="[^"]*\/profile\.js"|id="profile-tab-account"|role="tabpanel"/);
});
