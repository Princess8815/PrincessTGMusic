import test from "node:test";
import assert from "node:assert/strict";
import {dismissTroops,TROOP_BY_ID,armyFoodPerSecond} from "../script/axolotl-civilisation-training.mjs";
import {advanceCivilisation,restoreCivilisation,serializeCivilisation} from "../script/axolotl-civilisation-core.mjs";

test("dismiss only home troops, reduces upkeep immediately, and keeps orders and other units",()=>{
  const state={troops:{warrior:10,archer:4},resources:{food:10,wood:30},population:20,
    training:{1:{id:"warrior",count:3,finishesAt:1000}},expeditions:{march:{troops:{warrior:12},returnsAt:90000}}};
  const before=structuredClone(state), food=armyFoodPerSecond(state);
  for(const args of [["warrior",11],["warrior",0],["warrior",2.5],["warrior","2"],["warrior",NaN],["__proto__",1],["invalid",1]])
    assert.equal(dismissTroops(state,...args),false);
  assert.deepEqual(state,before);
  assert.equal(dismissTroops(state,"warrior",4),true);
  assert.equal(state.troops.warrior,6);
  assert.equal(armyFoodPerSecond(state),food-4*TROOP_BY_ID.warrior.food);
  assert.deepEqual({...state,troops:before.troops},before);
  assert.equal(dismissTroops(state,"warrior",6),true);
  assert.equal(dismissTroops(state,"warrior",1),false);
  assert.equal(state.troops.warrior,0);
  assert.equal(state.expeditions.march.troops.warrior,12);
});

test("keeping the city out of Food never kills stationed troops, including an offline reload",()=>{
  const at=1_000_000;
  const state=restoreCivilisation({resources:{food:1},troops:{warrior:12,archer:7}},at,{upgradeAcademy:true});
  advanceCivilisation(state,at+60_000);
  assert.equal(state.resources.food,0);
  assert.equal(state.troops.warrior,12);
  assert.equal(state.troops.archer,7);
  const cached=restoreCivilisation(JSON.parse(JSON.stringify(serializeCivilisation(state))),at+60_000,{upgradeAcademy:true});
  advanceCivilisation(cached,at+7_200_000);
  assert.equal(cached.resources.food,0);
  assert.equal(cached.troops.warrior,12);
  assert.equal(cached.troops.archer,7);
});
