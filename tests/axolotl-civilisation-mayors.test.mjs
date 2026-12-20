import test from "node:test";
import assert from "node:assert/strict";
import {captureCityMayor,mayorCaptureRoll,MAYOR_CAPTURE_CHANCE,MAYOR_RECRUIT_MS,recruitCapturedMayor,recruitedMayorName,rivalMayor,restoreMayorCaptives,isMayorHeld,releaseMayor,scheduleMayorRecruitment,advanceMayorCaptives,rescueMayors,restoreCapturedHero,returnRescuedHeroes} from "../script/axolotl-civilisation-mayors.mjs";
const capital={kind:"player",id:1,name:"Willowfin"}, rival={kind:"rival",id:"rival-1",name:"Marshwatch"};
const other={kind:"rival",id:"rival-2",name:"Moonfen"};
const at=1_000_000;
function time(a,b,succeeds,start=at){for(let i=start;i<start+1000;i++)if((mayorCaptureRoll(a,b,i)<MAYOR_CAPTURE_CHANCE)===succeeds)return i;throw Error("No matching roll");}
const win={mode:"solo",kind:"attack",won:true,attackingSurvivors:{warrior:2},defendingSurvivors:{},attacker:capital,defender:rival,at:time(capital,rival,true)};
test("capture chance is stable and misses on the same battle after reload",()=>{
 const campaign={},miss={...win,at:time(capital,rival,false)};
 const ratio=Array.from({length:4000},(_,i)=>mayorCaptureRoll(capital,rival,at+i)).filter(r=>r<MAYOR_CAPTURE_CHANCE).length/4000;
 assert.ok(ratio>.22&&ratio<.28,ratio);
 assert.equal(captureCityMayor(campaign,miss),null);
 assert.equal(captureCityMayor(JSON.parse(JSON.stringify(campaign)),miss),null);
 const capture=captureCityMayor(campaign,win);
 assert.equal(capture.status,"held");
 assert.equal(capture.mayor.name,rivalMayor(rival).name);
 assert.deepEqual(restoreMayorCaptives(JSON.parse(JSON.stringify(campaign.mayorCaptives))),[capture]);
 assert.equal(captureCityMayor(campaign,{...win,at:time(capital,rival,true,win.at+1)}),null);
});
test("only a genuine army victory can capture a city mayor",()=>{
 const blocked=[{mode:"multiplayer"},{kind:"scout"},{kind:"resource"},{kind:"dungeon"},{won:false},{attackingSurvivors:{}},{attackingSurvivors:{scout:1}},{defendingSurvivors:{warrior:1}},{defendingSurvivors:undefined},{wallRemaining:1},{defender:{kind:"dungeon",id:"1",name:"Dungeon"}}];
 for(const opts of blocked)assert.equal(captureCityMayor({}, {...win,...opts}),null);
});
test("mayor recruitment takes 24 game-hours and waits until a hero slot is free",()=>{
 const campaign={},capture=captureCityMayor(campaign,win),now=win.at;
 const pending=scheduleMayorRecruitment(campaign,capture.id,now);
 assert.equal(pending.recruitAt,now+MAYOR_RECRUIT_MS);
 assert.equal(scheduleMayorRecruitment(campaign,capture.id,now+30),null);
 const state={buildings:{tavern:1},heroes:{reed:{xp:2,role:"idle"}}},recruit=r=>recruitCapturedMayor(r,state,1);
 assert.deepEqual(advanceMayorCaptives(campaign,pending.recruitAt-1,recruit),[]);
 assert.deepEqual(advanceMayorCaptives(campaign,pending.recruitAt,recruit),[]);
 assert.equal(campaign.mayorCaptives[0].status,"recruiting");
 state.buildings.tavern=2;
 const [record]=advanceMayorCaptives(campaign,pending.recruitAt+10,recruit);
 assert.equal(record.status,"recruited");
 assert.notEqual(record.recruited.heroId,"reed");
 assert.ok(state.heroes[record.recruited.heroId].xp>0);
 assert.equal(recruitedMayorName(campaign,1,record.recruited.heroId),capture.mayor.name);
 assert.equal(captureCityMayor(campaign,{...win,at:time(capital,rival,true,pending.recruitAt+20)}),null);
});
test("released rivals can be captured again without reusing the same battle event",()=>{
 const campaign={},capture=captureCityMayor(campaign,win);
 scheduleMayorRecruitment(campaign,capture.id,win.at);
 assert.equal(releaseMayor(campaign,capture.id,win.at+100).status,"released");
 assert.equal(captureCityMayor(campaign,win),null);
 const next=captureCityMayor(campaign,{...win,at:time(capital,rival,true,win.at+200)});
 assert.ok(next&&next.id!==capture.id);
 assert.equal(next.mayor.name,capture.mayor.name);
});
test("NPC raid removes the actual mayor, rescue returns preserved XP and points, and no alternate raid fabricates a rescue",()=>{
 const campaign={},state={buildings:{tavern:2},heroes:{reed:{xp:400,baseLevel:1,role:"mayor",points:{attack:2,politics:1,intelligence:1}},ink:{xp:25,role:"idle"}}};
 const capture=captureCityMayor(campaign,{...win,kind:"raid",attacker:rival,defender:capital,defenderState:state,at:time(rival,capital,true)});
 assert.equal(state.heroes.reed,undefined);
 assert.equal(isMayorHeld(campaign,capital.id,"reed"),true);
 assert.equal(capture.mayor.xp,400);
 assert.equal(releaseMayor(campaign,capture.id,win.at+1000),null);
 const rescue={...win,at:win.at+2000,returnHero:r=>restoreCapturedHero(r,state)};
 assert.deepEqual(rescueMayors(campaign,{...rescue,won:false}),[]);
 assert.deepEqual(rescueMayors(campaign,{...rescue,defender:other}),[]);
 const [rescued]=rescueMayors(campaign,rescue);
 assert.equal(rescued.status,"rescued");
 assert.equal(isMayorHeld(campaign,capital.id,"reed"),false);
 assert.deepEqual(state.heroes.reed,{xp:400,baseLevel:1,role:"idle",points:{attack:2,politics:1,intelligence:1}});
});
test("rescued hero data remains durable if no surviving city can receive the hero yet",()=>{
 const campaign={},state={heroes:{reed:{xp:100,role:"mayor"}}};
 captureCityMayor(campaign,{...win,kind:"raid",attacker:rival,defender:capital,defenderState:state,at:time(rival,capital,true)});
 const [rescued]=rescueMayors(campaign,{...win,at:win.at+2000,returnHero:r=>restoreCapturedHero(r,state)});
 assert.equal(rescued.returnPending,true);
 assert.equal(isMayorHeld(campaign,1,"reed"),true);
 state.buildings={tavern:1};
 assert.equal(returnRescuedHeroes(campaign,r=>restoreCapturedHero(r,state)),1);
 assert.equal(state.heroes.reed.xp,100);
 assert.equal(isMayorHeld(campaign,1,"reed"),false);
});
test("winning NPC raids rescue that city's held mayor and cancel pending theft",()=>{
  const campaign={},captive=captureCityMayor(campaign,win);
  scheduleMayorRecruitment(campaign,captive.id,win.at);
  const raid={...win,kind:"raid",attacker:rival,defender:capital,at:win.at+10000};
  assert.deepEqual(rescueMayors(campaign,{...raid,attacker:other}),[]);
  assert.deepEqual(rescueMayors(campaign,{...raid,defender:{...capital,id:2}}),[]);
  const [rescued]=rescueMayors(campaign,raid);
  assert.equal(rescued.status,"rescued");
  assert.equal(rescued.recruitAt,undefined);
  assert.equal(rescued.returnPending,undefined);
  assert.equal(campaign.mayorCaptives.length,1);
  assert.equal(advanceMayorCaptives(campaign,raid.at+MAYOR_RECRUIT_MS,()=>{throw Error("rescued mayor must never be recruited");}).length,0);
});
