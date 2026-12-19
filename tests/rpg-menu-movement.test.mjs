
import assert from "node:assert/strict";
import test from "node:test";
import {installMenuMovementResume,restoreGameplayAfterMenu} from "../rpg/script/desktop-mouse.js";
import {GamepadControls} from "../rpg/script/gamepad-controls.js";

function fixture(){
 const calls=[],frames=[],open=new Set(),menu={tagName:"DIALOG",open:false};
 const doc={hidden:false,hasFocus:()=>true,addEventListener(name,fn,capture){assert.equal(name,"close");assert.equal(capture,true);this.close=fn;}};
 const game={active:true,world:{},player:{},paused:()=>open.size>0,mobile:{},clearKeys(){calls.push("clear");},canvas:{focus(o){assert.equal(o.preventScroll,true);calls.push("canvas");}},gamepad:{restoreGameplayFocus(){calls.push("controller");}},desktopMouse:{syncCursor(){calls.push("mouse-ready");}}};
 installMenuMovementResume(game,doc,fn=>frames.push(fn));
 return {calls,frames,open,menu,doc,game};
}
test("last open dialog returns gameplay and does not steal control from the next menu",()=>{
 const {calls,frames,open,menu,doc}=fixture();const next={tagName:"DIALOG",open:true};
 open.add(next);doc.close({target:menu});frames.shift()();assert.deepEqual(calls,[]);
 doc.activeElement={matches:()=>true,getClientRects:()=>[],closest:()=>next};
 open.delete(next);next.open=false;
 doc.close({target:next});doc.close({target:next});assert.equal(frames.length,1);
 frames.shift()();assert.deepEqual(calls,["clear","controller","canvas","mouse-ready"]);
});
test("menu return leaves background tabs, current text input, and active gameplay locks alone",()=>{
 const {calls,doc,game}=fixture();
 doc.hidden=true;assert.equal(restoreGameplayAfterMenu(game,doc),false);doc.hidden=false;
 doc.activeElement={matches:()=>true,getClientRects:()=>[{}],closest:()=>null};
 assert.equal(restoreGameplayAfterMenu(game,doc),false);doc.activeElement=null;
 game.paused=()=>true;assert.equal(restoreGameplayAfterMenu(game,doc),false);
 game.paused=()=>false;game.mobile.menuOpen=true;assert.equal(restoreGameplayAfterMenu(game,doc),false);
 assert.deepEqual(calls,[]);
});
test("controller exits the menu scope and releases transient controller state",()=>{
 const help={hidden:false},cursorEl={},moved=[];
 const pad=Object.assign(Object.create(GamepadControls.prototype),{keys:new Set(["w"]),help,cursorEl,scope:{},navKey:"left",l3Since:123,clearFocus(){moved.push("focus cleared");},releaseFishing(){moved.push("fishing released");}});
 pad.restoreGameplayFocus({body:{append(...nodes){moved.push(...nodes);}}});
 assert.equal(pad.scope,null);assert.equal(pad.navKey,"");assert.equal(pad.l3Since,null);
 assert.deepEqual([...pad.keys],[]);assert.equal(help.hidden,true);
 assert.deepEqual(moved,["focus cleared","fishing released",help,cursorEl]);
});
