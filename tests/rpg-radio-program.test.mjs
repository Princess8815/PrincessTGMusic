import test from "node:test";
import assert from "node:assert/strict";
import {STARLIGHT_STATION,addStarlightRadio,starlightAiring,starlightProgramUrl,STARLIGHT_EPISODE_2,EPISODE_2_AIRINGS,starlightEpisode2Airing,currentStarlightAiring,episode2LocalSchedule,episode2PromoActive,businessRadioStation} from "../rpg/script/radio-program.js";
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

test("Episode 2 has four Central-time airings on January 1 and no repeats the following day",()=>{
 assert.deepEqual(EPISODE_2_AIRINGS.map(t=>new Date(t).toISOString()),["2027-01-01T06:00:00.000Z","2027-01-01T12:00:00.000Z","2027-01-01T18:00:00.000Z","2027-01-02T00:00:00.000Z"]);
 for(const start of EPISODE_2_AIRINGS){
  assert.equal(starlightEpisode2Airing(start-1),null);
  assert.equal(currentStarlightAiring(start).program,STARLIGHT_EPISODE_2);
  assert.equal(currentStarlightAiring(start+241234).offsetSeconds,241.234);
  assert.equal(starlightEpisode2Airing(start+Math.ceil(STARLIGHT_EPISODE_2.durationSeconds*1000)),null);
 }
 assert.equal(starlightEpisode2Airing(Date.UTC(2027,0,2,6)),null);
 assert.equal(currentStarlightAiring(Date.UTC(2027,0,2,1)).live,true,"Episode 1 still plays at 7 p.m. Central");
 assert.equal(episode2PromoActive(EPISODE_2_AIRINGS.at(-1)-1),true);
 assert.equal(episode2PromoActive(EPISODE_2_AIRINGS.at(-1)),false);
});
test("promo times localize, including an earlier calendar date west of Central",()=>{
 const chicago=episode2LocalSchedule("America/Chicago"),la=episode2LocalSchedule("America/Los_Angeles");
 assert.match(chicago,/Fri, Jan 1: 12:00 AM CST, 6:00 AM CST, 12:00 PM CST, 6:00 PM CST/);
 assert.match(la,/Thu, Dec 31: 10:00 PM PST \/ Fri, Jan 1: 4:00 AM PST, 10:00 AM PST, 4:00 PM PST/);
 assert.match(episode2LocalSchedule("Asia/Kolkata"),/11:30 AM/);
});
test("businesses keep their shuffled station except during Starlight Show broadcasts",()=>{
 const source=[{id:"mix",tracks:[song]},{id:"metal",tracks:[song]},{id:"rock",tracks:[song]}],all=addStarlightRadio(source);
 const at=EPISODE_2_AIRINGS[0],shop=businessRadioStation(all,"shop",at-1);
 assert.ok(shop&&shop.id!==STARLIGHT_STATION);
 assert.equal(businessRadioStation([...all].reverse(),"shop",at-1),shop);
 assert.equal(businessRadioStation(all,"shop",at+10000).id,STARLIGHT_STATION);
 assert.equal(businessRadioStation(all,"shop",at+3600000),shop);
 assert.equal(businessRadioStation(all,"bank",Date.UTC(2027,0,2,1)).id,STARLIGHT_STATION);
 assert.ok(new Set(["shop","bank","blacksmith","sawmill","ikea","forge"].map(id=>businessRadioStation(all,id,at-1).id)).size>1);
});
