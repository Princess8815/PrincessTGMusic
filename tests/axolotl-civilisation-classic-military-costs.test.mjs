import assert from "node:assert/strict";
import test from "node:test";
import {TROOP_BY_ID,troopCosts,troopRequirement,trainingQuote,trainSeconds,startTraining} from "../script/axolotl-civilisation-training.mjs";
import {FORTS} from "../script/axolotl-civilisation-battle.mjs";
import {fortQuote,startFort,restoreExpeditions,FORT_SPACE_LIMIT} from "../script/axolotl-civilisation-expeditions.mjs";

const now=10_000;
const modifiers={classicHousing:true,classicResources:true};
const player=(options={})=>({
  ...modifiers, city:{barracks:[8,9],levels:{walls:10}}, buildings:{},
  techLevels:{archery:6,metalCasting:5}, training:{}, troops:{ballista:0},
  resources:{food:100_000,wood:100_000,stone:100_000,iron:100_000}, population:100,
  expeditions:{forts:Object.fromEntries(Object.keys(FORTS).map(id=>[id,0]))}, ...options,
});

const baseTraining={
  worker:[50,150,0,10,50,1,{}],
  warrior:[80,100,0,50,25,1,{}],
  scout:[120,200,0,150,100,2,{informatics:1}],
  pikeman:[150,500,0,100,150,2,{militaryTradition:1}],
  swordsman:[200,150,0,400,225,3,{ironWorking:1}],
  archer:[300,350,0,300,350,4,{archery:1}],
  cavalry:[1000,600,0,500,500,5,{horsebackRiding:1}],
  cataphract:[2000,500,0,2500,1500,7,{horsebackRiding:5,ironWorking:5}],
  transporter:[600,1500,0,350,1000,6,{logistics:1,metalCasting:3}],
  ballista:[2500,3000,0,1800,3000,9,{archery:6,metalCasting:5}],
  batteringRam:[4000,6000,0,1500,4500,9,{metalCasting:7,ironWorking:8}],
  catapult:[5000,5000,8000,1200,6000,10,{metalCasting:10,archery:10}],
};
const costsFrom=([food,wood,stone,iron])=>Object.fromEntries(Object.entries({food,wood,stone,iron}).filter(([,value])=>value));

test("all Classic troop prices, unboosted seconds and training prerequisites match the Classic reference",()=>{
  const state=player({techLevels:{}});
  for(const [id,row] of Object.entries(baseTraining)){
    const troop=TROOP_BY_ID[id];
    const [,,,,seconds,barracks,requires]=row;
    assert.deepEqual(troopCosts(troop,1,state),costsFrom(row),id);
    assert.equal(trainSeconds(state,troop),seconds,id);
    assert.equal(troop.barracks,barracks,id);
    assert.deepEqual(troop.requires,requires,id);
  }
  assert.equal(troopCosts(TROOP_BY_ID.ballista,1,{classicHousing:false}).iron,2500);
});
test("Classic Ballistas charge 1,800 iron and enforce both research and the chosen queue",()=>{
  const state=player();
  assert.match(trainingQuote(state,"ballista",1,"1",100).error,/free Barracks at level 9/);
  state.techLevels.archery=5;
  assert.deepEqual(troopRequirement(state,TROOP_BY_ID.ballista).tech,[["archery",6]]);
  assert.equal(startTraining(state,"ballista",1,"2",now,100),false);
  state.techLevels.archery=6;
  state.resources.iron=1799;
  assert.equal(startTraining(state,"ballista",1,"2",now,100),false);
  state.resources.iron=1800;
  const quote=trainingQuote(state,"ballista",1,"2",100);
  assert.deepEqual(quote.costs,{food:2500,wood:3000,iron:1800});
  assert.ok(startTraining(state,"ballista",1,"2",now,100));
  assert.equal(state.resources.iron,0);
  assert.equal(state.training[2].finishesAt,now+quote.jobs[0].seconds*1000);
});

const baseForts={trap:[50,500,100,50,60],abatis:[100,1200,0,150,120],archerTower:[200,2000,1000,500,180],rollingLog:[300,6000,0,0,360],trebuchet:[600,0,8000,0,600]};
test("Classic defenses apply original material prices and times, preserve prior orders, and leave non-Classic unchanged",()=>{
  for(const [id,row] of Object.entries(baseForts)){
    const state=player({techLevels:{}});
    const quote=fortQuote(state,id,2);
    assert.deepEqual(quote.costs,Object.fromEntries(Object.entries(costsFrom(row)).map(([k,v])=>[k,v*2])),id);
    assert.equal(quote.seconds,row[4]*2,id);
    assert.equal(quote.error,undefined,id);
    assert.ok(startFort(state,id,2,now),id);
    assert.equal(state.expeditions.fortJob.finishesAt,now+quote.seconds*1000,id);
    assert.deepEqual(restoreExpeditions(state.expeditions,now).fortJob,state.expeditions.fortJob,id);
    for(const [key,cost] of Object.entries(quote.costs))assert.equal(state.resources[key],100_000-cost);
    const old=player({classicHousing:false,classicResources:false,techLevels:{}});
    assert.equal(fortQuote(old,id,1).seconds,FORTS[id].seconds,id);
    assert.deepEqual(fortQuote(old,id,1).costs,FORTS[id].costs,id);
  }
  assert.match(fortQuote(player({city:{levels:{walls:1}}}),"trebuchet",1).error,/Walls Level/);
  assert.match(fortQuote(player(),"trap",FORT_SPACE_LIMIT+1).error,/whole quantity/);
});
