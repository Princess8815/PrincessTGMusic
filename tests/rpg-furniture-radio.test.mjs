import {BOARDWALK_WALK as walk,regionalPlatformDeckAt} from "../rpg/script/terminal-public-layout.js";
import test from "node:test";
import assert from "node:assert/strict";
import {audibleRadio,FurnitureRadio,RADIO_RANGE,radioMediaCors} from "../rpg/script/furniture-radio.js";
import {farmhouseRadio,outdoorStoreRadio,routeOneRadio} from "../rpg/script/radio-acoustics.js";
const tile=48;
const place=(id,x,y=4,kind="tabletop_radio")=>({x,y,w:1,h:1,furniture:{id,kind}});
const player=(x,z)=>({x:x*tile,y:z*tile});
const on=()=>true;
test("radios reach past the previous nine-tile limit, choose the closest powered unit, and fade out",()=>{
 const room=[place("near",4),place("far",16),place("fake",3,4,"dresser")];
 const p=player(4.5,4.5);
 assert.equal(RADIO_RANGE,24);
 assert.deepEqual(audibleRadio(room,p,tile,on),{id:"near",distance:0,volume:1});
 const result=audibleRadio(room,p,tile,id=>id!=="near");
 assert.equal(result.id,"far");assert.equal(result.distance,12);
 assert.ok(result.volume>0&&result.volume<1);
 assert.equal(audibleRadio(room,player(40.5,4.5),tile,on),null);
 assert.equal(audibleRadio(room,p,tile,()=>false),null);
});
function farmhouse(){
 const outside={id:"outside",tileSize:tile,portals:[{id:"house-entry",target:"house",x:10,y:10},{target:"shop",x:20,y:10},{target:"cave",x:26,y:10}],estateObjects:[place("yard",10,11),place("behind",10,6)],buildings:[],interiors:{}};
 const house={id:"house",tileSize:tile,width:10,height:10,portals:[{id:"house-exit",target:"outside",x:5,y:9}],estateObjects:[place("den",5,8)],buildings:[]};
 outside.interiors={house,shop:{id:"shop"},cave:{id:"cave",dungeon:true}};
 return {outside,house};
}
test("farmhouse sound passes through the linked door both ways, never through the back wall",()=>{
 const {outside,house}=farmhouse();
 const inHouse=farmhouseRadio(outside,house,player(5.5,8.6),on);
 assert.equal(inHouse.id,"yard");assert.equal(inHouse.muffled,true);assert.ok(inHouse.volume>0&&inHouse.volume<.44);
 assert.equal(farmhouseRadio(outside,outside,player(10.5,11),on)?.id,"den");
 assert.equal(farmhouseRadio(outside,outside,player(10.5,9),on),null);
 assert.equal(farmhouseRadio(outside,house,player(5.5,2),on),null);
 assert.equal(farmhouseRadio(outside,house,player(5.5,8.6),id=>id!=="yard"),null);
 assert.equal(farmhouseRadio(outside,{id:"shop"},player(5.5,8.6),on),null);
});
test("businesses spill quieter sound at the entrance, not into caves or behind the storefront",()=>{
 const {outside}=farmhouse();
 const close=outdoorStoreRadio(outside,outside,player(20.5,10.4));
 const far=outdoorStoreRadio(outside,outside,player(20.5,13.5));
 assert.equal(close.id,"business:shop");assert.equal(close.muffled,true);
 assert.ok(close.volume>far.volume&&far.volume>0);
 assert.equal(outdoorStoreRadio(outside,outside,player(20.5,16)),null);
 assert.equal(outdoorStoreRadio(outside,outside,player(20.5,9)),null);
 assert.equal(outdoorStoreRadio(outside,outside,player(26.5,11)),null);
});
test("a radio starts on, saves Off per character and restores it when returning",()=>{
 let saved=0;const radio=Object.create(FurnitureRadio.prototype);
 const base={construction:{furniture:[{id:"farm",kind:"tabletop_radio"},{id:"porch",kind:"boombox_radio"}]}};
 radio.game={featureState:structuredClone(base),saves:{save:()=>saved++}};
 assert.equal(radio.isOn("farm"),true);
 radio.togglePower("farm");
 assert.equal(saved,1);assert.equal(radio.isOn("farm"),false);assert.equal(radio.isOn("porch"),true);
 radio.game.featureState=structuredClone(JSON.parse(JSON.stringify(radio.game.featureState)));
 assert.equal(radio.isOn("farm"),false);
 const existing=radio.game.featureState;
 radio.game.featureState=structuredClone(base);assert.equal(radio.isOn("farm"),true);
 radio.game.featureState=existing;assert.equal(radio.isOn("farm"),false);
 radio.togglePower("farm");assert.equal(saved,2);assert.equal(radio.isOn("farm"),true);
});
test("radio gain uses only its own slider",()=>{
 const media={}, radio={media,game:{audio:{musicVolume:0,radioVolume:.6}},audible:{volume:.5}};
 FurnitureRadio.prototype.adjustVolume.call(radio);
 assert.equal(media.volume,.3);assert.equal(media.muted,false);
 radio.game.audio.musicVolume=1;
 radio.game.audio.radioVolume=0;
 FurnitureRadio.prototype.adjustVolume.call(radio);
 assert.equal(media.volume,0);assert.equal(media.muted,true);
});
test("a single audio filter smooths from muffled to clear when the listener goes through the door",()=>{
 const targets=[],context={state:"running",sampleRate:48000,currentTime:9,destination:{},createBiquadFilter:()=>({frequency:{setTargetAtTime:(value,...rest)=>targets.push([value,...rest])},Q:{},connect(){}}),createMediaElementSource:()=>({connect(){}})};
 const radio=Object.create(FurnitureRadio.prototype);
 radio.game={audio:{context,radioVolume:1}};radio.media={crossOrigin:"anonymous"};radio.audible={volume:.3,muffled:true};
 radio.adjustVolume();const filter=radio.radioFilter;assert.equal(filter.type,"lowpass");
 radio.adjustVolume();radio.audible={volume:.7};radio.adjustVolume();
 assert.equal(radio.radioFilter,filter);
 assert.deepEqual(targets,[[850,9,.08],[20000,9,.08]]);
 assert.equal(radio.media.volume,.7);
});


test("non-production origins retain native playback without requesting Web Audio CORS",()=>{
 assert.equal(radioMediaCors("https://princesstg-creations.com"),"anonymous");
 for(const origin of ["http://127.0.0.1:5500","http://localhost:5502","https://preview.pages.dev"]){
  const cors=radioMediaCors(origin);
  assert.equal(cors,null);
  const radio=Object.create(FurnitureRadio.prototype);
  const context={state:"running",createBiquadFilter(){assert.fail("native preview playback must not connect to Web Audio");}};
  radio.media={crossOrigin:cors};radio.audible={volume:.35,muffled:true};
  radio.game={audio:{context,radioVolume:1}};
  radio.adjustVolume();
  assert.equal(radio.media.volume,.35);
  assert.equal(radio.media.muted,false);
 }
});

test("Route 1 PA stays at full gain on physical station platforms, concourses, and coaches",()=>{
 const central={stationId:"willowfin-central",x:100,y:100,height:10,rotation:1};
 const regional=["terminal-one-intermediate","starlight-boardwalk","terminal-one-coast"].map((stationId,i)=>({stationId,x:200+i*50,y:200,height:10,rotation:i%2}));
 const world={id:"outside",tileSize:tile,terminalOne:{stops:new Map([central,...regional].map(s=>[s.stationId,s])),platforms:regional}};
 const at=(s,u,v)=>s.rotation===1?player(s.x+.5-v,s.y+.5+u):player(s.x+.5+u,s.y+.5+v);
 const base=routeOneRadio(world,world,at(central,11.12,-1.8));
 assert.equal(base.id,"route-1-pa");
 assert.equal(routeOneRadio(world,world,at(central,-32,12)),base);
 for(const stop of regional){
  assert.equal(routeOneRadio(world,world,at(stop,5.5,0)),base);
  assert.equal(routeOneRadio(world,world,at(stop,1.55,0)),base);
 }
 assert.equal(routeOneRadio(world,{terminalCar:true},player(2,4)),base);
 assert.equal(routeOneRadio(world,{terminalCar:false,railCar:true},player(2,4)),null);
 assert.equal(routeOneRadio(world,{id:"shop"},at(central,11.12,-1.8)),null);
 assert.equal(routeOneRadio(world,world,at(central,11.12,-25)),null);
 assert.equal(routeOneRadio(world,world,at(regional[2],-2,0)),base,"Saltglass return platform");
 assert.equal(routeOneRadio(world,world,at(regional[0],-4.82,0)),base,"Westwood return platform");
 assert.equal(routeOneRadio(world,world,{...at(central,-32,31),stationTunnel:true}),base,"Willowfin lower concourse");
 assert.ok(base.volume>0&&base.volume<1);
});
test("station music fades by station footprint distance, including on the Boardwalk bridge",()=>{
 const boardwalk={stationId:"starlight-boardwalk",x:0,y:0,height:10};
 const world={id:"outside",tileSize:tile,terminalOne:{stops:new Map([[boardwalk.stationId,boardwalk]]),platforms:[boardwalk]}};
 const at=(u,v)=>player(u+.5,v+.5);
 const radio=(u,v)=>routeOneRadio(world,world,at(u,v));
 const house=radio(8.5,0);
 assert.equal(house.volume,.42,"Boardwalk uses the actual shifted building");
 const steps=[walk.south,-5.5,-8].map(v=>radio(walk.u,v));
 assert.ok(steps.every((r,i)=>r?.id===house.id&&r.volume<(i?steps[i-1].volume:house.volume)));
 for(const v of [-8,-14,-25])assert.notEqual(regionalPlatformDeckAt(world,walk.u+.5,v+.5),null,"each sample is on the physically raised bridge");
 assert.equal(radio(walk.u,-14),null,"the bridge itself must not relay audio");
 assert.equal(radio(walk.u,-25),null);
 assert.equal(radio(13.5,8).volume,radio(13.5,-8).volume,"same edge distance on or off a paved route");
 assert.equal(radio(18,0),null,"world outside the station fade is silent");
});
test("the radio tick tunes the existing Metal stream without reloading as you board",()=>{
 const stop={stationId:"willowfin-central",x:100,y:100,height:10,rotation:1};
 const world={id:"outside",tileSize:tile,terminalOne:{stops:new Map([[stop.stationId,stop]]),platforms:[]}};
 const radio=Object.create(FurnitureRadio.prototype),metal={id:"metal",tracks:[{path:"audio/Song.mp3"}]},mix={id:"mix",tracks:[{path:"audio/Other.mp3"}]};
 const calls=[];
 Object.assign(radio,{game:{world,scene:world,player:player(102.3,111.62)},stations:[mix,metal],canListen:()=>true,isOn:()=>true,wallTime:()=>50,nextClock:Infinity,nextReleaseCheck:Infinity,clearTrack:()=>calls.push("tune"),suspend:()=>calls.push("suspend"),desiredSlot:station=>({key:station.id,track:station.tracks[0]}),loadSlot(slot){this.slot=slot;calls.push(slot.track.path);},adjustVolume(){},alignBroadcast(){},updatePromo(){},render(){}});
 radio.tick(0,true);
 assert.equal(radio.station,metal);
 radio.game.player=player(111,111.62);
 radio.tick(90,true);
 assert.ok(radio.audible.volume>0&&radio.audible.volume<.42);
 radio.game.scene={terminalCar:true};
 radio.tick(200,true);
 assert.equal(radio.audible.volume,.42);
 assert.deepEqual(calls,["tune","audio/Song.mp3"]);
 radio.game.scene=world;radio.game.player=player(20,20);
 radio.tick(400,true);
 assert.equal(calls.at(-1),"suspend");
 radio.game.player=player(111,111.62);world.estateObjects=[place("local",110.5,111.12)];radio.stationFor=()=>mix;
 radio.tick(500,true);
 assert.equal(radio.audible.id,"local","quiet station spill does not steal a clearly audible local radio");
 assert.equal(radio.station,mix);
});
