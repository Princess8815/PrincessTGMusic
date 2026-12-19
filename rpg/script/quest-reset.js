import {TUTORIAL_ID} from "./willowfin-tutorial.js";
import {QUEST_ID,questState} from "./fisher-quest.js";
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
 if(id===TUTORIAL_ID)return {available:canResetQuest(game,id),reason:"Only staff may reset First Roots.",detail:"Restart the opening tutorial."};
 const rule=Object.hasOwn(rules,id)?rules[id]:null;
 if(!rule)return {available:false,reason:"This entry can’t be reset."};
 const stage=rule.stage(game);
 if(!stage&&!game.player?.completedQuests?.includes(id))return {available:false,reason:""};
 const reason=rule.restriction?.(game,stage)||
  (!game.active||!game.player||!game.world?"Load a character to reset a quest.":
   game.scene?.dungeon||game.scene?.essenceTrial||game.combat?.hostile?.()?"Leave combat or the dungeon first.":
   game.questResetPending||game.entering||game.leaving||game.sleeping||game.dying||game.doorTravel||
   game.dungeonVictoryPending||game.parkRideAnchor||game.arcadeRun||game.developer?.active||game.developer?.busy||
   game.adminTest?.busy||game.saves?.blocked||game.saves?.resetting||game.saves?.deathPending||game.saves?.bankPending?
    "Finish the current activity before resetting a quest.":"");
 return {available:!reason,reason,detail:rule.detail};
}
export async function resetQuest(game,id){
 if(id===TUTORIAL_ID){if(!canResetQuest(game,id))return {ok:false,message:"Only staff may reset First Roots."};const ok=await game.tutorial.restartOpening();return {ok:!!ok,message:ok?"Tutorial restarted.":"The tutorial couldn’t be restarted."};}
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

export function canResetQuest(g,id){
 const s=g.saves;
 return [TUTORIAL_ID,QUEST_ID,RAT_QUEST].includes(id)&&Boolean(g.active&&g.adminTest?.allowed&&s?.uid&&s.auth?.currentUser?.uid===s.uid&&!s.blocked);
}
// Restricted to local preview testing.
export function canReplayOldFinHandIn(g){
 const s=g.saves,p=g.player,stage=g.featureState?.[TUTORIAL_ID]?.stage;
 return Boolean(g.active&&(s?.sandbox||s?.uid&&g.adminTest?.allowed&&["localhost","127.0.0.1"].includes(globalThis.location?.hostname))&&!s.blocked&&(!s.uid||s.auth?.currentUser?.uid===s.uid)&&p?.completedQuests?.includes(QUEST_ID)&&g.fisherQuest?.stage===7&&["oldFin","oldFinDone","fishIntro","fish","fishDone"].includes(stage));
}
export async function replayOldFinHandIn(g){
 const s=g.saves,p=g.player,f=g.featureState,i=g.inventory,id="repaired_fishing_rod";
 if(!canReplayOldFinHandIn(g)||s.pending||s.bankPending||s.deathPending||s.resetting||g.questResetBusy||g.scene?.dungeon||g.combat?.hostile?.()||g.developer?.active||g.dying||g.rangeRun)return false;
 g.questResetBusy=true;
 try{
  const previous={completed:p.completedQuests,quest:g.fisherQuest,tutorial:f[TUTORIAL_ID],archive:f.questResetArchive,slots:structuredClone(i.slots)};
  if(!i.count(id)&&!i.add(id,1))return false;
  f.questResetArchive={...previous.archive,[QUEST_ID]:{best:Math.max(previous.quest.highestClear??0,previous.archive?.[QUEST_ID]?.best??0)}};
  p.completedQuests=previous.completed.filter(q=>q!==QUEST_ID);
  g.fisherQuest=questState({...previous.quest,stage:5});
  f[TUTORIAL_ID]={...previous.tutorial,stage:"oldFin"};
  let saved=false;try{saved=await s.save();}catch{}
  if(g.player!==p||g.featureState!==f)return saved;
  if(!saved){
   p.completedQuests=previous.completed;g.fisherQuest=previous.quest;f[TUTORIAL_ID]=previous.tutorial;
   if(previous.archive)f.questResetArchive=previous.archive;else delete f.questResetArchive;
   i.slots=previous.slots;i.render();
  }
  g.tutorial.syncPeople();g.renderQuest();
  if(saved){g.questLog?.setTracking?.(QUEST_ID);g.renderQuest();}
  return saved;
 }finally{g.questResetBusy=false;}
}
