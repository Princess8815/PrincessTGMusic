import {ARCANE_RUNES} from "./arcane-catalog.js";
import {showQuestCelebration} from "./quest-celebration.js";
import {enterEssenceMine,essenceEntryAllowed,ESSENCE_ITEM} from "./essence-mine.js";

export const ESSENCE_QUEST="the_missing_rune";
export const SORCERER="sorcerer-vey",SORCERER_NAME="Sorcerer Vey";
const TABLET="vey-wind-tablet",FOCUS="vey-portal-focus",title="The Missing Rune";
const air=ARCANE_RUNES.air;
const guide=[
 "Speak to Sorcerer Vey by the north road in Willowfin.",
 "Read the wind-carved tablet beside Vey’s camp.",
 "Inspect the old teleport focus. Compare its marks to the tablet.",
 "Return to Vey, equip a pickaxe, and use their teleport. Defeat the Rune Guardian and solve the three rooms.",
 "The rock is awake. Bring some essence out of the dungeon safely and speak to Vey.",
 "Use the Air Altar Locator, reach the center of the Air Altar and craft at least one Air Rune.",
 "Bring a crafted Air Rune back to Vey.",
 "Vey identified the locator, and their teleport to the Rune Essence Dungeon is now available on request."
];
export const essenceQuestStage=g=>{
 const n=g.featureState?.essenceQuest?.stage;
 return Number.isInteger(n)&&n>=0&&n<=7?n:0;
};
function setStage(g,stage,{save=true}={}){
 (g.featureState??={}).essenceQuest={stage};
 g.renderQuest?.();if(save)void g.saves?.save();
}
export function placeEssenceSorcerer(world,{x,y}){
 for(const o of [
  {id:SORCERER,type:"npc",name:SORCERER_NAME,x,y,color:"#a79ce9",skin:"#c7b5f0",gills:"#6e51a4"},
  {id:TABLET,type:"rune-relic",relicForm:"tablet",name:"Wind-carved tablet",text:"Read the wind-carved tablet",x:x-2,y:y+1},
  {id:FOCUS,type:"rune-relic",relicForm:"focus",name:"Old teleport focus",text:"Inspect the teleport focus",x:x+2,y:y+1}
 ])world.objects.push(o);
}
export function essenceJournal(g){
 const stage=essenceQuestStage(g);
 return {id:ESSENCE_QUEST,name:title,status:stage===7?"completed":stage===0?"unstarted":"started",startNpc:SORCERER,
  start:"Sorcerer Vey, near Willowfin’s north road.",target:stage===1?TABLET:stage===2?FOCUS:stage===5?"arcane-altar-air":SORCERER,notes:guide.slice(0,stage+1)};
}
export function awakenEssenceRock(g){
 if(essenceQuestStage(g)!==3||!enterEssenceMine(g))return false;
 g.essenceTrialRun=null;setStage(g,4);
 return true;
}
export function markAirRunesCrafted(g){
 if(essenceQuestStage(g)===5)setStage(g,6);
}
function preparePickaxe(g){
 if(g.player.equipment.item("pickaxe")?.toolType==="pickaxe")return true;
 g.notify("Equip a pickaxe before Vey teleports you. The cavern has no tools.");
 return false;
}
export function essenceQuestAction(g,id,{startTrials}={}){
 const stage=essenceQuestStage(g),inv=g.inventory;
 const say=(body,action,button)=>({heading:SORCERER_NAME,body,action,button});
 if(id===TABLET){
  if(stage===1)setStage(g,2);
  return {heading:"Wind-carved tablet",body:stage===0?"This stone is covered in circles and cut marks. Vey might know who left it here.":"‘The stone moves only after three seals answer. To open the way below, trace the inward spiral, then touch its center.’ The spiral matches the mark on Vey’s compass."};
 }
 if(id===FOCUS){
  if(stage===2)setStage(g,3);
  return {heading:"Old teleport focus",body:stage<2?"There’s a spiral on the bowl, but you don’t know where the pattern starts. Read the tablet first.":"You trace the spiral. Your shadow vanishes for a heartbeat, and the bowl shows three rooms beneath Willowfin. Vey should see this."};
 }
 if(id!==SORCERER)return null;
 if(stage===0){
  setStage(g,1);
  return say("I found this compass in a sealed bowl. It won’t point north, and it doesn’t point to my lunch, either. Would you read the wind-carved tablet by the camp? If its script matches the compass, maybe we can find out what it does.");
 }
 if(stage<3)return say(guide[stage]);
 if(stage===3)return say("You found a teleport spell! I can cast it for you. The Rune Guardian is level 5. Defeat it and solve the chambers to wake the rock. Once it wakes, you’ll have five minutes to mine. Equip a weapon and bring a pickaxe. Don’t step into the chasm.",()=>{if(!essenceEntryAllowed(g)||!preparePickaxe(g))return;if(!g.player.equipment.item("sword")){g.notify("Equip a weapon for the Rune Guardian first.");return;}startTrials?.();},"Teleport to the trials");
 if(stage===4){
  if(inv.count(ESSENCE_ITEM)<1){
   return say("The rock is awake, but we need a piece of essence to test the compass. I can send you back to the active dungeon. Leave by the entrance or wait for my recall spell to keep what you mine. A fall loses this trip’s haul.",()=>{if(preparePickaxe(g))enterEssenceMine(g);},"Return for essence");
  }
  if(!inv.count(air.locator)&&!inv.add(air.locator,1))return say("I tuned the compass with the teleport spell, and it finally points somewhere. Free one inventory slot so I can hand it over.");
  g.player.arcaneLocator="air";setStage(g,5);
  return say("I tuned the compass with the teleport spell. It’s an Air Altar Locator! I’ve set it pointing toward the altar. Follow the marker, solve the altar’s path, and craft an Air Rune from your essence. Bring me one so I can check the spell.");
 }
 if(stage===5){
  if(!inv.count(air.locator)&&inv.add(air.locator,1)){g.player.arcaneLocator="air";void g.saves?.save();}
  return say("Follow the Air Altar Locator and craft an Air Rune yourself. If you need more essence, I can send you back for it.",()=>{if(preparePickaxe(g))enterEssenceMine(g);},"Teleport for more essence");
 }
 if(stage===6){
  if(!inv.exchange([{id:air.rune,quantity:1}],[]))return say("You’ve proved you can craft an Air Rune. Bring one in your inventory so I can check it.",()=>{if(preparePickaxe(g))enterEssenceMine(g);},"Teleport for more essence");
  if(!g.player.completedQuests?.includes(ESSENCE_QUEST))(g.player.completedQuests??=[]).push(ESSENCE_QUEST);
  setStage(g,7);
  return {heading:title,body:"That’s a real Air Rune! Keep the locator. Any time you need more essence, come talk to me and I’ll open the way. Just watch those chests across the narrow jumps.",complete:true};
 }
 return say("Ready for another five minutes below? I’ll recall you at the end. The harder jumps lead to better chests, but none of your dungeon loot is secure until you’re out.",()=>{if(preparePickaxe(g))enterEssenceMine(g);},"Enter Rune Essence Dungeon");
}
export function isEssenceQuestObject(id){return id===SORCERER||id===TABLET||id===FOCUS;}
export function openEssenceQuest(g,id,options){
 if(!isEssenceQuestObject(id)||document.querySelector("dialog[open]"))return false;
 document.getElementById("essence-quest-dialog")?.remove();
 const info=essenceQuestAction(g,id,options);
 if(!info)return false;
 g.clearKeys();g.mobile?.setMenu(false);g.desktopMouse?.release();
 if(info.complete){showQuestCelebration(g,{name:title,description:info.body,rewards:[{icon:"🧭",label:"Air Altar Locator",detail:"Keep the tuned locator and revisit the Air Altar."},{icon:"◈",label:"Rune Essence Dungeon",detail:"Ask Vey to teleport you whenever you want to run it."},{icon:"★",label:"1 Quest Point"}]});return true;}
 const d=document.createElement("dialog"),h=document.createElement("h2"),p=document.createElement("p");
 d.id="essence-quest-dialog";d.className="game-dialog boardwalk-story";h.id="essence-quest-title";d.setAttribute("aria-labelledby",h.id);
 h.textContent=info.heading;p.textContent=info.body;d.append(h,p);
 const action=document.createElement("button");action.type="button";action.className="menu-button primary";action.textContent=info.button??"Continue";action.onclick=()=>{d.close();d.remove();info.action?.();};d.append(action);
 if(info.action){const cancel=document.createElement("button");cancel.type="button";cancel.className="menu-button";cancel.textContent="Not now";cancel.onclick=()=>{d.close();d.remove();};d.append(cancel);}
 d.addEventListener("close",()=>{d.remove();g.clearKeys();g.canvas?.focus();},{once:true});
 document.body.append(d);d.showModal();action.focus();g.audio?.playEffect("interact");return true;
}
