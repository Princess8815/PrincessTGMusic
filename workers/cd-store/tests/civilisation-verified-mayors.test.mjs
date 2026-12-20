import test from "node:test";
import assert from "node:assert/strict";
import {applyVerifiedMayorBattle,advanceVerifiedMayors,verifiedMayorCommand} from "../civilisation-verified-mayors.mjs";
import {MAYOR_RECRUIT_MS,mayorCaptureRoll} from "../../../script/axolotl-civilisation-mayors.mjs";
const player={kind:"player",id:1,name:"City 1"}, rival={kind:"rival",id:"rival-1",name:"Glimmershore"};
const win={won:true,attackers:{warrior:20},defenders:{warrior:0},wallHp:0};
const atFor=(a,b,match)=>{for(let n=10_000;n<11_000;n++)if(match(mayorCaptureRoll(a,b,n)))return n;throw Error("No matching deterministic roll");};
function prep(){
 const state={buildings:{tavern:1},city:{base:{tavern:1},levels:{feastingHall:2},lots:{}},heroes:{},economyVersion:17};
 return {state,progress:{cities:[{uid:1,state}],heroLoyalty:{},mayorCaptives:[]}};
}
test("only successful and breached battles can take a captive, whose recruitment stays in game time",()=>{
 const {state,progress}=prep(), at=atFor(player,rival,v=>v<.25);
 const orders=battle=>applyVerifiedMayorBattle(progress,{at,kind:"attack",attacker:player,defender:rival,battle});
 assert.equal(orders({...win,wallHp:10}).length,0);
 assert.equal(orders(win).length,1);
 const [held]=progress.mayorCaptives;
 assert.equal(verifiedMayorCommand(progress,"recruitMayor","invented",at),false);
 assert.equal(verifiedMayorCommand(progress,"recruitMayor",held.id,at),true);
 advanceVerifiedMayors(progress,at+MAYOR_RECRUIT_MS-1);
 assert.equal(Object.keys(state.heroes).length,0);
 advanceVerifiedMayors(progress,at+MAYOR_RECRUIT_MS);
 const [recruited]=progress.mayorCaptives;
 assert.equal(recruited.status,"recruited");
 assert.ok(state.heroes[recruited.recruited.heroId]);
 assert.equal(progress.heroLoyalty[1][recruited.recruited.heroId].loyalty,0);
 assert.equal(verifiedMayorCommand(progress,"releaseMayor",held.id,at+MAYOR_RECRUIT_MS),false);
});
test("a captured player mayor can be rescued with exact XP and no automatic appointment",()=>{
 const {state,progress}=prep(), at=atFor(rival,player,v=>v<.25);
 state.heroes.reed={xp:100,role:"mayor",points:{politics:1,attack:0,intelligence:0}};
 assert.equal(applyVerifiedMayorBattle(progress,{at,kind:"raid",attacker:rival,defender:player,defenderState:state,battle:win}).length,1);
 assert.equal(state.heroes.reed,undefined);
 const [held]=progress.mayorCaptives;
 assert.equal(verifiedMayorCommand(progress,"releaseMayor",held.id,at+1),false);
 applyVerifiedMayorBattle(progress,{at:at+1,kind:"attack",attacker:player,defender:rival,battle:win});
 assert.equal(progress.mayorCaptives[0].status,"rescued");
 assert.equal(state.heroes.reed.xp,100);
 assert.equal(state.heroes.reed.role,"idle");
});
