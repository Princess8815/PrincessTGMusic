import test from "node:test";
import assert from "node:assert/strict";
import {canResetQuest,resetQuest,replayOldFinHandIn} from "../rpg/script/quest-reset.js";
import {completeFisherQuest} from "../rpg/script/fisher-quest.js";
const fin="fishermens_lost_rod",mayor="mayors_rat_problem";
function game(save=true){
 const player={completedQuests:[fin,mayor,"abyssal_king_collectible"]};
 return {active:true,adminTest:{allowed:true},saves:{uid:"admin",auth:{currentUser:{uid:"admin"}},save:async()=>save},
 player,featureState:{other:{keep:true}},fisherQuest:{stage:7,kills:5,highestClear:3},ratQuest:{stage:3,highestClear:2,lastLampAt:42},
 inventory:{slots:[{id:"broken_fishing_rod",quantity:1}],count(id){return this.slots.filter(s=>s.id===id).length;},exchange(){this.slots=[];return true;},render(){}},dungeonRewards:{broken_fishing_rod:1,wood:4},renderQuest(){}};
}
test("only current signed-in admins can reset",async()=>{
 const g=game();
 g.saves.auth.currentUser.uid="different";assert.equal(await resetQuest(g,fin),false);
 g.saves.auth.currentUser.uid="admin";g.adminTest.allowed=false;assert.equal(canResetQuest(g,fin),false);
 g.adminTest.allowed=true;assert.equal(canResetQuest(g,"abyssal_king_collectible"),false);
});
test("Old Fin reset preserves unrelated completion and remembers first completion for reward safety",async()=>{
 const g=game();assert.equal(await resetQuest(g,fin),true);
 assert.equal(g.fisherQuest.stage,0);assert.equal(g.fisherQuest.highestClear,0);
 assert.deepEqual(g.player.completedQuests,[mayor,"abyssal_king_collectible"]);
 assert.deepEqual(g.featureState.questResetArchive[fin],{best:3});
 assert.deepEqual(g.dungeonRewards,{wood:4});
 let outputs;g.fisherQuest.stage=5;g.player.equipment={get:()=>({id:"fishing_rod"}),slots:{}};
 g.inventory.count=()=>1;g.inventory.exchange=(_,o)=>{outputs=o;return true;};
 g.tools={refresh(){}};g.equipmentHUD={render(){}};g.notify=()=>{throw Error("stop before DOM");};
 assert.throws(()=>completeFisherQuest(g),/stop before DOM/);
 assert.deepEqual(outputs,[]);assert.equal(g.fisherQuest.stage,7);assert.equal(g.fisherQuest.highestClear,3);
});
test("mayor reset preserves lamp cooldown and failed saves revert",async()=>{
 const g=game();assert.equal(await resetQuest(g,mayor),true);assert.equal(g.ratQuest.stage,0);assert.equal(g.ratQuest.lastLampAt,42);
 const bad=game(false);assert.equal(await resetQuest(bad,fin),false);
 assert.equal(bad.fisherQuest.stage,7);assert.equal(bad.inventory.count("broken_fishing_rod"),1);assert.equal(bad.featureState.questResetArchive,undefined);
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
