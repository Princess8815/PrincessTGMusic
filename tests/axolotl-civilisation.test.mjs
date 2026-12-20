import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createPadReader, directionalTarget} from "../script/axolotl-civilisation-controller.mjs";
import {RESOURCE_CAP, RESOURCE_IDS, GATHER_IDS, normaliseResources, gather, mountCivilisation, restoreCivilisation, populationLimit, hutQuote, startHut, advanceCivilisation, JOB_IDS, buildingQuote, startBuilding, setTaxRate, effectivePopulationLimit, workerLimit, freePopulation, assignWorker, resourceRates, nextPopulationBatch} from "../script/axolotl-civilisation.mjs";

test("only food, wood, stone and iron gather one at a time and cap at 100", () => {
  const state = normaliseResources();
  for (const id of GATHER_IDS) {
    for (let n=1; n<=RESOURCE_CAP; n++) {
      assert.equal(gather(state,id),true);
      assert.equal(state[id],n);
    }
    assert.equal(gather(state,id),false);
    assert.equal(state[id],100);
  }
  assert.equal(gather(state,"gold"),false);
  assert.equal(gather(state,"constructor"),false);
  assert.equal(state.gold,0);
});

test("all five counters start at zero and saved data never exceeds cap", () => {
  assert.deepEqual(Object.values(normaliseResources()),[0,0,0,0,0]);
  assert.deepEqual(normaliseResources({food:-1,wood:2.8,stone:"3",iron:300,gold:101}),{food:0,wood:2,stone:0,iron:100,gold:100});
});

function fixture() {
  const outputs=RESOURCE_IDS.map(resource=>({dataset:{resource}}));
  const buttons=GATHER_IDS.map(key=>({dataset:{gather:key},addEventListener(_,click){this.click=click}}));
  const panels={gather:{},totals:{}};
  const toggles=Object.fromEntries(Object.keys(panels).map(id=>[id,{
    dataset:{resourceToggle:id}, getAttribute(){return id;},
    setAttribute(_,expanded){this.expanded=expanded;},
    addEventListener(_,click){this.click=click;},
  }]));
  const root={
    querySelectorAll(selector){
      if(selector==="[data-gather]")return buttons;
      if(selector==="[data-resource]")return outputs;
      if(selector==="[data-resource-toggle]")return Object.values(toggles);
      return [];
    },
    querySelector(selector){return panels[selector.slice(1)]??null;},
  };
  return {root,outputs,buttons,panels,toggles};
}
test("click updates only the matching counter, caps and survives reload",()=>{
  const disk=new Map();
  const store=()=>({getItem:key=>disk.get(key)??null,setItem:(key,value)=>disk.set(key,value)});
  const a=fixture();
  mountCivilisation(a.root,store);
  for(let i=0;i<105;i++)a.buttons[0].click();
  assert.equal(a.buttons[0].disabled,true);
  assert.deepEqual(a.outputs.map(o=>o.textContent),["100 / 100","0 / 100","0 / 100","0 / 100","0 / 100"]);
  a.buttons[3].click();
  const b=fixture();
  mountCivilisation(b.root,store);
  assert.equal(b.outputs[3].textContent,"1 / 100");
  assert.equal(b.buttons[0].disabled,true);
});
test("gathering and totals collapse independently and remember their settings",()=>{
  const disk=new Map(), store=()=>({getItem:key=>disk.get(key)??null,setItem:(key,value)=>disk.set(key,value)});
  const a=fixture();
  mountCivilisation(a.root,store);
  assert.equal(a.toggles.gather.expanded,"true");
  a.toggles.gather.click();
  assert.equal(a.panels.gather.hidden,true);
  assert.equal(a.panels.totals.hidden,false);
  a.toggles.totals.click();
  const b=fixture();
  mountCivilisation(b.root,store);
  assert.equal(b.panels.gather.hidden,true);
  assert.equal(b.panels.totals.hidden,true);
  b.toggles.gather.click();
  assert.equal(b.panels.gather.hidden,false);
  assert.equal(b.panels.totals.hidden,true);
});
test("blocked local storage does not block play",()=>{
  const a=fixture();
  mountCivilisation(a.root,()=>{throw Error("Unavailable");});
  a.buttons[2].click();
  assert.equal(a.outputs[2].textContent,"1 / 100");
});
test("both listings link to Alpha 0.0.1; the Village has a hut and both new resource counters",()=>{
  const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
  for(const listing of ["pages/idle-games.html","pages/mobile-games.html"])
    assert.match(read(listing),/axolotl-civilisation\.html/);
  assert.match(read("script/site-shell.js"),/Idle Games","pages\/idle-games\.html/);
  const launcher=read("pages/axolotl-civilisation.html");
  const html=read("pages/axolotl-civilisation-city.html");
  assert.match(launcher,/Select a server/);
  assert.ok(launcher.includes("axolotl-civilisation-city.html?server=solo"));
  assert.doesNotMatch(launcher,/data-resource=|id="civ-save"/);
  assert.doesNotMatch(html,/data-server-options|data-server="multiplayer"/);
  assert.match(html,/href="axolotl-civilisation.html">Change server/);
  const shop=read("pages/axolotl-civilisation-shop.html");
  assert.ok(html.includes('href="axolotl-civilisation-shop.html?server=solo" aria-label="Item Shop"'));
  assert.doesNotMatch(html,/id="shop-tab"|data-shop-items/);
  assert.match(shop,/Speedups &amp; Boosts/);
  assert.match(shop,/Resource Crates/);
  assert.match(shop,/City Items/);
  assert.doesNotMatch(shop,/data-gather=|data-server-options/);
  assert.match(html,/Alpha 0\.0\.1/);
  assert.equal((html.match(/data-gather=/g)||[]).length,4);
  assert.equal((html.match(/data-resource=/g)||[]).length,5);
  assert.match(html,/role="tab" aria-selected="true" aria-controls="village-panel">Village/);
  assert.match(html,/id="village-panel"[^>]*>[\s\S]*data-build="hut"/);
  assert.match(html,/data-village="population">0 \/ 0/);
  assert.match(html,/aria-controls="management-panel"[^>]*>Management/);
  assert.match(html,/data-village="free">0/);
  assert.match(html,/id="civ-tax" min="0" max="100"/);
  assert.equal((html.match(/data-rate=/g)||[]).length,5);
  assert.match(html,/data-village="land">100 \/ 100/);
  assert.match(html,/aria-describedby="hut-tooltip">Hut<\/button>/);
  assert.match(html,/role="tooltip"[^>]*>[\s\S]*\+1 max pop/);
  assert.doesNotMatch(html,/Build Hut|Each hut adds|civ-owned/);
});

test("a new village has no residents or capacity, and migrates the original gather-only save",()=>{
  const fresh=restoreCivilisation(undefined,1000);
  assert.equal(fresh.population,0);
  assert.equal(populationLimit(fresh),0);
  assert.equal(fresh.land,100);
  const old=restoreCivilisation({wood:19,gold:15},1000);
  assert.equal(old.resources.wood,19);
  assert.equal(old.resources.gold,15);
});

test("a hut charges once, remains pending across reload, and only increases capacity at completion",()=>{
  const state=restoreCivilisation({wood:19},1000);
  assert.deepEqual(hutQuote(0),{wood:10,seconds:2});
  assert.equal(startHut(state,1000),true);
  assert.equal(startHut(state,1000),false);
  assert.equal(state.resources.wood,9);
  assert.equal(state.land,99);
  assert.equal(populationLimit(state),0);
  assert.equal(advanceCivilisation(state,2999),false);
  const returned=restoreCivilisation(JSON.parse(JSON.stringify(state)),2999);
  assert.equal(advanceCivilisation(returned,3000),true);
  assert.equal(populationLimit(returned),1);
  assert.equal(returned.population,0);
  advanceCivilisation(returned,6000);
  assert.equal(returned.growthSeconds,3);
  assert.equal(startHut(returned,6000),false);
});

test("hut multipliers use the saved build count instead of rounding prices before compounding",()=>{
  const loaded=restoreCivilisation({resources:{},huts:23},0);
  assert.deepEqual(hutQuote(4),{wood:10,seconds:2.1});
  assert.deepEqual(hutQuote(5),{wood:11,seconds:2.1});
  assert.equal(hutQuote(22).seconds,2.5);
  assert.deepEqual(hutQuote(loaded.huts),{wood:13,seconds:2.5});
  assert.equal(populationLimit(loaded),23);
});

test("food is spent once per second per resident; zero food applies one percent and preserves housing",()=>{
  const state=restoreCivilisation({landCostVersion:2,resources:{food:100},huts:100,population:100,lastTickAt:0},0);
  assert.equal(advanceCivilisation(state,999),false);
  assert.equal(state.resources.food,100);
  advanceCivilisation(state,1000);
  assert.equal(state.resources.food,0);
  assert.equal(state.population,99);
  assert.equal(populationLimit(state),100);
  assert.equal(state.land,100);
  const tiny=restoreCivilisation({resources:{food:3},huts:1,population:1,lastTickAt:0},0);
  advanceCivilisation(tiny,2000);
  assert.equal(tiny.resources.food,1);
  assert.equal(tiny.starvationCarry,0);
  advanceCivilisation(tiny,102000);
  assert.equal(tiny.population,0);
});

test("fractional starvation survives reload and offline catchup matches one-second ticks",()=>{
  const raw={resources:{food:17},huts:40,population:40,lastTickAt:0,taxRate:100};
  const fast=restoreCivilisation(raw,0),manual=restoreCivilisation(raw,0);
  for(let i=1;i<=250;i++)advanceCivilisation(manual,i*1000);
  advanceCivilisation(fast,250000);
  assert.deepEqual(fast,manual);
  const loaded=restoreCivilisation(JSON.parse(JSON.stringify(fast)),250001);
  assert.deepEqual(loaded,fast);
  advanceCivilisation(loaded,1e9);
  assert.equal(loaded.population,0);
  assert.equal(populationLimit(loaded),40);
});

test("huts require one free Land, reserved once and never compounded",()=>{
  const state=restoreCivilisation({landCostVersion:2,huts:80,land:1,resources:{wood:100}},1000);
  const before=hutQuote(80);
  assert.equal(startHut(state,1000),true);
  assert.equal(state.land,0);
  advanceCivilisation(state,state.construction.finishesAt);
  const wood=state.resources.wood;
  assert.equal(startHut(state,state.lastTickAt),false);
  assert.equal(state.resources.wood,wood);
  assert.equal(state.resources.wood,100-before.wood);
});
test("existing huts and pending huts migrate to used land exactly once",()=>{
  const old={land:100,huts:2,pendingHut:{finishesAt:3000},resources:{wood:10}};
  const migrated=restoreCivilisation(old,1000);
  assert.equal(migrated.land,97);
  const restored=restoreCivilisation(JSON.parse(JSON.stringify(migrated)),2000);
  assert.equal(restored.land,97);
  advanceCivilisation(restored,3000);
  assert.equal(restored.land,97);
  assert.equal(restored.huts,3);
});

test("production buildings reserve one land and charge the correct combined and compounded costs", () => {
  const material = {farm:"food", woodcutter:"wood", quarry:"stone", ironMine:"iron", researchFacility:"iron"};
  for (const id of JOB_IDS) {
    const state = restoreCivilisation({resources:{food:100,wood:100,iron:100,stone:100}}, 50);
    const resource = material[id];
    assert.deepEqual(buildingQuote(id, 0), {costs:resource === "wood" ? {wood:15} : {wood:10,[resource]:5}, land:1, seconds:2});
    assert.equal(startBuilding(state, id, 50), true);
    assert.equal(state.land, 99);
    assert.equal(state.resources[resource], resource === "wood" ? 85 : 95);
    const restored = restoreCivilisation(JSON.parse(JSON.stringify(state)), 100);
    assert.equal(startBuilding(restored, id, 100), false);
    assert.equal(advanceCivilisation(restored, 2049), false);
    assert.equal(workerLimit(restored, id), 0);
    assert.equal(advanceCivilisation(restored, 2050), true);
    assert.equal(workerLimit(restored, id), 1);
    assert.equal(restored.land, 99);
    assert.equal(buildingQuote(id, 5).costs.wood, resource === "wood" ? 16 : 11);
    assert.equal(buildingQuote(id, 10).costs[resource], resource === "wood" ? 17 : 6);
    assert.equal(buildingQuote(id, 23).seconds, 2.5);
    assert.equal(buildingQuote(id, 90).land, 1);
  }
  const short = restoreCivilisation({wood:14}, 0);
  assert.equal(startBuilding(short,"woodcutter",0),false);
  assert.equal(short.resources.wood,14);
  assert.equal(short.land,100);
  assert.equal(startBuilding(short,"constructor",0),false);
});

test("tax sets the hidden effective capacity; population changes happen on 60-second ticks without immediate eviction", () => {
  const state = restoreCivilisation({huts:10, resources:{food:100}}, 0);
  assert.equal(setTaxRate(state,10),true);
  assert.equal(effectivePopulationLimit(state),9);
  assert.equal(populationLimit(state),10);
  advanceCivilisation(state,59999);
  assert.equal(state.population,0);
  const loaded = restoreCivilisation(JSON.parse(JSON.stringify(state)),59999);
  advanceCivilisation(loaded,60000);
  assert.equal(loaded.population,1);
  assert.equal(freePopulation(loaded),1);
  assert.equal(setTaxRate(loaded,150),true);
  assert.equal(loaded.taxRate,100);
  assert.equal(effectivePopulationLimit(loaded),0);
  assert.equal(loaded.population,1);
  advanceCivilisation(loaded,119999);
  assert.equal(loaded.population,1);
  advanceCivilisation(loaded,120000);
  assert.equal(loaded.population,0);
  assert.equal(loaded.resources.gold,60);
  const full=restoreCivilisation({huts:10,population:9,taxRate:10,resources:{food:100}},0);
  advanceCivilisation(full,10000);
  assert.equal(full.growthSeconds,0);
  const large=restoreCivilisation({huts:500},0);
  advanceCivilisation(large,60000);
  assert.equal(large.population,5);
});

test("jobs use whole worker slots, respect free population and produce net colored-rate values", () => {
  const state = restoreCivilisation({huts:5,population:4,taxRate:10,buildings:{farm:2,woodcutter:1,quarry:10,ironMine:1}, resources:{food:10,wood:99.9}, economyVersion:3},0);
  assert.equal(workerLimit(state,"quarry"),20);
  const five = restoreCivilisation({buildings:{farm:5}},0);
  assert.equal(workerLimit(five,"farm"),7);
  assert.equal(workerLimit(state,"farm"),2);
  assert.equal(assignWorker(state,"farm",1),true);
  assert.equal(assignWorker(state,"farm",1),true);
  assert.equal(assignWorker(state,"farm",1),false);
  assert.equal(assignWorker(state,"woodcutter",1),true);
  assert.equal(assignWorker(state,"ironMine",1),true);
  assert.equal(freePopulation(state),0);
  assert.equal(assignWorker(state,"quarry",1),false);
  assert.equal(assignWorker(state,"ironMine",-1),true);
  assert.equal(assignWorker(state,"quarry",1),true);
  assert.deepEqual(resourceRates(state),{food:-1.8,wood:1.1,stone:1.1,iron:0,gold:0.4});
  advanceCivilisation(state,1000);
  assert.deepEqual(state.resources,{food:8.2,wood:100,stone:1.1,iron:0,gold:0.4});
  const loaded = restoreCivilisation(JSON.parse(JSON.stringify(state)),1500);
  assert.deepEqual(loaded,state);
  advanceCivilisation(loaded,2000);
  assert.equal(loaded.resources.stone,2.2);
  assert.equal(loaded.resources.gold,0.8);
  assert.equal(gather(loaded.resources,"stone"),true);
  assert.equal(loaded.resources.stone,3.2);
});

test("starvation releases worker assignments only when no free villagers remain", () => {
  const state = restoreCivilisation({huts:2,population:2,taxRate:100,starvationCarry:99,
    buildings:{quarry:1},workers:{quarry:1}},0);
  advanceCivilisation(state,1000);
  assert.equal(state.population,1);
  assert.equal(state.workers.quarry,1);
  advanceCivilisation(state,100000);
  assert.equal(state.population,0);
  assert.equal(state.workers.quarry,0);
  assert.equal(freePopulation(state),0);
});

test("offline growth and construction match live play, including a fractional completion deadline", () => {
  const save = {huts:1,landCostVersion:2,land:98,resources:{food:8,wood:20},lastTickAt:0,pendingHut:{finishesAt:2450}};
  const offline = restoreCivilisation(save,0), live = restoreCivilisation(save,0);
  for(let time=250;time<=720000;time+=250) advanceCivilisation(live,time);
  advanceCivilisation(offline,720000);
  assert.deepEqual(offline,live);
  assert.equal(offline.huts,2);
  assert.equal(offline.land,98);
  assert.equal(offline.construction,null);
});

test("gamepad readers handle deadzones, discrete actions and directional repeats", () => {
  const read=createPadReader(), pad={axes:[.2,0],buttons:[]};
  assert.equal(read(pad,0),null);
  pad.axes=[0,-.85];
  assert.equal(read(pad,10),"up");
  assert.equal(read(pad,349),null);
  assert.equal(read(pad,350),"up");
  assert.equal(read(pad,460),null);
  assert.equal(read(pad,470),"up");
  pad.buttons[15]={pressed:true};
  assert.equal(read(pad,480),"right");
  pad.axes=[0,0];
  pad.buttons[15].pressed=false;
  for (const [index,action] of [[0,"activate"],[1,"back"],[4,"previousTab"],[5,"nextTab"]]) {
    pad.buttons[index]={pressed:true};
    assert.equal(read(pad,500),action);
    assert.equal(read(pad,850),null);
    pad.buttons[index].pressed=false;
    assert.equal(read(pad,900),null);
  }
  assert.equal(read(null,1000),null);
});

test("directional focus prefers aligned controls and ignores controls behind it", () => {
  const rect=(left,top)=>({left,top,width:20,height:20});
  const origin=rect(50,50);
  const targets=[["left",rect(10,50)],["right",rect(90,50)],["diagonal",rect(74,87)],["next row",rect(50,100)]];
  assert.equal(directionalTarget(origin,targets,"right"),"right");
  assert.equal(directionalTarget(origin,targets,"left"),"left");
  assert.equal(directionalTarget(origin,targets,"down"),"next row");
  assert.equal(directionalTarget(origin,targets,"up"),null);
});

test("growth countdown matches the next birth batch and hides when tax prevents growth",()=>{
  const state=restoreCivilisation({huts:5},0);
  assert.deepEqual(nextPopulationBatch(state),{count:1,seconds:60});
  advanceCivilisation(state,59000);
  assert.deepEqual(nextPopulationBatch(state),{count:1,seconds:1});
  advanceCivilisation(state,60000);
  assert.equal(state.population,1);
  assert.deepEqual(nextPopulationBatch(state),{count:1,seconds:60});
  setTaxRate(state,80);
  assert.equal(nextPopulationBatch(state),null);
});

test("starvation takes unassigned population, then randomly selects staffed non-farm jobs",()=>{
  const save={huts:4,population:4,taxRate:100,starvationCarry:99,lossSeed:0,
    buildings:{farm:1,woodcutter:1,quarry:1}, workers:{farm:1,woodcutter:1,quarry:1}};
  const state=restoreCivilisation(save,0);
  advanceCivilisation(state,1000);
  assert.equal(freePopulation(state),0);
  assert.equal(state.lossSeed,0);
  assert.equal(state.workers.woodcutter,1);
  assert.equal(state.workers.quarry,1);
  const restored=restoreCivilisation(JSON.parse(JSON.stringify(state)),1000);
  advanceCivilisation(state,34000);
  advanceCivilisation(restored,34000);
  assert.deepEqual(restored,state);
  assert.equal(state.population,2);
  assert.equal(state.workers.woodcutter,0);
  assert.equal(state.workers.quarry,1);
  assert.equal(state.workers.farm,1);
  const other=restoreCivilisation({...save,lossSeed:1000},0);
  advanceCivilisation(other,34000);
  assert.equal(other.workers.woodcutter,1);
  assert.equal(other.workers.quarry,0);
  assert.equal(other.workers.farm,1);
  advanceCivilisation(other,119000);
  assert.equal(other.population,1);
  assert.equal(other.workers.farm,1);
  assert.equal(other.workers.woodcutter,0);
  assert.ok(other.resources.food > 0);
  advanceCivilisation(other,1200000);
  assert.equal(other.population,0);
  assert.equal(other.workers.farm,0);
});

test("build duration uses the displayed tenths and survives reload at its exact deadline",()=>{
  const state=restoreCivilisation({huts:5, resources:{wood:99}},150);
  assert.equal(startHut(state,150),true);
  assert.equal(state.construction.finishesAt,2250);
  assert.equal(buildingQuote("hut",state.huts).seconds,2.1);
  advanceCivilisation(state,2249);
  assert.equal(state.huts,5);
  const loaded=restoreCivilisation(JSON.parse(JSON.stringify(state)),2249);
  assert.equal(loaded.construction.finishesAt,2250);
  advanceCivilisation(loaded,2250);
  assert.equal(loaded.huts,6);
  const legacy=restoreCivilisation({huts:23,pendingHut:{finishesAt:3000}},0);
  assert.equal(legacy.construction.finishesAt,3000);
});
