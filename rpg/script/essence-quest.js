import {ARCANE_RUNES} from "./arcane-catalog.js";
import {showQuestCelebration} from "./quest-celebration.js";
import {enterEssenceMine,essenceEntryAllowed,ESSENCE_ITEM} from "./essence-mine.js";

export const ESSENCE_QUEST="the_missing_rune";
export const SORCERER="sorcerer-vey",SORCERER_NAME="Sorcerer Vey";
const TABLET="vey-wind-tablet",FOCUS="vey-portal-focus",title="The Missing Rune";
const air=ARCANE_RUNES.air;
const starter="Find Sorcerer Vey on the west side of Willowfin’s north road. Look for the lavender axolotl between a stone tablet and a violet crystal.";
const guide=[
 starter,
 "Read the wind-carved tablet on the west side of Vey’s camp.",
 "Inspect the violet crystal on the east side of the camp.",
 "Equip a weapon and a pickaxe, then speak to Vey to teleport to the trials.",
 "Return to Vey for the Air Altar Locator. You don’t need to bring any essence to collect it.",
 "Carry the locator and at least one Rune Essence to the Air Altar near Starlight Boardwalk. Craft an Air Rune there yourself.",
 "Bring one Air Rune in your inventory back to Vey.",
 "Vey’s teleport to the Rune Essence Dungeon is available on request."
];
export const essenceQuestStage=g=>{
 const n=g.featureState?.essenceQuest?.stage;
 return Number.isInteger(n)&&n>=0&&n<=7?n:0;
};
function setStage(g,stage,{save=true,airCrafted=false}={}){
 (g.featureState??={}).essenceQuest={stage,...(airCrafted?{airCrafted:true}:{})};
 g.renderQuest?.();if(save)void g.saves?.save();
}
export function placeEssenceSorcerer(world,{x,y}){
 for(const o of [
  {id:SORCERER,type:"npc",name:SORCERER_NAME,role:"Rune crafting mentor",x,y,color:"#a79ce9",skin:"#c7b5f0",gills:"#6e51a4"},
  {id:TABLET,type:"rune-relic",relicForm:"tablet",name:"Wind-carved tablet",text:"Read the wind-carved tablet",x:x-2,y:y+1},
  {id:FOCUS,type:"rune-relic",relicForm:"focus",name:"Old teleport focus",text:"Inspect the teleport focus",x:x+2,y:y+1}
 ])world.objects.push(o);
}
const countItem=(g,id)=>g.inventory?.count?.(id)??0;
const locatorInBank=g=>(g.bank?.stacks?.[air.locator]??0)>0;
export function essenceJournal(g){
 const stage=essenceQuestStage(g);
 const locator=countItem(g,air.locator)>0,essence=countItem(g,ESSENCE_ITEM)>0,rune=countItem(g,air.rune)>0;
 let objective=guide[stage],target=stage===1?TABLET:stage===2?FOCUS:SORCERER;
 if(stage===3&&g.scene?.essenceTrial)objective="Defeat the Rune Guardian and solve the three trial rooms.";
 if(stage===4&&g.scene?.essenceMine)objective="Mine some Rune Essence and leave safely or wait for Vey’s recall spell.";
 if(stage===5){
  if(!locator)objective=locatorInBank(g)?"Withdraw the Air Altar Locator from your bank. You must carry it to enter.":"Speak to Vey if you lost the locator.";
  else if(!essence)objective=(g.bank?.stacks?.[ESSENCE_ITEM]??0)>0?"Withdraw a Rune Essence from the bank, then head to the Air Altar near Starlight Boardwalk.":"Ask Vey to send you back for one Rune Essence.";
  if(locator&&essence)target="arcane-altar-air";
  else if(!locator&&locatorInBank(g)||locator&&(g.bank?.stacks?.[ESSENCE_ITEM]??0)>0)target="bank";
 }
 if(stage===6&&!rune){
  objective="You crafted an Air Rune but no longer have one in your inventory. Withdraw one from the bank or craft another.";
  if((g.bank?.stacks?.[air.rune]??0)>0)target="bank";
  else if(locator&&essence)target="arcane-altar-air";
 }
 return {id:ESSENCE_QUEST,name:title,status:stage===7?"completed":stage===0?"unstarted":"started",startNpc:SORCERER,
  start:starter,target,objective,notes:guide.slice(0,stage+1)};
}
export function awakenEssenceRock(g){
 if(essenceQuestStage(g)!==3||!enterEssenceMine(g))return false;
 g.essenceTrialRun=null;setStage(g,4);
 return true;
}
export function markAirRunesCrafted(g){
 const stage=essenceQuestStage(g);
 if(stage===5)setStage(g,6);
 else if(stage===4&&!g.featureState?.essenceQuest?.airCrafted)setStage(g,4,{airCrafted:true});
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
  return say("I found this compass in a sealed bowl. It won’t point north, and it doesn’t point to my lunch, either. Start with the wind-carved tablet on the west side of my camp. Then check the violet crystal to the east. Both are just a few steps away.");
 }
 if(stage<3)return say(guide[stage]);
 if(stage===3)return say("You found a teleport spell! I can cast it for you. The Rune Guardian is level 5. Defeat it and solve the chambers to wake the rock. Once it wakes, you’ll have five minutes to mine. Equip a weapon and bring a pickaxe. Don’t step into the chasm.",()=>{if(!essenceEntryAllowed(g)||!preparePickaxe(g))return;if(!g.player.equipment.item("sword")){g.notify("Equip a weapon for the Rune Guardian first.");return;}startTrials?.();},"Teleport to the trials");
 if(stage===4){
  const banked=!inv.count(air.locator)&&locatorInBank(g);
  if(!banked&&!inv.count(air.locator)&&!inv.add(air.locator,1))return say("I’ve tuned the Air Altar Locator. Free one inventory slot so I can hand it over. You don’t need to show me any essence.");
  if(!banked)g.player.arcaneLocator="air";
  const alreadyCrafted=g.featureState?.essenceQuest?.airCrafted===true;
  setStage(g,alreadyCrafted?6:5);
  const compass=banked?"Your locator is in the bank; withdraw it before heading to the altar.":"I’ve set the locator pointing toward the Air Altar near Starlight Boardwalk.";
  const essence=inv.count(ESSENCE_ITEM)>0?"":((g.bank?.stacks?.[ESSENCE_ITEM]??0)>0?" Your Rune Essence overflow is in the bank.":" If you came back empty-handed, I can send you down again whenever you’re ready.");
  return say(alreadyCrafted?"You’ve already crafted an Air Rune. Bring me one and I’ll check it. "+compass:compass+" Keep it in your inventory, take some Rune Essence, and craft an Air Rune yourself."+essence);
 }
 if(stage===5){
  let guidance="Follow your Air Altar Locator to the altar near Starlight Boardwalk. Craft an Air Rune yourself, then bring me one.";
  if(!inv.count(air.locator)){
   if(locatorInBank(g))guidance="Your Air Altar Locator is in the bank. Take it out before visiting the altar.";
   else if(inv.add(air.locator,1)){g.player.arcaneLocator="air";void g.saves?.save();guidance="Here’s a replacement Air Altar Locator. Keep it in your pack and bring some essence to the Air Altar near the Boardwalk.";}
   else guidance="Free one inventory slot, then talk to me again for a replacement Air Altar Locator.";
  }
  if(!inv.count(ESSENCE_ITEM)&&(g.bank?.stacks?.[ESSENCE_ITEM]??0)>0)guidance+=" You also have Rune Essence in the bank.";
  return say(guidance,()=>{if(preparePickaxe(g))enterEssenceMine(g);},"Teleport for more essence");
 }
 if(stage===6){
  if(!inv.exchange([{id:air.rune,quantity:1}],[])){
   if(!inv.count(air.locator)&&!locatorInBank(g)&&inv.add(air.locator,1)){g.player.arcaneLocator="air";void g.saves?.save();}
   return say("You’ve proved you can craft an Air Rune. Bring me one in your inventory. If you spent it, make another at the altar or withdraw one you banked.",()=>{if(preparePickaxe(g))enterEssenceMine(g);},"Teleport for more essence");
  }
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
