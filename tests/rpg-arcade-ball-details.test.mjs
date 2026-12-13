import test from "node:test";
import assert from "node:assert/strict";
import {paintCabinetDisplay,paintCabinetSurface} from "../rpg/script/arcade-ball-details.js";

function canvas(width=512,height=128){
 const calls=[],ctx={canvas:{width,height},calls};
 for(const method of ["fillRect","strokeRect","fillText"])ctx[method]=function(...args){
  calls.push({method,args,color:method==="strokeRect"?this.strokeStyle:this.fillStyle});
 };
 return ctx;
}
function render(kind,state,seconds=0,finished=false){
 const ctx=canvas();paintCabinetDisplay(ctx,kind,state,seconds,finished);return ctx.calls;
}
const textIn=calls=>calls.filter(c=>c.method==="fillText").map(c=>c.args[0]);

test("skee-ball and basketball display use stable, separate, live score fields",()=>{
 const initial=render("skee",null);
 assert.deepEqual(textIn(initial),["STARLIGHT SKEE BALL","SCORE","BALL","LAST SHOT","INSERT COIN TO PLAY"]);
 const skee={score:150,shots:4,lastShot:50},playing=render("skee",skee);
 assert.deepEqual(textIn(playing).slice(-1),["9-BALL ALLEY"]);
 assert.notDeepEqual(playing,render("skee",{...skee,score:160}));
 assert.notDeepEqual(playing,render("skee",{...skee,shots:5}));
 assert.notDeepEqual(playing,render("skee",{...skee,lastShot:10}));
 assert.deepEqual(skee,{score:150,shots:4,lastShot:50});
 const hoops={score:20,shots:5,lastShot:20},clock=render("hoops",hoops,42);
 assert.deepEqual(textIn(clock),["STARLIGHT BASKETBALL","SCORE","SECONDS","LAST SHOT","60-SECOND ROUND"]);
 assert.notDeepEqual(clock,render("hoops",hoops,41));
 assert.ok(render("hoops",hoops,9).some(c=>c.color==="#ff4e4e"));
 assert.deepEqual(textIn(render("hoops",hoops,0,true)).slice(-1),["FINAL SCORE"]);
});

test("carpet and leather produce deterministic, distinct textures",()=>{
 const a=canvas(256,512),a2=canvas(256,512),b=canvas(256,128);
 paintCabinetSurface(a,"carpet");paintCabinetSurface(a2,"carpet");paintCabinetSurface(b,"leather");
 assert.deepEqual(a.calls,a2.calls);
 assert.notEqual(a.calls[0].color,b.calls[0].color);
 assert.ok(a.calls.length>4000&&b.calls.length>1000);
});
