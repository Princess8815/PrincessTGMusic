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

test("song passes contain each recording once and bound repeat spacing across shuffled boundaries",()=>{
 const songs=Array.from({length:68},(_,i)=>({path:"audio/Unique-"+i+".mp3",title:"Unique "+i,durationSeconds:180+i}));
 const s={id:"custom-metal-spacing",tracks:songs},other={id:s.id,tracks:[...songs].reverse()};
 const p={ads:[{path:"/rpg/assets/radio/legacy.mp3",ad:true,durationSeconds:5}],rotationAds:[{path:"/rpg/assets/radio/assigned.mp3",ad:true,durationSeconds:70.19}]};
 let t=epoch,index=0,adCount=0,assigned=0;const recent=new Map(),passes=[];
 while(index<68*30){
  const slot=radioMusicSlot(s,t,p);assert.equal(slot.start,t);assert.deepEqual(slot,radioMusicSlot(other,t,p));t=slot.end;
  if(slot.track.ad){assert.equal(index%4,0);adCount++;if(slot.track.path.endsWith("assigned.mp3"))assigned++;continue;}
  const path=slot.track.path;
  if(recent.has(path))assert.ok(index-recent.get(path)>=57,"at least 56 intervening songs");
  recent.set(path,index);
  const pass=Math.floor(index/68);(passes[pass]??=[]).push(path);index++;
 }
 for(const pass of passes)assert.equal(new Set(pass).size,68);
 assert.ok(new Set(passes.map(pass=>pass.join("|"))).size>1,"passes still vary");
 assert.equal(adCount,Math.floor((index-1)/4),"no additional commercial break");
 assert.ok(assigned>0&&assigned<adCount);
});

test("equivalent recording aliases cannot be selected twice in a pass",()=>{
 const a={path:"audio/Alpha.mp3",title:"Alpha",durationSeconds:30,id:"recording-1"};
 const alias={path:"audio/%41lpha.mp3",title:"Alpha copy",durationSeconds:30,url:"https://firebasestorage.googleapis.com/v0/b/example/o/audio%2FAlpha.mp3?alt=media&token=old"};
 const alias2={path:"audio/Alternate.mp3",title:"different path",durationSeconds:30,id:"recording-1",audioUrl:"https://firebasestorage.googleapis.com/v0/b/example/o/audio%2FAlpha.mp3?alt=media&token=new"};
 const b={path:"audio/Beta.mp3",title:"Alpha",durationSeconds:30,id:"recording-2"};
 const s={id:"aliases",tracks:[a,alias,alias2,b]};
 let t=epoch;const pass=[];
 for(let i=0;i<4;i++){const z=radioMusicSlot(s,t);pass.push(z.track.path);t=z.end;}
 assert.equal(new Set(pass).size,2);assert.equal(new Set(pass.slice(0,2)).size,2);
 assert.ok(pass.includes(b.path),"a separate recording with the same title is not discarded");
});
