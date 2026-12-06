import assert from "node:assert/strict";
import {PINSETTER_DURATION,pinsetterPose,ballVerticalCorrection,clearsRackAfterRoll,preserveStandingPins} from "../script/bowling-pinsetter.mjs";
assert.equal(PINSETTER_DURATION,8);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);
near(pinsetterPose(0).gateY,.92);
near(pinsetterPose(1.65).table,.31);
near(pinsetterPose(2.75).table,.94);
near(pinsetterPose(2.75).z,17.85);
near(pinsetterPose(4.65).z,20.52);
near(pinsetterPose(6.2).z,17.85);
near(pinsetterPose(7.05).table,.31);
near(pinsetterPose(8).table,.94);
assert.equal(pinsetterPose(8).grip,false);
const fix=(p,v)=>ballVerticalCorrection(p,v,.108,1.054,20.2);
near(fix({x:0,y:.8,z:18.5},{y:4}).y,.122);
assert.equal(fix({x:0,y:.8,z:18.5},{y:4}).vy,0);
assert.equal(fix({x:.7,y:.02,z:12},{y:-2}),null);
assert.equal(fix({x:0,y:.1,z:21},{y:-2}),null);
assert.equal(fix({x:0,y:.109,z:4},{y:0}),null);
assert.deepEqual(fix({x:0,y:.11,z:4},{y:5}),{y:.11,vy:.18});
console.log("Pinsetter sequence and ball rebound checks passed");

// First ball retains the rack; final balls clear it, even when the masks match.
for(const [frame,rolls,expected] of [
 [0,[0],false],[0,[7],false],[0,[10],true],[0,[0,0],true],
 [0,[7,2],true],[0,[7,3],true],[8,[10],true],
 [9,[8],false],[9,[10],true],[9,[8,1],true],[9,[8,2],true],
 [9,[10,0],false],[9,[10,7],false],[9,[10,10],true],
 [9,[10,7,2],true],[9,[8,2,5],true]
])assert.equal(clearsRackAfterRoll(frame,rolls),expected,JSON.stringify({frame,rolls}));
assert.equal(preserveStandingPins(true,1023,1023),false); // double gutter
assert.equal(preserveStandingPins(false,1023,1023),true); // first gutter
assert.equal(preserveStandingPins(false,7,7),true);
assert.equal(preserveStandingPins(false,7,1023),false);
near(pinsetterPose(1.65,false).table,.31); // sensing pass still descends
assert.equal(pinsetterPose(1.65,false).grip,false);
assert.equal(pinsetterPose(2.75,false).grip,false);
assert.equal(pinsetterPose(5.05,false).grip,true); // new rack loaded overhead
assert.equal(pinsetterPose(1.65,true).grip,true);
console.log("Final-ball clearance and tenth-frame cases passed");
