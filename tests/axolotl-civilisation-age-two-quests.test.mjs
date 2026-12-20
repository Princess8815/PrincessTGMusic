import test from "node:test";
import assert from "node:assert/strict";
import {AGE_TWO_QUESTS,ageTwoQuestRows,applyAgeTwoQuest,ageTwoRewardLabel,recordDungeonClears} from "../script/axolotl-civilisation-age-two-quests.mjs";
import {creditQuestResources} from "../script/axolotl-civilisation-storage.mjs";
import {restoreEmpire} from "../script/axolotl-civilisation-empire.mjs";
import {BARBARIAN_TILES} from "../script/axolotl-civilisation-world-map.mjs";
const fixture=()=>{
 const empire=restoreEmpire();
 const active={classicResources:true,resources:{food:1200.25,wood:3000,stone:3000,iron:900,gold:1100},techLevels:{},
   troops:{warrior:30},buildings:{farm:1},prestige:100};
 return {active,capital:active,empire,totals:{prestige:100,townHall:1}};
};
test("Crown chapters unlock in order and count authentic city capture levels",()=>{
 const c=fixture();c.empire.medals.cross=2;
 c.empire.cities.push({id:2,state:c.active,npc:BARBARIAN_TILES.find(tile=>tile.level===8).id});
 assert.equal(ageTwoQuestRows(c).find(r=>r.id==="crown-secure").status,"locked");
 assert.equal(applyAgeTwoQuest("crown-secure",c),null);
 assert.equal(applyAgeTwoQuest("crown-rise",c).id,"crown-rise");
 assert.equal(applyAgeTwoQuest("crown-expand",c).id,"crown-expand");
 assert.equal(c.empire.builderScripts,1);
 assert.equal(c.active.resources.food,2200.25);
 assert.equal(c.active.resources.wood,4000);
 assert.equal(applyAgeTwoQuest("crown-secure",c).id,"crown-secure");
 assert.equal(c.empire.medals.honor,1);
 assert.equal(ageTwoQuestRows(c).find(r=>r.id==="crown-siege").status,"in-progress");
});
test("donations use the active city and cannot be claimed a second time",()=>{
 const c=fixture();
 c.capital={...c.active,resources:{...c.active.resources}};
 assert.equal(applyAgeTwoQuest("donate-iron",c),null);
 assert.equal(c.active.resources.iron,900);
 assert.equal(applyAgeTwoQuest("donate-grain",c).id,"donate-grain");
 assert.equal(c.active.resources.food,200.25);
 assert.equal(c.capital.resources.food,1200.25);
 assert.equal(c.active.prestige,125);
 assert.equal(applyAgeTwoQuest("donate-grain",c),null);
 assert.equal(applyAgeTwoQuest("donate-soldiers",c).id,"donate-soldiers");
 assert.equal(c.active.troops.warrior,5);
 assert.equal(c.empire.claims.length,2);
});
test("new quest ids persist alongside starter and daily data without changing those claims",()=>{
 const c=fixture(), ids=Object.values(AGE_TWO_QUESTS).flat().map(q=>q.id);
 assert.equal(new Set(ids).size,ids.length);
 assert.deepEqual(restoreEmpire({claims:["first-home",...ids]}).claims,["first-home",...ids]);
 assert.deepEqual(restoreEmpire({achievements:["first-house","first-house","un!safe"]}).achievements,["first-house"]);
});
test("Solo starter quest rewards add to full or already overflowing stock without changing the cap",()=>{
 const city={resources:{wood:110.25,food:100,stone:95},classicResources:true,buildings:{}};
 creditQuestResources(city,{wood:20,food:15,stone:10});
 assert.deepEqual(city.resources,{wood:130.25,food:115,stone:105});
 const legacy={resources:{wood:100,food:95,stone:110},buildings:{}};
 creditQuestResources(legacy,{wood:20,food:15,stone:10});
 assert.deepEqual(legacy.resources,{wood:100,food:100,stone:110});
});

test("each dungeon level awards one medal per campaign, including existing clears in another city",()=>{
 const c=fixture(), first="dungeon-clear-i", second="dungeon-clear-ii";
 c.capital.expeditions={barbarians:{b1:{clears:20}},stages:{1:{clears:0}}};
 assert.equal(applyAgeTwoQuest(first,c),null);
 c.empire.cities.push({id:2,state:{expeditions:{stages:{1:{clears:3},2:{clears:1}}}}});
 const quests=ageTwoQuestRows(c).filter(q=>q.group==="dungeons");
 assert.equal(quests.length,10);
 assert.equal(ageTwoRewardLabel(quests[0]),"1 Cross Medal");
 assert.deepEqual(quests.slice(0,3).map(q=>q.status),["ready","ready","in-progress"]);
 assert.equal(recordDungeonClears(c.empire,c.empire.cities[0].state),true);
 assert.equal(recordDungeonClears(c.empire,c.empire.cities[0].state),false);
 c.empire.cities=[]; // Losing the clearing city cannot erase an earned reward.
 c.empire=restoreEmpire(JSON.parse(JSON.stringify(c.empire)));
 assert.ok(applyAgeTwoQuest(first,c));
 assert.ok(applyAgeTwoQuest(second,c));
 c.empire=restoreEmpire(JSON.parse(JSON.stringify(c.empire)));
 assert.equal(applyAgeTwoQuest(first,c),null);
 assert.equal(applyAgeTwoQuest(second,c),null);
 assert.equal(c.empire.medals.cross,1);assert.equal(c.empire.medals.rose,1);
 assert.equal(c.active.prestige,100);
});
