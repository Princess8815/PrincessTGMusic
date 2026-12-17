import test from "node:test";
import assert from "node:assert/strict";
import {advanceClock,wakeClock,wakeTime} from "../rpg/script/calendar.js";
import {nearestTalkTarget} from "../rpg/script/interaction-reach.js";
import {Equipment} from "../rpg/script/equipment.js";
import {persistedActiveTool} from "../rpg/script/equipment.js";
test("the clock moves past 2 a.m. without cutting to morning",()=>{
 const clock={minutes:1559,fraction:0};advanceClock(clock,2.5);assert.deepEqual(clock,{minutes:1561,fraction:.5});
 advanceClock(clock,.5);assert.equal(clock.minutes,1562);
});
test("the seed bag remains available on old saves without adding a stored slot",()=>{
 const eq=new Equipment({});assert.equal(eq.item("seed_bag").name,"Rusty Sack");assert.equal(eq.item("seed_bag").radius,1);
 assert(!Object.hasOwn(eq.slots,"seed_bag"));assert.equal(persistedActiveTool("seed_bag"),"hoe");
});
test("a reachable NPC in front takes priority, not one behind the player",()=>{
 const front={type:"npc",x:5,y:6},behind={type:"npc",x:5,y:4},pickup={type:"pickup",x:5,y:5};
 const w={tileSize:20,objects:[pickup,behind,front]},p={x:110,y:110,facing:"down"};
 assert.equal(nearestTalkTarget(w,p),front);
 assert.equal(nearestTalkTarget(w,p,o=>o!==front),null);
});

import {SEED_BAG_TIERS,registerSeedBagItems,seedBagRecipes} from "../rpg/script/seed-bags.js";
import {validRecipe,recipeRestriction} from "../rpg/script/recipes.js";
import {ARMOR_SLOTS,equipFromInventory,unequipToInventory} from "../rpg/script/equipment.js";
import {advanceFarm,captureFarmPlots,emptyPlotReverts,restoreFarm,soilDay,farmDay} from "../rpg/script/farming.js";
test("the six bags craft at increasing levels and use all six leathers",()=>{
 const items={leather:{},thread:{}},stock={};registerSeedBagItems(items,stock);
 const r=seedBagRecipes({});
 assert.deepEqual(SEED_BAG_TIERS.map(t=>t.leather),["leather","green_dragon_leather","blue_dragon_leather","red_dragon_leather","black_dragon_leather","rainbow_leather"]);
 assert.deepEqual(SEED_BAG_TIERS.map(t=>t.radius),[2,9,12,16,20,30]);
 assert.deepEqual(Object.values(r).map(x=>x.level),[8,28,45,62,80,99]);
 for(const [id,x] of Object.entries(r))assert(validRecipe(x,items,id));
 const game={world:{items},inventory:{count:()=>2},player:{skills:{crafting:{level:98}}}};
 assert.match(recipeRestriction(game,r.rainbow_seed_bag,"portable"),/99/);
 game.player.skills.crafting.level=99;assert.equal(recipeRestriction(game,r.rainbow_seed_bag,"portable"),"");
});
test("upgraded seed bag and cape equip and restore without expanding the persisted slots map",()=>{
 const items={cape:{name:"Test Cape",equipmentSlot:"cape",category:"Armor"}},stock={};registerSeedBagItems(items,stock);
 const eq=new Equipment(items),given=[];
 const inv={slots:[{id:"rainbow_seed_bag",quantity:1},{id:"cape",quantity:1}],isUnlocked:()=>true,exchangeSlot(_index,_qty,prev){given.push(...prev);return true;},exchange(_in,out){given.push(...out);return true;}};
 assert(ARMOR_SLOTS.some(([id])=>id==="cape"));
 assert(equipFromInventory(eq,inv,0,{}).ok);assert(equipFromInventory(eq,inv,1,{}).ok);assert.equal(given.length,0);
 assert.equal(eq.item("seed_bag").radius,30);
 const old=new Equipment(items);old.restoreExtra(eq.extraSnapshot());
 assert.equal(old.get("seed_bag").id,"rainbow_seed_bag");assert.equal(old.get("cape").id,"cape");
 assert(unequipToInventory(old,inv,"seed_bag").ok);assert.equal(old.item("seed_bag").radius,1);assert.deepEqual(given,[{id:"rainbow_seed_bag",quantity:1}]);
 assert.equal(Object.keys(old.slots).length,16);
});
test("daily regrowth persists invisibly without shrinking the farm save list",()=>{
 const x=Array.from({length:100},(_,i)=>i).find(i=>emptyPlotReverts(i+",5",1));
 const key=x+",5",world={farmPlots:{[key]:{crop:null,growth:0,dead:false,watered:-1}},tileSize:10,areaAt:()=>({x:49,y:51}),visualTile:()=>"G",objects:[]};
 advanceFarm({world,clock:{minutes:1800},farmLastDay:0});
 assert.equal(world.farmPlots[key],undefined);
 const farmTiles=captureFarmPlots(world);assert.equal(farmTiles.length,1);assert.equal(farmTiles[0].fallow,true);
 restoreFarm({world,player:{}},{farmTiles,gameMinutes:1800,farmLastDay:1,farmEstateVersion:1});
 assert.equal(world.farmPlots[key],undefined);assert.deepEqual(captureFarmPlots(world),farmTiles);
});

test("voluntary sleep always advances eight hours, including across midnight",()=>{
 const clock={minutes:23*60+45,fraction:.65};wakeClock(clock,"sleep");assert.deepEqual(clock,{minutes:1905,fraction:0});
 assert.equal(wakeTime(360,"sleep"),840);assert.equal(wakeTime(1439,"exhaustion"),1800);
});
test("soil goes dry at midnight, but dawn-only routines retain their existing schedule",()=>{
 const plots={"5,6":{crop:"turnip",watered:0,growth:0,dead:false}};
 const g={clock:{minutes:1439},world:{farmPlots:plots},farmLastDay:0,farmWeatherMinute:1439};
 advanceFarm(g);assert.equal(plots["5,6"].watered,soilDay(1439));
 g.clock.minutes=1440;advanceFarm(g);
 assert.equal(soilDay(1440),1);assert.equal(farmDay(1440),0);
 assert.notEqual(plots["5,6"].watered,soilDay(1440));assert.equal(plots["5,6"].growth,1);
});
