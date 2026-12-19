import test from "node:test";
import assert from "node:assert/strict";
import {BOARDWALK_CHAPTER,parkQuestAction,parkActionChoice,parkJournal,parkProgress,creditParkRide,creditParkGame} from "../rpg/script/theme-park-quest.js";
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

test("clue previews describe the prop before its quest step without giving away the active clue",()=>{
 const g=game(),previews=[
  ["brass-ticket","Brass Admission Ticket",/punched corner/,/AFTER CLOSING|disappeared/i],
  ["night-ledger","Night Attendant's Ledger",/red ribbon/,/EMPTY|Juniper|private dock/],
  ["sealed-letter","Sealed Letter",/wax seal/,/other key|boat|bell/i]
 ];
 for(const [id,name,detail,spoiler] of previews){
  const look=parkQuestAction(g,id);
  assert.equal(look.heading,name);
  assert.equal(look.silent,true);
  assert.match(look.body,detail);
  assert.doesNotMatch(look.body,spoiler);
  assert.match(look.hint,/Iris Tidemark/);
  assert.equal(parkProgress(g).stage,0);
 }
 parkQuestAction(g,"keeper-iris");
 const earlyLedger=parkQuestAction(g,"night-ledger");
 assert.match(earlyLedger.hint,/brass ticket/);
 assert.equal(parkProgress(g).stage,1);
 const ticket=parkQuestAction(g,"brass-ticket");
 assert.equal(ticket.voice,"park-clue-ticket");
 assert.match(ticket.body,/AFTER CLOSING/);
 assert.equal(parkProgress(g).stage,2);
 const ledger=parkQuestAction(g,"night-ledger");
 assert.equal(ledger.voice,"park-clue-ledger");
 assert.match(ledger.body,/EMPTY/);
 assert.equal(parkProgress(g).stage,3);
 const letter=parkQuestAction(g,"sealed-letter");
 assert.equal(letter.voice,"park-clue-letter");
 assert.match(letter.body,/other key/);
 assert.equal(parkProgress(g).stage,4);
});

test("the old signal has a visible socket but only activates with the Founder's Lantern",()=>{
 const g=game();
 assert.equal(parkActionChoice(g,"founders-signal"),null);
 assert.match(parkQuestAction(g,"founders-signal").hint,/dark signal glass/);
 assert.equal(parkProgress(g).signal,false);
 for(const id of ["keeper-iris","brass-ticket","night-ledger","sealed-letter","keeper-iris"])parkQuestAction(g,id);
 const choice=parkActionChoice(g,"founders-signal");
 assert.equal(choice.button,"Raise the lantern");
 assert.match(choice.body,/carved socket/);
 assert.equal(parkProgress(g).signal,false);
 assert.equal(parkQuestAction(g,"founders-signal").voice,"park-signal-answer");
 assert.equal(parkActionChoice(g,"founders-signal"),null);
});
