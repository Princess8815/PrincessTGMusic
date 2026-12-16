import test from "node:test";
import assert from "node:assert/strict";
import {STARLIGHT_STATION,addStarlightRadio,starlightAiring,starlightProgramUrl} from "../rpg/script/radio-program.js";
const song={path:"audio/song.mp3",title:"Song"};
const show={path:"show-episode-1",title:"The Starlight Show · Episode 1",program:true,durationSeconds:3634.896,url:"https://firebasestorage.googleapis.com/v0/b/music-and-poetry.firebasestorage.app/o/test.mp3?alt=media"};
test("only the dedicated Starlight station offers the public episode",()=>{
 const source=[{id:"mix",label:"Mix",tracks:[song]},{id:"metal",label:"Metal",tracks:[song]}];
 const all=addStarlightRadio(source,show);assert.equal(all.length,3);assert.equal(all[2].id,STARLIGHT_STATION);
 assert.deepEqual(all[2].tracks,[song]);assert.equal(all[2].program,show);assert.equal(all[1].program,undefined);
 assert.equal(addStarlightRadio(source,{...show,url:"https://chatgpt.com/library?file_id=private"}),source);
 assert.equal(starlightProgramUrl({...show,url:show.url.replace("music-and-poetry","another-project")}),null);
});
test("real-time start, join offset, and end are the same for every listener",()=>{
 const start=Date.parse("2026-12-17T01:00:00Z");
 assert.equal(starlightAiring(start-1,show).next,start);
 assert.equal(starlightAiring(start-1,show).live,false);
 assert.deepEqual(starlightAiring(start,show),{start,end:start+3634896,next:start+86400000,live:true,offsetSeconds:0});
 const a=starlightAiring(start+123456,show);assert.equal(a.live,true);assert.equal(a.offsetSeconds,123.456);
 assert.equal(starlightAiring(start+3634896,show).live,false);
});
test("7 p.m. Central survives both spring and fall clock changes",()=>{
 for(const [previous,next,hours] of [["2027-03-14T01:00:00Z","2027-03-15T00:00:00Z",23],["2027-11-07T00:00:00Z","2027-11-08T01:00:00Z",25]]){
  const a=starlightAiring(Date.parse(previous),show);assert.equal(a.start,Date.parse(previous));assert.equal(a.next,Date.parse(next));assert.equal((a.next-a.start)/3600000,hours);
 }
});
