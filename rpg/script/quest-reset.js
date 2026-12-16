import {TUTORIAL_ID} from "./willowfin-tutorial.js";
import {QUEST_ID,questState} from "./fisher-quest.js";
import {RAT_QUEST,ratState} from "./mayor-quest.js";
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
  if(saved){g.questLog.setTracking(QUEST_ID);g.renderQuest();}
  return saved;
 }finally{g.questResetBusy=false;}
}
export async function resetQuest(g,id){
 const s=g.saves,p=g.player;
 if(!canResetQuest(g,id)||!p||s.pending||s.bankPending||s.deathPending||s.resetting||g.questResetBusy||g.scene?.dungeon||g.combat?.hostile?.()||g.developer?.active||g.dying||g.rangeRun)return false;
 g.questResetBusy=true;
 try{
  if(id===TUTORIAL_ID)return await g.tutorial.restartOpening();
  const f=g.featureState,i=g.inventory,rodIds=["broken_fishing_rod","repaired_fishing_rod"];
  const previous={completed:p.completedQuests,old:g.fisherQuest,rat:g.ratQuest,archive:f.questResetArchive,slots:structuredClone(i.slots),rewards:g.dungeonRewards};
  const completed=previous.completed??[],q=id===QUEST_ID?previous.old:previous.rat;
  if(!q?.stage)return false;
  if(id===QUEST_ID){
   const cost=rodIds.map(id=>({id,quantity:i.count(id)})).filter(x=>x.quantity);
   if(cost.length&&!i.exchange(cost,[]))return false;
   g.dungeonRewards={...g.dungeonRewards};for(const id of rodIds)delete g.dungeonRewards[id];
   g.fisherQuest=questState(null);
  }else g.ratQuest=ratState({lastLampAt:previous.rat.lastLampAt});
  if(completed.includes(id)||previous.archive?.[id])f.questResetArchive={...previous.archive,[id]:{best:Math.max(previous.archive?.[id]?.best??0,q.highestClear??0)}};
  p.completedQuests=completed.filter(q=>q!==id);
  let saved=false;try{saved=await s.save();}catch{}
  if(!saved&&g.player===p&&g.featureState===f&&s.auth?.currentUser?.uid===s.uid){
   p.completedQuests=previous.completed;g.fisherQuest=previous.old;g.ratQuest=previous.rat;
   if(previous.archive)f.questResetArchive=previous.archive;else delete f.questResetArchive;
   if(id===QUEST_ID){i.slots=previous.slots;i.render();g.dungeonRewards=previous.rewards;}
  }
  g.renderQuest();
  return saved;
 }finally{g.questResetBusy=false;}
}
