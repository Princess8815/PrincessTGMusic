import test from "node:test";
import assert from "node:assert/strict";
import {criticalHealthLevel,criticalGlow,CriticalHeartbeat} from "../rpg/script/critical-health.js";
test("vignette waits until below a quarter, gets brighter, and never flashes if motion is reduced",()=>{
 const high=criticalHealthLevel({health:24,maxHealth:100}),low=criticalHealthLevel({health:1,maxHealth:100});
 for(const health of [0,25,26,100])assert.equal(criticalHealthLevel({health,maxHealth:100}),0);
 assert.ok(low>high&&high>0);
 assert.ok(criticalGlow(low,3,3)>criticalGlow(high,3,3));
 assert.ok(criticalGlow(low,3,3)>criticalGlow(low,3.38,3));
 assert.equal(criticalGlow(low,3,3,true),criticalGlow(low,3.55,3,true));
});
test("heartbeat uses the effects bus, rises with severity, and stops on healing or a fatal hit",()=>{
 const levels=[],played=[],stopped=[],effectsBus={};
 const context={state:"running",sampleRate:8000,currentTime:1,
  createBuffer:(_channels,n)=>({getChannelData:()=>new Float32Array(n)}),
  createGain:()=>({gain:{setTargetAtTime:g=>levels.push(g)},connect:bus=>assert.equal(bus,effectsBus),disconnect(){}}),
  createBufferSource:()=>({connect(){},start(...a){played.push(a)},stop(){stopped.push(1)},disconnect(){}})};
 const stats={health:24,maxHealth:100},effect=new CriticalHeartbeat({context,effectsBus});
 effect.update(stats,1);assert.equal(stats.criticalBeatEpoch,1);
 stats.health=3;effect.update(stats,1.5);assert.ok(levels[1]>levels[0]);assert.equal(played.length,1);
 stats.health=25;effect.update(stats,2);assert.equal(stopped.length,1);assert.equal(stats.criticalBeatEpoch,undefined);
 stats.health=1;effect.update(stats,3);stats.health=0;effect.update(stats,4);assert.equal(stopped.length,2);
});
