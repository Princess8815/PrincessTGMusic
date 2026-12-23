
import test from "node:test";
import assert from "node:assert/strict";
import {buildFixedRadioStations,applyRadioSongSettings} from "../rpg/script/radio-catalog.js";
import {buildManagerCatalog,planRadioChanges,buildManagerSetting,changeCustomStation} from "../script/radio-station-manager-model.js";
import {radioStationRefs,radioStationKey} from "../script/radio-song-settings.js";
import {stationWrite} from "../script/admin-song-radio.js";

const today="2026-12-17",file="audio/Salamander Season.mp3",song={id:"salamander-season",file,title:"Salamander Season",genre:"Christian Rock"};
const tracks=[{path:file,title:song.title,genres:["Christian Rock"],durationSeconds:125}];
const all=buildFixedRadioStations({version:1,tracks},{today});
const catalog=(registry={},songs=[song],baseline=all)=>buildManagerCatalog({baseline,all,streams:new Map(),songs,registry,today});
const plan=(model,action,source,targets)=>planRadioChanges(model,[model.rows[0]],{action,source,targets});
const commit=(change)=>buildManagerSetting(change.refs,125);
const keys=radio=>radioStationRefs(radio).map(radioStationKey);

test("add to multiple stations while retaining automatic memberships, then move and remove only the source",()=>{
 const initial=catalog();
 assert.equal(initial.stations.find(s=>s.id==="rock").count,1);
 const radio=commit(plan(initial,"add","",["pop","electronic"])[0]);
 assert.deepEqual(new Set(keys(radio)),new Set(["rock","faith","pop","electronic"]));
 const registry={songs:{[song.id]:radio}};
 const next=catalog(registry);
 const moved=commit(plan(next,"move","pop",["folk","jazz"])[0]);
 assert.deepEqual(new Set(keys(moved)),new Set(["rock","faith","electronic","folk","jazz"]));
 assert.equal(next.stations.find(s=>s.id==="pop").count,1);
 const final=commit(plan(catalog({songs:{[song.id]:moved}}),"remove","rock",[])[0]);
 assert.deepEqual(new Set(keys(final)),new Set(["faith","electronic","folk","jazz"]));
 const playback=applyRadioSongSettings(all,[{...song,radio:final}],new Map(),today);
 assert.equal(playback.find(s=>s.id==="mix").tracks.length,1);
 assert.equal(playback.some(s=>s.id==="rock"),false);
 assert.equal(playback.find(s=>s.id==="jazz").tracks[0].path,file);
});

test("mix stays automatic, adding again is a no-op, and Off can be opted back in",()=>{
 const model=catalog();
 assert.throws(()=>plan(model,"move","mix",["pop"]),/other than PrincessTG Mix/);
 assert.deepEqual(plan(model,"add","",["rock"]),[]);
 const off=catalog({songs:{[song.id]:{mode:"off"}}});
 assert.equal(off.stations.find(s=>s.id==="mix").count,0);
 assert.deepEqual(keys(commit(plan(off,"add","",["pop","folk"])[0])),["pop","folk"]);
 const only=catalog({songs:{[song.id]:{mode:"station",id:"pop",durationSeconds:125}}});
 assert.deepEqual(keys(commit(plan(only,"remove","pop",[])[0])),["mix"]);
});

test("embargoes and private songs are protected, and Christian stations respect genre",()=>{
 const future=buildFixedRadioStations({version:1,tracks:tracks.map(t=>({...t,radioAvailableFrom:"2026-12-18"}))},{today});
 const reg={songs:{[song.id]:{mode:"station",id:"pop",durationSeconds:125}}};
 const waiting=catalog(reg,[{...song,radioAvailableFrom:"2026-12-18"}],future);
 assert.equal(waiting.rows[0].future,true);
 for(const releaseDate of ["tbd","2099-01-01"]){const visible=catalog(reg,[{...song,releaseDate}]);assert.equal(visible.rows[0].future,false);assert.equal(visible.stations.find(s=>s.id==="pop").count,1);}
 assert.equal(waiting.stations.find(s=>s.id==="pop").count,0);
 assert.equal(catalog(reg,[{...song,private:true}]).rows.length,0);
 const secular=catalog({},[{...song,genre:"Rock"}]);
 assert.throws(()=>plan(secular,"add","",["faith"]),/Christian genre/);
 const invalid={mode:"station",id:"faith",durationSeconds:125,additionalStations:[{id:"pop"}]};
 const live=applyRadioSongSettings(all,[{...song,genre:"Rock",radio:invalid}],new Map(),today);
 assert.deepEqual(live.map(s=>s.id).sort(),["mix","pop"]);
});

test("create empty station, rename with stable ID, and delete only the membership",()=>{
 const choices=catalog().choices;
 const created=changeCustomStation({},{action:"create",name:"Willowfin Nights"},choices);
 assert.equal(catalog(created).stations.find(s=>s.id===created.id).count,0);
 assert.throws(()=>changeCustomStation(created,{action:"create",name:"STArlight radio"},choices),/already exists/);
 assert.throws(()=>changeCustomStation(created,{action:"create",name:"willowfin nights"},choices),/already exists/);
 const assigned=catalog(created);
 const radio=commit(plan(assigned,"add","",[created.id])[0]);
 const registry={...created,songs:{[song.id]:radio}};
 const renamed=changeCustomStation(registry,{action:"rename",id:created.id,expected:"Willowfin Nights",name:"Midnight Gills"},choices);
 assert.equal(renamed.id,created.id);
 assert.equal(catalog(renamed).stations.find(s=>s.id===created.id).label,"Midnight Gills");
 assert.equal(catalog(renamed).stations.find(s=>s.id===created.id).count,1);
 assert.ok(keys(renamed.songs[song.id]).includes(created.id));
 const removed=changeCustomStation(renamed,{action:"delete",id:created.id,expected:"Midnight Gills"},choices);
 assert.equal(catalog(removed).stations.some(s=>s.id===created.id),false);
 assert.deepEqual(keys(removed.songs[song.id]),["rock","faith"]);
 assert.equal(catalog(removed).stations.find(s=>s.id==="mix").count,1);
 assert.throws(()=>changeCustomStation(removed,{action:"delete",id:created.id,expected:"Midnight Gills"},choices),/changed/);
});
test("writes retain names for more than one custom station and use literal Firestore field paths",()=>{
 class FieldPath{constructor(...parts){this.parts=parts;}}
 const s=buildManagerSetting([{id:"custom",name:"One"},{id:"custom",name:"Two"}],125);
 const [data,{mergeFields}]=stationWrite(song.id,s,FieldPath);
 assert.equal(Object.keys(data.names).length,2);
 assert.equal(mergeFields.length,3);
 assert.deepEqual(mergeFields[0].parts,["songs",song.id]);
});


test("show picker includes unassigned public recordings even with unknown duration or shared metadata, but excludes private/embargoed/off",()=>{
 const unassigned={id:"unassigned",file:"audio/Unassigned.mp3",title:"Unassigned",genre:"Metal",releaseDate:"tbd"};
 const hidden={id:"hidden",file:"audio/Hidden.mp3",title:"Hidden",private:true};
 const off={id:"off",file:"audio/Off.mp3",title:"Off"};
 const waiting={id:"waiting",file:"audio/Waiting.mp3",title:"Waiting",radioAvailableFrom:"2026-12-25"};
 const model=buildManagerCatalog({baseline:all,all,streams:new Map([song,unassigned,hidden,off,waiting].map(row=>[row.file,"public-url"])),songs:[song,unassigned,{...unassigned,id:"duplicate"},hidden,off,waiting],registry:{songs:{off:{mode:"off"}}},today});
 const selected=model.showSongs.find(r=>r.path===unassigned.file);
 assert.ok(selected);assert.equal(selected.duration,undefined);assert.equal(model.rows.find(r=>r.path===unassigned.file).editable,false);
 assert.deepEqual(model.showSongs.map(r=>r.path),[file,unassigned.file]);
});
