import test from "node:test";
import assert from "node:assert/strict";
import {attackReportHasIntel,classicOpeningDistance,resolveDungeonBattle,MAX_BATTLE_ROUNDS} from "../script/axolotl-civilisation-battle.mjs";
import {resolveScouting} from "../script/axolotl-civilisation-scouting.mjs";
import {restoreCivilisation,serializeCivilisation,advanceCivilisation} from "../script/axolotl-civilisation-core.mjs";
test("the 10% threshold counts the whole defending army, not wall damage or one troop type",()=>{
 assert.equal(attackReportHasIntel({archer:100,warrior:50},{archer:86,warrior:50}),false);
 assert.equal(attackReportHasIntel({archer:100,warrior:50},{archer:85,warrior:50}),true);
 assert.equal(attackReportHasIntel({archer:101},{archer:91}),false);
 assert.equal(attackReportHasIntel({},{}),true);
});
test("Classic scouts that are wiped never report intel, even after killing 10% of defenders",()=>{
 const result=resolveScouting({classic:true,attackers:{scout:10},defenders:{scout:100,archer:259},attackerInformatics:6,defenderInformatics:6});
 assert.equal(result.attackerSurvivors,0);
 assert.equal(result.defenderLosses,10);
 assert.equal(result.attackReport.intel,null);
 assert.equal(result.defenseReport.eliminated,10);
});
test("Classic combat research affects interception while Informatics only changes report detail",()=>{
 const args={classic:true,attackers:{scout:100},defenders:{scout:100}};
 assert.equal(resolveScouting({...args,attackerInformatics:10}).attackerSurvivors,0);
 const advanced=resolveScouting({...args,attackerTech:{militaryTradition:10},attackerInformatics:1});
 assert.ok(advanced.attackerSurvivors>0);
 assert.equal(advanced.attackReport.intel.level,1);
});
test("a closed gate preserves the city's scouts; low Informatics bands and level-ten exact figures differ",()=>{
 const args={classic:true,gatesOpen:false,attackers:{scout:1},defenders:{scout:100,archer:259},details:{wallHp:12000,forts:{trap:130},tech:{archery:3}}};
 const low=resolveScouting({...args,attackerInformatics:1});
 assert.equal(low.attackerSurvivors,1);
 assert.equal(low.defenderLosses,0);
 assert.deepEqual(low.defenseReport,{sent:1,eliminated:0,defending:0,lost:0,survived:0});
 assert.deepEqual(low.attackReport.intel.troops.find(t=>t.id==="archer"),{id:"archer",min:250,max:499,band:"Throng"});
 assert.equal(low.attackReport.intel.wallHp,undefined);
 const high=resolveScouting({...args,attackerInformatics:10}).attackReport.intel;
 assert.deepEqual(high.troops,[{id:"scout",count:100},{id:"archer",count:259}]);
 assert.deepEqual(high.fortifications,[{id:"trap",count:130}]);
 assert.equal(high.wallHp,12000);
 assert.deepEqual(high.research,{archery:3});
});
test("scouting an unoccupied valley needs matching Informatics and enough scouts",()=>{
 const args={classic:true,defenders:{warrior:25},valleyLevel:3};
 assert.equal(resolveScouting({...args,attackers:{scout:29},attackerInformatics:3}).attackReport.intel,null);
 assert.equal(resolveScouting({...args,attackers:{scout:30},attackerInformatics:2}).attackReport.intel,null);
 assert.equal(resolveScouting({...args,attackers:{scout:30},attackerInformatics:3}).attackReport.intel.troops[0].band,"Pack");
});
test("Classic fortifications set opening lines and battles still stop after 100 rounds",()=>{
 assert.equal(classicOpeningDistance(1200,1200,{abatis:1},10),5000);
 assert.equal(classicOpeningDistance(1200,1200,{archerTower:1},10),1885);
 const battle=resolveDungeonBattle({classic:true,attackers:{worker:1},defenders:{},wallHp:1000000,forts:{abatis:1}});
 assert.equal(battle.openingDistance,5000);
 assert.equal(battle.rounds,MAX_BATTLE_ROUNDS);
 assert.equal(battle.won,false);
 assert.equal(battle.attackers.worker,1);
 assert.equal(battle.forts.abatis,1);
});
test("redacted solo battle remains redacted after reload, and each city keeps its own gate setting",()=>{
 const time=1_000_000, options={upgradeAcademy:true,classicResources:true,classicHousing:true};
 const raw={economyVersion:17,gatesOpen:false,expeditions:{march:{level:1,arrivesAt:time+1000,troops:{warrior:1}},stages:{1:{troops:{warrior:1000},wallHp:0}}}};
 const state=restoreCivilisation(raw,time,options);
 assert.equal(state.gatesOpen,false);
 advanceCivilisation(state,time+1000,{unlimitedOffline:true});
 const report=state.expeditions.lastBattle;
 assert.equal(report.enemyIntel,false);
 assert.equal(Object.hasOwn(report,"enemyBefore"),false);
 const copy=restoreCivilisation(serializeCivilisation(state),time+1000,options);
 assert.equal(copy.gatesOpen,false);
 assert.equal(copy.expeditions.lastBattle.enemyIntel,false);
 assert.equal(restoreCivilisation(null,time,options).gatesOpen,true);
});
