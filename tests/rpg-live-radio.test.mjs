import test from "node:test";
import assert from "node:assert/strict";
import {broadcastPresentations,broadcastSlot,radioStationLabel} from "../rpg/script/radio-broadcast.js";
import {FurnitureRadio} from "../rpg/script/furniture-radio.js";
import {STARLIGHT_EPISODE,EPISODE_2_AIRINGS} from "../rpg/script/radio-program.js";
const track={path:"audio/Metal.mp3",title:"Metal",durationSeconds:180};
const metal={id:"metal",label:"Metal",tracks:[track]},talk={id:"starlight-radio",label:"Starlight Radio",tracks:[track],program:STARLIGHT_EPISODE};
test("the RPG and live radio use the same clock, station branding and scheduled specials",()=>{
 const art={ids:{metal:{title:"Reef Riffs",path:"/rpg/assets/radio/id-metal.mp3",durationSeconds:2,stationId:true}}},data=broadcastPresentations(art);
 const now=EPISODE_2_AIRINGS[0]+37_000;
 assert.equal(radioStationLabel(metal,art),"Reef Riffs · Metal");
 for(const station of [metal,talk]){
  const f=Object.assign(Object.create(FurnitureRadio.prototype),{station,wallTime:()=>now},data);
  assert.deepEqual(broadcastSlot(station,now,data),f.desiredSlot(station,now));
 }
 assert.equal(broadcastSlot(talk,now,data).track.path,"starlight-show-ep-2");
 assert.equal(broadcastSlot(talk,now,data).offsetSeconds,37);
});
