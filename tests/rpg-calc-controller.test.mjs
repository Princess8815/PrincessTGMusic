import test from "node:test";
import assert from "node:assert/strict";
import {GamepadControls,calcControllerScope,clampControlNumber} from "../rpg/script/gamepad-controls.js";

test("calculator opts into ordered navigation; the rest of the wiki stays spatial",()=>{
 const fake=(id,hasCalc=false,picker=false)=>({id,matches:()=>picker,querySelector:()=>hasCalc?{}:null});
 assert.equal(calcControllerScope(fake("rpg-wiki-dialog",true)),true);
 assert.equal(calcControllerScope(fake("rpg-wiki-dialog")),false);
 assert.equal(calcControllerScope(fake("rpg-admin",true)),false);
 assert.equal(calcControllerScope(fake("",false,true)),true);
});

test("down and up visit every visible calculator field even when fields share a row",()=>{
 const control=(id,tagName="BUTTON",type="")=>({id,tagName,type,closest:()=>null});
 const list=[control("gear"),control("weapon","SELECT"),control("rating","INPUT","number"),control("slider","INPUT","range"),control("ratio","INPUT","number"),control("notes","SUMMARY")];
 const root={id:"rpg-wiki-dialog",matches:()=>false,querySelector:()=>({})};
 const pad=Object.assign(Object.create(GamepadControls.prototype),{focus:list[0],candidates:()=>list,setFocus(e){this.focus=e;}});
 for(const next of list.slice(1)){pad.navigate(root,0,1);assert.equal(pad.focus,next);}
 pad.navigate(root,0,1);assert.equal(pad.focus,list.at(-1));
 for(const next of list.slice(0,-1).reverse()){pad.navigate(root,0,-1);assert.equal(pad.focus,next);}
});

test("number picker preserves negative values and respects the current input bounds",()=>{
 assert.equal(clampControlNumber(-15,-100,100),-15);
 assert.equal(clampControlNumber(-1,0,100),0);
 assert.equal(clampControlNumber(190,0,100),100);
 assert.equal(clampControlNumber(NaN,1,100),1);
});
