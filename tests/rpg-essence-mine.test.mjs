import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {ESSENCE_MINE,ESSENCE_ORE,ESSENCE_ITEM,ESSENCE_ROD,ESSENCE_PLATFORMS,ESSENCE_CHEST,ESSENCE_RUN_MS,ROD_CHANCE,addEssenceMine,enterEssenceMine,updateEssenceMine,essenceTimeLabel,checkEssenceLanding,essenceRockAt,essenceBonusAt,essenceSupported,interactEssenceMine,strikePermanentRuneOre} from "../rpg/script/essence-mine.js";
import {dungeonSavePosition} from "../rpg/script/dungeon-exit.js";
import {requestJump} from "../rpg/script/player-motion.js";
import {movePlayer,createPlayer} from "../rpg/script/player.js";
import {walkHeight} from "../rpg/script/landscape-3d.js";
import {drawEssenceCavern,drawRuneOreBoulder} from "../rpg/script/essence-mine-3d.js";
import {loadWorld,canOccupy} from "../rpg/script/world.js";
import {assetCatalogue} from "../rpg/script/world-assets.js";

const CAPACITY=28,NOW=1000000;
function fixture(){
 const counts={},world={id:"outside",name:"Outside",tileSize:48,interiors:{},portals:[],returnPoints:{},items:{[ESSENCE_ITEM]:{},[ESSENCE_ROD]:{}}};const mine=addEssenceMine(world,{x:4,y:6});
 const p={x:216,y:312,mapId:"outside",facing:"up",stats:{stamina:17,health:12},paidMembership:true,equipment:{item:()=>({toolType:"pickaxe",strength:1}),get:()=>({id:"bronze_pickaxe"})}};
 const g={world,player:p,get scene(){return world.interiors[p.mapId]??world;},notify(s){this.note=s;},combat:{hostile:()=>false,clearEncounter(){}},workQueue:{cancel(){}},clearKeys(){},location:{},audio:{playEffect(){}},inventory:{capacityFor:()=>CAPACITY-Object.values(counts).reduce((s,n)=>s+n,0),add(id,n){if(this.capacityFor()<n)return false;counts[id]=(counts[id]??0)+n;return true;}}};
 assert.equal(enterEssenceMine(g,world.portals[0],NOW),true);
 return {mine,g,p,counts,at(x,z){p.x=x*mine.tileSize;p.y=z*mine.tileSize;}};
}

test("separate cavern has no spawns and every parkour gap can be crossed with actual normal walking jump physics",()=>{
 const {mine}=fixture();assert.deepEqual(mine.enemies,[]);assert.deepEqual(mine.enemySpawns,[]);
 const p=createPlayer(mine);p.stats.stamina=0;
 for(let i=0;i<ESSENCE_PLATFORMS.length-1;i++){
  const [x,z,w]=ESSENCE_PLATFORMS[i],[nx,nz,nw,nd]=ESSENCE_PLATFORMS[i+1],xx=(Math.max(x,nx)+Math.min(x+w,nx+nw))/2,start=z+.4,t=mine.tileSize;
  assert.ok(essenceSupported(xx,start));assert.ok(!essenceSupported(xx,(z+nz+nd)/2));
  p.x=xx*t;p.y=start*t;assert.ok(requestJump(p,mine,walkHeight(mine,xx,start)));
  for(let f=0;f<70&&p.jumpActive;f++)movePlayer(p,mine,new Set(["w"]),1/60);
  assert.equal(p.jumpActive,false);assert.ok(p.y/t<z-1&&essenceSupported(p.x/t,p.y/t),"cannot jump platform "+(i+1));
 }
 assert.equal(p.stats.stamina,0);
});
test("wall-clock timeout and fatal falling eject without losing gear or inventory; saved positions never keep an active run",()=>{
 const {g,p,counts,at}=fixture(),before={...p.stats};
 at(8.5,23.85);interactEssenceMine(g,NOW+1);
 const safe=dungeonSavePosition(g.world,p);assert.deepEqual(safe,{x:216,y:360,mapId:"outside",facing:"down"});
 assert.equal(essenceTimeLabel(g.essenceRun,NOW),"5:00");assert.equal(essenceTimeLabel(g.essenceRun,NOW+1201),"4:59");
 at(8.5,21.5);p.jumpActive=true;assert.equal(checkEssenceLanding(g),false);
 p.jumpActive=false;assert.equal(checkEssenceLanding(g),true);assert.equal(p.mapId,"outside");assert.deepEqual(p.stats,before);assert.equal(counts[ESSENCE_ITEM],1);
 assert.ok(enterEssenceMine(g,g.world.portals[0],NOW+2000));
 assert.equal(updateEssenceMine(g,NOW+2000+ESSENCE_RUN_MS-1),false);
 assert.equal(updateEssenceMine(g,NOW+2000+ESSENCE_RUN_MS),true);assert.equal(p.mapId,"outside");
 assert.deepEqual(p.stats,before);assert.equal(counts[ESSENCE_ITEM],1);
});
test("boulder moves between platforms, gives one essence per strike, and temporary nodes give one bonus per spawn",()=>{
 const {g,counts,at}=fixture();
 at(8.5,23.85);interactEssenceMine(g,NOW+1);interactEssenceMine(g,NOW+100);assert.equal(counts[ESSENCE_ITEM],1);
 interactEssenceMine(g,NOW+1000);assert.equal(counts[ESSENCE_ITEM],2);
 const moving=essenceRockAt(6950);assert.equal(moving.mineable,false);assert.ok(moving.bob>.2);
 const arrived=essenceRockAt(9000);assert.equal(arrived.mineable,true);assert.notEqual(arrived.z,23.4);
 const node=essenceBonusAt(11000);assert.equal(essenceBonusAt(10999),null);assert.equal(essenceBonusAt(20000),null);
 at(node.x,node.z+.2);interactEssenceMine(g,NOW+12000);interactEssenceMine(g,NOW+13000);assert.equal(counts[ESSENCE_ITEM],5);
 const next=essenceBonusAt(33000);at(next.x,next.z+.2);interactEssenceMine(g,NOW+33000);assert.equal(counts[ESSENCE_ITEM],8);
});
test("only members can roll the 1-in-5,000 rod chest, and each eligible run gets exactly one roll",()=>{
 const {g,p,counts,at}=fixture();at(ESSENCE_CHEST.x,ESSENCE_CHEST.z+.4);let rolls=0;const fail=()=>{rolls++;return 1/ROD_CHANCE;};
 p.paidMembership=false;interactEssenceMine(g,NOW+18000,fail);assert.equal(rolls,0);
 p.paidMembership=true;interactEssenceMine(g,NOW+18001,fail);interactEssenceMine(g,NOW+18002,fail);assert.equal(rolls,1);assert.equal(counts[ESSENCE_ROD],undefined);
 updateEssenceMine(g,NOW+ESSENCE_RUN_MS);assert.equal(p.mapId,"outside");
 enterEssenceMine(g,g.world.portals[0],NOW+ESSENCE_RUN_MS+1);at(ESSENCE_CHEST.x,ESSENCE_CHEST.z+.4);
 interactEssenceMine(g,NOW+ESSENCE_RUN_MS+18000,()=>1/ROD_CHANCE-.000001);assert.equal(counts[ESSENCE_ROD],1);
});
test("dev rune boulder stays intact and has compatible authored ore and cavern geometry",async()=>{
 const {g,counts}=fixture(),r={type:ESSENCE_ORE,remaining:1};
 assert.equal(strikePermanentRuneOre(g,r,NOW),true);assert.equal(strikePermanentRuneOre(g,r,NOW+700),true);
 assert.deepEqual(r,{type:ESSENCE_ORE,remaining:1});assert.equal(counts[ESSENCE_ITEM],2);
 const rockType=JSON.parse(await readFile("rpg/json/rock-types.json","utf8"))[ESSENCE_ORE];assert.equal(rockType.dropItem,ESSENCE_ITEM);
 const rows=[];drawEssenceCavern((...a)=>rows.push(a),{width:17,height:27},()=>-.22);assert.ok(rows.length>40);assert.ok(rows.every(r=>r.slice(2).every(Number.isFinite)));
 const ore=[];drawRuneOreBoulder((...a)=>ore.push(a),0,0,0);assert.ok(ore.length>2);assert.ok(Math.max(...ore.map(r=>r[3]+r[6]*.5))>1);
});
test("bundled world places the entrance and safe return on navigable ground with dev catalogue ore",async()=>{
 const backup=globalThis.fetch,warn=console.warn;
 globalThis.fetch=async url=>new Response(await readFile(new URL(url)));
 console.warn=()=>{};
 try{
  const world=await loadWorld({placements:false}),portal=world.portals.find(o=>o.target===ESSENCE_MINE),back=world.returnPoints[ESSENCE_MINE],t=world.tileSize;
  assert.ok(portal&&back);
  for(const {x,y} of [portal,back])assert.ok(canOccupy(world,(x+.5)*t,(y+.5)*t,11));
  assert.ok(assetCatalogue(world).find(row=>row.name==="Rocks & ores").items.some(o=>o.id===ESSENCE_ORE));
 }finally{globalThis.fetch=backup;console.warn=warn;}
});
