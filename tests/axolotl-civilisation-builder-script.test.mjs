import {observeMedals,restoreEmpire} from "../script/axolotl-civilisation-empire.mjs";
import {BARBARIAN_TILES as returnSites} from "../script/axolotl-civilisation-world-map.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {BARBARIAN_TILES,DUNGEON_TILES,marchQuote,worldCity} from "../script/axolotl-civilisation-world-map.mjs";
import {BARBARIAN_CITIES,BARBARIAN_DEFENSE_MS} from "../script/axolotl-civilisation-barbarian-cities.mjs";
import {restoreCivilisation,serializeCivilisation} from "../script/axolotl-civilisation-core.mjs";
import {BUILDER_SCRIPT_DROP_CHANCE,finishExpedition} from "../script/axolotl-civilisation-expeditions.mjs";
const tile=BARBARIAN_TILES.find(t=>t.level===10), full=BARBARIAN_CITIES[9];
const winner={catapult:1_000_000}, settings={upgradeAcademy:true,classicResources:true};
function resolve({departedAt=1000177,target=tile,troops=winner,defense}={}){
 const state=restoreCivilisation({},departedAt,settings), origin=worldCity();
 const {travelMs}=marchQuote(state,troops,origin,target), arrivesAt=departedAt+travelMs;
 const route={fromX:origin.x,fromY:origin.y,toX:target.x,toY:target.y,departedAt,travelMs};
 if(defense)state.expeditions.barbarians={[target.id]:{troops:full.troops,wallHp:full.wallHp,forts:full.forts,defenseAt:arrivesAt+BARBARIAN_DEFENSE_MS,clears:0,...defense}};
 state.expeditions.march={level:target.level,troops,route,arrivesAt};
 finishExpedition(state);
 return {state,battle:state.expeditions.lastBattle};
}

test("full Level 10 victory has a deterministic rare roll that survives save restore",()=>{
 assert.equal(BUILDER_SCRIPT_DROP_CHANCE,.005);
 const {state,battle}=resolve();
 assert.ok(battle.won&&battle.rounds>0);
 assert.equal(battle.buildersScript,true);
 assert.equal(resolve().battle.buildersScript,true);
 assert.equal(resolve({departedAt:1000000}).battle.buildersScript,undefined);
 const saved=JSON.parse(JSON.stringify(serializeCivilisation(state)));
 assert.equal(restoreCivilisation(saved,battle.at,settings).expeditions.lastBattle.buildersScript,true);
 saved.expeditions.lastBattle.wallBefore--;
 assert.equal(restoreCivilisation(saved,battle.at,settings).expeditions.lastBattle.buildersScript,undefined);
});

test("any damaged defense prevents the winning roll",()=>{
 const wall=resolve({defense:{wallHp:full.wallHp-1}}).battle;
 assert.ok(wall.won);
 assert.equal(wall.buildersScript,undefined);
 const forts=resolve({defense:{forts:{...full.forts,trebuchet:full.forts.trebuchet-1}}}).battle;
 assert.ok(forts.won);
 assert.equal(forts.buildersScript,undefined);
});

test("losses, dungeons and lower-level cities cannot produce scripts",()=>{
 const lost=resolve({troops:{warrior:1}}).battle;
 assert.equal(lost.won,false);
 assert.equal(lost.buildersScript,undefined);
 for(const target of [DUNGEON_TILES.find(t=>t.level===10),BARBARIAN_TILES.find(t=>t.level===9)]){
   const {battle,state}=resolve({target});
   assert.equal(battle.buildersScript,undefined);
   const saved=JSON.parse(JSON.stringify(serializeCivilisation(state)));
   saved.expeditions.lastBattle.buildersScript=true;
   assert.equal(restoreCivilisation(saved,battle.at,settings).expeditions.lastBattle.buildersScript,undefined);
 }
});

test("a Builder’s Script is credited to the shared empire exactly once when the army reaches home",()=>{
 const city=returnSites.find(s=>s.level===10);
 const empire=restoreEmpire({cities:[{id:2,x:3,y:4,region:1,state:{}}]});
 const data={classicResources:true,expeditions:{lastBattle:{buildersScript:true,won:true,rounds:1,at:10,homeAt:20,route:{toX:city.x,toY:city.y}}}};
 assert.equal(observeMedals(empire,data,19,2).builderScripts,undefined);
 assert.equal(observeMedals(empire,data,20,2).builderScripts,1);
 assert.equal(empire.builderScripts,1);
 const loaded=restoreEmpire({...empire});
 assert.equal(observeMedals(loaded,data,21,2).builderScripts,undefined);
 assert.equal(loaded.builderScripts,1);
});
