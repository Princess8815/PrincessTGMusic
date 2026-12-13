import test from "node:test";
import assert from "node:assert/strict";
import {quickWheelPress,wheelChoice,WHEEL_HOLD_MS} from "../rpg/script/quick-wheel-input.js";

test("a tap of D-pad up changes hotbar once and never opens the wheel",()=>{
 let press=quickWheelPress(null,100,true,true);
 assert.deepEqual(press,{since:100,action:null});
 press=quickWheelPress(press.since,120,true,false);
 assert.equal(press.action,null);
 press=quickWheelPress(press.since,200,false,false);
 assert.deepEqual(press,{since:null,action:"hotbar"});
 assert.equal(quickWheelPress(press.since,300,false,false).action,null);
});

test("holding D-pad up opens the wheel once and never changes hotbar on release",()=>{
 const then=100;
 let press=quickWheelPress(null,then,true,true);
 press=quickWheelPress(press.since,then+WHEEL_HOLD_MS,true,false);
 assert.deepEqual(press,{since:null,action:"wheel"});
 assert.equal(quickWheelPress(press.since,900,true,false).action,null);
 assert.equal(quickWheelPress(press.since,950,false,false).action,null);
});

test("changing contexts disarms the existing button hold",()=>{
 assert.equal(quickWheelPress(null,600,true,false).action,null);
 assert.equal(quickWheelPress(null,700,false,false).action,null);
 assert.equal(quickWheelPress(100,100+WHEEL_HOLD_MS,false,false).action,"wheel");
});

test("radial selections resolve to visible actions without relying on spatial focus",()=>{
 assert.equal(wheelChoice(0,-1,false),"wiki");
 assert.equal(wheelChoice(1,.2,false),"calculator");
 assert.equal(wheelChoice(-1,.3,true),"chat");
 assert.equal(wheelChoice(0,1,false),"close");
 assert.equal(wheelChoice(0,1,true),"admin");
 assert.equal(wheelChoice(.1,.1,true),null);
});
