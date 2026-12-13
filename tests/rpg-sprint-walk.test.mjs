import test from "node:test";
import assert from "node:assert/strict";
import {GamepadControls,BUTTON} from "../rpg/script/gamepad-controls.js";
import {isWeaponSheathed,visibleHeldItem} from "../rpg/script/archery.js";
import {updateNpcs,walkScriptedNpc} from "../rpg/script/npcs.js";
import {hallObjects,tickNpcBowlers} from "../rpg/script/bowling-hall.js";
import {updateGait} from "../rpg/script/character-rig-3d.js";

test("tap L3 to toggle sheath, hold L3 to sprint; D-pad left opens wheel",()=>{
 const original=globalThis.document;
 globalThis.document={querySelectorAll:()=>[]};
 try {
  let manual=0,target=0,wheel=0;
  const pad=Object.assign(Object.create(GamepadControls.prototype),{game:{
   active:true,world:{},player:{},renderer:{},mobile:{},paused:()=>false,combat:{cycleTarget:()=>target++},
   toggleWeaponSheath:()=>manual++,cycleHotbar(){},quickWheel:{open(){wheel++;return true;}},workQueue:{}
  },status:{textContent:""},help:{},clearFocus(){},previous:[]});
  const buttons=(...pressed)=>Array.from({length:16},(_,i)=>pressed.includes(i));
  const poll=(now,down,previous=buttons())=>pad.update(now,.016,i=>down[i]&&!previous[i],down,0,1,0,0);
  poll(0,buttons(BUTTON.ls));assert.ok(!pad.keys.has("sprint"));
  poll(200,buttons(BUTTON.ls),buttons(BUTTON.ls));assert.ok(pad.keys.has("sprint"));
  poll(250,buttons(),buttons(BUTTON.ls));assert.ok(!pad.keys.has("sprint"));assert.equal(manual,0);
  poll(300,buttons(BUTTON.ls));poll(370,buttons(),buttons(BUTTON.ls));assert.equal(manual,1);
  poll(400,buttons(BUTTON.left));assert.equal(wheel,1);assert.equal(manual,1);
  poll(500,buttons(BUTTON.ls,BUTTON.rs),buttons(BUTTON.rs));assert.ok(!pad.keys.has("sprint"));assert.equal(target,1);
  poll(550,buttons());assert.equal(manual,1);
 } finally {if(original===undefined)delete globalThis.document;else globalThis.document=original;}
});

test("sprint hides weapons without changing manual sheath state or hiding tools",()=>{
 const player={sprinting:true,weaponSheathed:false},bow={toolType:"bow",weaponClass:"bow"},hatchet={toolType:"axe"};
 assert.equal(isWeaponSheathed(player),true);
 assert.equal(visibleHeldItem(player,bow),null);
 assert.equal(visibleHeldItem(player,hatchet),hatchet);
 assert.equal(player.weaponSheathed,false);
 player.sprinting=false;assert.equal(visibleHeldItem(player,bow),bow);
 player.weaponSheathed=true;assert.equal(visibleHeldItem(player,bow),null);
});

test("scripted arcade NPC is not moved by the wander loop and turns with diagonal travel",()=>{
 const npc={type:"npc",npcMotion:"scripted",x:4,y:5,npcWait:0};
 const scene={tileSize:32,objects:[npc]},player={x:300,y:300};
 updateNpcs(scene,player,.05,()=>{throw new Error("scripted actors must not use an ambient route");});
 assert.deepEqual([npc.x,npc.y],[4,5]);
 walkScriptedNpc(npc,2,4,.05,1.4,"up");
 assert.equal(npc.npcMoving,true);assert.equal(npc.npcHeading,Math.atan2(-2,-1));
 walkScriptedNpc(npc,2,4,2,1.4,"up");
 assert.ok(Math.hypot(npc.x-2,npc.y-4)<1e-8);
 assert.equal(npc.npcMoving,false);assert.equal(npc.facing,"up");assert.equal(npc.npcHeading,null);
});

test("bowlers face the pins on approach and face away as they walk back",()=>{
 const scene={arcade:true,tileSize:32,objects:hallObjects()},g={paused:()=>false};
 const npc=scene.objects.find(o=>o.id==="bowler-1");
 let approach=false,retreat=false;
 for(let i=0;i<180&&!retreat;i++){
  const x=npc.x,y=npc.y;
  tickNpcBowlers(scene,.025,g);
  if(!npc.npcMoving)continue;
  const dx=npc.x-x,dy=npc.y-y;
  assert.ok(Math.abs(npc.npcHeading-Math.atan2(dx,dy))<1e-12);
  if(npc.bowlingBall){assert.ok(dy>0);approach=true;}
  else{assert.ok(dy<0);retreat=true;}
 }
 assert.ok(approach&&retreat);
});

test("a slow walker uses shorter strides and teleports do not add feet cycles",()=>{
 const slow={},fast={};for(let frame=0;frame<40;frame++){
  updateGait(slow,frame/60,frame*.75/60,0,true);
  updateGait(fast,frame/60,frame*3/60,0,true);
 }
 assert.ok(slow.amount<.4&&fast.amount>.9);
 const phase=slow.phase;updateGait(slow,40/60,40,22,true);
 assert.equal(slow.phase,phase);
});
