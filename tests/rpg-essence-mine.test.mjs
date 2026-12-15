import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {ESSENCE_MINE,ESSENCE_ORE,ESSENCE_ITEM,ESSENCE_ROD,ESSENCE_RUN_MS,ROD_CHANCE,enterEssenceMine,leaveEssenceMine,isEssenceMining,updateEssenceMine,essenceTimeLabel,checkEssenceLanding,essenceTarget,interactEssenceMine,strikePermanentRuneOre} from "../rpg/script/essence-mine.js";
import {LOOM_SOURCE,TRIAL_HUB,essenceBonusAt,essenceRockAt,essenceChestsAt} from "../rpg/script/essence-mine-layout.js";
import {installTrialLayout} from "../rpg/script/essence-trial-world.js";
import {dungeonSavePosition} from "../rpg/script/dungeon-exit.js";
import {ESSENCE_FALL_DEPTH} from "../rpg/script/player-motion.js";
import {movePlayer} from "../rpg/script/player.js";
import {drawRuneOreBoulder} from "../rpg/script/essence-mine-3d.js";
import {loadWorld,canOccupy,nearestObject} from "../rpg/script/world.js";
import {ExpeditionWindow} from "../rpg/script/expedition.js";
import {assetCatalogue,prepareWorldAssets} from "../rpg/script/world-assets.js";

const CAPACITY=28,NOW=1000000;
function fixture(){
 const counts={},world={id:"outside",name:"Outside",tileSize:48,interiors:{},portals:[],returnPoints:{},items:{[ESSENCE_ITEM]:{},[ESSENCE_ROD]:{}}};
 installTrialLayout(world,{x:4,y:7});
 const p={x:216,y:312,mapId:"outside",facing:"up",speed:170,radius:11,stats:{stamina:17,health:12},paidMembership:true,equipment:{item:()=>({toolType:"pickaxe",strength:1}),get:()=>({id:"bronze_pickaxe"})}};
 const g={world,player:p,bank:{capacity:100,stacks:{}},get scene(){return world.interiors[p.mapId]??world;},notify(s){this.note=s;},combat:{hostile:()=>false,clearEncounter(){}},workQueue:{cancel(){}},clearKeys(){},location:{},audio:{playEffect(){}},inventory:{capacityFor:()=>CAPACITY-Object.values(counts).reduce((s,n)=>s+n,0),add(id,n){if(this.capacityFor()<n)return false;counts[id]=(counts[id]??0)+n;return true;}}};
 const at=(x,z)=>{p.x=x*48;p.y=z*48;p.facing="up";};
 const strike=(time=NOW)=>{at(LOOM_SOURCE.x,LOOM_SOURCE.z+.35);assert.equal(essenceTarget(g,time)?.kind,"rock");assert.ok(interactEssenceMine(g,time));};
 assert.equal(enterEssenceMine(g,NOW),true);
 return {g,p,counts,at,strike};
}
test("waiting never starts the timer; only a successful first hit starts it and moves the stone",()=>{
 const {g,p,at,strike,counts}=fixture();
 assert.equal(g.scene.id,TRIAL_HUB);assert.equal(g.scene.portals.length,3);
 assert.ok(g.scene.portals.every(x=>Number.isInteger(x.essenceTrialWing)));
 assert.equal(essenceTimeLabel(g.essenceRun,NOW),"Ready");
 assert.ok(isEssenceMining(g));
 const time=NOW+600000;assert.equal(updateEssenceMine(g,time),false);
 assert.deepEqual(g.scene.essenceRock,{...LOOM_SOURCE,bob:0,mineable:true});
 assert.deepEqual(g.scene.essenceBonuses,[]);assert.deepEqual(g.scene.essenceChests,[]);
 at(LOOM_SOURCE.x,LOOM_SOURCE.z+.35);const equipment=p.equipment;
 p.equipment={item:()=>null};interactEssenceMine(g,time);assert.equal(g.essenceRun.startsAt,null);
 p.equipment=equipment;strike(time);assert.equal(g.essenceRun.startsAt,time);assert.equal(g.essenceRun.endsAt,time+ESSENCE_RUN_MS);
 assert.equal(essenceTimeLabel(g.essenceRun,time),"1:00");assert.equal(g.scene.essenceRock.mineable,false);
 assert.deepEqual(g.dungeonLoot,[{id:ESSENCE_ITEM,quantity:1}]);assert.equal(counts[ESSENCE_ITEM],undefined);
 const e=essenceRockAt(900);assert.ok(e.bob>.5&&e.z>LOOM_SOURCE.z);
 assert.equal(updateEssenceMine(g,time+ESSENCE_RUN_MS-1),false);
 assert.equal(updateEssenceMine(g,time+ESSENCE_RUN_MS),true);assert.equal(p.mapId,"outside");assert.equal(g.bank.stacks[ESSENCE_ITEM],1);assert.equal(counts[ESSENCE_ITEM],undefined);
 assert.equal(g.world.interiors[TRIAL_HUB].essenceRock,null);
});
test("mining falls take health and exactly five seconds without losing the run or loot",()=>{
 for(const hp of [12,2,1]){
  const {g,p,counts,at,strike}=fixture();p.stats.health=hp;strike();
  at(17.5,19.2);checkEssenceLanding(g,NOW+50);const safe={...p.trialSafe};
  at(17.5,21.5);let defeats=0,depth=0,returned=false;
  g.defeated=()=>{defeats++;};
  for(let i=0;i<110&&!returned;i++){
   movePlayer(p,g.scene,new Set(),1/60);depth=Math.max(depth,p.parkourFallDepth);
   returned=checkEssenceLanding(g,NOW+1000+i*16);
   if(!returned)assert.equal(p.stats.health,hp);
  }
  assert.ok(returned&&depth>=ESSENCE_FALL_DEPTH);assert.equal(defeats,0);
  assert.deepEqual({x:p.x,y:p.y},safe);assert.equal(p.stats.health,Math.max(1,hp-2));
  assert.equal(essenceTimeLabel(g.essenceRun,NOW+4000),"0:51");
  assert.equal(g.essenceRun.endsAt,NOW+55000);assert.equal(checkEssenceLanding(g,NOW+5000),false);
  assert.equal(g.essenceRun.endsAt,NOW+55000,"one penalty per fall");
  assert.equal(p.mapId,TRIAL_HUB);assert.equal(g.dungeonLoot[0].quantity,1);assert.equal(counts[ESSENCE_ITEM],undefined);
  assert.equal(updateEssenceMine(g,NOW+55000),true);assert.equal(g.bank.stacks[ESSENCE_ITEM],1);
 }
});
test("a fall near time-out recovers first, then banks loot instead of ending in defeat",()=>{
 const {g,p,at,strike,counts}=fixture();strike();at(17.5,21.5);
 movePlayer(p,g.scene,new Set(),1/60);
 assert.equal(updateEssenceMine(g,NOW+60001),false);
 for(let i=0;i<110&&!p.parkourFallDone;i++)movePlayer(p,g.scene,new Set(),1/60);
 assert.ok(p.parkourFallDone);assert.equal(checkEssenceLanding(g,NOW+60002),true);
 assert.equal(p.stats.health,10);assert.equal(p.mapId,"outside");assert.equal(g.bank.stacks[ESSENCE_ITEM],1);assert.equal(counts[ESSENCE_ITEM],undefined);
 assert.deepEqual(dungeonSavePosition(g.world,{mapId:ESSENCE_MINE}),{x:216,y:360,mapId:"outside",facing:"down"});
});
test("bonus nodes vanish rapidly and award only once per spawn",()=>{
 const {g,at,strike}=fixture();strike();
 const node=essenceBonusAt(2200)[1];at(node.x,node.z+.3);
 assert.equal(essenceTarget(g,NOW+2200)?.kind,"bonus");
 interactEssenceMine(g,NOW+2200);
 assert.equal(g.dungeonLoot[0].quantity,4);
 interactEssenceMine(g,NOW+2900);assert.equal(g.dungeonLoot[0].quantity,4);
 assert.ok(!essenceBonusAt(5800).some(n=>n.id===node.id));
});
test("only members get one 1-in-5,000 rod roll and the rod is unsecured until time expires",()=>{
 const {g,p,counts,at,strike}=fixture();strike();
 const vault=essenceChestsAt(10000).find(c=>c.rodChance);
 assert.equal(vault.rodChance,ROD_CHANCE);
 assert.equal(essenceChestsAt(20000).some(c=>c.id===vault.id),false);
 let rolls=0;const win=()=>{rolls++;return 1/ROD_CHANCE-.000001;};
 const open=time=>{at(vault.x,vault.z+.36);assert.equal(essenceTarget(g,time)?.kind,"chest");interactEssenceMine(g,time,win);};
 p.paidMembership=false;open(NOW+10000);assert.equal(rolls,0);assert.equal(g.dungeonLoot[0].quantity,vault.essence+1);
 leaveEssenceMine(g,"fall");assert.equal(g.bank.stacks[ESSENCE_ITEM],undefined);assert.equal(counts[ESSENCE_ITEM],undefined);
 p.paidMembership=true;enterEssenceMine(g,NOW+20000);strike(NOW+20000);open(NOW+30000);open(NOW+44900);assert.equal(rolls,1);
 assert.equal(counts[ESSENCE_ROD],undefined);assert.equal(g.dungeonLoot.some(d=>d.id===ESSENCE_ROD),true);
 updateEssenceMine(g,NOW+20000+ESSENCE_RUN_MS);assert.equal(p.mapId,"outside");assert.equal(g.bank.stacks[ESSENCE_ROD],1);assert.equal(counts[ESSENCE_ROD],undefined);
});
test("dev rune boulder stays intact and can still be placed worldwide",async()=>{
 const {g,counts}=fixture();leaveEssenceMine(g);const r={type:ESSENCE_ORE,remaining:1};
 assert.equal(strikePermanentRuneOre(g,r,NOW),true);assert.equal(strikePermanentRuneOre(g,r,NOW+700),true);
 assert.deepEqual(r,{type:ESSENCE_ORE,remaining:1});assert.equal(counts[ESSENCE_ITEM],2);
 const rockType=JSON.parse(await readFile("rpg/json/rock-types.json","utf8"))[ESSENCE_ORE];assert.equal(rockType.dropItem,ESSENCE_ITEM);
 const ore=[];drawRuneOreBoulder((...a)=>ore.push(a),0,0,0);assert.ok(ore.length>2);assert.ok(Math.max(...ore.map(r=>r[3]+r[6]*.5))>1);
});
test("bundled world has no old cavern, and Vey is on navigable ground",async()=>{
 const backup=globalThis.fetch,warn=console.warn;
 globalThis.fetch=async url=>new Response(await readFile(new URL(url)));console.warn=()=>{};
 try{
  const world=await loadWorld({placements:false}),back=world.returnPoints[TRIAL_HUB],t=world.tileSize;
  assert.equal(world.interiors[ESSENCE_MINE],undefined);assert.ok(back);
  assert.ok(canOccupy(world,(back.x+.5)*t,(back.y+.5)*t,11));
  prepareWorldAssets(world);
  new ExpeditionWindow(world).attach({mapId:"outside",x:31.5*t,y:23.5*t,radius:11,paidMembership:false},{deferLadders:true});
  for(const o of world.objects.filter(o=>o.id==="sorcerer-vey"||o.id?.startsWith("vey-"))){
   assert.ok([[1,0,"left"],[-1,0,"right"],[0,1,"up"],[0,-1,"down"]].some(([dx,dy,facing])=>{
    const x=(o.x+.5+dx)*t,y=(o.y+.5+dy)*t;
    return canOccupy(world,x,y,11)&&nearestObject(world,{x,y,facing})===o;
   }),o.id+" must be interactable from accessible ground");
  }
  assert.ok(assetCatalogue(world).find(row=>row.name==="Rocks & ores").items.some(o=>o.id===ESSENCE_ORE));
 }finally{globalThis.fetch=backup;console.warn=warn;}
});
test("the actual game interaction dispatches the first strike before competing world interactions",async()=>{
 const {g,p,at}=fixture();
 at(LOOM_SOURCE.x,LOOM_SOURCE.z+1.24);
 const code=await readFile(new URL("../rpg/script/game.js",import.meta.url),"utf8");
 const start=code.indexOf("  interact(forcedPortal=null,doorReady=false)"),end=code.indexOf("if(!this.player.character.name",start);
 assert.ok(start>=0&&end>start);
 // Run the actual early gameplay path in isolation. The fallback throws to
 // ensure an initially visible, reachable rock is not swallowed by it.
 const run=Function("parkRideLocked","bowlingThrow","awakenEssenceRock","isEssenceMining","essenceTarget","interactEssenceMine",
  "return ({"+code.slice(start,end)+"throw Error('general interaction swallowed the first strike');}}).interact;");
 g.paused=()=>false;
 const interact=run(()=>false,()=>false,()=>false,isEssenceMining,essenceTarget,interactEssenceMine);
 interact.call(g);
 assert.equal(g.essenceRun.endsAt-g.essenceRun.startsAt,60000);
 assert.deepEqual(g.dungeonLoot,[{id:ESSENCE_ITEM,quantity:1}]);
 assert.ok(p.gatherAnim);
});

test("Loom overflow goes to the home chest without touching the backpack",()=>{
 const {g,counts,strike}=fixture();g.bank={capacity:1,stacks:{existing:1}};
 strike();assert.ok(leaveEssenceMine(g,"time"));
 assert.equal(g.dungeonRewards[ESSENCE_ITEM],1);
 assert.equal(counts[ESSENCE_ITEM],undefined);assert.equal(g.bank.stacks[ESSENCE_ITEM],undefined);
 assert.match(g.note,/home reward chest/i);
});
