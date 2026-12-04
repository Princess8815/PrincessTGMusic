import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {ESCAPE_LADDERS,ladderNear,ladderDestination,drawEscapeLadder} from "../rpg/script/escape-ladders.js";
const map=JSON.parse(readFileSync(new URL("../rpg/json/maps/willowfin.json",import.meta.url),"utf8"));
const tile=(x,z)=>map.tiles[z-22]?.[x-24]??"G";
const w={id:"outside",tileSize:48,visualTile:tile};
const p={x:41.5*48,y:38.5*48},height=(x,z)=>8-Math.max(0,x-39)*1.3,yes=()=>true,grade=()=>.2;
const l=ESCAPE_LADDERS[0];
test("reported Willowfin tile reaches fixed escape ladder and lands on authored road",()=>{
 assert.equal(ladderNear(w,p),l);
 const q=ladderDestination(w,p,l,yes,yes,height,grade);
 assert.deepEqual(q,{x:38.5*48,y:40.5*48});assert.equal(tile(38,40),"P");
 assert.equal(ladderNear(w,q),null);
});
test("ladder cannot cross water or restricted terrain, be used remotely or land on an obstacle",()=>{
 assert.equal(ladderNear(w,{x:42.5*48,y:38.5*48,mount:true}),null);
 assert.equal(ladderNear(w,{x:10*48,y:10*48}),null);
 assert.equal(ladderDestination(w,p,l,()=>false,yes,height,grade),null);
 assert.equal(ladderDestination(w,p,l,yes,(x,y)=>x>40*48,height,grade),null);
 assert.equal(ladderDestination({...w,visualTile:(x,z)=>x===40?"W":tile(x,z)},p,l,yes,yes,height,grade),null);
 assert.equal(ladderDestination(w,p,l,yes,yes,height,()=>1),null);
});
test("ladder rails are separated and use finite terrain-following geometry",()=>{
 const rows=[];drawEscapeLadder((...a)=>rows.push(a),l,height);
 assert.ok(rows.length>30);assert.ok(rows.every(r=>r.slice(2).every(Number.isFinite)));
 assert.ok(Math.hypot(rows[0][2]-rows[1][2],rows[0][4]-rows[1][4])>.6);
});
