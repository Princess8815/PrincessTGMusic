import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {rockShape,rockAppearance,drawNaturalRock,ROCK_VARIANTS} from "../rpg/script/rock-model-3d.js";
const defs=JSON.parse(readFileSync(new URL("../rpg/json/rock-types.json",import.meta.url),"utf8"));
test("all eight stone meshes are distinct, closed and grounded in unit bounds",()=>{
 const shapes=new Set();
 for(let i=0;i<ROCK_VARIANTS;i++){
  const s=rockShape(i),edges=new Map();shapes.add(JSON.stringify(s.positions));assert.ok(s.positions.every(Number.isFinite));
  for(let j=0;j<3;j++){const a=s.positions.filter((_,k)=>k%3===j);assert.equal(Math.min(...a),-.5);assert.equal(Math.max(...a),.5);}
  for(let k=0;k<s.positions.length;k+=9){const p=[0,3,6].map(i=>s.positions.slice(k+i,k+i+3).join(","));for(let j=0;j<3;j++){const key=[p[j],p[(j+1)%3]].sort().join("|");edges.set(key,(edges.get(key)??0)+1);}}
  assert.ok([...edges.values()].every(n=>n===2));
 }
 assert.equal(shapes.size,ROCK_VARIANTS);
});
test("all ore types have stable randomized forms and mineral deposits on actual faces",()=>{
 const heights=[],variants=new Set();
 for(const [id,d] of Object.entries(defs))for(let x=0;x<100;x++){
  const a=rockAppearance("mine",x,15,id,d.color);assert.deepEqual(a,rockAppearance("mine",x,15,id,d.color));heights.push(a.h);variants.add(a.variant);
  assert.ok(id==="stone"?a.deposits.length===0:a.deposits.length>=4);
  const s=rockShape(a.variant);assert.ok(a.deposits.every(d=>s.faces.some(p=>JSON.stringify(p)===JSON.stringify(d.point))));
  const calls=[];drawNaturalRock((...args)=>calls.push(args),"mine",x+.5,1,15.5,id,d.color);
  assert.ok(calls.every(q=>q.slice(1).every(Number.isFinite)));assert.ok(Math.abs(calls[0][3]-calls[0][6]/2-(1-.035))<1e-9);
 }
 assert.equal(variants.size,ROCK_VARIANTS);assert.ok(Math.min(...heights)<.42&&Math.max(...heights)>1.1);
});
