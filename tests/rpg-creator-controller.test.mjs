import test from "node:test";
import assert from "node:assert/strict";
import {Wardrobe} from "../rpg/script/character.js";
import {GamepadControls} from "../rpg/script/gamepad-controls.js";
import {chooseWillowfinOpening,consoleConfirm,showConsoleColor,showConsoleKeyboard} from "../rpg/script/console-keyboard.js";

class Node extends EventTarget {
 constructor(tag){super();this.tagName=tag.toUpperCase();this.children=[];this.style={};this.dataset={};this.value="";this.open=false;this.textContent="";this.isConnected=true;this.disabled=false;this.maxLength=-1;this.props=new Map();this.classList={add(){},remove(){},contains:()=>false};}
 append(...children){this.children.push(...children);}
 get childElementCount(){return this.children.length;}
 get firstElementChild(){return this.children[0];}
 setAttribute(k,v){this.props.set(k,v);}
 getAttribute(k){return this.props.get(k)||null;}
 matches(selector){return selector==="input[type=color]"&&this.type==="color";}
 closest(){return null;}
 getClientRects(){return [1];}
 focus(){}
 click(){this.onclick?.();}
 showModal(){this.open=true;}
 close(value){this.returnValue=value;this.open=false;this.dispatchEvent(new Event("close"));}
 remove(){this.isConnected=false;}
}
function fixture(t){
 const body=new Node("body");
 const old={document:globalThis.document,HTMLElement:globalThis.HTMLElement,getComputedStyle:globalThis.getComputedStyle};
 Object.assign(globalThis,{document:{body,createElement:tag=>new Node(tag)},HTMLElement:Node,getComputedStyle:()=>({visibility:"visible"})});
 t.after(()=>{for(const [k,v] of Object.entries(old))if(v===undefined)delete globalThis[k];else globalThis[k]=v;});
 return body;
}
const find=(root,text)=>root.textContent===text?root:root.children.map(e=>find(e,text)).find(Boolean);

test("Xbox A on the name opens the wardrobe keyboard; apply writes only to that field and restores controller focus",t=>{
 fixture(t);
 const input=new Node("input");input.id="wardrobe-name";input.maxLength=2;input.value="A";
 const root={id:"wardrobe-dialog"};let restored=false,selected;
 const ctrl={focus:input,clearFocus(){},map(){},setFocus(x){selected=x;},candidates:()=>[input],restoreWardrobeFocus(r,f){assert.equal(r,root);assert.equal(f,input);restored=true;},help:new Node("div"),cursorEl:new Node("div")};
 let events=0;input.addEventListener("input",()=>events++);
 GamepadControls.prototype.confirm.call(ctrl,root);
 assert.ok(ctrl.scope.open);assert.equal(selected.textContent,"q");
 find(ctrl.scope,"b").click();find(ctrl.scope,"c").click();assert.equal(input.value,"A");
 find(ctrl.scope,"Apply").click();assert.equal(input.value,"Ab");assert.equal(events,1);assert.equal(restored,true);
});

test("pronoun suggestions are controller-selectable and cancel preserves the current field",t=>{
 fixture(t);
 const field=new Node("input");field.id="wardrobe-pronouns";field.value="he/him";field.maxLength=40;field.list={options:[{value:"she/her"},{value:"they/them"}]};
 let picker=showConsoleKeyboard(field);
 assert.equal(picker.first.textContent,"she/her");picker.first.click();find(picker.dialog,"Cancel").click();assert.equal(field.value,"he/him");
 picker=showConsoleKeyboard(field);find(picker.dialog,"they/them").click();find(picker.dialog,"Apply").click();assert.equal(field.value,"they/them");
 field.readOnly=true;assert.equal(showConsoleKeyboard(field),null);
});

test("controller color picker applies slider changes without opening the browser's native color menu",t=>{
 fixture(t);
 const field=new Node("input");field.value="#112233";
 const picker=showConsoleColor(field);
 assert.equal(Number(picker.first.value),17);
 picker.first.value="250";picker.first.oninput();
 find(picker.dialog,"Apply color").click();assert.equal(field.value,"#fa2233");
});

test("in-game name confirmation cancels safely and requires explicit confirm",async t=>{
 const body=fixture(t);
 const rejected=consoleConfirm("Confirm character name","Name is permanent");body.children.at(-1).close();assert.equal(await rejected,false);
 const accepted=consoleConfirm("Confirm character name","Name is permanent");find(body.children.at(-1),"Confirm name").click();assert.equal(await accepted,true);
});

test("character review says Continue and never saves appearance changes",async t=>{
 fixture(t);
 document.querySelector=()=>null;document.getElementById=()=>new Node("p");
 const original={name:"Tester",skin:"#aabbcc"};let continued=0;
 const wardrobe={game:{player:{character:original},combat:{hostile:()=>false},clearKeys(){},saves:{save(){assert.fail("Review must not save");}},tutorial:{finishReplayReview(){continued++;return true;}}},
  dialog:new Node("dialog"),saveButton:new Node("button"),status:new Node("p"),name:new Node("input"),pronouns:new Node("input"),fill(){},draw(){}};
 assert.equal(Wardrobe.prototype.open.call(wardrobe,true,{reviewFilled:true,reviewOnly:true}),true);
 assert.equal(wardrobe.saveButton.textContent,"Continue");
 assert.equal(wardrobe.status.textContent,"Appearance changes here won’t be saved.");
 await Wardrobe.prototype.save.call(wardrobe);
 assert.equal(continued,1);assert.equal(wardrobe.dialog.open,false);
 assert.equal(wardrobe.game.player.character,original);
});

test("tutorial confirmation uses Cancel and Restart tutorial, without changing the character confirmation",async t=>{
 const body=fixture(t);
 const confirm=consoleConfirm("Restart the tutorial quest?","Only First Roots resets.",{confirmLabel:"Restart tutorial",cancelLabel:"Cancel"});
 assert.equal(find(body.children.at(-1),"Confirm name"),undefined);
 find(body.children.at(-1),"Cancel").click();assert.equal(await confirm,false);
 const accepted=consoleConfirm("Restart the tutorial quest?","Only First Roots resets.",{confirmLabel:"Restart tutorial",cancelLabel:"Cancel"});
 find(body.children.at(-1),"Restart tutorial").click();assert.equal(await accepted,true);
});

test("one Willowfin menu offers replay, restart, and cancel as distinct choices",async t=>{
 const body=fixture(t);
 for(const [label,choice] of [["Replay cutscene","replay"],["Restart tutorial quest","restart"],["Cancel",null]]){
  const selected=chooseWillowfinOpening();
  const menu=body.children.at(-1);
  assert.ok(find(menu,"Replay cutscene"));assert.ok(find(menu,"Restart tutorial quest"));
  find(menu,label).click();assert.equal(await selected,choice);
 }
});
