import test from "node:test";
import assert from "node:assert/strict";
import {drawMinimapDestination,atlasWaypoint} from "../rpg/script/maps.js";
import {rotateMapVector} from "../rpg/script/combat-grounds.js";
import {toAtlasAxis,HOME_X,HOME_Y} from "../rpg/script/expedition.js";
import {CHUNK} from "../rpg/script/world-atlas.js";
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

test("red waypoints use the same atlas conversion at any world-map zoom",()=>{
 for(const [x,y] of [[16.5,26.5],[0.5,0.5],[-23.5,35.5],[1388.5,1254.5]]){
  const point=atlasWaypoint(toAtlasAxis(x,HOME_X)/CHUNK,toAtlasAxis(y,HOME_Y)/CHUNK);
  assert.deepEqual(point,{x,y});
 }
});
test("red minimap waypoint is a circle in view and a bearing outside it",()=>{
 const {c,arcs,moves,strokes}=canvas();
 drawMinimapDestination(c,{dx:5,dy:1},72,6,"waypoint");
 assert.deepEqual(arcs,[[102,78,12]]);
 assert.ok(strokes.includes("#ff626b"));assert.deepEqual(moves,[]);
 drawMinimapDestination(c,{dx:30,dy:12},72,6,"waypoint");
 assert.deepEqual(moves,[[8,0]]);
});
