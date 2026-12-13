import test from "node:test";
import assert from "node:assert/strict";
import {estimateCombat,combatLevelSeries,COMBAT_WIKI_DEFAULTS} from "../rpg/script/combat-wiki-calculator.js";
import {combatProfile,hitChance,rollHit} from "../rpg/script/combat.js";

test("calculator starts at zero target defense, and adds the target equipment defense to its level",()=>{
 const original=estimateCombat();
 assert.equal(COMBAT_WIKI_DEFAULTS.defense,0);
 assert.equal(COMBAT_WIKI_DEFAULTS.equipmentDefense,0);
 assert.equal(original.targetDefense,0);
 const defended=estimateCombat({defense:40,equipmentDefense:60});
 assert.equal(defended.targetDefense,100);
 assert.ok(defended.hitChance<original.hitChance);
 assert.equal(defended.maxHit,original.maxHit);
});

test("melee calculator results use the live profile and discrete hit range for each style",()=>{
 const player={skills:{attack:{level:35},strength:{level:21}},equipment:{item:slot=>slot==="sword"?{category:"Weapon",slashAttack:24,strengthBonus:4}:null}};
 for(const style of ["attack","strength","defense"]){
  const result=estimateCombat({style,attack:35,strength:21,meleeAccuracy:24,strengthBonus:4,defense:11,equipmentDefense:4});
  const p=combatProfile(player,style);
  assert.equal(result.accuracy,p.accuracy);
  assert.equal(result.maxHit,p.maxHit);
  assert.equal(result.hitChance,hitChance(p.accuracy,15));
  const rolls=Array.from({length:p.maxHit},(_,i)=>{let first=true;return rollHit(p.accuracy,15,p.maxHit,()=>{if(first){first=false;return 0;}return (i+.5)/p.maxHit;});});
  const onHit=rolls.reduce((a,b)=>a+b,0)/rolls.length;
  assert.equal(result.averageOnHit,onHit);
  assert.equal(result.averageHit,onHit*result.hitChance);
 }
});

test("ranged progression and bow draw update damage without changing hit chance",()=>{
 const same={style:"ranged",ranged:81,rangedAttack:16,bowPower:15,arrowDamage:17};
 const full=estimateCombat(same),quarter=estimateCombat({...same,draw:25});
 assert.equal(full.maxHit,Math.floor(17*(1+15/25)*1.8));
 assert.equal(quarter.maxHit,Math.floor(17*(1+15/25)*(.25+.75*.25)*1.8));
 assert.equal(quarter.hitChance,full.hitChance);
 assert.ok(quarter.averageHit<full.averageHit);
});

test("graph samples transposed levels without dropping the selected level above 120",()=>{
 for(const [style,levelKey] of [["strength","strength"],["ranged","ranged"]]){
  const input={style,[levelKey]:389,arrowDamage:30};
  const data=combatLevelSeries(input);
  assert.equal(data.levelKey,levelKey);
  assert.equal(data.points[0].level,1);
  assert.equal(data.points.at(-1).level,data.maxLevel);
  const selected=data.points.find(p=>p.level===389);
  assert.equal(selected.averageHit,estimateCombat(input).averageHit);
  assert.ok(data.points.every(p=>Number.isFinite(p.averageHit)&&p.averageHit<=p.maxHit));
 }
});
