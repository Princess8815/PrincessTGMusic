import test from "node:test";
import assert from "node:assert/strict";
import {AdaptiveScore} from "../rpg/script/adaptive-score.js";
import {renderScore} from "../rpg/script/score-render.js";
import {LOOP_SECONDS,SAMPLE_RATE,SCORE_MODES,scoreMood,scoreEvents} from "../rpg/script/willowfin-score.js";

test("score picks distinct location, time and combat arrangements",()=>{
 assert.equal(scoreMood(null,undefined,false,false),"title");
 assert.equal(scoreMood({id:"outside"},600),"village");
 assert.equal(scoreMood({id:"outside"},1250),"night");
 assert.equal(scoreMood({id:"room"},1250),"interior");
 assert.equal(scoreMood({dungeon:true},1250),"cave");
 assert.equal(scoreMood({dungeon:true,airSanctuary:true},1250),"loom");
 assert.equal(scoreMood({dungeon:true,essenceTrialHub:true},1250),"cosmic");
 assert.equal(scoreMood({id:"arcane-altar-cosmic"},1250),"cosmic");
 assert.equal(scoreMood({essenceTrial:true},1250,true),"cosmicCombat");
 assert.equal(scoreMood({dungeon:true},1200,true),"combat");
 assert.equal(scoreMood({enemies:[{boss:true,alert:true,hp:1}]},1200,true),"boss");
});

test("battle has layered percussion and a low riff without losing the arena palette",()=>{
 const count=(mode,kind)=>scoreEvents(mode).filter(e=>e.kind===kind).length;
 for(const mode of ["combat","cosmicCombat","boss"]){
  assert.ok(count(mode,"drum")>=72);
  assert.ok(count(mode,"riff")>=112);
  assert.ok(count(mode,"snare")>=32);
 }
 assert.ok(count("cosmic","nebula")>32);
 assert.ok(count("cosmicCombat","glass")>16);
 assert.equal(count("cosmic","riff"),0);
});

test("every arrangement renders a distinct, unclipped, stereo 40-second loop",()=>{
 const rms=[];
 for(const mode of SCORE_MODES){
  const {left,right}=renderScore(mode);
  assert.equal(left.length,LOOP_SECONDS*SAMPLE_RATE);
  assert.equal(right.length,left.length);
  let peak=0,squares=0,stereoDifference=0;
  for(let i=0;i<left.length;i++){
   const l=left[i],r=right[i];
   peak=Math.max(peak,Math.abs(l),Math.abs(r));
   squares+=l*l+r*r;stereoDifference+=Math.abs(l-r);
  }
  assert.ok(peak>.2&&peak<.9,mode+" peak "+peak);
  assert.ok(stereoDifference/left.length>.01,mode+" not stereo");
  assert.ok(Math.abs(left[0]-left.at(-1))<.025,mode+" left seam");
  assert.ok(Math.abs(right[0]-right.at(-1))<.025,mode+" right seam");
  rms.push(Math.sqrt(squares/(2*left.length)).toFixed(4));
 }
 assert.equal(new Set(rms).size,SCORE_MODES.length);
});

test("score shares the music bus and keeps transport offset during crossfade",()=>{
 const sources=[],links=[],worker={postMessage(mode){this.mode=mode;}},bus={};
 const node=()=>({connect(dst){links.push([this,dst]);},disconnect(){}});
 const context={
  state:"suspended",currentTime:0,
  createBuffer(){return {copyToChannel(){}};},
  createBufferSource(){
   const source={...node(),start(...args){this.started=args;},stop(at){this.stopped=at;}};
   sources.push(source);return source;
  },
  createGain(){return {...node(),gain:{setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}}};}
 };
 const score=new AdaptiveScore(context,bus,{createWorker:()=>worker});
 const deliver=()=>worker.onmessage({data:{mode:worker.mode,left:[1],right:[1]}});
 score.update("village");assert.equal(worker.mode,undefined);
 context.state="running";
 score.update("village");assert.equal(worker.mode,"village");deliver();score.update("village");
 assert.equal(sources[0].started[1],0);
 assert.ok(links.some(([,dst])=>dst===bus));
 context.currentTime=7;score.update("combat");assert.equal(worker.mode,"combat");deliver();
 score.update("combat");assert.equal(sources.length,1);
 context.currentTime=7.25;score.update("combat");
 assert.equal(sources.length,2);
 assert.equal(sources[1].started[1],7.25);
 assert.ok(sources[0].stopped>sources[1].started[0]);
});
