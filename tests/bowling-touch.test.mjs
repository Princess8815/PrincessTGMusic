import assert from "node:assert/strict";
import {touchShot,touchDefault} from "../script/bowling-touch.mjs";
assert.equal(touchDefault({coarse:true,anyFine:true,touchPoints:5}),true);
assert.equal(touchDefault({anyFine:true,touchPoints:10}),false);
assert.equal(touchDefault({touchPoints:5}),true);
assert.equal(touchShot({dx:0,dy:3,width:350,height:260,ms:100}),null);
assert.equal(touchShot({dx:100,dy:15,width:350,height:260,ms:100}),null);
assert.equal(touchShot({dx:0,dy:-100,width:350,height:260,ms:100}),null);
const straight=touchShot({dx:2,dy:100,width:350,height:260,ms:100});assert.equal(Math.abs(straight.dx),0);
const right=touchShot({dx:30,dy:100,width:350,height:260,ms:100});assert.ok(right.dx>0);
const left=touchShot({dx:-30,dy:100,width:350,height:260,ms:100});assert.equal(left.dx,-right.dx);
assert.deepEqual(touchShot({dx:60,dy:200,width:700,height:520,ms:100}),right);
assert.equal(touchShot({dx:1,dy:100,width:0,height:260,ms:100}),null);
// Expanded portrait canvas keeps the same physical swipe strength and steering.
assert.deepEqual(touchShot({dx:30,dy:100,width:350,height:620,ms:100}),touchShot({dx:30,dy:100,width:350,height:262.5,ms:100}));
assert.equal(touchShot({dx:100,dy:15,width:350,height:620,ms:100}),null);
console.log("Touch bowling tests passed");
