import test from "node:test";
import assert from "node:assert/strict";
import {openingSkipHold} from "../rpg/script/opening-skip-hold.js";
import {GamepadControls,BUTTON} from "../rpg/script/gamepad-controls.js";

test("only a continuous second skips; repeat, release and crossed input sources never add time",()=>{
 let skipped=0;
 const hold=openingSkipHold(()=>skipped++);
 hold.set("key",true,0);hold.set("key",true,300);
 assert.equal(hold.update(999),.999);
 hold.set("key",false,999);
 assert.equal(hold.update(1001),0);
 hold.set("pad",true,1200);hold.set("pointer",true,1699);
 hold.set("pad",false,1800);assert.equal(hold.update(2199),.5);
 hold.clear();
 assert.equal(hold.update(2699),0);
 hold.set("pad",true,3200);
 assert.equal(hold.update(4200),1);
 assert.equal(hold.update(9000),1);
 assert.equal(skipped,1);
});

test("the intro takes only A hold state and bypasses normal dialog Back, Menu and Confirm",()=>{
 const backup=globalThis.document;
 globalThis.document={querySelectorAll:()=>[{id:"willow-tutorial",open:true}]};
 const presses=[];
 const controller={game:{active:true,tutorial:{demo:"intro",openingPadInput:(...a)=>presses.push(a),advance:()=>assert.fail("Skipped by another button")}},
  status:{},help:{},labels:()=>({}),clearFocus(){},keys:{clear(){}}};
 try{
  const down=Array(16).fill(false);down[BUTTON.b]=down[BUTTON.start]=down[BUTTON.rt]=true;
  GamepadControls.prototype.update.call(controller,10,.016,i=>down[i],down,0,0,0,0);
  down[BUTTON.a]=true;
  GamepadControls.prototype.update.call(controller,20,.016,i=>down[i],down,0,0,0,0);
  assert.deepEqual(presses,[[false,10],[true,20]]);
  assert.equal(controller.help.hidden,true);
 }finally{globalThis.document=backup;}
});
