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

test("attack and strength bonuses are independent, including penalties",()=>{
 const melee={attack:30,strength:30,defense:30};
 const base=estimateCombat(melee);
 const accurate=estimateCombat({...melee,meleeAccuracy:20});
 assert.ok(accurate.hitChance>base.hitChance);
 assert.equal(accurate.maxHit,base.maxHit);
 const strong=estimateCombat({...melee,strengthBonus:24});
 assert.ok(strong.maxHit>base.maxHit);
 assert.equal(strong.hitChance,base.hitChance);
 assert.ok(estimateCombat({...melee,meleeAccuracy:-20}).hitChance<base.hitChance);
});

test("ranged uses independent accuracy and strength, including armor at partial draw",()=>{
 const ranged={style:"ranged",ranged:20,arrowDamage:10,bowPower:8,draw:40,defense:20};
 const base=estimateCombat(ranged);
 assert.deepEqual(estimateCombat({...ranged,attack:1000,strength:1000,meleeAccuracy:1000,strengthBonus:1000,magic:99,magicDamage:400}),base);
 const accurate=estimateCombat({...ranged,rangedAttack:20});
 const strong=estimateCombat({...ranged,rangedStrength:12});
 assert.ok(accurate.hitChance>base.hitChance);
 assert.equal(accurate.maxHit,base.maxHit);
 assert.ok(strong.maxHit>base.maxHit);
 assert.equal(strong.hitChance,base.hitChance);
});

test("magic preview uses independent accuracy and percentage damage",()=>{
 const magic={style:"magic",magic:25,spellBase:10,defense:30};
 const base=estimateCombat(magic),accurate=estimateCombat({...magic,magicAttack:32}),damage=estimateCombat({...magic,magicDamage:50});
 assert.deepEqual(estimateCombat({...magic,attack:99,strength:99,strengthBonus:80,ranged:99,rangedStrength:90}),base);
 assert.ok(accurate.hitChance>base.hitChance);
 assert.equal(accurate.maxHit,base.maxHit);
 assert.equal(damage.maxHit,24);
 assert.equal(damage.hitChance,base.hitChance);
 assert.equal(combatLevelSeries(magic).levelKey,"magic");
});

test("matching armor penalizes and protects against the right type; max damage stays the same",()=>{
 for (const [style,weak,strong] of [["attack","ranged","magic"],["ranged","magic","melee"],["magic","melee","ranged"]]){
  const input={style,defense:20,armorRating:40,attack:20,magic:20,ranged:20};
  const base=estimateCombat(input),exposed=estimateCombat({...input,armorType:weak}),protectedTarget=estimateCombat({...input,armorType:strong});
  assert.ok(exposed.hitChance>base.hitChance);
  assert.ok(protectedTarget.hitChance<base.hitChance);
  assert.equal(protectedTarget.maxHit,exposed.maxHit);
 }
});
