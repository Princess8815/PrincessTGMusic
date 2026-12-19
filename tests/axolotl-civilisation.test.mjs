import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {RESOURCE_CAP, RESOURCE_IDS, GATHER_IDS, normaliseResources, gather, mountCivilisation, restoreCivilisation, populationLimit, hutQuote, startHut, advanceCivilisation} from "../script/axolotl-civilisation.mjs";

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
  const root={querySelectorAll(selector){return selector==="[data-gather]"?buttons:outputs}};
  return {root,outputs,buttons};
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
  const html=read("pages/axolotl-civilisation.html");
  assert.match(html,/Alpha 0\.0\.1/);
  assert.equal((html.match(/data-gather=/g)||[]).length,4);
  assert.equal((html.match(/data-resource=/g)||[]).length,5);
  assert.match(html,/role="tab" aria-selected="true" aria-controls="village-panel">Village/);
  assert.match(html,/id="village-panel"[^>]*>[\s\S]*data-build="hut"/);
  assert.match(html,/data-village="population">0 \/ 0/);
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
  assert.equal(advanceCivilisation(returned,6000),false);
  assert.equal(startHut(returned,6000),false);
});

test("hut multipliers use the saved build count instead of rounding prices before compounding",()=>{
  const loaded=restoreCivilisation({resources:{},huts:23},0);
  assert.deepEqual(hutQuote(4),{wood:10,seconds:2});
  assert.deepEqual(hutQuote(5),{wood:11,seconds:2});
  assert.equal(hutQuote(22).seconds,2);
  assert.deepEqual(hutQuote(loaded.huts),{wood:13,seconds:3});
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
  const raw={resources:{food:17},huts:40,population:40,lastTickAt:0};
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
  advanceCivilisation(state,state.pendingHut.finishesAt);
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
