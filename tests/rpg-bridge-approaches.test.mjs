import test from "node:test";
import assert from "node:assert/strict";
import {bridgeSurface,headwaterBridgeApproach,bridgeTileModel} from "../rpg/script/bridge-3d.js";
for(const axis of [0,1])test("bridge ramps join unpainted banks on axis "+axis,()=>{
 const coords=(x,z)=>axis?[z,x]:[x,z],point=(u,v)=>axis?[v,u]:[u,v];
 const ground=(x,z)=>{const [u,v]=coords(x,z);return u>=4&&u<=7?-.9:Math.max(-.9,Math.min(.9,(u<4?4-u:u-7)*.45-.9))+(v-5)*.08;};
 const raw=()=>.5,native=(x,z)=>{const [u,v]=coords(x,z);return v>=5&&v<7?(u>=4&&u<7?"B":"P"):u>=4&&u<7?"W":"G";};
 const w={id:"outside",bridgeNativeTile:native,streamGroundTile:(x,z)=>native(x,z)==="P"?"G":native(x,z),waterModel:{sample:(x,z)=>{const [u]=coords(x,z);return {edge:u>=3.8&&u<=7.2?.1:-.2,height:-.5};}}};
 const h=(u,v)=>bridgeSurface(w,...point(u,v),ground,raw);
 for(const v of [5.1,5.5,5.9,6.5]){
  assert.ok(Math.abs(h(4-.00001,v)-h(4,v))<.0001);
  assert.ok(Math.abs(h(7-.00001,v)-h(7,v))<.0001);
  assert.equal(h(-4,v),ground(...point(-4,v)));
  for(let u=-2;u<=13;u+=.05)assert.ok(Number.isFinite(h(u,v)));
 }
 const models=[];for(let u=4;u<7;u++)for(let v=5;v<7;v++)bridgeTileModel((...a)=>models.push(a),w,...point(u,v),raw,ground);
 assert.ok(models.length>100&&models.every(a=>a.slice(2).every(Number.isFinite)));
 assert.notEqual(headwaterBridgeApproach(w,...point(3.9,5.5),ground,raw),null);
 assert.equal(headwaterBridgeApproach(w,...point(4.5,4.5),ground,raw),null);
});
