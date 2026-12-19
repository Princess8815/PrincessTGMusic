import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {RESOURCE_CAP, RESOURCE_IDS, GATHER_IDS, normaliseResources, gather, mountCivilisation} from "../script/axolotl-civilisation.mjs";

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
test("both listings link to Alpha 0.0.1; the first Village panel is empty",()=>{
  const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
  for(const listing of ["pages/idle-games.html","pages/mobile-games.html"])
    assert.match(read(listing),/axolotl-civilisation\.html/);
  assert.match(read("script/site-shell.js"),/Idle Games","pages\/idle-games\.html/);
  const html=read("pages/axolotl-civilisation.html");
  assert.match(html,/Alpha 0\.0\.1/);
  assert.equal((html.match(/data-gather=/g)||[]).length,4);
  assert.equal((html.match(/data-resource=/g)||[]).length,5);
  assert.match(html,/role="tab" aria-selected="true" aria-controls="village-panel">Village/);
  assert.match(html,/id="village-panel"[^>]*><\/section>/);
});
