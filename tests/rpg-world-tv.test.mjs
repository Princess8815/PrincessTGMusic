import test from "node:test";
import assert from "node:assert/strict";
import * as T from "../rpg/vendor/three/three.module.min.js";
import {WorldTVScreen,ambientTVProjection,nearbyPoweredTV,tvQuadTransform,worldTVSets} from "../rpg/script/tv-world-screen.js";
import {sessionTVState,stopTVSession,storeTVState} from "../rpg/script/tv-sets.js";
import {tvEmbedUrl} from "../rpg/script/tv-youtube.js";
const tv={id:"tv",kind:"bargain_tv",x:0,y:0},w={id:"outside",estateObjects:[{furniture:tv}]};
const camera=new T.PerspectiveCamera(65,1200/850,.025,160);
const select=(sets=worldTVSets(w,{"owned:tv":{on:true,channel:1}}),blocked=()=>false)=>ambientTVProjection(w,sets,camera,new T.Vector3(),1200,850,()=>0,blocked);
function aim(z){camera.position.set(.43,.79,z);camera.lookAt(.43,.79,.875);camera.updateMatrixWorld(true);}
test("a projected screen follows all four corners including perspective skew",()=>{
 const q=[{x:154,y:37},{x:643,y:78},{x:601,y:375},{x:157,y:510}];
 const matrix=tvQuadTransform(q,480,270).slice(9,-1).split(",").map(Number);
 for(const [i,[x,y]] of [[0,0],[480,0],[480,270],[0,270]].entries()){
  const d=matrix[3]*x+matrix[7]*y+matrix[15],px=(matrix[0]*x+matrix[4]*y+matrix[12])/d,py=(matrix[1]*x+matrix[5]*y+matrix[13])/d;
  assert(Math.hypot(px-q[i].x,py-q[i].y)<.001);
 }
});
test("a visible TV still plays when you step back; a blocked or backward TV does not",()=>{
 assert.deepEqual(worldTVSets(w,{"owned:tv":{on:false,channel:1}}),[]);
 aim(2.65);assert.equal(select().full,true);
 aim(4);assert.equal(select().full,true);
 aim(2.05);assert.equal(select().full,true);
 assert.equal(select(undefined,()=>true),null);
 const far={...tv,id:"further",y:-1};assert.equal(select([far,tv]).set.id,"tv");
 camera.position.set(.43,.79,-.7);camera.lookAt(.43,.79,.875);camera.updateMatrixWorld(true);assert.equal(select(),null);
});
test("a powered television can be heard behind the camera, but not at long range or through a solid wall",()=>{
 camera.position.set(.43,.79,2.05);camera.lookAt(.43,.79,4);camera.updateMatrixWorld(true);
 assert.equal(select(),null);
 assert.equal(nearbyPoweredTV([tv],camera.position,()=>0,()=>false),tv);
 assert.equal(nearbyPoweredTV([tv],camera.position,()=>0,()=>true),null);
 assert.equal(nearbyPoweredTV([tv],{x:.43,y:.79,z:12},()=>0,()=>false),null);
});
test("room videos use the original official embed with native controls and unmuted autoplay",()=>{
 const url=new URL(tvEmbedUrl("abcdefghijk",20,"https://example.com",{muted:true}));
 assert.equal(url.hostname,"www.youtube-nocookie.com");assert.equal(url.searchParams.get("mute"),"1");
 assert.equal(url.searchParams.get("start"),"20");assert.equal(url.searchParams.get("controls"),null);
 assert.equal(new URL(tvEmbedUrl("abcdefghijk",21,"https://example.com")).searchParams.get("mute"),null);
});

// Regression: camera visibility changes the presentation, not the tuned TV.
test("turning away keeps the same broadcast mounted until the set is powered off",async()=>{
 const elements=[];
 const host={hidden:false,append(el){elements.push(el);}};
 const mockDocument={hidden:false,addEventListener(){},removeEventListener(){},createElement(){return {style:{},setAttribute(){},remove(){this.removed=true;}};}};
 const originals={document:globalThis.document,MutationObserver:globalThis.MutationObserver};
 globalThis.document=mockDocument;
 globalThis.MutationObserver=class{observe(){} disconnect(){}};
 try{
  const calls=[];
  const screen=new WorldTVScreen(host,{load:async()=>({mountRoomBroadcast(_root,ch,mode){
   calls.push(["mount",ch,mode]);return {resize(next){calls.push(["mode",next]);},dispose(){calls.push(["dispose"]);}};
  }})});
  const settings={"owned:tv":{on:true,channel:2}},picture={set:tv,transform:"matrix3d(test)",full:true};
  screen.draw(w,settings,picture,tv);await Promise.resolve();
  aim(4);screen.draw(w,settings,select(),tv);assert.equal(elements.length,1);
  assert.deepEqual(calls,[["mount",2,"full"]]);
  screen.draw(w,settings,null,tv);assert.equal(elements[0].hidden,true);
  screen.draw(w,settings,{...picture,full:false},tv);assert.equal(elements[0].hidden,false);
  screen.draw(w,settings,picture,tv);assert.equal(elements.length,1);
  settings["owned:tv"].on=false;screen.draw(w,settings,null,tv);assert.equal(elements[0].removed,true);
  assert.deepEqual(calls,[["mount",2,"full"],["mode","away"],["mode","small"],["mode","full"],["dispose"]]);
  screen.dispose();
 }finally{Object.assign(globalThis,originals);}
});

test("power starts off even for legacy saves, turns on within this login, and stops on logout",()=>{
 const closed=[],g={player:{},featureState:{television:{"owned:tv":{on:true,channel:3}}},
  televisionView:{stop(){closed.push("focus");}},renderer:{view:{worldTV:{clear(){closed.push("room");}}}}};
 assert.deepEqual(sessionTVState(g,tv),{on:false,channel:3});
 assert.deepEqual(worldTVSets(w,g.player.tvSettings),[]);
 storeTVState(g,tv,{on:true,channel:3});
 assert.deepEqual(sessionTVState(g,tv),{on:true,channel:3});
 assert.deepEqual(worldTVSets(w,g.player.tvSettings),[tv]);
 storeTVState(g,tv,{on:true,channel:4});
 assert.deepEqual(JSON.parse(JSON.stringify(g.featureState.television)),{"owned:tv":{on:false,channel:4}});
 stopTVSession(g);
 assert.deepEqual(closed,["focus","room"]);
 assert.deepEqual(worldTVSets(w,g.player.tvSettings),[]);
 assert.deepEqual(sessionTVState(g,tv),{on:false,channel:4});
});
test("switching off is immediate and preserves the channel without affecting other sets",()=>{
 const other={...tv,id:"other"},g={player:{},featureState:{}};
 storeTVState(g,tv,{on:true,channel:2});storeTVState(g,other,{on:true,channel:5});
 storeTVState(g,tv,{on:false,channel:2});
 assert.deepEqual(sessionTVState(g,tv),{on:false,channel:2});
 assert.deepEqual(sessionTVState(g,other),{on:true,channel:5});
});
