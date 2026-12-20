import test from "node:test";
import assert from "node:assert/strict";
import {CITY_CATALOG} from "../script/axolotl-civilisation-city-plots.mjs";
import {makeTownBuilding,makePlannerScene,makePlannerHall,PLANNER_SITES} from "../script/axolotl-civilisation-city-isometric.mjs";
const fake={createElementNS(_ns,tag){return {tag,children:[],attrs:{},setAttribute(k,v){this.attrs[k]=v},append(node){this.children.push(node)}}}};
const all=(node,filter)=>[...(filter(node)?[node]:[]),...node.children.flatMap(row=>all(row,filter))];
const geometry=node=>all(node,e=>e.tag!=="svg").map(({tag,attrs:a})=>[tag,a.points,a.x1,a.y1,a.x2,a.y2,a.cx,a.cy,a.rx,a.ry]);

test("placeable buildings use unique geometry rather than only palette swaps",()=>{
 const ids=[...Object.keys(CITY_CATALOG).filter(id=>id!=="townHall"),"farm","woodcutter","quarry","ironMine"],signatures=new Set(),frames=new Set();
 for(const id of ids){
  const model=makeTownBuilding(fake,id);
  assert.equal(model.attrs["data-building-art"],id);
  frames.add(model.attrs.viewBox);
  const signature=JSON.stringify(geometry(model));
  assert.doesNotMatch(signature,/NaN|Infinity/);
  assert.ok(!signatures.has(signature),"identical geometry: "+id);
  assert.ok(model.children.length>=4,id+" is missing its artwork");
  signatures.add(signature);
 }
 assert.equal(frames.size,1,"every lot sprite should use the same projection and anchor");
 assert.notDeepEqual(geometry(makeTownBuilding(fake,"storehouse")),geometry(makeTownBuilding(fake,"school")));
 assert.equal(makePlannerHall(fake,2).attrs.class,"civ-town-hall-building");
});

test("level zero reserves the same clickable perimeter with a thin fence; stone walls require a built level",()=>{
 const plan={hall:2,roads:[7,15]},initial=makePlannerScene(fake,plan),constructed=makePlannerScene(fake,plan,1),upgraded=makePlannerScene(fake,plan,5);
 const perimeter=svg=>all(svg,n=>n.attrs.class==="civ-perimeter-wall-art");
 const atZero=perimeter(initial),built=perimeter(constructed);
 assert.deepEqual(atZero.map(n=>n.attrs["data-perimeter"]),["fence","fence"]);
 assert.deepEqual(built.map(n=>n.attrs["data-perimeter"]),["walls","walls"]);
 assert.equal(atZero.flatMap(n=>all(n,e=>e.attrs["pointer-events"]==="stroke")).length,5);
 assert.ok(atZero.reduce((s,n)=>s+n.children.length,0)<built.reduce((s,n)=>s+n.children.length,0));
 assert.equal(JSON.stringify(perimeter(upgraded)),JSON.stringify(built));
 assert.equal(JSON.stringify(initial.children[0]),JSON.stringify(constructed.children[0]),"fence must not alter terrain, streets or lots");
 assert.equal(PLANNER_SITES.length,49);
});
