import {ESSENCE_MAIN_SHELVES,ESSENCE_CHESTS} from "../rpg/script/essence-mine-layout.js";
import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {ESSENCE_MINE,ESSENCE_ORE,ESSENCE_ITEM,ESSENCE_ROD,ESSENCE_RUN_MS,ROD_CHANCE,addEssenceMine,enterEssenceMine,leaveEssenceMine,updateEssenceMine,essenceTimeLabel,checkEssenceLanding,essenceRockAt,essenceBonusAt,essenceSupported,interactEssenceMine,strikePermanentRuneOre} from "../rpg/script/essence-mine.js";
import {dungeonSavePosition} from "../rpg/script/dungeon-exit.js";
import {requestJump,ESSENCE_FALL_DEPTH} from "../rpg/script/player-motion.js";
import {movePlayer,createPlayer} from "../rpg/script/player.js";
import {walkHeight} from "../rpg/script/landscape-3d.js";
import {drawEssenceCavern,drawRuneOreBoulder} from "../rpg/script/essence-mine-3d.js";
import {loadWorld,canOccupy,nearestObject} from "../rpg/script/world.js";
import {ExpeditionWindow} from "../rpg/script/expedition.js";
import {assetCatalogue,prepareWorldAssets} from "../rpg/script/world-assets.js";

const CAPACITY=28,NOW=1000000;
function fixture(){
 const counts={},world={id:"outside",name:"Outside",tileSize:48,interiors:{},portals:[],returnPoints:{},items:{[ESSENCE_ITEM]:{},[ESSENCE_ROD]:{}}};const mine=addEssenceMine(world,{x:4,y:6});
 const p={x:216,y:312,mapId:"outside",facing:"up",speed:170,radius:11,stats:{stamina:17,health:12},paidMembership:true,equipment:{item:()=>({toolType:"pickaxe",strength:1}),get:()=>({id:"bronze_pickaxe"})}};
 const g={world,player:p,get scene(){return world.interiors[p.mapId]??world;},notify(s){this.note=s;},combat:{hostile:()=>false,clearEncounter(){}},workQueue:{cancel(){}},clearKeys(){},location:{},audio:{playEffect(){}},inventory:{capacityFor:()=>CAPACITY-Object.values(counts).reduce((s,n)=>s+n,0),add(id,n){if(this.capacityFor()<n)return false;counts[id]=(counts[id]??0)+n;return true;}}};
 assert.equal(enterEssenceMine(g,NOW),true);
 return {mine,g,p,counts,at(x,z){p.x=x*mine.tileSize;p.y=z*mine.tileSize;}};
}

test("separate cavern has no spawns and every parkour gap can be crossed with actual normal walking jump physics",()=>{
 const {mine}=fixture();assert.deepEqual(mine.enemies,[]);assert.deepEqual(mine.enemySpawns,[]);
 const p=createPlayer(mine);p.stats.stamina=0;
 for(let i=0;i<ESSENCE_MAIN_SHELVES.length-1;i++){
  const [x,z,w]=ESSENCE_MAIN_SHELVES[i],[nx,nz,nw,nd]=ESSENCE_MAIN_SHELVES[i+1],xx=(Math.max(x,nx)+Math.min(x+w,nx+nw))/2,start=z+.4,t=mine.tileSize;
  assert.ok(essenceSupported(xx,start));assert.ok(!essenceSupported(xx,(z+nz+nd)/2));
  p.x=xx*t;p.y=start*t;assert.ok(requestJump(p,mine,walkHeight(mine,xx,start)));
  for(let f=0;f<70&&p.jumpActive;f++)movePlayer(p,mine,new Set(["w"]),1/60);
  assert.equal(p.jumpActive,false);assert.ok(p.y/t<z-1&&essenceSupported(p.x/t,p.y/t),"cannot jump platform "+(i+1));
 }
 assert.equal(p.stats.stamina,0);
});
test("fatal falls forfeit the bag; timer and exit secure it without changing owned items or gear",()=>{
 const {g,p,counts,at}=fixture(),before={...p.stats};counts[ESSENCE_ITEM]=2;
 at(8.5,23.85);interactEssenceMine(g,NOW+1);
 assert.deepEqual(g.dungeonLoot,[{id:ESSENCE_ITEM,quantity:1}]);
 const safe=dungeonSavePosition(g.world,p);assert.deepEqual(safe,{x:216,y:360,mapId:"outside",facing:"down"});
 assert.equal(essenceTimeLabel(g.essenceRun,NOW),"1:00");assert.equal(essenceTimeLabel(g.essenceRun,NOW+1201),"0:59");
 let defeats=0,depth=0;g.defeated=()=>{defeats++;assert.equal(p.stats.health,0);leaveEssenceMine(g,"fall");p.stats.health=before.health;};
 at(8.5,21.5);
 movePlayer(p,g.scene,new Set(),1/60);
 assert.equal(checkEssenceLanding(g),false);
 assert.equal(updateEssenceMine(g,NOW+ESSENCE_RUN_MS+1),false,"a timer ending during a fall cannot bank loot");
 for(let i=0;i<90&&!defeats;i++){movePlayer(p,g.scene,new Set(),1/60);depth=Math.max(depth,p.parkourFallDepth);checkEssenceLanding(g);}
 assert.equal(defeats,1);assert.ok(depth>=ESSENCE_FALL_DEPTH);
 assert.equal(p.mapId,"outside");
 assert.deepEqual(g.dungeonLoot,[]);assert.deepEqual(p.stats,before);assert.equal(counts[ESSENCE_ITEM],2);
 assert.ok(enterEssenceMine(g,NOW+2000));
 at(8.5,23.85);interactEssenceMine(g,NOW+2001);
 assert.equal(updateEssenceMine(g,NOW+2000+ESSENCE_RUN_MS-1),false);
 assert.equal(updateEssenceMine(g,NOW+2000+ESSENCE_RUN_MS),true);assert.equal(p.mapId,"outside");
 assert.deepEqual(p.stats,before);assert.equal(counts[ESSENCE_ITEM],3);
 assert.ok(enterEssenceMine(g,NOW+ESSENCE_RUN_MS+4000));at(8.5,23.85);interactEssenceMine(g,NOW+ESSENCE_RUN_MS+4001);
 assert.equal(leaveEssenceMine(g),true);assert.equal(counts[ESSENCE_ITEM],4);
});
test("boulder moves at normal speed and temporary nodes give one bonus per spawn",()=>{
 const {g,counts,at}=fixture(),quantity=()=>g.dungeonLoot.find(d=>d.id===ESSENCE_ITEM)?.quantity;
 at(8.5,23.85);interactEssenceMine(g,NOW+1);interactEssenceMine(g,NOW+100);assert.equal(quantity(),1);
 interactEssenceMine(g,NOW+1000);assert.equal(quantity(),2);assert.equal(counts[ESSENCE_ITEM],undefined);
 const moving=essenceRockAt(6950);assert.equal(moving.mineable,false);assert.ok(moving.bob>.2);
 const arrived=essenceRockAt(9000);assert.equal(arrived.mineable,true);assert.notEqual(arrived.z,23.4);
 const node=essenceBonusAt(11000);assert.equal(essenceBonusAt(10999),null);assert.equal(essenceBonusAt(20000),null);
 at(node.x,node.z+.2);interactEssenceMine(g,NOW+12000);interactEssenceMine(g,NOW+13000);assert.equal(quantity(),5);
 const next=essenceBonusAt(33000);at(next.x,next.z+.2);interactEssenceMine(g,NOW+33000);assert.equal(quantity(),8);
});
test("free players get essence; only members get one rod roll, and the Rod is unsecured until exit",()=>{
 const {g,p,counts,at}=fixture(),vault=ESSENCE_CHESTS.find(c=>c.rodChance);let rolls=0;
 const fail=()=>{rolls++;return 1/ROD_CHANCE;},win=()=>{rolls++;return 1/ROD_CHANCE-.000001;};
 const open=(time,rng)=>{at(vault.x,vault.z+.4);interactEssenceMine(g,time,rng);};
 p.paidMembership=false;open(NOW+18000,win);assert.equal(rolls,0);
 assert.deepEqual(g.dungeonLoot,[{id:ESSENCE_ITEM,quantity:vault.essence}]);
 leaveEssenceMine(g,"fall");assert.equal(counts[ESSENCE_ITEM],undefined);
 p.paidMembership=true;enterEssenceMine(g,NOW+20000);open(NOW+20100,fail);open(NOW+20200,win);assert.equal(rolls,1);
 leaveEssenceMine(g,"fall");assert.equal(counts[ESSENCE_ROD],undefined);
 enterEssenceMine(g,NOW+30000);open(NOW+31000,win);assert.equal(rolls,2);
 assert.equal(counts[ESSENCE_ROD],undefined);assert.equal(g.dungeonLoot.some(d=>d.id===ESSENCE_ROD),true);
 updateEssenceMine(g,NOW+30000+ESSENCE_RUN_MS);assert.equal(p.mapId,"outside");
 assert.equal(counts[ESSENCE_ROD],1);
});
test("dev rune boulder stays intact and has compatible authored ore and cavern geometry",async()=>{
 const {g,counts}=fixture();leaveEssenceMine(g);const r={type:ESSENCE_ORE,remaining:1};
 assert.equal(strikePermanentRuneOre(g,r,NOW),true);assert.equal(strikePermanentRuneOre(g,r,NOW+700),true);
 assert.deepEqual(r,{type:ESSENCE_ORE,remaining:1});assert.equal(counts[ESSENCE_ITEM],2);
 const rockType=JSON.parse(await readFile("rpg/json/rock-types.json","utf8"))[ESSENCE_ORE];assert.equal(rockType.dropItem,ESSENCE_ITEM);
 const rows=[];drawEssenceCavern((...a)=>rows.push(a),{width:17,height:27},()=>-.22);assert.ok(rows.length>40);assert.ok(rows.every(r=>r.slice(2).every(Number.isFinite)));
 const ore=[];drawRuneOreBoulder((...a)=>ore.push(a),0,0,0);assert.ok(ore.length>2);assert.ok(Math.max(...ore.map(r=>r[3]+r[6]*.5))>1);
});
test("bundled world gates entrance through the sorcerer and puts the safe exit on navigable ground",async()=>{
 const backup=globalThis.fetch,warn=console.warn;
 globalThis.fetch=async url=>new Response(await readFile(new URL(url)));
 console.warn=()=>{};
 try{
  const world=await loadWorld({placements:false}),portal=world.portals.find(o=>o.target===ESSENCE_MINE),back=world.returnPoints[ESSENCE_MINE],t=world.tileSize;
  assert.equal(portal,undefined);assert.ok(back);
  assert.ok(canOccupy(world,(back.x+.5)*t,(back.y+.5)*t,11));
  assert.equal(world.objects.find(o=>o.id==="sorcerer-vey").name,"Sorcerer Vey");
  prepareWorldAssets(world);
  new ExpeditionWindow(world).attach({mapId:"outside",x:31.5*t,y:23.5*t,radius:11,paidMembership:false},{deferLadders:true});
  for(const o of world.objects.filter(o=>o.id==="sorcerer-vey"||o.id?.startsWith("vey-"))){
   assert.ok([[1,0,"left"],[-1,0,"right"],[0,1,"up"],[0,-1,"down"]].some(([dx,dy,facing])=>{
    const x=(o.x+.5+dx)*t,y=(o.y+.5+dy)*t;
    return canOccupy(world,x,y,11)&&nearestObject(world,{x,y,facing})===o;
   }),o.id+" must be interactable from accessible ground");
  }
  const air=world.portals.find(p=>p.arcaneAltar==="air");assert.ok(air);
  assert.ok(assetCatalogue(world).find(row=>row.name==="Rocks & ores").items.some(o=>o.id===ESSENCE_ORE));
 }finally{globalThis.fetch=backup;console.warn=warn;}
});
