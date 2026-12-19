import test from "node:test";
import assert from "node:assert/strict";
import {SLIDE_START,SLIDE_GOAL,SLIDE_WALLS,SLIDE_DIRS,SLIDE_SIZE,slideTrialBlock,blockTrialSolved,trialColorMatches,TRIAL_COLOR_TARGET,TRIAL_LEVER_GATES,toggleTrialLever,trialGateOpen,trialLeverTile,allTrialLeversOn,resetTrialLevers} from "../rpg/script/essence-trial-puzzles.js";
test("sliding stones stop at walls and each other; the three sockets can be solved by pushing from a walkable tile",()=>{
 assert.deepEqual(slideTrialBlock(SLIDE_START,0,0),[1,17,40]);
 assert.equal(slideTrialBlock([1,0,40],0,3)[0],1);
 const q=[[SLIDE_START,0]],seen=new Set([String(SLIDE_START)]);let found=null;
 for(const [state,steps] of q){
  if(blockTrialSolved(state)){found=steps;break;}
  for(let i=0;i<3;i++)for(let d=0;d<4;d++){
   const [dx,dz]=SLIDE_DIRS[d],x=state[i]%SLIDE_SIZE-dx,z=Math.floor(state[i]/SLIDE_SIZE)-dz;
   const stand=z*SLIDE_SIZE+x;
   if(x>=0&&x<SLIDE_SIZE&&z>=0&&z<SLIDE_SIZE&&(state.includes(stand)||SLIDE_WALLS.includes(stand)))continue;
   const next=slideTrialBlock(state,i,d),key=String(next);
   if(!seen.has(key)){seen.add(key);q.push([next,steps+1]);}
  }
 }
 assert.equal(found,10);
 assert.equal(blockTrialSolved([SLIDE_GOAL[1],SLIDE_GOAL[0],SLIDE_GOAL[2]]),false);
});
test("valve cadence can reach the wall color without an exact match",()=>{
 assert.equal(trialColorMatches([145,205,70]),true);
 assert.equal(trialColorMatches([130,210,80]),true);
 assert.equal(trialColorMatches([145,255,70]),false);
 assert.equal(trialColorMatches(TRIAL_COLOR_TARGET),true);
 assert.equal(trialColorMatches([0,0,0]),false);
});
test("the lever routes require switching the first gate off and provide a return route",()=>{
 const s={},go=id=>toggleTrialLever(s,id),open=id=>trialGateOpen(s,id);
 for(const [id,xy] of Object.entries(TRIAL_LEVER_GATES)){assert.equal(open(id),false);assert.equal(trialLeverTile(s,...xy,"."),"#");}
 go("a");assert.equal(open("ab"),true);go("b");assert.equal(open("bc"),false);
 go("a");assert.equal(open("ab"),false);assert.equal(open("bc"),true);
 go("c");assert.equal(open("cd"),true);go("d");assert.equal(open("da"),true);
 assert.equal(allTrialLeversOn(s),false);go("a");assert.equal(allTrialLeversOn(s),true);
 resetTrialLevers(s);assert.equal(open("da"),false);
});
