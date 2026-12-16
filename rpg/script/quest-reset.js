import {TUTORIAL_ID} from "./willowfin-tutorial.js";
import {QUEST_ID,questState} from "./fisher-quest.js";
import {RAT_QUEST,ratState} from "./mayor-quest.js";
export function canResetQuest(g,id){
 const s=g.saves;
 return [TUTORIAL_ID,QUEST_ID,RAT_QUEST].includes(id)&&Boolean(g.active&&g.adminTest?.allowed&&s?.uid&&s.auth?.currentUser?.uid===s.uid&&!s.blocked);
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
