import test from "node:test";
import assert from "node:assert/strict";
import {buildRadioStations,radioTrackUrl} from "../rpg/script/radio-catalog.js";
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
 {file:"../audio/Private.mp3",private:true},{file:"audio/Member.mp3",access:"members-only"},{file:"audio/Future.mp3",releaseDate:"2028-01-01"}
 ],{today:"2026-12-16"});
 assert.deepEqual(stations[0].tracks.map(t=>t.title),["Here"]);
});
