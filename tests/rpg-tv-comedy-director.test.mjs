import assert from "node:assert/strict";
import test from "node:test";
import {sitcomBlocking} from "../rpg/script/tv-comedy-blocking.js";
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

function acting(set,time,cue=null,reduced=false){return sitcomBlocking(set,sitcomShotAt(set,time),time,cue,reduced);}
test("the cast carries, pushes, uses the computer and acts at the station",()=>{
 const cart=acting("permit",1460),rolling=acting("permit",1464);
 assert.equal(cart.verb,"push");assert.ok(rolling.prop.x>cart.prop.x+20);
 assert.equal(rolling.prop.x-rolling.poses[rolling.lead].x,106);
 assert.notDeepEqual(cart.poses[cart.lead].right,rolling.poses[rolling.lead].right);
 assert.equal(acting("permit",464).verb,"load");
 assert.equal(acting("permit",211).verb,"lift");
 const a=acting("keyboard",31.72),b=acting("keyboard",33.1);
 assert.equal(a.verb,"type");assert.notDeepEqual(a.poses[a.lead].right,b.poses[b.lead].right);
 assert.equal(acting("keyboard",213).verb,"print");
 assert.equal(acting("keyboard",877.2).verb,"run");
 const arrival=acting("hotel",305),approach=acting("hotel",311);
 assert.equal(arrival.place,"station");assert.ok(approach.prop.x>arrival.prop.x+100);
 assert.equal(acting("hotel",1318).verb,"pour");assert.equal(acting("hotel",1405).verb,"serve");
});
test("every timed cut has three visible performer rigs; reduced motion removes cyclic steps",()=>{
 for(const {set} of COMEDY_EPISODES){
  const places=new Set(),verbs=new Set();
  for(let t=0;t<1800;t+=3){
   const show=acting(set,t),gentle=acting(set,t,null,true);
   places.add(show.place);verbs.add(show.verb);
   assert.equal(show.poses.length,3);assert.ok(show.poses.every(p=>p.show&&p.right.every(Number.isFinite)&&p.left.every(Number.isFinite)));
   assert.ok(gentle.poses.every(p=>p.step===0&&!p.blink));
  }
  assert.ok(places.size>=2,set);assert.ok(verbs.size>=8,set);
 }
});
