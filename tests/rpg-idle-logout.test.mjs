import test from "node:test";
import assert from "node:assert/strict";
import {IdleDeadline,RPG_IDLE_MS} from "../rpg/script/idle-logout.js";
test("sleep counts against a 10 minute deadline and the first input after it cannot extend it",()=>{
 let now=1_000;const clock=new IdleDeadline(()=>now);clock.start();
 now+=RPG_IDLE_MS-1;assert.equal(clock.check(),false);
 now+=1;assert.equal(clock.activity(),false);assert.equal(clock.check(),true);
 now+=1;assert.equal(clock.activity(),false);
 clock.stop();assert.equal(clock.check(),false);clock.start();assert.equal(clock.activity(),true);
});
test("genuine activity before expiry extends the deadline",()=>{
 let now=10;const clock=new IdleDeadline(()=>now);clock.start();
 now+=RPG_IDLE_MS-1;assert.equal(clock.activity(),true);
 now+=RPG_IDLE_MS-1;assert.equal(clock.check(),false);
 now++;assert.equal(clock.check(),true);
});
