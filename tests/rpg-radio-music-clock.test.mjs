import test from "node:test";
import assert from "node:assert/strict";
import {radioMusicSlot,radioClipUrl,RADIO_MUSIC_EPOCH as epoch} from "../rpg/script/radio-music-clock.js";
import {STARLIGHT_EP2_PROMO} from "../rpg/script/radio-ads.js";
import {statSync} from "node:fs";
const tracks=["a","b","c","d","e"].map((t,i)=>({path:"audio/"+t+".mp3",title:t.toUpperCase(),durationSeconds:4+i}));
const station={id:"rock",tracks},other={id:"rock",tracks:[...tracks].reverse()};
test("two radios keep the same song and offset regardless of source array order, warm-up, or clock precision",()=>{
 for(const offset of [-90000,-15,0,3500,4000,30000,3600100,86520000]){
  const x=radioMusicSlot(station,epoch+offset+.9),y=radioMusicSlot(other,epoch+offset+.1);
  assert.deepEqual(x,y);assert.ok(x.offsetSeconds>=0&&x.offsetSeconds<x.track.durationSeconds);
  assert.equal(x.start+x.offsetSeconds*1000,epoch+offset);
 }
});
test("station ID, up-next, exact song, and commercial break occupy real shared audio slots",()=>{
 const x={id:"pop",tracks:[tracks[0]]};
 const brand={path:"/rpg/assets/radio/glowpop.mp3",title:"Glowpop FM",durationSeconds:1.25,stationId:true};
 const dj={path:"/rpg/assets/radio/dj/test.mp3",title:"Up next: A",durationSeconds:2.17,announcement:true};
 const ad={path:"/rpg/assets/radio/ad.mp3",title:"Ad",durationSeconds:5.125,ad:true};
 const presentation={ids:{pop:brand},dj:{"audio/a.mp3":dj},ads:[ad]};
 const one=radioMusicSlot(x,epoch,presentation);assert.equal(one.track,brand);assert.equal(one.end,epoch+1250);
 const two=radioMusicSlot(x,one.end,presentation);assert.equal(two.track,dj);assert.equal(two.end,epoch+3420);
 const song=radioMusicSlot(x,two.end+600,presentation);assert.equal(song.track,tracks[0]);assert.equal(song.offsetSeconds,.6);
 const four=radioMusicSlot(x,epoch+29680,presentation);assert.equal(four.track,ad);assert.equal(four.end,epoch+34805);
 assert.equal(radioMusicSlot(x,four.end,presentation).track,brand);
 assert.equal(radioClipUrl(dj,"https://example.test/rpg/script/radio.js"),"https://example.test/rpg/assets/radio/dj/test.mp3");
 assert.equal(radioClipUrl({...ad,path:"https://other.test/rpg/assets/radio/ad.mp3"},"https://example.test/rpg/script/radio.js"),null);
});
test("a replacement decoder cannot change the station clock by skipping a slot",()=>{
 const a=radioMusicSlot(station,epoch+300),b=radioMusicSlot(station,a.end+100);
 assert.notEqual(a.key,b.key);assert.equal(b.offsetSeconds,.1);
});
test("broadcast order varies by cycle without changing the shared slot lengths",()=>{
 const period=tracks.reduce((a,t)=>a+t.durationSeconds*1000,0);
 const first=Array.from({length:25},(_,k)=>radioMusicSlot(station,epoch+k*period).track.path);
 assert.ok(new Set(first).size>1);
});

test("a featured episode promo airs on every station without removing ordinary breaks",()=>{
 const ad={path:"/rpg/assets/radio/ad.mp3",ad:true,durationSeconds:5};
 const feature=STARLIGHT_EP2_PROMO;
 assert.ok(statSync(new URL(".."+feature.path,import.meta.url)).size>100000);
 assert.match(feature.text,/\[brightly\].*\[playfully\].*\[warmly\]/);
 for(const id of ["mix","faith","rock","starlight-radio","genre-foreign"]){
  const s={id,tracks:[tracks[0]]},p={ads:[ad],featuredPromo:feature};
  assert.equal(radioMusicSlot(s,epoch+16000,p).track,feature);
  assert.equal(radioMusicSlot(s,epoch+34400,p).track,ad);
  assert.equal(radioMusicSlot(s,epoch+39400,p).track,tracks[0]);
 }
});
