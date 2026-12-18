import test from "node:test";
import assert from "node:assert/strict";
import {outdoorRelief,shouldRefreshSunShadow,updateRenderRelief} from "../rpg/script/render-budget.js";
test("8 FPS engages relief, steady recovery releases it, and fixed quality stays fixed",()=>{
 const state={fps:8};updateRenderRelief(state);
 assert(outdoorRelief("auto",state));assert.equal(outdoorRelief("high",state),null);assert.equal(outdoorRelief("balanced",state),null);
 state.fps=53;for(let i=0;i<2;i++)updateRenderRelief(state);assert(outdoorRelief("auto",state));
 updateRenderRelief(state);assert.equal(outdoorRelief("auto",state),null);assert(outdoorRelief("low",state));
 state.fps=19;updateRenderRelief(state);assert(!state.relief);updateRenderRelief(state);assert(state.relief);
});
test("standing still refreshes shadows less often; movement and rebuilt geometry still refresh",()=>{
 const state={};let shadows=0,old=0,last=-Infinity;
 for(let i=0;i<600;i++){const t=i/60;if(shouldRefreshSunShadow(state,t,0,0,0,.8,false))shadows++;if(t-last>.15){old++;last=t;}}
 assert.equal(shadows,14);assert(shadows<old/4);
 assert(shouldRefreshSunShadow(state,10.2,1,0,0,.8,false));
 assert(shouldRefreshSunShadow(state,10.21,1,0,0,.8,true));
});
