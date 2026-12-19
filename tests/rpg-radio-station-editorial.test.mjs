import test from "node:test";
import assert from "node:assert/strict";
import {applyStationEditorial,radioAssetKey} from "../rpg/script/radio-station-editorial.js";
import {radioTrackUrl} from "../rpg/script/radio-catalog.js";
import {currentStarlightAiring,STARLIGHT_EPISODE,STARLIGHT_EPISODE_2,EPISODE_2_AIRINGS} from "../rpg/script/radio-program.js";

const path="audio/Example.mp3",asset="radio-station-media/rock/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.mp3";
const rock={id:"rock",label:"Rock",tracks:[{path,title:"Example",durationSeconds:120}]};
const mix={...rock,id:"mix",label:"Mix"};
test("radio-only MP3 is available to its station and not the shared music mix",()=>{
 const rows=applyStationEditorial([mix,rock],{editorTracks:{rock:{[asset]:{title:"Station-only break",durationSeconds:5,assetPath:asset}}}});
 assert.equal(rows[0].tracks.length,1);
 assert.equal(rows[1].tracks.length,2);
 assert.equal(rows[1].tracks[1].stationOnly,true);
 assert.match(radioTrackUrl(rows[1].tracks[1]),/radio-station-media%2Frock%2Faaaaaaaa.+alt=media$/);
 assert.equal(radioTrackUrl({assetPath:"https://bad.example/file.mp3"}),null);
});
test("station and stock track updates do not affect other stations or the original data",()=>{
 const state={editorStations:{rock:{label:"Guitar Radio"}},editorTracks:{rock:{[path]:{title:"Twelve Strings",durationSeconds:42,assetPath:asset}}}};
 const [unchanged,edited]=applyStationEditorial([mix,rock],state);
 assert.equal(edited.label,"Guitar Radio");
 assert.equal(edited.tracks[0].title,"Twelve Strings");
 assert.equal(edited.tracks[0].path,path);
 assert.equal(edited.tracks[0].durationSeconds,42);
 assert.equal(unchanged.tracks[0].title,"Example");
 assert.equal(rock.label,"Rock");
});
test("can remove a bundled track or station without deleting a catalog song",()=>{
 const rows=applyStationEditorial([mix,rock],{editorTracks:{rock:{[path]:{deleted:true}}}},{includeEmpty:true});
 assert.equal(rows[0].tracks.length,1);
 assert.equal(rows[1].tracks.length,0);
 const remaining=applyStationEditorial([mix,rock],{editorStations:{rock:{deleted:true}}});
 assert.deepEqual(remaining,[mix]);
});
test("Starlight replacements keep the calendar and removing Episode 1 does not remove Episode 2",()=>{
 const id="starlight-radio", assetPath="radio-station-media/starlight-radio/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.mp3";
 const [station]=applyStationEditorial([{id,label:"Starlight",tracks:[STARLIGHT_EPISODE,STARLIGHT_EPISODE_2]}],{
  editorTracks:{[id]:{
   [STARLIGHT_EPISODE.path]:{deleted:true},
   [STARLIGHT_EPISODE_2.path]:{title:"Episode 2 revised",assetPath,durationSeconds:4200}
  }}
 });
 assert.equal(station.tracks.length,1);
 const [episode2]=station.tracks,now=EPISODE_2_AIRINGS[0]+30_000;
 const airing=currentStarlightAiring(now,null,episode2);
 assert.equal(airing.start,EPISODE_2_AIRINGS[0]);
 assert.equal(airing.offsetSeconds,30);
 assert.equal(airing.program.title,"Episode 2 revised");
 assert.equal(airing.program.durationSeconds,4200);
 assert.equal(currentStarlightAiring(now,null,null),null);
});
test("a wrong station path or invalid media length is ignored",()=>{
 const [row]=applyStationEditorial([mix],{editorTracks:{mix:{[asset]:{title:"Invalid",assetPath:asset,durationSeconds:3},[path]:{assetPath:asset,durationSeconds:3}}}});
 assert.deepEqual(row.tracks,mix.tracks);
 assert.equal(radioAssetKey("radio-station-media/rock/../cat.mp3"),false);
});
