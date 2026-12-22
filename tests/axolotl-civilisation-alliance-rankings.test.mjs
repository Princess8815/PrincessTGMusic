import test from "node:test";
import assert from "node:assert/strict";
import {soloAllianceStandings} from "../script/axolotl-civilisation-solo-diplomacy.mjs";
import {createSoloAi,soloAllianceAction,advanceSoloAi} from "../script/axolotl-civilisation-solo-ai.mjs";

test("rank sums real current members once, not join thresholds or per-city scores, with stable competition ties",()=>{
 const game={playerAlliance:"b",rivals:[{id:"one",prestige:50},{id:"two",prestige:150},{id:"three",prestige:100}],alliances:[
  {id:"a",name:"Alpha",members:["one","one","two","missing"],prestige:999999},
  {id:"b",name:"Beta",members:["three","one"],prestige:0},
  {id:"c",name:"Gamma",members:[],prestige:500}]};
 const rows=soloAllianceStandings(game,100);
 assert.deepEqual(rows.map(r=>[r.id,r.prestige,r.members,r.rank,r.mine]),[["a",200n,2,1,false],["b",200n,2,1,true],["c",0n,0,3,false]]);
 game.playerAlliance=null; assert.deepEqual(soloAllianceStandings(game,100).map(r=>[r.id,r.prestige,r.members]),[["a",200n,2],["b",100n,1],["c",0n,0]]);
 game.rivals[2].prestige=500;assert.equal(soloAllianceStandings(game,100)[0].id,"b");
});
test("existing campaign join/leave/found and real NPC advancement update totals without persisting a new score",()=>{
 const at=1000000,game=createSoloAi("easy",at),stats={prestige:2000,embassyLevel:2,townHall:2,troops:10};
 const original=soloAllianceStandings(game,stats.prestige),reed=original.find(r=>r.id==="reed-pact");
 assert.ok(soloAllianceAction(game,"join",{id:"reed-pact"},{stats,now:at}).ok);
 const joined=soloAllianceStandings(game,stats.prestige).find(r=>r.id==="reed-pact");
 assert.equal(joined.prestige,reed.prestige+2000n);assert.equal(joined.members,reed.members+1);
 assert.ok(soloAllianceAction(game,"leave",{},{stats,now:at}).ok);assert.deepEqual(soloAllianceStandings(game,stats.prestige),original);
 assert.ok(soloAllianceAction(game,"found",{name:"Axolotl League"},{stats,now:at}).ok);
 assert.equal(soloAllianceStandings(game,stats.prestige).find(r=>r.mine).prestige,2000n);
 const before=soloAllianceStandings(game,stats.prestige).find(r=>r.id==="reed-pact").prestige;
 advanceSoloAi(game,at+60*60_000,{stats});
 assert.ok(soloAllianceStandings(game,stats.prestige).find(r=>r.id==="reed-pact").prestige>before);
 assert.ok(game.alliances.every(a=>typeof a.prestige==="number"),"entry requirements unchanged");
});
test("exact combined totals above JS safe integer limit remain sortable",()=>{
 const game={playerAlliance:"a",rivals:[{id:"npc",prestige:1_000_000_000}],alliances:[{id:"a",name:"Alpha",members:["npc"]}]};
 assert.equal(soloAllianceStandings(game,Number.MAX_SAFE_INTEGER)[0].prestige,BigInt(Number.MAX_SAFE_INTEGER)+1_000_000_000n);
});
