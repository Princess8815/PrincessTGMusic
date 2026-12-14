import {ESSENCE_QUEST,essenceQuestStage,syncRuneFocus} from "./essence-quest.js";
import {BOARDWALK_CHAPTER,parkProgress} from "./theme-park-quest.js";
import {RAT_QUEST} from "./mayor-quest.js";

import {RUNE_QUEST_ITEMS} from "./rune-quest-items.js";

const FISHER_QUEST="fishermens_lost_rod",rodItems=["broken_fishing_rod","repaired_fishing_rod"];
const rules={
 [ESSENCE_QUEST]:{
  stage:essenceQuestStage,
  detail:"Story progress, temporary quest items and unlocks reset. Keep your locator, runes, essence and XP.",
  patch:g=>[[g,"featureState",{...g.featureState,essenceQuest:{version:3,stage:0,...(g.featureState?.essenceQuest?.spindleXp?{spindleXp:true}:{})}}],[g,"essenceTrialRun",null],
   ...(g.inventory?.slots?.some(slot=>slot&&Object.hasOwn(RUNE_QUEST_ITEMS,slot.id))?[[g.inventory,"slots",g.inventory.slots.map(slot=>slot&&Object.hasOwn(RUNE_QUEST_ITEMS,slot.id)?null:slot)]]:[]),
   ...(g.player.arcaneLocator==="air"?[[g.player,"arcaneLocator",null]]:[])]
 },
 [BOARDWALK_CHAPTER]:{
  stage:g=>parkProgress(g).stage,
  detail:"The story and Founder’s Lantern will reset. Your rides, games, wins, and achievements stay.",
  patch:g=>[[g,"featureState",{...g.featureState,themePark:{...g.featureState?.themePark,...parkProgress(g),stage:0,signal:false}}]]
 },
 [RAT_QUEST]:{
  stage:g=>g.ratQuest?.stage??0,
  detail:"The story will reset. Your cellar records and reward cooldown stay. Finish the quest again to reopen the higher difficulties.",
  patch:g=>[[g,"ratQuest",{...g.ratQuest,stage:0}]]
 },
 [FISHER_QUEST]:{
  stage:g=>g.fisherQuest?.stage??0,
  detail:"Your quest and slime kill count will reset. Your character and inventory stay.",
  restriction:(g,stage)=>{
   if(stage===7||g.player?.completedQuests?.includes(FISHER_QUEST))return "This completed quest unlocks fishing and can’t be reset safely.";
   if(g.fisherQuest?.highestClear||rodItems.some(id=>g.inventory?.count(id)>0||g.dungeonRewards?.[id]>0||g.bank?.stacks?.[id]>0))
    return "You already recovered the rod. Finish the quest from your current step.";
   return "";
  },
  patch:g=>[[g,"fisherQuest",{stage:0,kills:0,highestClear:0}]]
 }
};
export function questResetInfo(game,id){
 const rule=Object.hasOwn(rules,id)?rules[id]:null;
 if(!rule)return {available:false,reason:"This entry can’t be reset."};
 const stage=rule.stage(game);
 if(!stage&&!game.player?.completedQuests?.includes(id))return {available:false,reason:""};
 const reason=rule.restriction?.(game,stage)||
  (!game.active||!game.player||!game.world?"Load a character to reset a quest.":
   game.scene?.dungeon||game.scene?.essenceTrial||game.scene?.essenceMine||game.combat?.hostile?.()?"Leave combat or the dungeon first.":
   game.questResetPending||game.entering||game.leaving||game.sleeping||game.dying||game.doorTravel||
   game.dungeonVictoryPending||game.parkRideAnchor||game.arcadeRun||game.developer?.active||game.developer?.busy||
   game.adminTest?.busy||game.saves?.blocked||game.saves?.resetting||game.saves?.deathPending||game.saves?.bankPending?
    "Finish the current activity before resetting a quest.":"");
 return {available:!reason,reason,detail:rule.detail};
}
export async function resetQuest(game,id){
 const info=questResetInfo(game,id);
 if(!info.available)return {ok:false,message:info.reason||"This quest hasn’t started."};
 const patches=rules[id].patch(game);
 if(game.player.completedQuests?.includes(id))patches.push([game.player,"completedQuests",game.player.completedQuests.filter(q=>q!==id)]);
 const before=patches.map(([object,key])=>[object,key,object[key],Object.hasOwn(object,key)]);
 game.questResetPending=true;
 try{
  for(const [object,key,value] of patches)object[key]=value;
  // Flush waits for older autosaves before writing the newly reset chapter.
  const saved=game.saves?.flush?await game.saves.flush():await game.saves?.save?.();
  if(saved===false)throw Error("quest reset save failed");
  if(id===ESSENCE_QUEST){syncRuneFocus(game);game.inventory?.render?.();}
  return {ok:true,message:id===ESSENCE_QUEST?"Quest reset. Revisit the wind-carved tablet to start again.":"Quest reset. Talk to the quest giver to start again."};
 }catch{
  for(const [object,key,value,existed] of before){if(existed)object[key]=value;else delete object[key];}
  return {ok:false,message:"The reset couldn’t be saved. Your quest progress was restored."};
 }finally{
  game.questResetPending=false;
 }
}
