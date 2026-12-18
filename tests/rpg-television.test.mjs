import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {tvGuide,tvGuideTime,tvBroadcastAt,tvLineupSlates,TV_SHOWS,TV_SETS,TV_CHANNELS,tvChannelStep,TV_BREAKS} from "../rpg/script/tv-guide.js";
import {PRINCESSTG_MUSIC_VIDEOS} from "../rpg/script/tv-princesstg.js";
import {URIAH_MOVIES} from "../rpg/script/tv-uriah.js";
import {POKEMON_TV_EPISODES} from "../rpg/script/tv-pokemon.js";
import {COMEDY_EPISODES} from "../rpg/script/tv-comedy-lineup.js";
import {comedyCueAt} from "../rpg/script/tv-comedy.js";
import {nearbyTV,tvTuningPose} from "../rpg/script/television.js";
import {loadWorld,canOccupy} from "../rpg/script/world.js";
import {axkeaFurniture,dailyFurniture,FURNITURE,normalizeConstruction} from "../rpg/script/construction.js";
import {furnitureModel} from "../rpg/script/furniture-3d.js";

test("Channel 1 lists exact five-minute show starts and fills every gap to midnight",()=>{
 const guide=tvGuide(100);
 assert.equal(guide[0].start,0);assert.equal(guide.at(-1).end,86400);
 assert(guide.every((slot,i)=>slot.end>slot.start&&(!i||slot.start===guide[i-1].end)));
 assert(guide.filter(s=>s.kind==="video").every(s=>s.start%300===0&&s.end-s.start===s.seconds));
 assert.equal(tvGuideTime(86400),"12:00 AM");
 assert.equal(tvGuideTime(29400),"8:10 AM");
 assert.equal(TV_CHANNELS.length,5);assert.equal(tvChannelStep(4,1),5);assert.equal(tvChannelStep(5,1),1);assert.equal(tvChannelStep(1,-1),5);assert.equal(tvChannelStep(2,1),3);assert.equal(tvChannelStep(3,1),4);assert.equal(tvChannelStep(1,1),2);assert.equal(tvChannelStep(2,-1),1);
 assert.equal(tvChannelStep(1,1,[{number:1},{number:2}]),2);
 assert.equal(tvChannelStep(2,-1,[{number:1},{number:2}]),1);
});
test("station breaks end at the scheduled boundary regardless of player time, and Central midnight resets",()=>{
 const midnight=Date.parse("2026-12-18T06:00:00Z");
 const before=tvBroadcastAt(midnight-250),after=tvBroadcastAt(midnight);
 assert.notEqual(before.day,after.day);assert.equal(after.elapsed,0);
 assert.equal(after.slot.kind,"video");assert.equal(after.slot.start,0);
 const breakStart=midnight+after.slot.seconds*1000;
 assert.equal(tvBroadcastAt(breakStart).slot.kind,"break");
 const next=tvBroadcastAt(breakStart).slot.end;
 assert.equal(tvBroadcastAt(midnight+next*1000-10).slot.kind,"break");
 assert.equal(tvBroadcastAt(midnight+next*1000).slot.kind,"video");
 assert.equal(tvBroadcastAt(midnight+next*1000).elapsed,0);
 const summer=tvBroadcastAt(Date.parse("2027-07-01T05:00:00Z"));
 assert.equal(summer.elapsed,0);assert.equal(summer.slot.start,0);
});
test("free store TV works without ownership; all store models render and save",async()=>{
 const oldFetch=globalThis.fetch,oldWarn=console.warn;
 globalThis.fetch=async url=>new Response(await readFile(new URL(url)));console.warn=()=>{};
 try{
  const w=await loadWorld({placements:false}),room=w.interiors.shop;
  const demo=room.furniture.find(f=>f.tvKind),t=w.tileSize;
  assert.equal(demo.tvKind,"bargain_tv");assert.equal(canOccupy(room,8.5*t,3.5*t,11),false);
  const g={world:w,scene:room,player:{x:8.5*t,y:4.5*t,mapId:"shop",facing:"up"}};
  assert.equal(nearbyTV(g).set.id,demo.id);assert.equal(nearbyTV(g).pose.yaw,0);
  assert.equal(nearbyTV({...g,player:{...g.player,facing:"down"}}),null);
  assert.equal(tvTuningPose({...g.player,y:2.5*t,facing:"down"},{...demo,kind:"bargain_tv"},t),null);
  assert.equal(w.shopStock.furniture_bargain_tv.price,35);
  assert.ok(!w.shopStock.furniture_reef_tv);
  assert.deepEqual(axkeaFurniture(0).slice(-2),["reef_tv","starlight_tv"]);assert.equal(dailyFurniture(0).length,10);
  for(const [kind,s] of Object.entries(TV_SETS)){
   const pieces=[];
   assert.ok(w.items["furniture_"+kind]);assert.equal(FURNITURE[kind].walkable,false);
   furnitureModel((...row)=>pieces.push(row),s.name,0,0,0,s.w,s.h);
   assert.ok(pieces.length>=7);assert.ok(pieces.every(x=>x.slice(2).every(Number.isFinite)));
   const record={id:kind,kind,scene:"house",x:3,y:3,rotation:0};
   assert.equal(normalizeConstruction({furniture:[record]}).furniture[0].kind,kind);
  }
  for(const promo of TV_BREAKS){if(promo.audio)await readFile(new URL("../rpg/assets/radio/"+promo.audio,import.meta.url));if(promo.model)await readFile(new URL("../rpg/assets/models/"+promo.model,import.meta.url));}
 }finally{globalThis.fetch=oldFetch;console.warn=oldWarn;}
});

test("the TV guide stays continuous on both Central daylight-saving transition days",()=>{
 const spring=tvBroadcastAt(Date.parse("2027-03-14T06:00:00Z")),fall=tvBroadcastAt(Date.parse("2027-11-07T05:00:00Z"));
 assert.equal(spring.nextMidnight-spring.dayStart,23*3600000);
 assert.equal(fall.nextMidnight-fall.dayStart,25*3600000);
 const first=tvBroadcastAt(Date.parse("2027-11-07T06:30:00Z")),second=tvBroadcastAt(Date.parse("2027-11-07T07:30:00Z"));
 assert.equal(second.seconds-first.seconds,3600);
});

test("Channel 1 schedules the entire verified library across a rotation without replaying a title on the same day",()=>{
 assert(TV_SHOWS.length>=100);
 const distinct=new Set(TV_SHOWS.map(s=>s.id));
 assert.equal(distinct.size,TV_SHOWS.length);
 assert(TV_SHOWS.every(s=>/^[A-Za-z0-9_-]{11}$/.test(s.id)&&s.title&&s.seconds>0));
 const slates=tvLineupSlates(),seen=new Set();
 assert(slates.length>=2);
 for(let day=0;day<slates.length;day++){
  const today=tvGuide(day,TV_SHOWS,82800).filter(slot=>slot.kind==="video");
  const ids=new Set(today.map(slot=>slot.id));
  assert.equal(ids.size,today.length);
  for(const s of slates[day])assert(ids.has(s.id),s.id);
  for(const id of ids)seen.add(id);
 }
 assert.deepEqual(seen,distinct);
});

test("Channel 2 schedules only PrincessTG music videos and syncs to Central midnight",()=>{
 const midnight=Date.parse("2026-12-18T06:00:00Z");
 const a=tvBroadcastAt(midnight,1),b=tvBroadcastAt(midnight,2),ids=new Set(PRINCESSTG_MUSIC_VIDEOS.map(v=>v.id));
 assert.notEqual(a.key,b.key);assert.equal(b.elapsed,0);assert.equal(b.slot.kind,"video");
 assert(b.guide.filter(v=>v.kind==="video").every(v=>ids.has(v.id)));
 assert.deepEqual(new Set(b.guide.filter(v=>v.kind==="video").map(v=>v.id)),ids);
 assert.notEqual(tvBroadcastAt(midnight+86400000,2).slot.id,b.slot.id);
});

test("Channel 3 carries Uriah uploads and joins movies at the scheduled offset",()=>{
 const midnight=Date.parse("2026-12-18T06:00:00Z");
 const {guide}=tvBroadcastAt(midnight,3),videos=guide.filter(v=>v.kind==="video");
 assert.deepEqual(new Set(videos.map(v=>v.id)),new Set(URIAH_MOVIES.map(v=>v.id)));
 const movie=videos.find(v=>v.seconds>3600),live=tvBroadcastAt(midnight+(movie.start+1227)*1000,3);
 assert.equal(live.slot.id,movie.id);assert.equal(live.elapsed,1227);
 assert.equal(tvBroadcastAt(midnight+movie.end*1000,3).slot.kind,"break");
});

test("Channel 4 schedules the whole verified official Pok\u00e9mon TV library",()=>{
 const midnight=Date.parse("2026-12-18T06:00:00Z");
 const all=new Set(POKEMON_TV_EPISODES.map(v=>v.id)),seen=new Set();
 assert.equal(all.size,46);assert.equal(all.size,POKEMON_TV_EPISODES.length);assert(!all.has("cM4XO3WBExc"));
 assert(POKEMON_TV_EPISODES.every(v=>/full episode/i.test(v.title)&&v.seconds>=1080&&v.seconds<=2100));
 for(let day=0;day<tvLineupSlates(POKEMON_TV_EPISODES).length;day++){
  const now=midnight+day*86400000,live=tvBroadcastAt(now,4);
  assert.equal(live.elapsed,0);assert.equal(live.slot.kind,"video");
  for(const slot of live.guide)if(slot.kind==="video"){assert(all.has(slot.id));seen.add(slot.id);}
 }
 assert.deepEqual(seen,all);
});

test("Channel 5 plays the three original half-hour episodes with timed captions",()=>{
 const midnight=Date.parse("2026-12-18T06:00:00Z"),guide=tvBroadcastAt(midnight,5).guide;
 assert.equal(COMEDY_EPISODES.length,3);
 assert.equal(guide.length,48);
 assert(guide.every((v,i)=>v.local&&v.start===i*1800&&v.end-v.start===1800));
 assert.equal(new Set(guide.map(v=>v.id)).size,3);
 for(const v of COMEDY_EPISODES){
  assert.equal(v.seconds,1800);assert(v.cues.length>150);
  assert(v.cues.every((cue,i)=>cue.start>=0&&cue.end<=1800&&cue.end>cue.start&&(!i||cue.start>=v.cues[i-1].start)));
  assert.deepEqual(comedyCueAt(v.cues,(v.cues[0].start+v.cues[0].end)/2),v.cues[0]);
 }
 const next=tvBroadcastAt(midnight+1800000,5);assert.equal(next.elapsed,0);assert.notEqual(next.slot.id,guide[0].id);
});

test("TV power and last channel survive a save and belong to each individual set",async()=>{
 const {tvStateFor,storeTVState,tvStandbyGlass}=await import("../rpg/script/tv-sets.js");
 const g={featureState:{},player:{}};const a={id:"owned1",kind:"bargain_tv",x:4,y:4},other={...a,id:"owned2"},demo={...a,tvKind:"bargain_tv",scene:"shop"};
 assert.deepEqual(tvStateFor(g.featureState.television,a),{on:false,channel:1});
 storeTVState(g,a,{on:true,channel:5});storeTVState(g,a,{on:false,channel:5});
 const saved=JSON.parse(JSON.stringify(g.featureState)).television;
 assert.deepEqual(tvStateFor(saved,a),{on:false,channel:5});
 assert.deepEqual(tvStateFor(saved,other),{on:false,channel:1});
 assert.deepEqual(tvStateFor(saved,demo),{on:false,channel:1});
 assert.equal(g.player.tvDisplayRevision,2);
 assert.ok(Math.abs(tvStandbyGlass({...a,rotation:1},()=>2).y-2.79)<1e-9);
});
