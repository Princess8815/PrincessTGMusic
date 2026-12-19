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

test("D-pad Left opens Spellbook while Vey is waiting for a practice cast",async()=>{
 const {BUTTON,GamepadControls}=await import("../rpg/script/gamepad-controls.js");
 const old=globalThis.document;
 globalThis.document={querySelectorAll:()=>[]};
 try{
  const opened=[],game={active:true,world:{},player:{},mobile:{},paused:()=>false,tutorial:{stage:"magicPractice"},
   renderer:{},combatLoadoutUI:{open(id){opened.push(id);return true;}},quickWheel:{open(o){assert.equal(o.leftHeld,true);opened.push("wheel");return true;}}};
  const pad={game,clearFocus(){},help:{},status:{},labels(){return {};}};
  const down=Array(16).fill(false);down[BUTTON.left]=true;
  const press=()=>GamepadControls.prototype.update.call(pad,100,.016,i=>i===BUTTON.left,down,0,0,0,0);
  press();assert.deepEqual(opened,["spellbook"]);
  game.tutorial.stage="magicComplete";press();assert.deepEqual(opened,["spellbook","wheel"]);
 }finally{globalThis.document=old;}
});
