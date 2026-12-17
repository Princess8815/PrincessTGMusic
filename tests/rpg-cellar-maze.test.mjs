import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createCellar,resetRatCellar,ratObjectNear,interactRatObject} from "../rpg/script/mayor-quest.js";
import {CELLAR_COLORS,CELLAR_ARENA} from "../rpg/script/cellar-maze.js";
import {drawCellarDoor,drawCellarKey,drawCellarTile,cellarAnchors} from "../rpg/script/cellar-models-3d.js";
import {canOccupy} from "../rpg/script/world.js";
import {enemyRespawnAt,respawnEnemy} from "../rpg/script/combat.js";
import {bossArena} from "../rpg/script/enemy-navigation.js";
import {pipeLayout,poweredPipes} from "../rpg/script/pipe-lock.js";

const world={tileSize:32,items:{},monsters:JSON.parse(readFileSync(new URL("../rpg/json/monsters.json",import.meta.url)))};
const game=()=>{const scene=createCellar(world);const g={world:{...world,interiors:{"rat-cellar":scene}},scene,player:{},audio:{playEffect(){}},notify(){}};resetRatCellar(g);return g;};
const xy=(x,y)=>({x:(x+.5)*32,y:(y+.5)*32});
const pos=(o)=>o.x+","+o.y;
function walk(scene){
 const start=scene.spawn,seen=new Set([pos(start)]),queue=[start];
 for(let i=0;i<queue.length;i++){
  const {x,y}=queue[i];
  for(const [a,b] of [[0,1],[0,-1],[1,0],[-1,0]]){
   const next={x:x+a,y:y+b},p=xy(next.x,next.y),m=xy((x+next.x)/2,(y+next.y)/2);
   if(!seen.has(pos(next))&&canOccupy(scene,p.x,p.y,11)&&canOccupy(scene,m.x,m.y,11)){seen.add(pos(next));queue.push(next);}
  }
 }
 return seen;
}

test("locked cellar topology requires crimson → amber → azure → jade → the final pipe lock; both optional locks may stay closed",()=>{
 const g=game(),s=g.scene,obj=id=>s.objects.find(o=>o.id===id),boss=s.enemySpawns.find(e=>e.boss);
 const open=(id,expected)=>{const o=obj(id);g.player=xy(o.x+(o.axis==="x"?-1:0),o.y+(o.axis==="z"?1:0));assert.equal(ratObjectNear(g),o);interactRatObject(g,o);assert.equal(o.collected===true,expected);};
 const pickup=id=>{const o=obj(id);g.player=xy(o.x,o.y);assert.equal(ratObjectNear(g),o);interactRatObject(g,o);assert.ok(g.ratRun.keys.has(o.key));};
 const unlockFinalForTopology=()=>{const o=obj("king-pipe-lock");o.collected=true;s.tiles[o.y]=s.tiles[o.y].slice(0,o.x)+"."+s.tiles[o.y].slice(o.x+1);};
 assert.equal(walk(s).has(pos(s.portals[0])),true);
 assert.equal(walk(s).has(pos(obj("crimson-cellar-key"))),true);
 assert.equal(walk(s).has(pos(obj("amber-cellar-key"))),false);
 assert.equal(walk(s).has("30,40"),false,"decoy door cannot be walked around");
 open("red-passage",false);pickup("crimson-cellar-key");open("red-storeroom",true);assert.equal(walk(s).has("30,40"),true);
 open("red-passage",true);assert.equal(walk(s).has(pos(obj("amber-cellar-key"))),true);
 assert.equal(walk(s).has(pos(obj("azure-cellar-key"))),false);
 pickup("amber-cellar-key");open("amber-strongroom",true);assert.equal(walk(s).has(pos(obj("azure-cellar-key"))),true);
 assert.equal(walk(s).has(pos(obj("jade-cellar-key"))),false);
 pickup("azure-cellar-key");open("blue-passage",true);assert.equal(walk(s).has(pos(obj("jade-cellar-key"))),true);
 assert.equal(walk(s).has(pos(boss)),false,"cannot bypass jade or final locks");
 assert.equal(walk(s).has("17,9"),false);
 pickup("jade-cellar-key");open("jade-vault",true);
 assert.equal(walk(s).has("17,9"),true);
 assert.equal(walk(s).has(pos(boss)),false);
 assert.equal(walk(s).has("12,21"),false,"optional cistern");
 assert.equal(walk(s).has("4,11"),false,"optional wine room");
 unlockFinalForTopology();assert.equal(walk(s).has(pos(boss)),true);
 resetRatCellar(g,"cleared");assert.equal(s.enemies.length,0);assert.equal(walk(s).has(pos(boss)),true);assert.ok(s.objects.filter(o=>o.type==="rat-door").every(o=>o.collected));
 resetRatCellar(g);assert.equal(walk(s).has(pos(boss)),false);
});

test("all cellar puzzle and spawn coordinates are valid; lock prompts cannot be used from the side",()=>{
 const g=game(),s=g.scene,at=(o)=>s.tiles[o.y]?.[o.x];
 assert.equal(new Set(s.enemySpawns.map(o=>o.id)).size,s.enemySpawns.length);
 for(const o of s.enemySpawns)assert.equal(at(o),".",o.id);
 for(const o of s.objects)assert.equal(at(o),o.type==="rat-door"?"#":".",o.id);
 const deads=[...walk(s)].map(k=>k.split(",").map(Number)).filter(([x,y])=>[[0,1],[0,-1],[1,0],[-1,0]].filter(([a,b])=>s.tiles[y+b]?.[x+a]===".").length===1);
 assert.ok(deads.length>=5,"multiple initial dead ends");
 const o=s.objects.find(o=>o.id==="red-passage");
 g.player={x:(o.x+.5+.52)*32,y:(o.y+.5)*32};
 assert.equal(ratObjectNear(g),null);
 const boss=s.enemies.find(o=>o.boss),a=bossArena(s,boss);
 assert.deepEqual([a.x0,a.y0,a.x1,a.y1],[CELLAR_ARENA.x0*32,CELLAR_ARENA.y0*32,CELLAR_ARENA.x1*32,CELLAR_ARENA.y1*32]);
 for(const d of s.objects.filter(o=>o.puzzle)){
  const l=pipeLayout(Math.random,d.puzzleSize);assert.equal(poweredPipes(l.board).solved,false);assert.equal(poweredPipes(l.solution).solved,true);
 }
});

test("each spawner reuses one rat after its own delay, waits for space, and never revives the boss",()=>{
 const g=game(),s=g.scene,e=s.enemies[0],boss=s.enemies.find(e=>e.boss),count=s.enemies.length,t=1000;
 e.hp=0;e.respawn=enemyRespawnAt(s,e,t);
 assert.equal(respawnEnemy(s,e,e.respawn-1,g.player,s.enemies),false);
 assert.equal(respawnEnemy(s,e,e.respawn,{x:e.homeX,y:e.homeY},s.enemies),false);
 assert.equal(respawnEnemy(s,e,e.respawn,xy(1,1),s.enemies),true);
 assert.equal(e.hp,e.maxHp);assert.equal(s.enemies[0],e);assert.equal(s.enemies.length,count);
 boss.hp=0;boss.respawn=enemyRespawnAt(s,boss,t);assert.equal(boss.respawn,Infinity);assert.equal(respawnEnemy(s,boss,t+1e9,xy(1,1),s.enemies),false);
});

test("each colored door and its matching key render with matching emblem; unlocked doors retain an open frame",()=>{
 const scene=game().scene,rendered=[];
 const add=(...a)=>rendered.push(a);
 for(const [color,mark] of Object.entries(CELLAR_COLORS)){
  const key=scene.objects.find(o=>o.key===color&&o.type==="rat-key"),door=scene.objects.find(o=>o.key===color&&o.type==="rat-door");
  drawCellarKey(add,key,key.x+.5,0,key.y+.5);assert.ok(rendered.some(a=>a[1]===mark.mark));
  rendered.length=0;drawCellarDoor(add,door,door.x+.5,0,door.y+.5);assert.ok(rendered.some(a=>a[1]===mark.paint));assert.ok(rendered.some(a=>a[1]===mark.mark));
  rendered.length=0;drawCellarDoor(add,{...door,collected:true},door.x+.5,0,door.y+.5);assert.ok(rendered.length>0);assert.ok(rendered.every(a=>a[1]!==mark.paint));
  rendered.length=0;
 }
 const door=scene.objects.find(o=>o.puzzle);assert.equal(cellarAnchors(scene).get(pos(door)),door);
 drawCellarTile(add,scene,door.x,door.y,0,2,true,door);
 assert.ok(rendered.some(a=>a[3]<.05),"doorway has paving instead of a stone blockade");
});
