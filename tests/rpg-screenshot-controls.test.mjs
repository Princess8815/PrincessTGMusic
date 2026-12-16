import test from "node:test";
import assert from "node:assert/strict";
import {BUTTON, GamepadControls} from "../rpg/script/gamepad-controls.js";
import {DesktopMouse,resumeScreenshotGameplay} from "../rpg/script/desktop-mouse.js";

test("a screenshot overlay does not require centering the stick to walk again",()=>{
 let focused=true;
 const setGlobal=(key,value)=>{const old=Object.getOwnPropertyDescriptor(globalThis,key);Object.defineProperty(globalThis,key,{value,configurable:true});return()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key];};
 const restore=[setGlobal("document",{get hidden(){return !focused;},hasFocus:()=>focused,querySelector:()=>null,querySelectorAll:()=>[]}),setGlobal("requestAnimationFrame",()=>0)];
 try{
  const pad={index:0,axes:[0,-.8,0,0],buttons:Array.from({length:17},()=>({value:0,pressed:false}))};
  const controls=Object.create(GamepadControls.prototype);let cursorResets=0,jumps=0,looks=0;
  Object.assign(controls,{detect:()=>pad,active:true,index:0,last:0,keys:new Set(),previous:[],status:{textContent:"Xbox controller"},help:{},cursorEl:{},
   game:{active:true,mobile:{inputKind:"xbox"},world:{},player:{},combat:{cancelBowDraw(){}},workQueue:{},
    renderer:{look(){looks++;}},paused:()=>false,jump(){jumps++;},desktopMouse:{resumeController(){cursorResets++;}}}});
  const set=(index,pressed)=>{pad.buttons[index]={pressed,value:Number(pressed)};};
  controls.poll(16);
  assert.ok(controls.keys.has("w"));
  focused=false;set(BUTTON.a,true);controls.poll(32);
  assert.equal(controls.keys.size,0);
  focused=true;controls.poll(48);
  assert.ok(controls.keys.has("w"));
  assert.equal(jumps,0,"don't trigger a held button on return");
  set(BUTTON.a,false);controls.poll(64);set(BUTTON.a,true);controls.poll(80);
  assert.equal(jumps,1);
  pad.axes=[0,0,.6,0];set(BUTTON.a,false);controls.poll(96);
  assert.equal(looks,1);
  const before=cursorResets;pad.axes=[0,0,0,0];set(BUTTON.right,true);controls.game.quickEat=()=>{};controls.poll(112);
  assert.equal(cursorResets,before+1,"a button alone exits gameplay cursor mode");
 } finally {restore.reverse().forEach(undo=>undo());}
});

test("controller recovery clears mouse cursor mode and never requests pointer lock",()=>{
 let captured=0,focused=0;
 const m=Object.create(DesktopMouse.prototype);
 Object.assign(m,{g:{mobile:{inputKind:"xbox"},screen:{classList:{toggle(){}}}},canvas:{focus(){focused++;}},doc:{pointerLockElement:null},cursorMode:true,lockSerial:0,
  enabled:()=>true,capture(){captured++;},syncCursor(){}});
 m.resumeAfterScreenshot();
 assert.equal(m.cursorMode,false);
 assert.equal(captured,0);
 assert.equal(focused,1);
});

test("keyboard recovery preserves movement even if the browser denies mouse lock",()=>{
 const m=Object.create(DesktopMouse.prototype),keys=new Set(["w"]);
 Object.assign(m,{g:{mobile:{inputKind:"keyboard"},clearKeys(){keys.clear();},renderer:{cameraAvailable:true}},canvas:{focus(){}},doc:{pointerLockElement:null},cursorMode:true,lockSerial:0,
  enabled:()=>true,syncCursor(){}});
 m.resumeFromInput();
 assert.ok(keys.has("w"),"failed pointer lock must not clear movement");
 assert.equal(m.pending,false);
});

test("screenshot preserves in-game menu and modal, but recovers movement when roaming",()=>{
 let focus=0,movement=0,modalOpen=false;
 const g={active:true,mobile:{menuOpen:true},paused:()=>modalOpen,
  gamepad:{clearFocus(){focus++;}},desktopMouse:{resumeAfterScreenshot(){movement++;}}};
 assert.equal(resumeScreenshotGameplay(g),false);
 assert.equal(g.mobile.menuOpen,true);
 g.mobile.menuOpen=false;modalOpen=true;
 assert.equal(resumeScreenshotGameplay(g),false);
 assert.deepEqual([focus,movement],[0,0]);
 modalOpen=false;
 assert.equal(resumeScreenshotGameplay(g),true);
 assert.deepEqual([focus,movement],[1,1]);
});
