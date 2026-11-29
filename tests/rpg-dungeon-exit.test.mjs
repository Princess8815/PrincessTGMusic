import test from "node:test";
import assert from "node:assert/strict";
import {abandonDungeon,dungeonSavePosition} from "../rpg/script/dungeon-exit.js";
test("abandonment and logout save location preserve health and secured items",()=>{
 const world={name:"Meadow",tileSize:48,interiors:{burrow:{id:"burrow",dungeon:true}},returnPoints:{burrow:{x:10,y:11}}};
 const game={world,player:{mapId:"burrow",stats:{health:3,stamina:7}},dungeonLoot:[{id:"coin",quantity:12}],dungeonRunRewards:[{}],dungeonRun:{id:"burrow"},dungeonRewards:{wood:5},bank:{stacks:{coin:20}},inventory:{slots:[{id:"coin",quantity:8}]},combat:{clearEncounter(){}},workQueue:{cancel(){}},clearKeys(){},location:{}};
 Object.defineProperty(game,"scene",{get:()=>world.interiors[game.player.mapId]??world});
 assert.deepEqual(dungeonSavePosition(world,game.player),{x:504,y:552,mapId:"outside",facing:"down"});
 assert.equal(abandonDungeon(game),true);assert.deepEqual(game.dungeonLoot,[]);assert.deepEqual(game.dungeonRunRewards,[]);assert.equal(game.dungeonRun,null);
 assert.equal(game.player.mapId,"outside");assert.deepEqual(game.player.stats,{health:3,stamina:7});
 assert.deepEqual(game.dungeonRewards,{wood:5});assert.equal(game.bank.stacks.coin,20);assert.equal(game.inventory.slots[0].quantity,8);
 assert.equal(abandonDungeon(game),false);
});
