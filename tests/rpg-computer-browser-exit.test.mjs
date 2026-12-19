import test from "node:test";
import assert from "node:assert/strict";
import {BUTTON,GamepadControls} from "../rpg/script/gamepad-controls.js";
const selector="#rpg-computer-dialog[open][data-pc-internet-active]";
function check(t,{web,focused=true,iframe=false,hidden=false,held=false}) {
 const oldDoc=globalThis.document,oldRaf=globalThis.requestAnimationFrame;
 t.after(()=>{globalThis.document=oldDoc;globalThis.requestAnimationFrame=oldRaf;});
 let exits=0,navigation=0;
 const focus=iframe?{tagName:"IFRAME"}:null;
 const internet={contains:e=>e===focus,close:()=>{exits++;}};
 globalThis.document={querySelector:q=>q===selector&&web?internet:null,activeElement:focus,hidden,hasFocus:()=>focused};
 globalThis.requestAnimationFrame=()=>0;
 const buttons=Array.from({length:16},(_,i)=>({pressed:i===BUTTON.b,value:0}));
 const pad=Object.assign(Object.create(GamepadControls.prototype),{game:{mobile:{inputKind:"xbox"}},detect:()=>({index:0,buttons,axes:[]}),index:0,previous:held?[false,true]:[],keys:new Set(["x"]),help:{hidden:false},active:true,clearFocus(){},update(){navigation++;},releaseFishing(){},suspend(){}});
 pad.poll(100);
 return {exits,navigation,pressed:pad.previous[BUTTON.b]};
}
test("B shuts down PTGInternet before the address keyboard can handle Back",t=>assert.deepEqual(check(t,{web:true}),{exits:1,navigation:0,pressed:true}));
test("an embedded page does not trap the B shutdown action",t=>assert.equal(check(t,{web:true,focused:false,iframe:true}).exits,1));
test("B does not get intercepted in Axolotl RPG Classic",t=>assert.deepEqual(check(t,{web:false}),{exits:0,navigation:1,pressed:true}));
test("holding B does not repeat shutdown",t=>assert.equal(check(t,{web:true,held:true}).exits,0));
test("an unfocused desktop or hidden game cannot shut down from B",t=>assert.equal(check(t,{web:true,focused:false,hidden:true}).exits,0));
