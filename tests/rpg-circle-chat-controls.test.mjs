import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {GamepadControls,rpgChatPadAction,BUTTON} from "../rpg/script/gamepad-controls.js";
import {openRpgWheelChat,toggleRpgChatMode} from "../rpg/script/quick-wheel.js";
import {WHEEL_POSITIONS,nextWheelChoice,wheelStickStep} from "../rpg/script/quick-wheel-input.js";

test("the original upper-right Chat slot stays in place and opens the existing RPG dialog",()=>{
 assert.deepEqual(WHEEL_POSITIONS.chat,[2,0]);
 assert.equal(nextWheelChoice("wiki",1,0,false),"chat");
 assert.equal(nextWheelChoice("wiki",0,1,false),"close");
 assert.equal(nextWheelChoice("wiki",0,1,true),"close");
 const step=wheelStickStep(1,-.2,false);
 assert.equal(nextWheelChoice("wiki",step.dx,step.dy,true),"chat");
 assert.deepEqual(wheelStickStep(1,-.2,step.held),{held:true,dx:0,dy:0});
 assert.deepEqual(wheelStickStep(.3,0,step.held),{held:false,dx:0,dy:0});
 const down=wheelStickStep(0,1,false);
 assert.equal(nextWheelChoice("wiki",down.dx,down.dy,true),"close");
 const panel=new EventTarget(),doc={querySelector:s=>s==="#ptg-global-chat-panel"?panel:null};
 let shown=false,typing=false;
 panel.addEventListener("ptg-rpg-chat-visibility",e=>{shown=!shown;e.preventDefault();});
 panel.addEventListener("ptg-rpg-chat-mode",e=>{typing=!typing;e.preventDefault();});
 assert.equal(openRpgWheelChat(doc),true);assert.equal(shown,true);assert.equal(typing,false);
 assert.equal(toggleRpgChatMode(doc),true);assert.equal(shown,true);assert.equal(typing,true);
 assert.equal(toggleRpgChatMode(doc),true);assert.equal(shown,true);assert.equal(typing,false);
 assert.equal(openRpgWheelChat(doc),true);assert.equal(shown,false);
 assert.equal(openRpgWheelChat({querySelector:()=>null}),false);
});

test("RPG chat hides its home bubble and offers controller typing, sending and back",()=>{
 const pressed=(...buttons)=>i=>buttons.includes(i);
 assert.equal(rpgChatPadAction(pressed(BUTTON.x)),"type");
 assert.equal(rpgChatPadAction(pressed(BUTTON.y)),"send");
 assert.equal(rpgChatPadAction(pressed(BUTTON.b,BUTTON.y)),"back");
 assert.equal(rpgChatPadAction(pressed(BUTTON.a)),null);
 assert.equal(rpgChatPadAction(pressed(BUTTON.a),{composer:true}),"type");
 assert.equal(rpgChatPadAction(pressed(BUTTON.up),{composer:true}),"settings");
 assert.equal(rpgChatPadAction(pressed(BUTTON.up),{composer:false}),null);
 const keyboard=readFileSync(new URL("../rpg/script/console-keyboard.js",import.meta.url),"utf8");
 assert.match(keyboard,/innerHeight-top\+7/);
 assert.match(keyboard,/dataset\.chatTopRow/);
 const css=readFileSync(new URL("../rpg/styles/quick-wheel.css",import.meta.url),"utf8");
 assert.match(css,/\.ptg-global-chat\.gc-rpg \.gc-toggle\{display:none!important\}/);
});

test("horizontal navigation leaves a dropdown value unchanged and A opens its picker",()=>{
 const old=globalThis.HTMLElement,style=globalThis.getComputedStyle;
 class Element{
  constructor(tag,x){this.tagName=tag;this.x=x;this.dataset={};this.id=tag.toLowerCase();this.options=[];}
  getBoundingClientRect(){return {left:this.x,top:0,width:20,height:20};}
  getClientRects(){return [this.getBoundingClientRect()];}
  closest(){return null;}
  matches(){return false;}
  getAttribute(){return null;}
  dispatchEvent(){assert.fail("Moving focus must not dispatch a dropdown change");}
 }
 globalThis.HTMLElement=Element;globalThis.getComputedStyle=()=>({visibility:"visible"});
 try{
  const select=new Element("SELECT",40),right=new Element("BUTTON",80),left=new Element("BUTTON",0);
  select.options=[{},{}];select.selectedIndex=0;
  const root={matches:()=>false};
  let opened=0;
  const pad={focus:select,candidates:()=>[left,select,right],setFocus(e){this.focus=e;},openSelectPicker(e){assert.equal(e,select);opened++;}};
  GamepadControls.prototype.navigate.call(pad,root,1,0);assert.equal(pad.focus,right);assert.equal(select.selectedIndex,0);
  GamepadControls.prototype.navigate.call(pad,root,-1,0);assert.equal(pad.focus,select);
  GamepadControls.prototype.confirm.call(pad,root);assert.equal(opened,1);
 }finally{if(old===undefined)delete globalThis.HTMLElement;else globalThis.HTMLElement=old;if(style===undefined)delete globalThis.getComputedStyle;else globalThis.getComputedStyle=style;}
});

test("Skills has one Replay Start button and it uses the combined path",()=>{
 const read=f=>readFileSync(new URL(f,import.meta.url),"utf8");
 const html=read("../rpg/index.html"),js=read("../rpg/script/admin-test.js");
 assert.deepEqual([...html.matchAll(/id="rpg-test-replay-willowfin"[^>]*>([^<]*)/g)].map(m=>m[1]),["Replay Start"]);
 assert.doesNotMatch(html,/rpg-test-restart-willowfin/);
 assert.match(js,/onclick=\(\)=>void this.replayStart\(\)/);
 assert.match(js,/await consoleConfirm\("Replay Start\?"[\s\S]+await g.tutorial.restartOpening\(\)[\s\S]+g.tutorial.openStartup\(\)/);
 assert.doesNotMatch(js,/chooseWillowfinOpening/);
});
