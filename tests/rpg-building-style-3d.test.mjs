import test from "node:test";
import assert from "node:assert/strict";
import {buildingKind,buildingStyle,architectureDetails,interiorStyle,roomTile,roomDetails} from "../rpg/script/building-style-3d.js";
import {furnitureModel} from "../rpg/script/furniture-3d.js";
const ids=["forge","blacksmith","shop","bank","ikea","sawmill","player-house","clover-farmhouse","barn","coop","stable","seedmaker","knight-academy","exchange","city"];
const shapes=new Set(["box","ball","cylinder","cone","shade","rock"]);
function valid(rows){assert.ok(rows.length>0);for(const r of rows){assert.ok(shapes.has(r[0]),r[0]);assert.ok(r.slice(2).every(Number.isFinite));assert.ok(r.slice(5,8).every(n=>n>0));}}
test("service buildings, farm buildings and city landmarks use distinct visual palettes",()=>{
 const records=[...ids.map(id=>({id})),...["Merchant Hall","City Archives","Silverfin Inn","Guild Hall"].map(label=>({type:"townhall",label}))];
 assert.equal(new Set(records.map(b=>buildingKind(b))).size,records.length);
 assert.equal(new Set(records.map(b=>JSON.stringify(buildingStyle(b)))).size,records.length);
 for(const b of records){const rows=[];architectureDetails((...a)=>rows.push(a),b,5,0,5,6,3);valid(rows);}
});
test("interior decoration uses themed materials without modifying authored tiles",()=>{
 const tiles=["##########","#........#","#####D####"];
 for(const id of ["forge","blacksmith","shop","bank","ikea","sawmill","clover-farmhouse","clover-barn","clover-coop"]){
  const w={id,width:10,tiles:[...tiles]},kind=interiorStyle(w),rows=[];
  assert.ok(kind);assert.ok(roomTile((...a)=>rows.push(a),kind,"#",1.5,0,.5));
  assert.ok(roomTile((...a)=>rows.push(a),kind,".",1.5,0,1.5));
  roomDetails((...a)=>rows.push(a),kind,w);valid(rows);assert.deepEqual(w.tiles,tiles);
 }
 assert.equal(interiorStyle({id:"outside"}),null);
 assert.equal(interiorStyle({id:"forge",dungeon:true}),null);
});
test("smelter has a recessed furnace, glowing fire colors and flue within its footprint",()=>{
 const rows=[];assert.equal(furnitureModel((...a)=>rows.push(a),"furnace",5,0,3,2,2),"furnace");valid(rows);
 assert.ok(rows.length>40);assert.ok(rows.some(r=>r[0]==="cylinder"&&r[3]>1.7));
 assert.ok(rows.some(r=>r[1]===0xffe69a));assert.ok(rows.some(r=>r[1]===0xff6a21));
 for(const r of rows){assert.ok(Math.abs(r[2]-5)+r[5]/2<=1.02);assert.ok(Math.abs(r[4]-3)+r[7]/2<=1.02);}
});
