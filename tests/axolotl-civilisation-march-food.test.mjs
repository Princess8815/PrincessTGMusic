import test from "node:test";
import assert from "node:assert/strict";
import {marchFoodCost,quoteMarchFood,spendMarchFood} from "../script/axolotl-civilisation-march-food.mjs";
import {dispatchDungeon,dispatchResourceExpedition,resourceExpeditionQuote,finishExpedition,finishReturn} from "../script/axolotl-civilisation-expeditions.mjs";
import {restoreCivilisation,serializeCivilisation} from "../script/axolotl-civilisation-core.mjs";
import {resourceTile,worldCity} from "../script/axolotl-civilisation-world-map.mjs";
import {settlementQuote,reserveSettlement,refundSettlement,SETTLEMENT_COSTS,SETTLEMENT_STOCKPILE} from "../script/axolotl-civilisation-settlement.mjs";
const now=1e6,place={x:16,y:16,region:1},origin=worldCity(place);
const fixture=food=>restoreCivilisation({economyVersion:17,buildings:{townHall:1,rallyStation:1},troops:{warrior:5,worker:251,scout:3},resources:{food,wood:100,stone:100,iron:100,gold:100}},now,{upgradeAcademy:true});
const tile=kind=>Array.from({length:44},(_,i)=>resourceTile(origin.x+i+1,origin.y,place)).find(t=>t&&kind(t));

test("food rations scale with both legs and troop upkeep and round up once",()=>{
 assert.equal(marchFoodCost({warrior:5},60_000),15);
 assert.equal(marchFoodCost({warrior:5},60_000,0),8);
 assert.equal(marchFoodCost({scout:1},1_000),1);
 const state=fixture(14.5);
 assert.deepEqual(quoteMarchFood(state,{warrior:5},60_000),{foodCost:15,foodAllowed:false,foodShort:.5});
 assert.equal(spendMarchFood(state,15),false);assert.equal(state.resources.food,14.5);
});
test("battle dispatch rejects too little food before confirmation and only charges a confirmed march",()=>{
 const state=fixture(14);
 let prompt=0;
 const start=answer=>dispatchDungeon(state,1,{warrior:5},now,"",null,place,()=>{prompt++;return answer;},{chargeFood:true});
 assert.equal(start(true),false);assert.equal(prompt,0);assert.equal(state.troops.warrior,5);
 state.resources.food=15;
 assert.equal(start(false),false);assert.equal(state.resources.food,15);
 assert.equal(start(true),true);assert.equal(state.resources.food,0);assert.equal(state.troops.warrior,0);
 const copy=restoreCivilisation(serializeCivilisation(state),now,{upgradeAcademy:true});
 assert.equal(copy.resources.food,0);assert.ok(copy.expeditions.march);
 assert.equal(start(true),false);assert.equal(state.resources.food,0);
});
test("resource marches pay their fare at departure, not again on return",()=>{
 const state=fixture(0),target=tile(t=>t.resource&&t.resource!=="food");
 const quote=resourceExpeditionQuote(state,{worker:2},target,place,{chargeFood:true});
 assert.ok(quote.foodCost>0);
 assert.equal(dispatchResourceExpedition(state,{worker:2},now,target,place,{chargeFood:true}),false);
 assert.equal(state.troops.worker,251);
 state.resources.food=quote.foodCost;
 assert.equal(dispatchResourceExpedition(state,{worker:2},now,target,place,{chargeFood:true}),true);
 finishExpedition(state);finishReturn(state);
 assert.equal(state.resources.food,0);assert.equal(state.troops.worker,251);
});
test("settler travel uses its Food allotment first and consumed rations are not refunded",()=>{
 const state=fixture(100),target=tile(t=>t.type==="plains");
 const f={state,place,target,empire:{cities:[],medals:{cross:2}},totals:{prestige:200},roster:[place],chargeFood:true};
 Object.assign(state.resources,SETTLEMENT_COSTS);
 const quote=settlementQuote(f);
 assert.equal(quote.costs.food,SETTLEMENT_STOCKPILE+Math.max(SETTLEMENT_STOCKPILE,quote.foodCost));
 state.resources.food=quote.costs.food-.01;
 assert.equal(reserveSettlement(state,quote),false);
 state.resources.food=quote.costs.food;
 assert.ok(reserveSettlement(state,quote));
 assert.equal(state.resources.food,0);
 refundSettlement(state,quote.foodCost,quote.suppliesVersion);
 assert.equal(state.resources.food,quote.costs.food-quote.foodCost);
 assert.equal(state.troops.worker,251);
});
