import test from "node:test";
import assert from "node:assert/strict";
import {drawMinimapDestination} from "../rpg/script/maps.js";
import {rotateMapVector} from "../rpg/script/combat-grounds.js";
function canvas(){
 const arcs=[],moves=[],strokes=[];
 const c={save(){},restore(){},beginPath(){},closePath(){},translate(){},rotate(){},fill(){},lineTo(){},moveTo(x,y){moves.push([x,y]);},arc(x,y,r){arcs.push([x,y,r]);},stroke(){strokes.push(this.strokeStyle);}};
 return {c,arcs,moves,strokes};
}
test("visible home and quest destinations draw separate colored rings at their screen coordinates",()=>{
 const {c,arcs,moves,strokes}=canvas();
 drawMinimapDestination(c,{dx:2,dy:3},72,6,"home");
 drawMinimapDestination(c,{dx:2,dy:3},72,6,"quest");
 assert.deepEqual(arcs,[[84,90,9],[84,90,6]]);
 assert.deepEqual(moves,[]);assert.ok(strokes.includes("#ffdf72")&&strokes.includes("#55baff"));
});
test("targets in a rotated corner stay circular, off-screen targets become arrows",()=>{
 const {c,arcs,moves}=canvas();
 drawMinimapDestination(c,{dx:11,dy:11},72,6,"quest");
 assert.equal(arcs.length,1,"square map includes its corners");assert.equal(moves.length,0);
 drawMinimapDestination(c,rotateMapVector({dx:11,dy:11},Math.PI/4),72,6,"quest");
 drawMinimapDestination(c,{dx:-13,dy:0},72,6,"home");
 assert.equal(arcs.length,1);assert.deepEqual(moves,[[8,0],[10,0]]);
});
test("no target draws nothing and a target under the player is still a circle",()=>{
 const {c,arcs,moves}=canvas();
 drawMinimapDestination(c,null,72,6,"home");
 drawMinimapDestination(c,{dx:0,dy:0},72,6,"quest");
 assert.deepEqual(arcs,[[72,72,6]]);assert.deepEqual(moves,[]);
});
