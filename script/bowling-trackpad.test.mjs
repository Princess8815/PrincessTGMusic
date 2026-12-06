import test from "node:test";
import assert from "node:assert/strict";
import {trackpadDirection,trackpadSample} from "./bowling-trackpad.mjs";
test("small sideways motion never creates accidental hook",()=>{assert.equal(trackpadDirection(10,100),0);assert.equal(trackpadDirection(-10,100),-0);assert.equal(trackpadDirection(50,100,0),0);assert.ok(trackpadDirection(50,100,45)<trackpadDirection(50,100,100));});
test("horizontal positioning and slow pointer motion are not throws",()=>{for(const [dx,dy,dt] of [[60,-3,16],[0,-5,100],[0,60,16]])assert.equal(trackpadSample(null,{dx,dy,now:100,dt,source:"pointer"}).swipe,null);});
test("straight pointer flick with jitter launches straight",()=>{let s=null,shot;for(let i=0;i<3;i++){const r=trackpadSample(s,{dx:i%2?2:-1,dy:-20,now:100+i*16,dt:16,source:"pointer"});s=r.swipe;shot=r.shot;}assert.ok(shot);assert.ok(shot.dx===0);assert.equal(shot.dy,60);});
test("wheel directions work with both natural and traditional scrolling",()=>{for(const sign of [-1,1]){let s=null,shot;for(let i=0;i<3;i++){const r=trackpadSample(s,{dx:1,dy:sign*20,now:100+i*16,dt:16,source:"wheel"});s=r.swipe;shot=r.shot;}assert.ok(shot);assert.equal(shot.dx,0);}});
test("stale motion and reversals do not add to a fresh flick",()=>{const a=trackpadSample(null,{dx:0,dy:-30,now:100,dt:16,source:"pointer"});assert.ok(a.swipe);assert.equal(trackpadSample(a.swipe,{dx:0,dy:20,now:116,dt:16,source:"pointer"}).swipe,null);const b=trackpadSample(a.swipe,{dx:0,dy:-30,now:400,dt:16,source:"pointer"});assert.equal(b.shot,null);assert.equal(b.swipe.up,30);});
