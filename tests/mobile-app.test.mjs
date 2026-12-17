import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {acceptQueue,normalizeTrack,wrapIndex,cleanLibrary,isAppParent,categories} from "../script/mobile-core.mjs";
const require=createRequire(import.meta.url),push=require("../push-functions/push-core.cjs");
const origin="https://princesstg-creations.com",track={title:"Song",url:origin+"/audioPlayer/audio/Song.mp3"};
test("only valid local and Firebase audio URLs are accepted",()=>{
  assert.deepEqual(normalizeTrack(track,origin),track);
  assert.ok(normalizeTrack({title:"Remote",url:"https://firebasestorage.googleapis.com/v0/b/music-and-poetry.firebasestorage.app/o/audio%2FSong.mp3?alt=media"},origin));
  for(const url of ["https://evil.example/a.mp3",origin+"/audioPlayer/audio/file.html",origin+"/audioPlayer/audio/a%2Fb.mp3","javascript:alert(1)","https://firebasestorage.googleapis.com/v0/b/other/o/a.mp3"])assert.equal(normalizeTrack({title:"x",url},origin),null);
});
test("foreign or unverified private queues are rejected before replacement",()=>{
  const data={type:"ptg-play-queue",owner:"alice",tracks:[track],index:0};
  assert.equal(acceptQueue(data,origin,"bob",true),null);
  assert.equal(acceptQueue(data,origin,"alice",false),null);
  assert.equal(acceptQueue(data,origin,"guest",true),null);
  assert.deepEqual(acceptQueue(data,origin,"alice",true).tracks,[track]);
});
test("queue preserves selected valid track after filtering and wraps indices",()=>{
  const second={...track,title:"Second",url:origin+"/audioPlayer/audio/Second.mp3"};
  const q=acceptQueue({type:"ptg-play-queue",tracks:[{},track,second],index:2},origin,"guest",false);
  assert.equal(q.index,1);assert.equal(wrapIndex(-4,3),2);assert.equal(wrapIndex(3,3),0);assert.equal(wrapIndex(0,0),0);
});
test("malformed library and unsafe tracks are dropped",()=>{
  const lib=cleanLibrary(JSON.parse('{"__proto__":{"owner":"alice","name":"x","tracks":[]},"a":{"owner":"guest","name":"x","tracks":[]}}'),origin);
  assert.equal(Object.getPrototypeOf(lib),null);assert.equal(Object.keys(lib).length,0);
  assert.equal(cleanLibrary({a:{owner:"alice",name:"x",tracks:[track]}},origin).a.tracks.length,1);
});
test("only same-origin app shell controls embedded playback",()=>{
  const win={location:{origin},parent:{location:{origin,pathname:"/app"}}};assert.equal(isAppParent(win),true);
  win.parent.location.pathname="/other";assert.equal(isAppParent(win),false);
  win.parent=win;assert.equal(isAppParent(win),false);
});
test("push preference contract matches client and rejects invalid inputs",()=>{
  assert.deepEqual(categories,push.categories);assert.deepEqual(push.preferences(["songs","songs"]),["songs"]);
  assert.throws(()=>push.preferences(["unknown"]));assert.throws(()=>push.tokenId("short"));
  assert.match(push.tokenId("a".repeat(30)),/^[a-f0-9]{64}$/);
});
test("broadcast validation, staff authorization and stale token handling",()=>{
  assert.deepEqual(push.announcement({category:"songs",title:" title ",body:" body "}),{category:"songs",title:"title",body:"body"});
  assert.throws(()=>push.announcement({category:"songs",title:" ",body:"x"}));assert.throws(()=>push.announcement({category:"songs",title:"x",body:" "}));
  assert.equal(push.staff({role:"owner"}),true);assert.equal(push.staff({role:"admin",status:"suspended"}),false);assert.equal(push.staff({role:"member"}),false);
  assert.equal(push.expired("messaging/registration-token-not-registered"),true);assert.equal(push.expired("messaging/internal-error"),false);
});

test("playlist app view stays scoped to the same-origin shell and games cannot drive the player",async()=>{
  const {isAppMusicRoute,isAppPlaylistView}=await import("../script/mobile-core.mjs");
  const win={location:{origin,search:"?view=app-playlists"},parent:{location:{origin,pathname:"/app/"}}};
  assert.equal(isAppPlaylistView(win),true);
  win.parent.location.origin="https://different.example";
  assert.equal(isAppPlaylistView(win),false);
  for(const p of ["/pages/profile","/pages/profile.html","/audioPlayer/","/audioPlayer/index.html"])assert.equal(isAppMusicRoute(p),true);
  for(const p of ["/","/rpg/","/pages/mobile-games.html","/pages/video-studio.html","/audioPlayer/pages/song.html"])assert.equal(isAppMusicRoute(p),false);
});
