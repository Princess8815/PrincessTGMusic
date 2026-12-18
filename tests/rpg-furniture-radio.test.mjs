import test from "node:test";
import assert from "node:assert/strict";
import {audibleRadio,FurnitureRadio,RADIO_RANGE,radioMediaCors} from "../rpg/script/furniture-radio.js";
import {farmhouseRadio,outdoorStoreRadio} from "../rpg/script/radio-acoustics.js";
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
