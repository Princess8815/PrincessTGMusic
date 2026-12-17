import test from "node:test";
import assert from "node:assert/strict";
import {questResetInfo,resetQuest,canResetQuest,replayOldFinHandIn} from "../rpg/script/quest-reset.js";
import {ESSENCE_QUEST,essenceQuestStage,RUNE_STAGE} from "../rpg/script/essence-quest.js";
import {BOARDWALK_CHAPTER,parkProgress} from "../rpg/script/theme-park-quest.js";
import {RAT_QUEST} from "../rpg/script/mayor-quest.js";
import {QuestLog} from "../rpg/script/quest-log.js";

const FISHER="fishermens_lost_rod";
function fixture(){
 const g={active:true,world:{},scene:{id:"outside"},player:{completedQuests:[ESSENCE_QUEST,BOARDWALK_CHAPTER,RAT_QUEST],arcaneLocator:"air",coins:123,x:15,y:30,skills:{mining:40}},
  featureState:{essenceQuest:{stage:7},themePark:{stage:5,signal:true,rides:["star-coaster"],games:["ring-toss"],wins:["ring-toss"]},arcaneCrafting:{xp:"250"}},
  inventory:{count:()=>0},fisherQuest:{stage:1,kills:4,highestClear:0},ratQuest:{stage:3,introduced:true,highestClear:3,lastLampAt:400},
  essenceTrialRun:{},achievementProgress:{parkQuest:1},bank:{stacks:{}},dungeonRewards:{},
  saves:{flushed:0,async flush(){this.flushed++;return true;}}};
 return g;
}
test("reset is saved, restarts just the selected quest, and removes only its quest point",async()=>{
 const g=fixture(),player=g.player,items=g.inventory;
 assert.equal((await resetQuest(g,ESSENCE_QUEST)).ok,true);
 assert.equal(essenceQuestStage(g),0);assert.equal(g.essenceTrialRun,null);assert.equal(g.player.arcaneLocator,null);
 assert.deepEqual(g.player.completedQuests,[BOARDWALK_CHAPTER,RAT_QUEST]);
 assert.deepEqual({coins:player.coins,skills:player.skills,x:player.x,y:player.y},{coins:123,skills:{mining:40},x:15,y:30});
 assert.equal(items,g.inventory);assert.equal(g.featureState.arcaneCrafting.xp,"250");
 assert.equal(g.featureState.themePark.stage,5);assert.equal(g.saves.flushed,1);
 assert.equal((await resetQuest(g,ESSENCE_QUEST)).ok,false);
});
test("Boardwalk and Mayor replay keep accumulated attendance, achievements, difficulty and cooldown records",async()=>{
 const g=fixture();
 assert.equal((await resetQuest(g,BOARDWALK_CHAPTER)).ok,true);
 assert.deepEqual(parkProgress(g),{stage:0,signal:false,rides:["star-coaster"],games:["ring-toss"],wins:["ring-toss"]});
 assert.equal(g.achievementProgress.parkQuest,1);
 assert.equal((await resetQuest(g,RAT_QUEST)).ok,true);
 assert.deepEqual(g.ratQuest,{stage:0,introduced:true,highestClear:3,lastLampAt:400});
 assert.deepEqual(g.player.completedQuests,[ESSENCE_QUEST]);
});
test("Fisher can restart early but reset can't revoke the fishing unlock or duplicate the rod",async()=>{
 const g=fixture();
 g.dungeonRewards.broken_fishing_rod=1;
 assert.match(questResetInfo(g,FISHER).reason,/already recovered/);
 assert.equal((await resetQuest(g,FISHER)).ok,false);
 delete g.dungeonRewards.broken_fishing_rod;
 assert.equal((await resetQuest(g,FISHER)).ok,true);
 assert.deepEqual(g.fisherQuest,{stage:0,kills:0,highestClear:0});
 g.fisherQuest.stage=7;g.player.completedQuests.push(FISHER);
 assert.match(questResetInfo(g,FISHER).reason,/unlocks fishing/);
 assert.equal((await resetQuest(g,"abyssal_king_collectible")).ok,false);
});
test("reset refuses unsafe game states and rolls back if the write fails",async()=>{
 const g=fixture();
 for(const toggle of [
  on=>{g.scene.dungeon=on;},
  on=>{g.combat={hostile:()=>on};},
  on=>{g.saves.bankPending=on;},
  on=>{g.saves.blocked=on;},
  on=>{g.questResetPending=on;}
 ]){
  toggle(true);
  assert.equal((await resetQuest(g,ESSENCE_QUEST)).ok,false);
  assert.equal(essenceQuestStage(g),RUNE_STAGE.DONE);assert.equal(g.saves.flushed,0);
  toggle(false);
 }
 const features=g.featureState,completed=g.player.completedQuests,run=g.essenceTrialRun;
 g.saves.flush=async()=>false;
 assert.equal((await resetQuest(g,ESSENCE_QUEST)).ok,false);
 assert.equal(g.featureState,features);assert.equal(g.player.completedQuests,completed);
 assert.equal(g.essenceTrialRun,run);assert.equal(g.player.arcaneLocator,"air");
 assert.equal(g.questResetPending,false);
});
test("Quest Log Reset Quest requires a separate affirmative action and supports keeping progress",async()=>{
 class Node {
  children=[];dataset={};events={};textContent="";hidden=false;disabled=false;open=false;
  setAttribute(){} after(node){this.following=node;} append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
  addEventListener(event,fn){this.events[event]=fn;} showModal(){this.open=true;} close(){this.open=false;} focus(){}
 }
 const previous=globalThis.document,ids=new Map(),document={getElementById(id){if(!ids.has(id))ids.set(id,new Node());return ids.get(id);},createElement(){return new Node();},querySelector(){return null;}};
 globalThis.document=document;
 try{
  const g=fixture();g.clearKeys=()=>{};g.canvas=new Node();
  const log=new QuestLog(g);document.getElementById("quest-open").onclick();
  log.list.children.find(b=>b.dataset.questId===ESSENCE_QUEST).onclick();
  log.resetButton.onclick();
  assert.equal(log.confirmPanel.hidden,false);assert.equal(essenceQuestStage(g),RUNE_STAGE.DONE);
  log.cancelReset.onclick();
  assert.equal(log.confirmPanel.hidden,true);assert.equal(essenceQuestStage(g),RUNE_STAGE.DONE);
  log.resetButton.onclick();await log.confirmReset.onclick();
  assert.equal(essenceQuestStage(g),0);assert.equal(log.confirmPanel.hidden,true);
  assert.match(log.resetMessage.textContent,/Quest reset/);
 }finally{if(previous)globalThis.document=previous;else delete globalThis.document;}
});

import {completeFisherQuest} from "../rpg/script/fisher-quest.js";
const fin="fishermens_lost_rod",mayor="mayors_rat_problem";
function game(save=true){
 const player={completedQuests:[fin,mayor,"abyssal_king_collectible"]};
 return {active:true,world:{},scene:{id:"outside"},adminTest:{allowed:true},saves:{uid:"admin",auth:{currentUser:{uid:"admin"}},save:async()=>save},
 player,featureState:{other:{keep:true}},fisherQuest:{stage:7,kills:5,highestClear:3},ratQuest:{stage:3,highestClear:2,lastLampAt:42},
 inventory:{slots:[{id:"broken_fishing_rod",quantity:1}],count(id){return this.slots.filter(s=>s.id===id).length;},exchange(){this.slots=[];return true;},render(){}},dungeonRewards:{broken_fishing_rod:1,wood:4},renderQuest(){}};
}
test("First Roots reset requires the current signed-in admin",async()=>{
 const g=game(),id="willowfin_first_roots";let calls=0;
 g.tutorial={async restartOpening(){calls++;return true;}};
 g.saves.auth.currentUser.uid="different";assert.equal((await resetQuest(g,id)).ok,false);
 g.saves.auth.currentUser.uid="admin";g.adminTest.allowed=false;assert.equal((await resetQuest(g,id)).ok,false);
 g.adminTest.allowed=true;assert.equal((await resetQuest(g,"abyssal_king_collectible")).ok,false);
 assert.equal(calls,0);assert.equal(canResetQuest(g,id),true);assert.equal((await resetQuest(g,id)).ok,true);assert.equal(calls,1);
});
test("ordinary reset never revokes a completed Old Fin unlock, even for an admin",async()=>{
 const g=game(), before=structuredClone({fisher:g.fisherQuest,features:g.featureState,completed:g.player.completedQuests,rewards:g.dungeonRewards,slots:g.inventory.slots});
 const result=await resetQuest(g,fin);assert.equal(result.ok,false);assert.match(result.message,/unlocks fishing/);
 assert.deepEqual({fisher:g.fisherQuest,features:g.featureState,completed:g.player.completedQuests,rewards:g.dungeonRewards,slots:g.inventory.slots},before);
});
test("mayor reset preserves lamp cooldown, and a rejected save restores the quest",async()=>{
 const g=game();assert.equal((await resetQuest(g,mayor)).ok,true);assert.equal(g.ratQuest.stage,0);assert.equal(g.ratQuest.lastLampAt,42);
 const bad=game(false),oldRat=bad.ratQuest,oldCompleted=bad.player.completedQuests;
 const result=await resetQuest(bad,mayor);assert.equal(result.ok,false);assert.match(result.message,/progress was restored/);
 assert.equal(bad.ratQuest,oldRat);assert.equal(bad.player.completedQuests,oldCompleted);assert.equal(bad.questResetPending,false);
});

test("preview checkpoint restores just the final hand-in and transfers tracking back to Coralie",async()=>{
 const g=game(),id="willowfin_first_roots";
 g.saves.sandbox=true;g.featureState[id]={stage:"fish",claims:["seeds","bronze"],met:["a","b","c","d","e"]};
 g.inventory.add=function(id,quantity){this.slots.push({id,quantity});return true;};
 g.tutorial={questId:id,get stage(){return g.featureState[id].stage;},syncPeople(){},checkEarly(){assert.equal(g.fisherQuest.stage,7);g.featureState[id].stage="oldFinDone";}};
 g.questLog={setTracking(id){this.tracked=id;}};
 assert.equal(await replayOldFinHandIn(g),true);
 assert.equal(g.fisherQuest.stage,5);assert.equal(g.fisherQuest.kills,5);
 assert.equal(g.questLog.tracked,fin);assert.equal(g.inventory.count("repaired_fishing_rod"),1);
 assert.equal(g.featureState[id].met.length,5);assert.deepEqual(g.featureState[id].claims,["seeds","bronze"]);
 assert.deepEqual(g.player.completedQuests,[mayor,"abyssal_king_collectible"]);
 g.player.equipment={get:()=>({id:"fishing_rod"}),slots:{}};
 let outputs;g.inventory.exchange=(_,o)=>{outputs=o;return true;};g.tools={refresh(){}};g.equipmentHUD={render(){}};g.notify=()=>{throw Error("stop before DOM");};
 assert.throws(()=>completeFisherQuest(g),/stop before DOM/);
 assert.deepEqual(outputs,[]);assert.equal(g.questLog.tracked,id);assert.equal(g.tutorial.stage,"oldFinDone");
});
test("failed checkpoint save rolls back the repaired rod and quest stages",async()=>{
 const g=game(false),id="willowfin_first_roots";
 g.saves.sandbox=true;g.featureState[id]={stage:"fish"};g.tutorial={syncPeople(){}};
 g.inventory.add=function(id,quantity){this.slots.push({id,quantity});return true;};
 assert.equal(await replayOldFinHandIn(g),false);assert.equal(g.fisherQuest.stage,7);assert.equal(g.featureState[id].stage,"fish");
 assert.equal(g.inventory.count("repaired_fishing_rod"),0);
 assert.equal(g.featureState.questResetArchive,undefined);
});
