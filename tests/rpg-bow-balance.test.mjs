import test from "node:test";
import assert from "node:assert/strict";
import {BOW_MIN_COMBAT_DRAW,bowReleaseRecovery,registerArcheryItems,rangedMaxHit} from "../rpg/script/archery.js";
import {Combat} from "../rpg/script/combat.js";

test("standard starter arrows keep their damage while top-tier bow stacking is tamed",()=>{
 const items={wood:{},ancient_log:{},bronze_arrow:{},axolotlite_arrow:{}};
 registerArcheryItems(items,{});
 assert.equal(rangedMaxHit(items.wooden_short_bow,items.bronze_arrow,1,1),3);
 assert.equal(rangedMaxHit(items.ancient_short_bow,items.axolotlite_arrow,1,120),32);
 assert.equal(rangedMaxHit(items.ancient_short_bow,items.axolotlite_arrow,.25,120),8);
 assert.equal(rangedMaxHit(items.ancient_short_bow,items.axolotlite_arrow,.24,120),0);
 assert.equal(rangedMaxHit(items.ancient_short_bow,null,1,120),0);
 assert.ok(rangedMaxHit(items.ancient_short_bow,items.axolotlite_arrow,1,120,4)>32);
});

test("combat early releases do not spend ammo, accepted partial shots have recovery, and full shots don't",()=>{
 const original=globalThis.document;
 globalThis.document={getElementById:()=>null};
 try{
  const arrow={id:"bronze_arrow",quantity:5},entry={id:"wooden_short_bow"},notices=[];
  const sword={name:"Wooden Shortbow",weaponClass:"bow",attackSpeed:3,rangedAttack:2,rangedStrength:1,bowRange:10};
  const player={x:16,y:16,facing:"down",combatStyle:"attack",skills:{ranged:{level:1}},equipment:{
   item:slot=>slot==="sword"?sword:slot==="ammo"?{category:"Ammo",rangedStrength:3,rangedLevel:1}:null,
   get:slot=>slot==="sword"?entry:slot==="ammo"?arrow:null,slots:{ammo:arrow}
  }};
  const game={player,scene:{id:"arena",tileSize:32,tiles:[["."]],objects:[]},renderer:{},active:true,
   paused:()=>false,notify:m=>notices.push(m),workQueue:{cancel(){}},saves:{testMode:true},equipmentHUD:{render(){}},audio:{playEffect(){}}};
  const combat=Object.assign(Object.create(Combat.prototype),{game,draw:null,time:0,nextBowDrawAt:0,projectiles:[],shotSerial:0});
  combat.beginBowDraw("controller");
  combat.time=100;
  combat.releaseBow("controller");
  assert.equal(arrow.quantity,5);
  assert.equal(combat.projectiles.length,0);
  assert.match(notices[0],/25%/);
  combat.beginBowDraw("controller");
  combat.time=100+1800*BOW_MIN_COMBAT_DRAW;
  combat.releaseBow("controller");
  assert.equal(arrow.quantity,4);
  assert.equal(combat.projectiles[0].profile.maxHit,1);
  assert.equal(combat.nextBowDrawAt,100+1080);
  assert.equal(bowReleaseRecovery(1800,1800),0);
  combat.beginBowDraw("controller");
  assert.equal(combat.draw.start,1180,"holding the input queues the next draw after recovery");
  combat.time=1180+1800;
  combat.releaseBow("controller");
  assert.equal(combat.projectiles[1].profile.maxHit,3);
  assert.equal(combat.nextBowDrawAt,combat.time);
  game.rangeRun={start:0};
  combat.beginBowDraw("controller");
  combat.time+=180;
  combat.releaseBow("controller");
  assert.equal(combat.projectiles[2].rangeShot,true,"the arcade still accepts its normal light draws");
  assert.equal(arrow.quantity,3,"the arcade does not consume arrows");
 }finally{
  if(original===undefined)delete globalThis.document;else globalThis.document=original;
 }
});
