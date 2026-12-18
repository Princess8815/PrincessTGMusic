import assert from "node:assert/strict";
import test from "node:test";
import {sitcomShotAt} from "../rpg/script/tv-comedy-director.js";
import {COMEDY_EPISODES} from "../rpg/script/tv-comedy-lineup.js";

test("shots follow the mud sign, printer, and hotel train in the recorded mix",()=>{
 const examples=[["permit",234,"sign"],["keyboard",212,"printer"],["hotel",1725,"train"]];
 for(const [set,t,action] of examples){
   const episode=COMEDY_EPISODES.find(item=>item.set===set);
   assert.equal(episode.seconds,1800);
   assert.equal(sitcomShotAt(set,t).action,action);
 }
});

test("each full episode continues to introduce new visual actions",()=>{
 for(const {set} of COMEDY_EPISODES){
  const markers=new Set(),actions=new Set();
  for(let t=0;t<1800;t++){
   const s=sitcomShotAt(set,t);assert.ok(s.start<=t);markers.add(s.start);actions.add(s.action);
  }
  assert.ok(markers.size>=20,set);assert.ok(actions.size>=11,set);
 }
});
