
import test from "node:test";
import assert from "node:assert/strict";
import {RADIO_STORES,storeRadioKey,readStoreStations,applyStoreStationEdits} from "../rpg/script/radio-store-stations.js";
import {addStarlightRadio,businessRadioStation,EPISODE_2_AIRINGS,STARLIGHT_STATION} from "../rpg/script/radio-program.js";
import {refreshRadioSongRows,currentStoreStations} from "../rpg/script/radio-catalog.js";

const track={path:"audio/Slime.mp3",title:"Slime",durationSeconds:120};
const stations=addStarlightRadio(["mix","metal","rock"].map(id=>({id,tracks:[track]})));
const time=EPISODE_2_AIRINGS[0];

test("every existing business has a stable station-setting key",()=>{
 assert.equal(RADIO_STORES.length,8);
 for(const id of ["shop","blacksmith","forge","bank","sawmill","ikea"])assert.equal(storeRadioKey({id}),id);
 assert.equal(storeRadioKey({id:"archery-range-random",arcade:true}),"arcade");
 assert.equal(storeRadioKey({id:"archery-range-random-bar",arcadeBar:true}),"arcade-lounge");
 for(const scene of [{id:"house"},{id:"shop",devRoom:true},{id:"ikea",dungeon:true}])assert.equal(storeRadioKey(scene),null);
});

test("store playlists are independently set and Starlight takes over only during broadcasts",()=>{
 const saved=readStoreStations({shop:"metal",ikea:"rock"});
 const station=(id,now)=>businessRadioStation(stations,id,now,saved.get(id))?.id;
 assert.equal(station("shop",time-1),"metal");
 assert.equal(station("ikea",time-1),"rock");
 assert.equal(station("shop",time+500),STARLIGHT_STATION);
 assert.equal(station("shop",time+3600000),"metal");
 assert.equal(station("ikea",time+3600000),"rock");
 assert.equal(station("bank",time-1),businessRadioStation(stations,"bank",time-1)?.id);
});

test("missing, empty and scheduled-show choices fall back to automatic",()=>{
 const source=[...stations,{id:"empty",tracks:[]},{id:"holiday",tracks:[],yearAlbum:[track]}];
 const fallback=businessRadioStation(source,"shop",time-1);
 for(const value of ["empty","missing",STARLIGHT_STATION])assert.equal(businessRadioStation(source,"shop",time-1,value),fallback);
 assert.equal(businessRadioStation(source,"shop",time-1,"holiday").id,"holiday");
});

test("setting and resetting store defaults preserves other stores and handles stale/invalid edits",()=>{
 const choices=new Set(["rock","mix","pop"]),base={shop:"rock",ikea:"pop"};
 const result=applyStoreStationEdits(base,new Map([["shop",{expected:"rock",value:""}],["bank",{expected:"",value:"mix"}]]),choices);
 assert.deepEqual(Object.fromEntries(result),{ikea:"pop",bank:"mix"});
 assert.throws(()=>applyStoreStationEdits(base,new Map([["shop",{expected:"mix",value:"pop"}]]),choices),/changed/);
 assert.throws(()=>applyStoreStationEdits(base,new Map([["house",{expected:"",value:"mix"}]]),choices),/valid/);
 assert.throws(()=>applyStoreStationEdits(base,new Map([["shop",{expected:"rock",value:STARLIGHT_STATION}]]),choices),/valid/);
});

test("business settings are loaded from the existing public radio registry",async()=>{
 await refreshRadioSongRows({refresh:true,fetcher:async url=>{
  assert.match(String(url),/enums\/rpgRadioStations$/);
  return new Response(JSON.stringify({fields:{storeStations:{mapValue:{fields:{
   shop:{stringValue:"custom-pond-xxx"},ikea:{stringValue:STARLIGHT_STATION},house:{stringValue:"jazz"}
  }}}}}));
 }});
 assert.deepEqual(Object.fromEntries(currentStoreStations()),{shop:"custom-pond-xxx"});
});
