import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {MOONLIGHT_PRIZES,MOONLIGHT_SETS,MOONLIGHT_ATLAS} from "../rpg/script/moonlight-claw-catalog.js";
import {CLAW_DROP_SECONDS,advanceClawRound,sendClawDrop,aimClaw,beginClawDrop,clawGripChance,clawPose,createClawRound,moonlightCollection,recordMoonlightPrize,tickClawDrop} from "../rpg/script/moonlight-claw.js";
import {applyAssetEdit,prepareWorldAssets} from "../rpg/script/world-assets.js";
import {canOccupy,nearestObject} from "../rpg/script/world.js";
import {arcadeStationLayout} from "../rpg/script/arcade-station-layout.js";

test("album includes all six original regular collections and all 60 atlas cells",()=>{
 assert.deepEqual(MOONLIGHT_SETS.map(s=>s.name),["Pond Pals","Snack Attack","Night Flight","Boardwalk Buddies","Deep Sea Disco","Parade After Dark"]);
 assert.equal(new Set(MOONLIGHT_PRIZES.map(p=>p.id)).size,60);
 assert.equal(MOONLIGHT_PRIZES[0].name,"Bean Frog");
 assert.equal(MOONLIGHT_PRIZES.at(-1).name,"Confetti Dragon");
 const art=readFileSync(new URL(MOONLIGHT_ATLAS));assert.equal(art.toString("ascii",8,12),"WEBP");
});
test("the prize bin draws nine distinct original plushies, and alignment determines a catch",()=>{
 const a=createClawRound(()=>.02),b=createClawRound(()=>.86);
 assert.equal(new Set(a.toys.map(t=>t.index)).size,9);
 assert.notDeepEqual(a.toys.map(t=>t.index),b.toys.map(t=>t.index));
 const toy=a.toys[0];
 assert.ok(aimClaw(a,toy.x,toy.z));assert.ok(beginClawDrop(a,()=>0));assert.equal(beginClawDrop(a),false);
 assert.equal(aimClaw(a,0,0),false);
 assert.equal(clawPose(a).held,null);assert.equal(tickClawDrop(a,1.3),null);
 assert.ok(clawPose(a).held);assert.equal(tickClawDrop(a,CLAW_DROP_SECONDS).prize,MOONLIGHT_PRIZES[toy.index]);
 assert.equal(tickClawDrop(a,1),null);
 assert.ok(!a.toys.includes(toy));
});
test("grip rewards precise aim but can still slip even from a centered catch",()=>{
 assert.ok(clawGripChance(0) > clawGripChance(.11));
 assert.ok(clawGripChance(0,"Rare") < clawGripChance(0,"Common"));
 assert.equal(clawGripChance(.15),0);assert.ok(clawGripChance(0)<1);
 const s=createClawRound(()=>.25),toy=s.toys[0];aimClaw(s,toy.x,toy.z);
 assert.ok(beginClawDrop(s,()=>.99));
 assert.equal(tickClawDrop(s,1.10),null);assert.equal(clawPose(s).held.toy,toy);
 const result=tickClawDrop(s,4);
 assert.equal(result.prize,null);assert.equal(result.slipped,true);assert.ok(s.toys.includes(toy));
});
test("an empty drop grants no plush and the collection restores separately from tradable inventory",()=>{
 const s=createClawRound(()=>0);aimClaw(s,-.67,.37);beginClawDrop(s);
 assert.equal(tickClawDrop(s,4).prize,null);
 const g={};assert.equal(recordMoonlightPrize(g,{id:"other"}),false);
 assert.ok(recordMoonlightPrize(g,MOONLIGHT_PRIZES[35]));recordMoonlightPrize(g,MOONLIGHT_PRIZES[35]);
 assert.deepEqual(moonlightCollection({featureState:JSON.parse(JSON.stringify(g.featureState))}),{p35:2});
 assert.equal(g.inventory,undefined);
});
test("the cabinet is flush with the back wall and stays reachable without blocking the doors",()=>{
 const w={id:"outside",tileSize:48,tiles:Array.from({length:30},()=>"G".repeat(35)),buildings:[],portals:[],objects:[],enemySpawns:[],items:{},interiors:{},mineSites:[],returnPoints:{},trees:new Map(),rocks:new Map(),areaAt:()=>({x:40,y:40,memberOnly:false}),streamGroundTile:()=>"G",elevationAt:()=>0};
 prepareWorldAssets(w);assert.ok(applyAssetEdit(w,{uid:"test",kind:"building",action:"place",id:"archery-range",x:12,y:10,rotation:0}));
 const s=w.interiors["archery-range-test"],o=s.objects.find(x=>x.game==="moonlight-claw"),t=s.tileSize;
 assert.equal(o.label,"Moonlight Claw Machine");
 assert.equal(s.tiles[0][Math.floor(o.x+.5)],"#");
 assert.ok(Math.abs(o.y+.5-1.10/2-1)<1e-8,"the back of the cabinet roof meets the north wall");
 assert.ok(canOccupy(s,(s.spawn.x+.5)*t,(s.spawn.y+.5)*t,11),"leave the main entry clear");
 const x=(o.x+.5)*t,y=(o.y+.5+arcadeStationLayout(o.game).d/2+.61)*t;
 assert.ok(canOccupy(s,x,y,11));assert.equal(nearestObject(s,{x,y,facing:"up"}),o);
 for(const cx of [3.5,30.5])assert.ok(canOccupy(s,cx*t,19.5*t,11));
});

test("each drop costs one coin, but a new board is ready immediately and free",()=>{
 const play={state:createClawRound(()=>.02)},first=play.state;
 let balance=2,charges=0;
 const inv={exchange:(cost,output)=>{assert.deepEqual(cost,[{id:"coin",quantity:1}]);assert.deepEqual(output,[]);
  if(!balance)return false;balance--;charges++;return true;}};
 const aim=()=>{const toy=play.state.toys[0];assert.ok(aimClaw(play.state,toy.x,toy.z));};
 aim();assert.equal(balance,2);
 assert.equal(sendClawDrop(play,inv,()=>0),"sent");
 assert.equal(sendClawDrop(play,inv,()=>0),"busy");
 assert.equal(balance,1);
 assert.equal(advanceClawRound(play,1,()=>.8),null);
 assert.equal(play.state,first);
 assert.ok(advanceClawRound(play,CLAW_DROP_SECONDS,()=>.8).prize);
 assert.notEqual(play.state,first);assert.equal(play.state.flight,null);assert.equal(play.state.result,null);
 assert.equal(advanceClawRound(play,CLAW_DROP_SECONDS),null);assert.equal(balance,1);assert.equal(charges,1);
 aim();assert.equal(sendClawDrop(play,inv,()=>.999),"sent");
 assert.equal(advanceClawRound(play,CLAW_DROP_SECONDS,()=>.99).slipped,true);
 assert.equal(sendClawDrop(play,inv),"no-coin");assert.equal(charges,2);assert.equal(play.state.flight,null);
});

test("collection uses the standard X/Square edge without ever sending the claw",async()=>{
 const {readClawPad,clawPadLabels}=await import("../rpg/script/moonlight-claw.js");
 const pad=(id,buttons=[])=>({id,axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:buttons.includes(i)}))});
 const released=readClawPad(pad("Xbox"),{}),first=readClawPad(pad("Xbox",[2]),released.held);
 assert.equal(clawPadLabels(pad("Xbox")).collection,"X");
 assert.equal(clawPadLabels(pad("DualSense Wireless Controller")).collection,"Square");
 assert.equal(first.pressed.collection,true);assert.equal(first.pressed.drop,false);
 assert.equal(readClawPad(pad("Xbox",[2]),first.held).pressed.collection,false);
 assert.equal(readClawPad(pad("Xbox",[1]),first.held).pressed.back,true);
 assert.equal(readClawPad(pad("Xbox",[7]),released.held).confirm,false);
 assert.equal(readClawPad(pad("Xbox",[0]),released.held).confirm,true);
 assert.equal(readClawPad(pad("Xbox",[13]),released.held).dz,1);
 assert.equal(readClawPad(pad("Xbox",[2]),readClawPad(null,first.held).held).pressed.collection,false);
});
