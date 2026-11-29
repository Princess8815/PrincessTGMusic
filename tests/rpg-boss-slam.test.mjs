import test from "node:test";
import assert from "node:assert/strict";
import {SLAM_RADIUS,slamPose,slamHits} from "../rpg/script/boss-slam.js";
const jump={fromX:0,fromY:0,x:100,y:50,start:100,land:1350};
test("slime rises, travels, and lands at the locked target",()=>{const first=slamPose(jump,100),mid=slamPose(jump,725),end=slamPose(jump,1350);assert.equal(first.height,0);assert.ok(mid.height>100);assert.ok(mid.x>0&&mid.x<100);assert.ok(Math.abs(end.height)<1e-8);assert.equal(end.x,100);assert.equal(end.y,50);});
test("shadow grows to the exact damage radius",()=>{assert.equal(slamPose(jump,100).shadowRadius,12);assert.ok(slamPose(jump,725).shadowRadius>12);assert.equal(slamPose(jump,1350).shadowRadius,SLAM_RADIUS);assert.equal(slamHits({x:100+SLAM_RADIUS,y:50},jump),true);assert.equal(slamHits({x:101+SLAM_RADIUS,y:50},jump),false);assert.equal(slamHits({x:100,y:50},jump),true);});
