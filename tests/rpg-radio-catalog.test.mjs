import test from "node:test";
import assert from "node:assert/strict";
import {buildFixedRadioStations,buildRadioStations,radioTrackUrl} from "../rpg/script/radio-catalog.js";
test("public website keys are deduplicated and multi-genre songs tune into groups",()=>{
 const stations=buildRadioStations(["audio/Hit.mp3","audio/Hit.mp3","audio/Unknown.mp3","audio/Loose.mp3"],[
  {file:"../audio/Hit.mp3",title:"Hit",genre:["Symphonic Metal","Christian Rock"]},{title:"Loose",genre:"Chiptune"},
  {title:"Not indexed",file:"../audio/Not indexed.mp3",genre:"Rock"}
 ]);
 assert.equal(stations[0].tracks.length,3);
 for(const id of ["metal","faith","rock","cinematic"])assert.deepEqual(stations.find(s=>s.id===id).tracks.map(t=>t.title),["Hit"]);
 assert.equal(stations.find(s=>s.id==="genre-chiptune").tracks[0].title,"Loose");
 assert.equal(radioTrackUrl({path:"audio/Hit.mp3"}),null);
});
test("external paths and restricted or unreleased songs are excluded",()=>{
 const stations=buildRadioStations(["audio/Private.mp3","audio/Member.mp3","audio/Future.mp3","audio/Here.mp3","audio/../x.mp3","https://example.test/t.mp3"],[
 {file:"../audio/Private.mp3",private:true},{file:"audio/Member.mp3",access:"members-only"},{file:"audio/Future.mp3",radioAvailableFrom:"2028-01-01"}
 ],{today:"2026-12-16"});
 assert.deepEqual(stations[0].tracks.map(t=>t.title),["Here"]);
});
test("a broadcast snapshot fixes station membership, order, and track lengths",()=>{
 const tracks=[{path:"audio/B.mp3",title:"B",genres:["Rock"],durationSeconds:111.25},{path:"audio/A.mp3",title:"A",genres:["Rock"],durationSeconds:70.5}];
 const stations=buildFixedRadioStations({version:1,tracks});
 assert.deepEqual(stations.find(s=>s.id==="rock").tracks,tracks);
 assert.throws(()=>buildFixedRadioStations({version:1,tracks:[tracks[0],tracks[0]]}));
 assert.throws(()=>buildFixedRadioStations({version:1,tracks:[{...tracks[0],durationSeconds:null}]}));
});

test("PTG Christian Radio does not infer Christianity from a generic religion tag",()=>{
 const paths=["audio/Christian song.mp3","audio/Faith.mp3","audio/Gospel.mp3"];
 const entries=["Christian","Faith","Gospel"].map((genre,i)=>({file:paths[i],title:genre,genre}));
 const faith=buildRadioStations(paths,entries).find(s=>s.id==="faith");
 assert.equal(faith.label,"Grace FM 91.5");
 assert.deepEqual(faith.tracks.map(t=>t.title),["Christian"]);
});

import {radioPublicLinks} from "../rpg/script/radio-catalog.js";
test("anonymous index only supplies valid public media URLs from the approved storage bucket",()=>{
 const base="https://firebasestorage.googleapis.com/v0/b/music-and-poetry.firebasestorage.app/o/";
 const doc=(path,url)=>({fields:{path:{stringValue:path},url:{stringValue:url}}});
 const results=radioPublicLinks([doc("audio/good.mp3",base+"good.mp3?alt=media"),doc("audio/no-media.mp3",base+"no-media.mp3"),doc("audio/foreign.mp3","https://example.test/song.mp3?alt=media"),doc("private/hidden.mp3",base+"hidden.mp3?alt=media")]);
 assert.deepEqual([...results], [["audio/good.mp3",base+"good.mp3?alt=media"]]);
});

test("TBD and future external streaming dates never hide public music; true publication flags still do",()=>{
 const paths=["audio/TBD.mp3","audio/Future stream.mp3","audio/Draft.mp3","audio/Site later.mp3","audio/Disabled.mp3"];
 const rows=[{file:paths[0],releaseDate:"tbd"},{file:paths[1],releaseDate:"2099-01-01"},{file:paths[2],status:"draft"},{file:paths[3],websiteAvailableFrom:"2099-01-01"},{file:paths[4],streamEnabled:false}];
 const tracks=buildRadioStations(paths,rows,{today:"2026-12-23"})[0].tracks;assert.deepEqual(tracks.map(x=>x.path),paths.slice(0,2));
});
