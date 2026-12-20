import test from "node:test";
import assert from "node:assert/strict";
import {DUNGEONS,barbarianCityStatus,marchCapacity,lootCapacity,lootTotal,splitLoot} from "../script/axolotl-civilisation-expeditions.mjs";
import {BARBARIAN_CITIES} from "../script/axolotl-civilisation-barbarian-cities.mjs";
import {BARBARIAN_TILES} from "../script/axolotl-civilisation-world-map.mjs";
import {TECH_IDS,techMaxLevel} from "../script/axolotl-civilisation-tech.mjs";
import {resolveDungeonBattle} from "../script/axolotl-civilisation-battle.mjs";
const sum=values=>Object.values(values).reduce((n,x)=>n+x,0);

test("the dungeon curve starts with two Warriors, grows every tier, and tops out at 350,000 troops and all tech",()=>{
 assert.deepEqual(DUNGEONS[0].troops,{warrior:2});
 assert.deepEqual(DUNGEONS[0].tech,{});
 for(let i=1;i<10;i++){
  assert.ok(sum(DUNGEONS[i].troops)>sum(DUNGEONS[i-1].troops));
  assert.ok(lootTotal(DUNGEONS[i].loot)>lootTotal(DUNGEONS[i-1].loot));
 }
 assert.notEqual(DUNGEONS[5].tech.ironWorking,6);
 assert.notEqual(DUNGEONS[7].tech.archery,DUNGEONS[7].level);
 assert.equal(sum(DUNGEONS[9].troops),350000);
 for(const id of TECH_IDS)assert.equal(DUNGEONS[9].tech[id],techMaxLevel(id));
 assert.equal(lootTotal(DUNGEONS[9].loot),260000000);
});

test("Barbarian cities use level-matched research in battle and scouting data",()=>{
 for(const profile of BARBARIAN_CITIES){
  for(const id of TECH_IDS)assert.equal(profile.tech[id],Math.min(profile.level,techMaxLevel(id)));
  const site=BARBARIAN_TILES.find(t=>t.level===profile.level);
  const state={economyVersion:17,expeditions:{}};
  assert.deepEqual(barbarianCityStatus(state,site,1000).tech,profile.tech);
 }
});

test("a capped late-game army can defeat the final dungeon and carry out over 200 million loot",()=>{
 const final=DUNGEONS[9];
 const army={cataphract:46000,archer:15000,catapult:14000,batteringRam:5000,transporter:20000};
 const city={buildings:{rallyStation:10},techLevels:final.tech};
 assert.equal(sum(army),marchCapacity(city));
 const result=resolveDungeonBattle({attackers:army,attackerTech:final.tech,heroAttack:100,
   defenders:final.troops,defenderTech:final.tech,wallHp:final.wallHp,forts:final.forts});
 assert.equal(result.won,true);
 const reward=splitLoot(final.loot,lootCapacity(city,result.attackers));
 assert.ok(lootTotal(reward)>200_000_000);
 assert.ok(reward.iron>(army.cataphract-result.attackers.cataphract)*2500);
});
