import test from "node:test";
import assert from "node:assert/strict";
import {GamepadControls,calcControllerScope,calculatorDirection,clampControlNumber} from "../rpg/script/gamepad-controls.js";

test("calculator opts into directional navigation; the rest of the wiki stays spatial",()=>{
 const fake=(id,hasCalc=false,picker=false)=>({id,matches:()=>picker,querySelector:()=>hasCalc?{}:null});
 assert.equal(calcControllerScope(fake("rpg-wiki-dialog",true)),true);
 assert.equal(calcControllerScope(fake("rpg-wiki-dialog")),false);
 assert.equal(calcControllerScope(fake("rpg-admin",true)),false);
 assert.equal(calcControllerScope(fake("",false,true)),true);
});

const rect=(left,top,width=100,height=26)=>({left,top,right:left+width,bottom:top+height});

test("down takes the next row in the same column; right stays on the row",()=>{
 const boxes=[rect(10,10),rect(140,10),rect(10,70),rect(140,70)];
 assert.equal(calculatorDirection(boxes,0,0,1),2);
 assert.equal(calculatorDirection(boxes,1,0,1),3);
 assert.equal(calculatorDirection(boxes,3,0,-1),1);
 assert.equal(calculatorDirection(boxes,0,1,0),1);
 assert.equal(calculatorDirection(boxes,3,-1,0),2);
 assert.equal(calculatorDirection(boxes,1,1,0),-1);
 assert.equal(calculatorDirection(boxes,3,0,1),-1);
});

test("a wide selector preserves the intended column through staggered rows",()=>{
 const boxes=[rect(10,10),rect(140,10),rect(10,60,230),rect(10,110),rect(140,116)];
 assert.equal(calculatorDirection(boxes,1,0,1),2);
 assert.equal(calculatorDirection(boxes,2,0,1,190),4);
 assert.equal(calculatorDirection(boxes,4,0,-1),2);
 assert.equal(calculatorDirection(boxes,2,0,-1,190),1);
 assert.equal(calculatorDirection(boxes,3,0,1),-1,"slight stagger does not turn a row into a vertical move");
});

test("sideways on a calculator number moves focus instead of changing the number",()=>{
 const control=(id,b)=>({id,tagName:"INPUT",type:"number",value:"12",closest:()=>null,getBoundingClientRect:()=>b,
  dispatchEvent(){throw Error("navigation changed a value");}});
 const list=[control("attack",rect(0,0)),control("strength",rect(120,0)),control("defense",rect(0,50))];
 const root={id:"rpg-wiki-dialog",matches:()=>false,querySelector:()=>({})};
 const pad=Object.assign(Object.create(GamepadControls.prototype),{focus:list[0],candidates:()=>list,setFocus(e){this.focus=e;}});
 pad.navigate(root,1,0);assert.equal(pad.focus,list[1]);
 pad.navigate(root,-1,0);assert.equal(pad.focus,list[0]);assert.equal(list[0].value,"12");
 pad.navigate(root,0,1);assert.equal(pad.focus,list[2]);
});

test("number picker preserves negative values and respects the current input bounds",()=>{
 assert.equal(clampControlNumber(-15,-100,100),-15);
 assert.equal(clampControlNumber(-1,0,100),0);
 assert.equal(clampControlNumber(190,0,100),100);
 assert.equal(clampControlNumber(NaN,1,100),1);
});
