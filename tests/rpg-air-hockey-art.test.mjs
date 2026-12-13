import test from "node:test";
import assert from "node:assert/strict";
import {HOCKEY_WIDTH,HOCKEY_HEIGHT,HOCKEY_GOAL,HOCKEY_RAIL} from "../rpg/script/air-hockey.js";
import {HOCKEY_INK,paintHockeyPlayfield} from "../rpg/script/air-hockey-art.js";
import {arcadeStationLayout} from "../rpg/script/arcade-station-layout.js";

test("portrait playfield marks the face-off center and the actual playable goal mouths",()=>{
 const events=[];
 const canvas={getContext:()=>new Proxy({createLinearGradient:()=>({addColorStop(){}})},{
  get:(o,k)=>o[k]??((...a)=>events.push([k,...a])),
  set:(o,k,v)=>(o[k]=v,true)
 })};
 assert.equal(paintHockeyPlayfield(canvas),canvas);
 const {width:w,height:h}=canvas,goal=HOCKEY_GOAL,rail=HOCKEY_RAIL;
 assert.equal(w,HOCKEY_WIDTH);assert.equal(h,HOCKEY_HEIGHT);
 assert.ok(events.some(e=>e[0]==="lineTo"&&e[1]===w-rail&&e[2]===h/2));
 assert.ok(events.some(e=>e[0]==="arc"&&e[1]===w/2&&e[2]===h/2&&e[3]===56&&e[5]===Math.PI*2));
 assert.ok(events.some(e=>e[0]==="arc"&&e[2]===rail&&e[3]===goal/2+9&&e[4]===0&&e[5]===Math.PI));
 assert.ok(events.some(e=>e[0]==="arc"&&e[2]===h-rail&&e[3]===goal/2+9&&e[4]===Math.PI&&e[5]===Math.PI*2));
 for(const y of [0,h-rail])assert.ok(events.some(e=>e[0]==="fillRect"&&e[1]===(w-goal)/2&&e[2]===y&&e[3]===goal&&e[4]===rail));
 assert.notEqual(HOCKEY_INK.player,HOCKEY_INK.opponent);
 assert.ok(events.filter(e=>e[0]==="arc"&&e[3]===.68).length>1500);
 const {screenW,screenH}=arcadeStationLayout("hockey");assert.ok(Math.abs(screenW/screenH-w/h)<1e-12);
});
