import test from "node:test";
import assert from "node:assert/strict";
import {scoutOrderCount,scoutingIntel,resolveScouting} from "../script/axolotl-civilisation-scouting.mjs";

test("scouting accepts only positive Scout counts and never any hero",()=>{
  for(const roster of [null,[],{}, {scout:0},{scout:-1},{scout:1.25},{scout:"10"},{scout:1_000_001},
    {scout:4,archer:1},{scout:4,unknown:0},{warrior:5}])assert.equal(scoutOrderCount(roster),0);
  assert.equal(scoutOrderCount({scout:5,archer:0},"brook"),0);
  assert.equal(scoutOrderCount({scout:5,archer:0},""),5);
  assert.equal(resolveScouting({attackers:{scout:100},hero:"hero"}),null);
  assert.equal(resolveScouting({attackers:{scout:100,batteringRam:1}}),null);
});

test("the attacker always gets an attempt report, but must remove at least ten percent to see intel",()=>{
  const base={defenders:{scout:100,archer:259},attackerInformatics:6,defenderInformatics:6};
  const below=resolveScouting({...base,attackers:{scout:9}});
  assert.deepEqual(below.attackReport,{sent:9,lost:9,survived:0,disclosed:false,intel:null});
  assert.equal(below.defenderLosses,9);
  assert.equal(below.attackReport.defenderLosses,undefined);
  const threshold=resolveScouting({...base,attackers:{scout:10}});
  assert.equal(threshold.attackReport.disclosed,true);
  assert.equal(threshold.defenderLosses,10);
  assert.equal(threshold.attackerSurvivors,0);
  assert.deepEqual(threshold.attackReport.intel.troops.find(t=>t.id==="archer"),{id:"archer",min:250,max:259});
  const fractions=resolveScouting({...base,attackers:{scout:10},defenders:{scout:101,archer:1}});
  assert.equal(fractions.attackReport.intel,null);
});

test("only Scouts fall, and the defender gets a report whether or not enemy Scouts escape",()=>{
  const defenders={scout:5,warrior:700,catapult:90};
  const escape=resolveScouting({attackers:{scout:6},defenders,attackerInformatics:3,defenderInformatics:3});
  assert.equal(escape.attackerSurvivors,1);
  assert.equal(escape.defenderSurvivors,0);
  assert.deepEqual(escape.defenseReport,{sent:6,eliminated:5,defending:5,lost:5,survived:0});
  assert.deepEqual(defenders,{scout:5,warrior:700,catapult:90});
  const stopped=resolveScouting({attackers:{scout:5},defenders,attackerInformatics:3,defenderInformatics:3});
  assert.deepEqual(stopped.defenseReport,{sent:5,eliminated:5,defending:5,lost:5,survived:0});
  const asym=resolveScouting({attackers:{scout:5},defenders,attackerInformatics:10,defenderInformatics:0});
  assert.ok(asym.attackerSurvivors>0);
  assert.equal(asym.defenseReport.eliminated,5-asym.attackerSurvivors);
});

test("undefended scouting reads visible troop types, with only Informatics ten exposing exact numbers",()=>{
  const defenders={archer:217,worker:4};
  const scout=level=>resolveScouting({attackers:{scout:2},defenders,attackerInformatics:level});
  assert.deepEqual(scout(1).defenseReport,{sent:2,eliminated:0,defending:0,lost:0,survived:0});
  assert.deepEqual(scout(1).attackReport.intel,{level:1,mode:"presence",troops:[{id:"worker"},{id:"archer"}]});
  assert.deepEqual(scout(3).attackReport.intel.troops[1],{id:"archer",min:100,max:999});
  assert.deepEqual(scout(6).attackReport.intel.troops[1],{id:"archer",min:210,max:219});
  assert.deepEqual(scout(10).attackReport.intel.troops[1],{id:"archer",count:217});
  assert.deepEqual(scoutingIntel({warrior:1_500_000,dragon:10},10).troops,[{id:"warrior",count:1_000_000}]);
  assert.deepEqual(scoutingIntel({warrior:1_000_000},9).troops,[{id:"warrior",min:990_000,max:1_000_000}]);
  assert.deepEqual(scoutingIntel({},2).troops,[]);
});
