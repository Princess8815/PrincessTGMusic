import test from "node:test";
import assert from "node:assert/strict";
import {readShow,wallTime,stationOccurrences,showTimeline,radioShowSlot,validateShowSchedule,beforeShowSlot,showAudioUrl} from "../rpg/script/radio-show-schedule.js";
import {createCanonicalRadioSlot} from "../rpg/script/radio-show-canonical.js";
import {radioProfile,brandStation,RADIO_BRANDS} from "../rpg/script/radio-branding.js";
const tracks=Array.from({length:22},(_,i)=>({path:"audio/Track "+i+".mp3",title:"Track "+i,durationSeconds:60+i}));
const clip={type:"audio",path:"radio-shows/abcde12345.mp3",title:"Intro",durationSeconds:20};
const a={station:"metal",zone:"America/Chicago",date:"2026-12-24",time:"10:30",repeat:"weekly",until:"",encore:false};
const fixture=(x={})=>({id:"show-abcd1234",title:"Morning Show",segments:[clip,{type:"music"},{type:"song",...tracks[5]},{type:"music"}],airings:[a],pools:{metal:tracks},...x});
test("names and genre hints route on unchanged id; staff overrides only display metadata",()=>{
 const ids=Object.keys(RADIO_BRANDS);
 assert.equal(new Set(ids.map(id=>radioProfile(id,id).name)).size,ids.length);
 assert.equal(radioProfile("custom-ptg-metal-wcgyg5","PTG Metal").name,"Havoc 106.7");
 const record={id:"metal",tracks};const change=brandStation(record,{metal:{name:"Radio Steel",genreHint:"Hard rock"}});
 assert.equal(change.id,"metal");assert.equal(change.tracks,tracks);assert.equal(change.label,"Radio Steel");assert.equal(change.genreHint,"Hard rock");
});
test("IANA Central DST spring gap skipped, repeated autumn hour picks first, 7 PM correct year round",()=>{
 assert.equal(wallTime("2027-03-14","19:00","America/Chicago"),Date.UTC(2027,2,15,0));
 assert.equal(wallTime("2027-11-07","19:00","America/Chicago"),Date.UTC(2027,10,8,1));
 assert.ok(Number.isNaN(wallTime("2027-03-14","02:30","America/Chicago")));
 assert.equal(wallTime("2027-11-07","01:30","America/Chicago"),Date.UTC(2027,10,7,6,30));
 assert.ok(Number.isNaN(wallTime("2027-02-30","10:00","America/Chicago")));
});
test("weekly/monthly/one-shot and stop dates, encore on another station",()=>{
 const raw=fixture({airings:[{...a,until:"2026-12-31"},{...a,station:"rock",repeat:"once",encore:true}],pools:{metal:tracks,rock:tracks}});
 assert.equal(stationOccurrences([raw],"metal",Date.UTC(2026,11,23),Date.UTC(2027,0,20)).length,2);
 assert.equal(stationOccurrences([raw],"rock",Date.UTC(2026,11,23),Date.UTC(2027,0,20)).length,1);
 const monthly=fixture({airings:[{...a,date:"2027-01-31",repeat:"monthly"}]});
 assert.deepEqual(stationOccurrences([monthly],"metal",Date.UTC(2027,0,1),Date.UTC(2027,3,30)).map(s=>new Date(s.start).getUTCMonth()),[0,2]);
});
test("ordered clip + rotation + chosen song + rotation, deterministic offsets and no repeated normal music",()=>{
 const raw=fixture(),at=wallTime(a.date,a.time,a.zone),o=stationOccurrences([raw],"metal",at,at)[0];
 const history=ms=>{const q=Math.floor(ms/60000);return {key:String(q),start:q*60000,end:(q+1)*60000,track:tracks[(q%tracks.length+tracks.length)%tracks.length]};};
 const rows=showTimeline(o,history);
 assert.equal(rows[0].track.path,clip.path);assert.equal(rows[2].track.path,tracks[5].path);
 assert.equal(new Set(rows.filter(r=>!r.track.program).map(r=>r.track.path)).size,3);
 for(let i=1;i<rows.length;i++)assert.equal(rows[i-1].end,rows[i].start);
 const clone=structuredClone(raw),other=stationOccurrences([clone],"metal",at,at)[0];assert.deepEqual(showTimeline(other,history),rows);
 const one=radioShowSlot({id:"metal"},rows[1].start+5000,[raw],history).slot;
 const two=radioShowSlot({id:"metal"},rows[1].start+8000,[clone],history).slot;
 assert.equal(one.key,two.key);assert.equal(one.track.path,two.track.path);assert.equal(one.offsetSeconds,5);assert.equal(two.offsetSeconds,8);
 assert.equal(radioShowSlot({id:"metal"},rows.at(-1).end,[raw],history).slot,null);
 assert.equal(radioShowSlot({id:"pop"},at,[raw],history).slot,null);
 assert.match(showAudioUrl(rows[0].track),/radio-shows%2Fabcde12345[.]mp3[?]alt=media$/);
 assert.equal(showAudioUrl({path:"audio/private.mp3"}),null);
});
test("reject overlapping airings; preserve legacy Starlight shows and allow different station encore",()=>{
 const now=Date.UTC(2026,11,23),raw=fixture();
 assert.equal(validateShowSchedule([raw],now).length,1);
 assert.throws(()=>validateShowSchedule([raw,fixture({id:"show-xyz12345",airings:[{...a,time:"10:31"}]})],now),/conflict/i);
 const star=fixture({airings:[{...a,station:"starlight-radio",time:"19:10"}],pools:{"starlight-radio":tracks}});
 assert.throws(()=>validateShowSchedule([star],now),/Starlight Show/);
 assert.throws(()=>validateShowSchedule([fixture({segments:[{...clip,path:"audio/secret.mp3"}]})],now),/valid segments/);
});
test("silent transition skips ads that don't fit and resumes after a show without playing an ad tail",()=>{
 const ad={key:"ad",start:1000,end:21000,offsetSeconds:0,track:{ad:true,path:"radio/ad.mp3"}};
 const gap=beforeShowSlot(ad,10000);assert.equal(gap.end,10000);assert.ok(gap.track.silent);
 const tail=beforeShowSlot(ad,Infinity,12000);assert.equal(tail.start,12000);assert.ok(tail.track.silent);
 const song={...ad,track:tracks[0]};assert.equal(beforeShowSlot(song,10000).track.path,song.track.path);
});
test("canonical Worker track wins even when local show music differs",async()=>{
 const now=Date.UTC(2026,11,24,16,30),data={version:1,station:{id:"metal"},serverTimeMs:now,slot:{id:"server-show",startMs:now,endMs:now+60000},track:{id:"Track 8",title:"Track 8",audioUrl:"https://firebasestorage.googleapis.com/v0/b/music-and-poetry.firebasestorage.app/o/audio%2FTrack%208.mp3?alt=media",show:true}};
 const resolve=createCanonicalRadioSlot(async()=>Response.json(data)),local={key:"wrong",track:tracks[1]};
 const waiting=resolve({id:"metal"},now,[fixture()],local,now);assert.ok(waiting.track.silent);
 await new Promise(r=>setTimeout(r,15));
 const served=resolve({id:"metal"},now+2000,[fixture()],local,now);
 assert.equal(served.key,"server-show");assert.equal(served.track.title,"Track 8");assert.equal(served.offsetSeconds,2);
});


import {readUploadedStationAds,withUploadedStationAds,stationPresentation} from "../rpg/script/radio-station-ads.js";
import {radioMusicSlot,RADIO_MUSIC_EPOCH} from "../rpg/script/radio-music-clock.js";
test("one uploaded ad plays on two chosen stations as a single full scheduled slot, not others",()=>{
 const ad={id:"ad-abcdefgh",path:"radio-shows/abcdef123456.mp3",title:"Shared ad",durationSeconds:22.5,stations:["pop","metal","metal"]};
 const ads=readUploadedStationAds([ad]);assert.deepEqual(ads[0].stations,["metal","pop"]);
 const base={ads:[]},other=withUploadedStationAds("rock",stationPresentation("rock",base),ads);
 assert.ok(!other.rotationAds.some(x=>x.path===ad.path));
 for(const id of ["metal","pop"]){
  const station={id,tracks},presentation=withUploadedStationAds(id,stationPresentation(id,base),ads);
  assert.ok(presentation.rotationAds.some(x=>x.path===ad.path));assert.ok(presentation.rotationAds.length>=2);
  let time=RADIO_MUSIC_EPOCH,found=0;
  for(let i=0;i<250;i++){
   const slot=radioMusicSlot(station,time,presentation);
   const otherListener=radioMusicSlot(station,time+1,presentation);assert.equal(otherListener.key,slot.key);
   if(slot.track.path===ad.path){found++;assert.equal(slot.end-slot.start,22500);assert.equal(radioMusicSlot(station,slot.end-1,presentation).track.path,ad.path);}
   time=slot.end;
  }
  assert.ok(found,"Uploaded ad absent from "+id);
 }
 assert.equal(readUploadedStationAds([{...ad,stations:[]},{...ad,path:"https://evil.invalid"}]).length,1);
});


import {STATIC_RADIO_ADS,searchRadioAds,adSegment,matchRadioAd} from "../rpg/script/radio-ad-library.js";
test("all 14 active and 3 archived premade ads are searchable but archives are manual-only",()=>{
 assert.equal(STATIC_RADIO_ADS.length,17);assert.equal(new Set(STATIC_RADIO_ADS.map(a=>a.id)).size,17);assert.equal(searchRadioAds([]).length,14);
 assert.equal(searchRadioAds([],"legacy voice",false).length,0);assert.equal(searchRadioAds([],"legacy voice",true).length,3);
 assert.ok(searchRadioAds([],"Willowfin Weather")[0].path.endsWith("ad-willowfin-weather.mp3"));
 const station={id:"metal",tracks};let time=RADIO_MUSIC_EPOCH;
 for(let i=0;i<160;i++){const row=radioMusicSlot(station,time,stationPresentation("metal",{ads:[]}));assert.ok(!STATIC_RADIO_ADS.filter(a=>a.archived).some(a=>a.path===row.track.path));time=row.end;}
});
test("a show inserts static or managed ads as exact, non-overlapping commercial slots",()=>{
 const archive=STATIC_RADIO_ADS.find(a=>a.archived),managed={id:"ad-library123",path:"radio-shows/library123456.mp3",title:"Private saved ad",durationSeconds:18.375,stations:[]};
 const show=fixture({segments:[{type:"music"},adSegment(archive),{type:"song",...tracks[5]},adSegment(managed),clip]});
 const at=wallTime(a.date,a.time,a.zone),o=stationOccurrences([show],"metal",at,at)[0],rows=showTimeline(o,()=>null);
 assert.equal(rows.length,5);for(let i=1;i<rows.length;i++)assert.equal(rows[i].start,rows[i-1].end);
 assert.equal(rows[1].track.ad,true);assert.equal(rows[1].track.show,true);assert.equal(rows[1].end-rows[1].start,Math.round(archive.durationSeconds*1000));assert.equal(rows[3].track.uploadedAd,true);assert.equal(rows[3].end-rows[3].start,18375);
 assert.equal(matchRadioAd(rows[1].track,[]).id,archive.id);assert.equal(matchRadioAd(rows[3].track,[managed]).id,managed.id);
 assert.equal(readShow(fixture({segments:[{...adSegment(archive),durationSeconds:1}]})),null);
 assert.equal(readShow(fixture({segments:[{...adSegment(archive),path:"https://not-allowed.invalid/ad.mp3"}]})),null);
 assert.equal(matchRadioAd({...rows[3].track,path:"radio-shows/other123456.mp3"},[managed]),null);
});
