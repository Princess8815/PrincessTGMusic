import test from "node:test";
import assert from "node:assert/strict";
import {BOARDWALK_CHAPTER,parkQuestAction,parkJournal,parkProgress,creditParkRide,creditParkGame} from "../rpg/script/theme-park-quest.js";
const game=()=>({player:{completedQuests:[],skills:{}},world:{items:{}},featureState:{},notify(){},renderQuest(){}});
test("the park's first chapter works at level one, in order, without handing over ownership",()=>{
 const g=game();assert.equal(parkJournal(g).status,"unstarted");
 parkQuestAction(g,"sealed-letter");assert.equal(parkProgress(g).stage,0);
 assert.equal(parkQuestAction(g,"keeper-iris").heading,"Iris Tidemark");assert.equal(parkJournal(g).parkTarget,"brass-ticket");
 parkQuestAction(g,"night-ledger");assert.equal(parkProgress(g).stage,1);
 for(const id of ["brass-ticket","night-ledger","sealed-letter"])parkQuestAction(g,id);
 assert.equal(parkProgress(g).stage,4);assert.equal(parkQuestAction(g,"keeper-iris").complete,true);
 assert.equal(parkQuestAction(g,"keeper-iris").complete,undefined);assert.deepEqual(g.player.completedQuests,[BOARDWALK_CHAPTER]);
 assert.equal(parkJournal(g).status,"completed");assert.match(parkJournal(g).notes.join(" "),/still missing/);
 assert.equal(parkQuestAction(g,"founders-signal").heading,"The Founder’s Lantern");assert.equal(parkProgress(g).signal,true);
 assert.match(parkJournal(g).notes.at(-1),/Whose name/);
});
test("replaying the same attractions never inflates unique achievements",()=>{
 const g=game();
 for(let i=0;i<4;i++){creditParkRide(g,"star-coaster");creditParkGame(g,{id:"lanterns",won:i>1});}
 assert.equal(g.featureState.achievements.counts.parkRides,4);assert.equal(g.featureState.achievements.counts.parkRideVariety,1);
 assert.equal(g.featureState.achievements.counts.parkGameVariety,1);assert.equal(g.featureState.achievements.counts.parkGameWins,1);
});
