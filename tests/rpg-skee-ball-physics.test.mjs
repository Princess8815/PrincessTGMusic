import test from "node:test";
import assert from "node:assert/strict";
import {adjustCabinetShot,initBallCabinet,launchCabinetBall,tickCabinetBall} from "../rpg/script/arcade-ball-cabinets.js";

function roll({position=0,angle=0,power=.55,frames=[1/60],random=Math.random}={}){
 const state={score:0,shots:0},aim={};
 initBallCabinet(state,"skee",aim,720,480);
 for(const input of [position/.55,angle/24,(power-.08)/.46-1]){
  adjustCabinetShot(state,"skee",input,0,true);
  launchCabinetBall(state,"skee",random);
  state.cool=0; // The real arcade decrements this between confirmation presses.
 }
 for(let frame=0;frame<3600&&state.flight;frame++)tickCabinetBall(state,"skee",frames[frame%frames.length]);
 assert.equal(state.flight,null);
 assert.equal(state.shots,1);
 return state.score;
}
test("skee-ball power and aim can reach every tier, including a corner jackpot",()=>{
 assert.deepEqual([.08,.55,.66,.72,.78,.84].map(power=>roll({power})),[0,10,20,30,40,50]);
 assert.equal(roll({angle:-5,power:.92}),100);
 assert.equal(roll({angle:5,power:.92}),100);
});
test("identical skee-ball releases score the same on fast, slow, or uneven frames",()=>{
 const cadence=[[1/30],[1/60],[1/144],[.007,.019,.039,.012],[.03,.04,.013]];
 for(const frames of cadence){
  for(const random of [()=>0,()=>.5,()=>.999]){
   assert.equal(roll({angle:-5,power:.92,frames,random}),100);
   assert.equal(roll({power:.84,frames,random}),50);
  }
 }
});
test("power adjustment for a held input depends on elapsed time rather than frame count",()=>{
 for(const frameTime of [1/30,1/60,1/120]){
  const s={};initBallCabinet(s,"skee",{},720,480);s.shotStage=2;
  for(let i=0;i<Math.round(.4/frameTime);i++)adjustCabinetShot(s,"skee",1,frameTime);
  assert.ok(Math.abs(s.shotPower-.81)<1e-10);
 }
});
