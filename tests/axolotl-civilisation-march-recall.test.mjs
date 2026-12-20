import test from "node:test";
import assert from "node:assert/strict";
import {advanceCivilisation,restoreCivilisation,serializeCivilisation} from "../script/axolotl-civilisation-core.mjs";
import {recallMarch,recallWindow} from "../script/axolotl-civilisation-march-recall.mjs";
import {dispatchDungeon,restoreExpeditions,dungeonSiteStatus} from "../script/axolotl-civilisation-expeditions.mjs";
import {DUNGEON_TILES,RETIRED_DUNGEON_TILES,battleTile,worldCity} from "../script/axolotl-civilisation-world-map.mjs";
const at=1_000_000, target=DUNGEON_TILES[0];

test("Recall at 20 seconds takes 20 seconds home after reload, with no battle or loot",()=>{
 const v=restoreCivilisation({economyVersion:17,lastTickAt:at,buildings:{rallyStation:1},troops:{warrior:12},resources:{food:30}},at,{upgradeAcademy:true});
 assert.ok(dispatchDungeon(v,1,{warrior:4},at,"",target,undefined,undefined,{chargeFood:true}));
 const march=v.expeditions.march, recalledAt=at+20000;
 assert.ok(recallMarch(march,recalledAt));
 assert.equal(march.returnsAt,at+40000);
 assert.equal(recallMarch(march,recalledAt+1),false);
 assert.equal(v.troops.warrior,8);
 const save=serializeCivilisation(v), copy=restoreCivilisation(save,recalledAt,{upgradeAcademy:true});
 assert.equal(copy.expeditions.march.returnsAt,march.returnsAt);
 advanceCivilisation(copy,at+39999);
 assert.equal(copy.troops.warrior,8);
 advanceCivilisation(copy,at+40000);
 assert.equal(copy.troops.warrior,12);
 assert.equal(copy.expeditions.lastBattle,null);
 assert.equal(copy.expeditions.march,null);
 advanceCivilisation(copy,at+120000);
 assert.equal(copy.troops.warrior,12);
});
test("Recall accepts external orders with a known travel time and refuses it after contact",()=>{
 const order={arrivesAt:at+100000,travelMs:100000,troops:{scout:5}};
 assert.deepEqual(recallWindow(order,at+50000),{recalledAt:at+50000,returnsAt:at+100000});
 assert.equal(recallWindow(order,at+100000),null);
 assert.equal(recallWindow({arrivesAt:at+100000},at+50000),null);
});
test("Existing longer dungeon attacks use the one-minute rule on refresh, including retired map sites",()=>{
 const old=RETIRED_DUNGEON_TILES[0], from=worldCity();
 assert.equal(battleTile(old.x,old.y),undefined);
 const prior={level:1,troops:{warrior:8},arrivesAt:at+600000,route:{fromX:from.x,fromY:from.y,toX:old.x,toY:old.y,departedAt:at,travelMs:600000}};
 const early=restoreExpeditions({march:prior},at+20000).march;
 assert.equal(early.arrivesAt,at+60000);
 assert.equal(early.route.travelMs,60000);
 const late=restoreExpeditions({march:prior},at+95000).march;
 assert.equal(late.arrivesAt,at+95000);
 const v=restoreCivilisation({economyVersion:17,lastTickAt:at,expeditions:{march:prior},resources:{food:10000}},at+95000,{upgradeAcademy:true});
 advanceCivilisation(v,at+95000,{unlimitedOffline:true});
 assert.ok(v.expeditions.lastBattle.won);
 assert.equal(v.expeditions.march.returnsAt,at+155000);
 assert.ok(v.expeditions.sites.s1);
 assert.equal(v.expeditions.sites.s11,undefined);
});
test("A retired dungeon site's saved progress follows its level rather than duplicating loot",()=>{
 const old=RETIRED_DUNGEON_TILES[0];
 const v={expeditions:restoreExpeditions({sites:{[old.id]:{troops:{},captured:true,stock:{food:250},resetAt:at+120000}}},at)};
 assert.deepEqual(Object.keys(v.expeditions.sites),[target.id]);
 assert.equal(dungeonSiteStatus(v,target,at).stock.food,250);
});
