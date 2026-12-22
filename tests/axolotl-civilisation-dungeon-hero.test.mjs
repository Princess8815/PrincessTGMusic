import test from "node:test";
import assert from "node:assert/strict";
import {restoreCivilisation,serializeCivilisation,advanceCivilisation} from "../script/axolotl-civilisation-core.mjs";
import {dispatchDungeon} from "../script/axolotl-civilisation-expeditions.mjs";
import {canLeadArmy} from "../script/axolotl-civilisation-heroes.mjs";
import {resolveInfinityWave} from "../script/axolotl-civilisation-infinity.mjs";
const at=1_000_000,opts={upgradeAcademy:true,soloLoyalty:true,sharedResearch:true,classicHousing:true,classicResources:true,fastSolo:true};
test("a Solo commander returns on the original minute even if all troops die and a save reloads",()=>{
 const state=restoreCivilisation({economyVersion:17,buildings:{rallyStation:1,tavern:1},city:{base:{rallyStation:1,tavern:1},levels:{feastingHall:1}},heroes:{reed:{xp:0,role:"idle"}},troops:{worker:1},resources:{food:50000}},at,opts);
 state.expeditions.stages[1]={clears:1};assert.ok(dispatchDungeon(state,2,{worker:1},at,"reed"));
 advanceCivilisation(state,at+60000,{unlimitedOffline:true});assert.deepEqual(state.expeditions.march.troops,{});assert.equal(state.expeditions.march.returnsAt,at+120000);assert.equal(canLeadArmy(state,"reed"),false);
 const r=restoreCivilisation(serializeCivilisation(state),at+60000,opts);assert.equal(r.expeditions.march.hero,"reed");
 advanceCivilisation(r,at+120000,{unlimitedOffline:true});assert.equal(canLeadArmy(r,"reed"),true);assert.equal(r.expeditions.march,null);
});
test("a selected Infinity commander contributes real attack, rather than only a cosmetic label",()=>{
 const args={level:1,troops:{warrior:1},defenders:{warrior:2}};
 const normal=resolveInfinityWave(args),buffed=resolveInfinityWave({...args,heroAttack:1000});assert.ok(buffed.cleared||JSON.stringify(buffed.defenders)!==JSON.stringify(normal.defenders)||JSON.stringify(buffed.defenderWounds)!==JSON.stringify(normal.defenderWounds));
});
