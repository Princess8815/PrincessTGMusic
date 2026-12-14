import test from "node:test";
import assert from "node:assert/strict";
import {ESSENCE_WIDTH,ESSENCE_HEIGHT,ESSENCE_SPAWN,ESSENCE_EXIT,ESSENCE_PLATFORMS,ESSENCE_MAIN_SHELVES,ESSENCE_BLUE_SHELVES,ESSENCE_GOLD_SHELVES,ESSENCE_CHESTS,essenceSupported,essenceRockAt,essenceBonusAt} from "../rpg/script/essence-mine-layout.js";
import {addEssenceMine} from "../rpg/script/essence-mine.js";
import {drawEssenceCavern,updateEssenceArt} from "../rpg/script/essence-mine-3d.js";
import {createPlayer,movePlayer} from "../rpg/script/player.js";
import {requestJump} from "../rpg/script/player-motion.js";
import {walkHeight} from "../rpg/script/landscape-3d.js";

const supportedBy=([a,b,w,d],x,z)=>x>=a&&x<a+w&&z>=b&&z<b+d;
test("expanded cavern has separate longer routes, tiered caches, and one original member rod chance",()=>{
 assert.ok(ESSENCE_WIDTH*ESSENCE_HEIGHT>17*27*2);
 assert.equal(ESSENCE_PLATFORMS.length,13);
 for(const [x,z,w,d] of ESSENCE_PLATFORMS)assert.ok(x>0&&z>0&&x+w<ESSENCE_WIDTH&&z+d<ESSENCE_HEIGHT);
 for(const {x,y} of [ESSENCE_SPAWN,ESSENCE_EXIT])assert.ok(essenceSupported(x+.5,y+.5));
 const piles=[ESSENCE_MAIN_SHELVES,ESSENCE_BLUE_SHELVES,ESSENCE_GOLD_SHELVES];
 for(const [i,{x,z}] of ESSENCE_CHESTS.entries())assert.ok(supportedBy(piles[i].at(-1),x,z+.35));
 assert.ok(ESSENCE_CHESTS[0].essence<ESSENCE_CHESTS[1].essence&&ESSENCE_CHESTS[1].essence<ESSENCE_CHESTS[2].essence);
 assert.deepEqual(ESSENCE_CHESTS.map(c=>c.rodChance),[0,0,5000]);
 let bonusShelves=0;
 for(let ms=0;ms<300000;ms+=250){
  const rock=essenceRockAt(ms),node=essenceBonusAt(ms);
  if(rock.mineable)assert.ok(essenceSupported(rock.x,rock.z));
  if(node){assert.ok(essenceSupported(node.x,node.z));if(ESSENCE_GOLD_SHELVES.some(s=>supportedBy(s,node.x,node.z)))bonusShelves++;}
 }
 assert.ok(bonusShelves>0);
});
test("both optional routes are crossable in each direction on normal keyboard jumps without stamina",()=>{
 const world={tileSize:48,interiors:{},returnPoints:{},items:{}};
 const scene=addEssenceMine(world,{x:1,y:3});
 const blue=[ESSENCE_MAIN_SHELVES.at(-1),...ESSENCE_BLUE_SHELVES];
 const gold=[ESSENCE_MAIN_SHELVES[0],...ESSENCE_GOLD_SHELVES];
 const steps=[
  [blue[0],blue[1],[10.7,3.2],["d"],[13.3,3.2],["a"]],
  [blue[1],blue[2],[15.7,3.2],["d"],[18.3,3.2],["a"]],
  [gold[0],gold[1],[10.4,23.3],["d"],[12.5,23.3],["a"]],
  [gold[1],gold[2],[14.7,22.3],["d"],[17.3,22.3],["a"]],
  [gold[2],gold[3],[18.7,21.3],["d","w"],[20.3,19.7],["a","s"]],
  [gold[3],gold[4],[21.7,18.3],["d","w"],[23.3,16.7],["a","s"]],
  [gold[4],gold[5],[24.7,15.3],["d","w"],[26.3,13.7],["a","s"]],
 ];
 function jump(start,goal,[x,z],keys,hz){
  assert.ok(supportedBy(start,x,z));
  const p=createPlayer(scene);
  p.x=x*scene.tileSize;p.y=z*scene.tileSize;p.stats.stamina=0;
  assert.ok(requestJump(p,scene,walkHeight(scene,x,z)));
  for(let f=0;f<hz&&p.jumpActive;f++)movePlayer(p,scene,new Set(keys),1/hz);
  assert.equal(p.jumpActive,false);
  assert.ok(supportedBy(goal,p.x/scene.tileSize,p.y/scene.tileSize),`${x},${z} ${keys.join("")} at ${hz}Hz landed at ${p.x/scene.tileSize},${p.y/scene.tileSize}`);
 }
 for(const [start,goal,origin,keys,back,backKeys] of steps)for(const hz of [30,60,120]){
  jump(start,goal,origin,keys,hz);jump(goal,start,back,backKeys,hz);
 }
});
test("art includes all colored optional routes and renders cache lids independently",()=>{
 const rows=[];
 drawEssenceCavern((...a)=>rows.push(a),{width:ESSENCE_WIDTH,height:ESSENCE_HEIGHT},()=>-.22);
 for(const color of [0x7da5b3,0x8797ce,0xc19358])assert.ok(rows.filter(a=>a[1]===color).length>=8);
 assert.ok(rows.every(r=>r.slice(2).every(Number.isFinite)));
 const view={
  entity(key){return {key,userData:{},parts:[]};},
  piece(group,...args){const mesh={rotation:{x:0}};group.parts.push({args,mesh});return mesh;},
 },placed=[];
 updateEssenceArt(view,{essenceOpenedChests:["blue"]},(group,x,z,y)=>placed.push({group,x,z,y}));
 assert.deepEqual(placed.map(p=>p.group.key),["essence:starter:closed","essence:blue:open","essence:gold:closed"]);
 assert.equal(placed[1].group.parts[1].mesh.rotation.x,-1.08);
 assert.equal(placed[2].group.parts[1].mesh.rotation.x,0);
});
