import {readFileSync} from "node:fs";
import {test} from "node:test";
import assert from "node:assert/strict";
import {buildDeepFloor,interactDeepObject,interactDeepPortal,startDeepMine,unlockGate} from "../rpg/script/deep-mine.js";
import {PUZZLES,choosePuzzle,makePuzzle,actPuzzle,seededRandom} from "../rpg/script/deep-mine-puzzles.js";
import {deepRockClue} from "../rpg/script/deep-mine-clues.js";
import {BAT_MATRIARCH_LOOT,dropMonsterLoot,rollLoot,validLootTable} from "../rpg/script/loot-tables.js";
import {equipRestriction} from "../rpg/script/equipment.js";
import {combatTotals} from "../rpg/script/equipment-stats.js";
import {createSkills} from "../rpg/script/skills.js";
const read=file=>JSON.parse(readFileSync(new URL("../rpg/json/"+file+".json",import.meta.url)));
const items=read("items");
const world=()=>({rockTypes:read("rock-types"),tileSize:32,items,monsters:read("monsters")});
test("puzzle tiers stay depth-specific and consecutive floors may repeat",()=>{
 for(const [floor,tier] of [[1,1],[5,1],[20,1],[21,2],[50,2],[51,3],[75,3],[76,4],[100,4]]){
  assert.equal(PUZZLES.find(p=>p.id===choosePuzzle(floor,()=>0)).tier,tier);
  const pool=PUZZLES.filter(p=>p.tier===tier);
  assert.deepEqual(pool.map((_,i)=>choosePuzzle(floor,()=>(i+.5)/pool.length)),pool.map(p=>p.id));
 }
 assert.equal(choosePuzzle(1,()=>0),choosePuzzle(2,()=>0));
 const p=makePuzzle("switches",5,()=>.37);
 assert.deepEqual(p.order,[1,1,1,1,1]);
 for(let i=0;i<5;i++)assert.equal(actPuzzle(p,"switch",1),i===4);
});
test("all 100 generated floors have exactly one reachable brass key before their seals",()=>{
 const w=world();
 for(let f=1;f<=100;f++){
  const scene=buildDeepFloor(w,f,(0x12345678+Math.imul(f,2654435761))>>>0);
  const keys=scene.objects.filter(o=>o.deepFloorKey);
  assert.equal(keys.length,1,"floor "+f);
  const key=keys[0],mark=(x,y)=>x+","+y,seen=new Set([mark(scene.spawn.x,scene.spawn.y)]),q=[scene.spawn];
  assert.ok(key.y>scene.deepGateY);
  const blocked=new Set(scene.objects.filter(o=>o.deepPush||["deep-supply-barrel","deep-wood"].includes(o.type)).map(o=>mark(o.x,o.y)));
  for(let i=0;i<q.length;i++)for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
   const x=q[i].x+dx,y=q[i].y+dy,id=mark(x,y);
   if(!seen.has(id)&&!scene.deepVoid.has(id)&&!blocked.has(id)&&scene.tiles[y]?.[x]===":"){seen.add(id);q.push({x,y});}
  }
  assert.ok(seen.has(mark(key.x,key.y)),"unreachable key on floor "+f);
  assert.equal(scene.deepKeyFound,false);
 }
});
test("the door needs both the key and solved puzzle; keys never enter inventory",()=>{
 const scene=buildDeepFloor(world(),5,42,"pipes"),key=scene.objects.find(o=>o.deepFloorKey),messages=[];
 const game={scene,player:{x:(key.x+.5)*32,y:(key.y+.5)*32,radius:7},renderer:{},combat:{stop(){}},workQueue:{cancel(){}},clearKeys(){},notify:m=>messages.push(m)};
 const gate=scene.portals.find(p=>p.deepGate);
 interactDeepPortal(game,gate);assert.match(messages.at(-1),/find the brass key/i);
 scene.deepPuzzle.solved=true;unlockGate(game,scene);assert.equal(game.player.deepGateSequence,undefined);
 assert.equal(interactDeepObject(game),true);assert.equal(key.collected,true);assert.equal(scene.deepKeyFound,true);
 assert.equal(interactDeepObject(game),false);
 scene.deepPuzzle.solved=false;unlockGate(game,scene);assert.equal(game.player.deepGateSequence,undefined);
 scene.deepPuzzle.solved=true;unlockGate(game,scene);assert.equal(game.player.deepGateSequence.sceneId,scene.id);
});
test("stone clues are found once, 25% per coordinate with one guaranteed backup and no ground drop",()=>{
 const scene=buildDeepFloor(world(),5,42,"switches"),forced=scene.rocks.get(scene.deepClueRock);
 assert.ok(forced);assert.equal(forced.requiredLevel,1);
 let count=0;const game={scene,notify(){}},objects=scene.objects.length;
 for(let x=0;x<100;x++)for(let y=100;y<110;y++){scene.deepClues=[];if(deepRockClue(game,{x,y}))count++;}
 assert.ok(count>210&&count<290,`expected ~250 hits, got ${count}`);
 scene.deepClues=[];assert.equal(deepRockClue(game,forced),true);assert.equal(deepRockClue(game,forced),false);
 assert.equal(scene.deepClues.length,1);assert.equal(scene.objects.length,objects);
});
test("non-admins cannot choose a test floor or bypass normal floor-one entry",()=>{
 const g={adminTest:{allowed:false},saves:{testMode:true},player:{paidMembership:true}};
 assert.equal(startDeepMine(g,{floor:7,testing:true}),false);
 assert.equal(startDeepMine(g,{floor:7}),false);
 assert.equal(startDeepMine({...g,adminTest:{allowed:true},saves:{testMode:false}},{floor:7,testing:true}),false);
});
test("Matriarch loot is capped at one Ranged 20 piece, with a slight crush defense tradeoff",()=>{
 const armor=Object.keys(items).filter(id=>id.startsWith("matriarch_"));
 assert.equal(armor.length,5);assert.ok(validLootTable("matriarch",BAT_MATRIARCH_LOOT,items));
 const skills=createSkills();
 for(const id of armor){assert.match(equipRestriction(items[id],skills),/Ranged level 20/);assert.equal(items[id].maxStack,1);}
 skills.ranged.level=20;
 for(const id of armor)assert.equal(equipRestriction(items[id],skills),"");
 const totals=combatTotals({item:slot=>armor.map(id=>items[id]).find(i=>i.equipmentSlot===slot)});
 assert.equal(totals.rangedAttack,17);assert.equal(totals.crushDefense,-6);
 const rng=seededRandom(50),pieces=new Set();let count=0;
 for(let i=0;i<1000;i++){const drops=rollLoot(BAT_MATRIARCH_LOOT,{},items,rng);assert.ok(drops.length<=1);if(drops.length){assert.equal(drops[0].quantity,1);pieces.add(drops[0].id);count++;}}
 assert.deepEqual([...pieces].sort(),armor.sort());assert.ok(count>440&&count<560);
 const game={scene:{deepMineFloor:5,dungeon:true},world:{items},player:{},notify(){}};
 const boss={modelId:"bat_matriarch",boss:true,def:{lootTable:"deep_bat_matriarch"}};
 const onlyGear=drops=>drops.filter(d=>d.id.startsWith("matriarch_"));
 assert.equal(onlyGear(dropMonsterLoot(game,{...boss,boss:false},0,()=>0)).length,0);
 assert.equal(onlyGear(dropMonsterLoot(game,boss,0,()=>0)).length,1);
 assert.equal(onlyGear(dropMonsterLoot(game,boss,0,()=>0)).length,0);
 assert.equal(onlyGear(game.dungeonLoot).length,1);
 assert.equal(onlyGear(dropMonsterLoot({...game,scene:{deepMineFloor:6,dungeon:true}},boss,0,()=>0)).length,0);
});
