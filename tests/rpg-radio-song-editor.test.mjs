import test from "node:test";
import assert from "node:assert/strict";
import {applyRadioSongSettings,buildFixedRadioStations,radioStationChoices,refreshRadioSongRows} from "../rpg/script/radio-catalog.js";
import {readRadioSetting,customStationId} from "../script/radio-song-settings.js";
import {radioMusicSlot} from "../rpg/script/radio-music-clock.js";
const title="Skyward", name="Willowfin After Dark";
const old={path:"audio/Skyward.mp3",title,genres:["Rock"],durationSeconds:189};
const baseline=buildFixedRadioStations({version:1,tracks:[old]});
const id=customStationId(name);
const custom={mode:"station",id:"custom",name,durationSeconds:189};
const row={file:old.path,title,genre:"Rock",radio:custom,releaseDate:"2026-12-16"};
const today="2026-12-17";
test("an existing song can start a new named station without changing the static lineup",()=>{
 const stations=applyRadioSongSettings(baseline,[row],new Map(),today);
 assert.deepEqual(stations.map(s=>s.id),["mix",id]);
 assert.equal(stations[1].label,name);
 assert.equal(radioMusicSlot(stations[1],Date.UTC(2026,11,17)).track.title,title);
 assert.ok(baseline.some(s=>s.id==="rock"));
 assert.ok(radioStationChoices(baseline,[row]).some(([k,v])=>k===id&&v===name));
});
test("new audio needs a public stream and actual availability, not external streaming date; private and draft-style tracks cannot air",()=>{
 const newSong={...row,file:"audio/New.mp3"};
 const publicIndex=new Map([[newSong.file,"test-stream"]]);
 assert.ok(!applyRadioSongSettings(baseline,[newSong],new Map(),today).some(s=>s.id===id));
 for(const patch of [{radioAvailableFrom:"2026-12-18"},{visibility:" Members-only "},{published:false},{private:true}]){
  assert.ok(!applyRadioSongSettings(baseline,[{...newSong,...patch}],publicIndex,today).some(s=>s.id===id));
 }
 for(const releaseDate of ["tbd","2028-12-18","unreleased"])assert.ok(applyRadioSongSettings(baseline,[{...newSong,releaseDate}],publicIndex,today).some(s=>s.id===id));
});
test("edits can move a track, opt out, or restore automatic stations",()=>{
 const run=radio=>applyRadioSongSettings(baseline,[{...row,radio}],new Map(),today);
 assert.deepEqual(run({mode:"off"}),[]);
 assert.deepEqual(run({mode:"auto"}),baseline);
 assert.deepEqual(run({mode:"station",id:"pop",durationSeconds:189}).map(s=>s.id),["mix","pop"]);
 assert.deepEqual(run({mode:"station",id:"faith",durationSeconds:189}),baseline);
 assert.equal(readRadioSetting({...custom,name:"\n"}),null);
});
test("public radio reads a small shared registry, then loads metadata only for assigned songs",async()=>{
 const calls=[];
 const root="projects/music-and-poetry/databases/(default)/documents/songs/";
 const response=(obj,status=200)=>new Response(JSON.stringify(obj),{status});
 const fields={mode:{stringValue:"station"},id:{stringValue:"custom"},name:{stringValue:name},durationSeconds:{integerValue:"189"}};
 const rows=await refreshRadioSongRows({refresh:true,fetcher:async(url,options)=>{
  calls.push(String(url));
  if(calls.length===1)return response({fields:{songs:{mapValue:{fields:{skyward:{mapValue:{fields}},untouched:{mapValue:{fields:{mode:{stringValue:"auto"}}}}}}}}});
  const request=JSON.parse(options.body);
  assert.deepEqual(request.documents,[root+"skyward"]);
  assert.ok(!request.mask.fieldPaths.includes("lyrics"));
  return response([{found:{name:root+"skyward",fields:{title:{stringValue:title},file:{stringValue:old.path},genre:{stringValue:"Rock"}}}}]);
 }});
 assert.match(calls[0],/\/documents\/enums\/rpgRadioStations$/);
 assert.match(calls[1],/\/documents:batchGet$/);
 assert.deepEqual(rows,[{id:"skyward",title,file:old.path,genre:"Rock",radio:custom}]);
});

test("Lobster Party starts with Lobster Party and Detour Dreamin, and accepts later assignments",()=>{
 const lobsterTracks=["Lobster Party","Detour Dreamin"].map(title=>({...old,title,path:"audio/"+title+".mp3"}));
 const built=buildFixedRadioStations({version:1,tracks:[old,...lobsterTracks]});
 assert.deepEqual(built.find(s=>s.id==="lobster-party").tracks.map(t=>t.title),["Lobster Party","Detour Dreamin"]);
 assert.ok(radioStationChoices(built,[]).some(([id,name])=>id==="lobster-party"&&name==="Lobster Beach 98.3"));
 const updated=applyRadioSongSettings(built,[{...row,releaseDate:"tbd",radio:{mode:"station",id:"lobster-party",durationSeconds:189}}],new Map(),today);
 assert.equal(updated.find(s=>s.id==="lobster-party").tracks.length,3);
});

test("January songs unlock at Central midnight, and scheduled additions cannot be forced onto a station early",async()=>{
 const {radioReleaseDay}=await import("../rpg/script/radio-catalog.js");
 const future={...old,radioAvailableFrom:"2027-01-01"};
 assert.equal(radioReleaseDay(Date.UTC(2027,0,1,5,59,59)),"2026-12-31");
 assert.equal(radioReleaseDay(Date.UTC(2027,0,1,6)),"2027-01-01");
 const fixed={version:1,tracks:[future]};
 const early=buildFixedRadioStations(fixed,{today:"2026-12-31"});
 assert.equal(early.length,0);
 assert.equal(applyRadioSongSettings(early,[row],new Map([[row.file,"stream"]]),"2026-12-31",new Set([row.file])).length,0);
 assert.deepEqual(buildFixedRadioStations(fixed,{today:"2027-01-01"})[0].tracks,[old]);
});
