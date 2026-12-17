import {keyLabel} from "./controls.js";
export const GUIDE_IDS=["basics","farming","rain","dungeons","fishing","forging","campfire","fletching"];
export function restoreGuides(raw){return Array.isArray(raw)?[...new Set(raw.filter(id=>GUIDE_IDS.includes(id)))]:[];}
export function fishingInput(kind,method) {
 const controller=kind==="xbox"||kind==="playstation", touch=kind==="touch";
 if(method==="net")return controller?"Left stick or D-pad: steer the net":touch?"Drag the net to steer":"Drag the net or use WASD / arrows";
 const move=controller?"Left stick or D-pad: aim":touch?"Hold the left or right arrow to aim":"Arrow keys or on-screen arrows: aim";
 if(method==="rod")return move;
 return move+" · "+(kind==="xbox"?"A / RT":kind==="playstation"?"Cross / R2":touch?"Tap the action button":"Space / Enter")+": "+(method==="fly"?"set the hook":"throw");
}
const descriptions={
 fishing:g=>({title:"How to fish",rows:[
 ["At the water","Equip your fishing gear in Equipment, approach a fishing spot, and interact. Gear, weather, time, and water type affect which fish are available."],
 ["Rod fishing","Keep the fish inside the green zone until the catch meter fills. "+fishingInput(g.mobile?.inputKind,"rod")+"."],
 ["Net fishing","Scoop fish before time runs out and avoid obstacles that tear the net. "+fishingInput(g.mobile?.inputKind,"net")+"."],
 ["Fly fishing","Equip feathers as bait. Guide the fly into the fish’s path and set the hook twice while the fish is in the zone. "+fishingInput(g.mobile?.inputKind,"fly")+"."],
 ["Harpoon fishing","Lead the fish as it swims and throw where it will be. You have three throws. "+fishingInput(g.mobile?.inputKind,"harpoon")+"."]
 ]}),
 forging:()=>({title:"Mining, smithing and equipment",rows:[["Mining","Equip a pickaxe, interact with ore rocks and collect the drops."],["Smelting","Open the smeltery. One copper ore and one tin ore make one bronze bar; no coal is needed."],["Smithing","Interact with an anvil, then select a recipe."],["Equip","Open Inventory, select the item, then choose Equip. A two-handed bow cannot be used with a shield."]]}),
 campfire:()=>({title:"Firemaking and cooking",rows:[["Make a fire","Carry a tinderbox and a log. In Inventory use the log’s light-fire action on clear grass outdoors."],["Cook","Interact with a lit fire and select your recipe. The recipe shows your normal burn chance, which falls as your Cooking level rises."]]}),
 fletching:()=>({title:"Fletching and archery",rows:[["Make ammunition","Open Crafting and Fletching (X on Xbox or Square on PlayStation while roaming). Fletch logs into shafts, then combine shafts with feathers and arrowtips."],["Equip for range","Equip a bow, eligible arrows and leather armor. A bow is two-handed; heavy metal armor can hurt ranged accuracy."]]}),
 basics:g=>({title:"Welcome to Willowfin!",rows:[
 ["Explore",g.mobile.touch?"Touch and drag the world to walk. Release to stop.":"Use "+["up","left","down","right"].map(k=>keyLabel(g.controls.keys[k])).join(" / ")+" or the arrow keys to walk."],
 ["Interact",g.mobile.touch?"Tap the round action button beside the hotbar to gather, talk, fight or enter a building.":"Press "+keyLabel(g.controls.keys.interact)+" to gather, talk, fight or enter buildings."],
 ["Tools and items",g.mobile.touch?"Tap the tool slot or choose a tool from the list. Hold inventory items for more actions.":"Press "+keyLabel(g.controls.keys.tool)+" to switch tools, "+keyLabel(g.controls.keys.inventory)+" for inventory, and 1–0 (default) to select hotbar items. Right-click items for more actions."],
 ["Your village","Your farm is north, shops south, mines west and Slime Meadow east. Chop fallen sticks with a hatchet for starter resources."],
 ["Rest and save","Rest in bed to recover 1 health and 1 stamina per second. You wake at full health and stamina. Resting does not skip the shared Central time. The game saves when you wake."],
 ["More guides","Reopen any guide through Options → Guides."]]}),
 farming:()=>({title:"Growing crops",rows:[["Prepare soil","Equip a hoe, face a grass tile on your farm and interact to till it. Break fallen sticks with a hatchet first."],["Plant","Interact with an empty tilled patch to open the seed menu. Seeds have farming-level and season requirements."],["Water","Equip a watering can. Refill near a water source, then interact with growing crops each day. The meter below your tool shows the remaining water."],["Harvest","A golden diamond marks a mature crop. Interact with it using any tool. Dry days do not advance growth; the wrong season kills crops."]]}),
 rain:()=>({title:"A little rain, a lot of help",rows:[["Rain waters your farm","Rain and thunderstorms water every living crop and tilled plot automatically, even when you are away from home."],["Check your soil","Dark soil is watered for the current day. You do not need to use your watering can on it again."],["Plan ahead","Open Forecast to see upcoming weather. Snow does not water crops. Crops grow at dawn after a watered day."]]}),
 dungeons:()=>({title:"Dungeon adventures",rows:[["Prepare","Bring food and equipment before entering. Fight monsters and collect loot."],["Finish the run","Defeat the final boss to secure rewards in your bank or home reward chest. Unsecured loot is lost if you leave, log out or die."],["Leaving safely","Leaving or logging out is not a death and does not cost Star Coins. Actual defeat retains its usual penalty."]]} )
};
export class Guides{
 constructor(game){
  this.game=game;this.dialog=document.getElementById("rpg-guides-dialog");this.title=document.getElementById("rpg-guides-title");this.content=document.getElementById("rpg-guides-content");this.back=document.getElementById("rpg-guides-back");
  document.getElementById("rpg-open-guides").onclick=()=>{document.getElementById("options-dialog").close();this.open();};
  document.getElementById("rpg-guides-close").onclick=()=>this.dialog.close();this.back.onclick=()=>this.draw();
  this.dialog.addEventListener("close",()=>{if(this.current&&this.auto){const seen=this.game.guidesSeen??=[];if(!seen.includes(this.current)){seen.push(this.current);if(this.current==="fishing")void this.game.saves?.save?.();}}this.current=null;this.auto=false;game.clearKeys();if(game.active&&!document.querySelector("dialog[open]"))game.canvas.focus();});
 }
 open(id=null,auto=false){if(this.dialog.open||document.querySelector("dialog[open]"))return false;this.game.clearKeys();this.auto=auto;this.draw(id);this.dialog.showModal();return true;}
 draw(id=null){this.current=id;this.content.replaceChildren();this.back.hidden=this.auto||!id;if(!id){this.title.textContent="Game Wiki · Gameplay guides";for(const key of GUIDE_IDS){const b=document.createElement("button");b.type="button";b.className="menu-button";b.textContent=descriptions[key](this.game).title;b.onclick=()=>this.draw(key);this.content.append(b);}return;}
  const d=descriptions[id](this.game);this.title.textContent=d.title;for(const [heading,text] of d.rows){const row=document.createElement("section"),h=document.createElement("h3"),p=document.createElement("p");h.textContent=heading;p.textContent=text;row.append(h,p);this.content.append(row);}
 }
 maybeShow(){const g=this.game;if(!g.active||!g.world||g.entering||g.sleeping||g.mobile.blocked||document.querySelector("dialog[open]"))return;
  if(g.needsBasicGuide&&!g.guidesSeen.includes("basics")){if(this.open("basics",true))g.needsBasicGuide=false;return;}
  if(g.pendingRainGuide&&!g.guidesSeen.includes("rain")){if(this.open("rain",true))g.pendingRainGuide=false;}
 }
}
