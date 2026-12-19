import test from "node:test";
import assert from "node:assert/strict";
import {l3Press,wheelChoice,nextWheelChoice,L3_SPRINT_MS} from "../rpg/script/quick-wheel-input.js";

test("tap L3 toggles sheath exactly once, on release",()=>{
 let result=l3Press(null,100,true,true);
 assert.deepEqual(result,{since:100,sheath:false,sprint:false});
 result=l3Press(result.since,200,false,false);
 assert.deepEqual(result,{since:null,sheath:true,sprint:false});
 assert.equal(l3Press(result.since,300,false,false).sheath,false);
});
test("hold L3 sprints without toggling manual sheath on release",()=>{
 let result=l3Press(null,100,true,true);
 result=l3Press(result.since,100+L3_SPRINT_MS,true,false);
 assert.deepEqual(result,{since:100,sheath:false,sprint:true});
 assert.deepEqual(l3Press(result.since,500,false,false),{since:null,sheath:false,sprint:false});
});
test("target combo or changing contexts consumes the pending tap",()=>{
 assert.deepEqual(l3Press(100,150,true,true,true),{since:null,sheath:false,sprint:false});
 assert.equal(l3Press(null,300,true,false).sprint,false);
 assert.equal(l3Press(null,700,false,false).sheath,false);
});

test("radial selections resolve to visible actions without relying on spatial focus",()=>{
 assert.equal(wheelChoice(0,-1,false),"wiki");
 assert.equal(wheelChoice(1,.2,false),"calculator");
 assert.equal(wheelChoice(-1,.3,true),"loadouts");
 assert.equal(wheelChoice(-1,-1,false),"spellbook");
 assert.equal(wheelChoice(-1,1,false),"settings");
 assert.equal(wheelChoice(1,-1,false),"chat");
 assert.equal(wheelChoice(0,1,false),"close");
 assert.equal(wheelChoice(0,1,true),"admin");
 assert.equal(wheelChoice(.1,.1,true),null);
});

test("arrow and D-pad movement reaches every left-wheel combat tile",()=>{
 assert.equal(nextWheelChoice("wiki",-1,0,false),"spellbook");
 assert.equal(nextWheelChoice("spellbook",0,1,false),"loadouts");
 assert.equal(nextWheelChoice("loadouts",0,1,false),"settings");
 assert.equal(nextWheelChoice("settings",1,0,false),"close");
 assert.equal(nextWheelChoice("settings",1,0,true),"admin");
 assert.equal(nextWheelChoice("admin",0,-1,true),"close");
 assert.equal(nextWheelChoice("wiki",1,0,false),"chat");
});

test("D-pad Left opens the whole quick menu during and after Vey’s lesson",async()=>{
 const {BUTTON,GamepadControls}=await import("../rpg/script/gamepad-controls.js");
 const old=globalThis.document;
 globalThis.document={querySelectorAll:()=>[]};
 try{
  const opened=[],game={active:true,world:{},player:{},mobile:{},paused:()=>false,tutorial:{stage:"magicPractice"},
   renderer:{},combatLoadoutUI:{open(id){opened.push(id);return true;}},quickWheel:{open(o){assert.equal(o.leftHeld,true);opened.push("wheel");return true;}}};
  const pad={game,clearFocus(){},help:{},status:{},labels(){return {};}};
  const down=Array(16).fill(false);down[BUTTON.left]=true;
  const press=()=>GamepadControls.prototype.update.call(pad,100,.016,i=>i===BUTTON.left,down,0,0,0,0);
  press();assert.deepEqual(opened,["wheel"]);
  game.tutorial.stage="magicComplete";press();assert.deepEqual(opened,["wheel","wheel"]);
 }finally{globalThis.document=old;}
});

test("default quick-wheel access opens for a regular player and updates for staff", async()=>{
 const {installQuickWheel}=await import("../rpg/script/quick-wheel.js");
 class Element extends EventTarget{
  children=[];dataset={};classList={toggle(){}};attributes={};
  append(...nodes){this.children.push(...nodes);}
  setAttribute(k,v){this.attributes[k]=v;}
  querySelector(tag){return this.children.find(n=>n.tag===tag);}
  focus(){this.onfocus?.();}
  showModal(){this.open=true;}
  close(){this.open=false;this.dispatchEvent(new Event("close"));}
 }
 const dialog=new Element(),launcher=new Element(),ring=new Element(),caption=new Element(),hint=new Element();
 dialog.querySelector=s=>({".quick-wheel-ring":ring,".quick-wheel-caption":caption,".quick-wheel-hint":hint})[s];
 const previous=globalThis.document;
 globalThis.document={createElement:tag=>Object.assign(new Element(),{tag}),getElementById:id=>id==="rpg-quick-wheel"?dialog:id==="open-rpg-quick-wheel"?launcher:null,querySelector:()=>null};
 try{
  let changeRole;
  const game={active:true,paused:()=>false,clearKeys(){},canvas:new Element(),tutorial:{stage:"magicPractice"},combatLoadoutUI:{}};
  const wheel=installQuickWheel(game,{watchRole:listener=>{changeRole=listener;listener(false);}});
  assert.ok(wheel.open({leftHeld:true}));
  assert.ok(dialog.open);
  assert.equal(ring.children.filter(node=>!node.hidden).length,7);
  dialog.close();changeRole(true);
  assert.ok(wheel.open({leftHeld:true}));
  assert.equal(ring.children.filter(node=>!node.hidden).length,8);
  dialog.close();game.tutorial.stage="magicComplete";
  const {BUTTON,GamepadControls}=await import("../rpg/script/gamepad-controls.js");
  game.quickWheel=wheel;game.world={};game.player={};game.renderer={};globalThis.document.querySelectorAll=()=>dialog.open?[dialog]:[];
  const pad={game,clearFocus(){},help:{},status:{},labels(){return {};}};
  const feed=({x=0,y=0,button,press=true}={})=>{
   const down=Array(16).fill(false);if(button!==undefined)down[button]=true;
   return GamepadControls.prototype.update.call(pad,100,.016,i=>press&&i===button,down,x,y,0,0,Number(down[15])-Number(down[14]),Number(down[13])-Number(down[12]));
  };
  const focus=()=>caption.textContent;
  const left=()=>{feed({button:BUTTON.left});feed();};
  left();assert.match(focus(),/Monsters/);
  feed({x:1});assert.match(focus(),/chat feed/);
  feed({x:1});assert.match(focus(),/chat feed/);
  feed({x:-1,y:.5});assert.match(focus(),/chat feed/);
  feed();feed({x:-1});assert.match(focus(),/Monsters/);
  feed();feed({y:1});assert.match(focus(),/Return to the game/);
  feed({y:1});assert.match(focus(),/Return to the game/);
  feed();feed({y:1});assert.match(focus(),/Manage item/);
  feed({button:BUTTON.b});left();
  feed({button:BUTTON.right});assert.match(focus(),/chat feed/);
  feed({button:BUTTON.right,press:false});assert.match(focus(),/chat feed/);
  feed({button:BUTTON.left});assert.match(focus(),/Monsters/);
  feed({button:BUTTON.down});assert.match(focus(),/Return to the game/);
 }finally{globalThis.document=previous;}
});

test("cardinal movement never jumps into another row or column",()=>{
 assert.equal(nextWheelChoice("calculator",0,1,false),"calculator");
 assert.equal(nextWheelChoice("close",0,-1,false),"wiki");
 assert.equal(nextWheelChoice("wiki",0,1,false),"close");
 assert.equal(nextWheelChoice("close",1,0,false),"close");
});
