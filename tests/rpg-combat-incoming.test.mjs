import test from "node:test";
import assert from "node:assert/strict";
import {estimateIncomingCombat} from "../rpg/script/combat-incoming.js";
import {combatProfile,damageTaken} from "../rpg/script/combat.js";

const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-12,`${actual} != ${expected}`);

test("incoming attack uses authored combat stats, signed armor, stance and mount defense",()=>{
 const monster={attack:10,equipmentAttack:4,strength:13,maxHit:5,equipmentStrength:2,damageType:"stab"};
 const gear={chest:{category:"Armor",stabDefense:-8,crushDefense:100}};
 const estimate=estimateIncomingCombat({monster,defenderLevel:38,defenderGear:gear,defenseStyle:true,mountDefense:10});
 const profile=combatProfile({skills:{defense:{level:38}},equipment:{item:slot=>gear[slot]},mount:{defense:10}},"defense");
 assert.equal(estimate.defense,profile.defenseByType.stab);
 assert.notEqual(estimate.defense,profile.defenseByType.crush);
 assert.equal(estimate.damageType,"stab");
 assert.equal(estimate.armorBonus,-8);
 assert.equal(estimate.accuracy,14);
 assert.equal(estimate.rawMaxHit,10);
 assert.equal(estimate.reduction,3);
 assert.equal(estimate.maxHit,7);
 assert.equal(estimate.averageOnHit,4);
 close(estimate.hitChance,16/60.9);
 close(estimate.damageChance,estimate.hitChance*.7);
 close(estimate.averageHit,estimate.damageChance*4);
});

test("damage estimate exactly matches the live distribution, including blocked rolls and rat gates",()=>{
 for(const monster of [
  {attack:30,maxHit:8,strength:16,equipmentAttack:3,equipmentStrength:4,damageType:"magic"},
  {attack:1,maxHit:6,lootTable:"cellar_rat"},
  {attack:2,maxHit:9,lootTable:"cellar_rat"},
  {attack:3,maxHit:3,lootTable:"cellar_rat"}
 ]){
  for(const defenderLevel of [1,49,1000]){
   const armorBonus=-20,estimate=estimateIncomingCombat({monster,defenderLevel,armorBonus,defenseStyle:"defense"});
   const profile={defense:estimate.defense};
   const probabilities=new Map();
   // Enumerate the two gate and accuracy outcomes at interior sample points.
   // Their exact weights and one equally likely roll per damage value give a PMF.
   for(const [gate,pGate] of [[0,estimate.attemptChance],[.999,1-estimate.attemptChance]]){
    for(const [hit,pHit] of [[0,estimate.hitChance/estimate.attemptChance],[.999,1-estimate.hitChance/estimate.attemptChance]]){
     for(let i=0;i<estimate.rawMaxHit;i++){
      const draws=[...(monster.lootTable==="cellar_rat"?[gate]:[]),hit,(i+.5)/estimate.rawMaxHit];
      const damage=damageTaken(profile,"defense",()=>draws.shift(),monster);
      probabilities.set(damage,(probabilities.get(damage)??0)+pGate*pHit/estimate.rawMaxHit);
     }
    }
   }
   close([...probabilities].reduce((sum,[damage,prob])=>sum+damage*prob,0),estimate.averageHit);
   close(1-(probabilities.get(0)??0),estimate.damageChance);
   assert.equal(Math.max(...[...probabilities].filter(([,prob])=>prob>0).map(([hit])=>hit)),estimate.maxHit);
  }
 }
});

test("negative typed defense increases hit chance, while a full block deals no damage",()=>{
 const monster={attack:5,maxHit:2,damageType:"ranged"};
 const negative=estimateIncomingCombat({monster,defenderLevel:0,armorBonus:-12});
 const bare=estimateIncomingCombat({monster,defenderLevel:0});
 assert.ok(negative.hitChance>bare.hitChance);
 const block=estimateIncomingCombat({monster,defenderLevel:40,defenderGear:{rangedDefense:80}});
 assert.ok(block.hitChance>0);
 assert.equal(block.maxHit,0);
 assert.equal(block.averageHit,0);
 assert.equal(block.averageOnHit,0);
 assert.equal(block.damageChance,0);
});

test("a rejected rat gate uses one random draw, with the exact original threshold",()=>{
 const monster={attack:2,maxHit:4,lootTable:"cellar_rat"};
 let draws=0;
 assert.equal(damageTaken({defense:0},"attack",()=>{draws++;return .351;},monster),0);
 assert.equal(draws,1);
 const values=[.35,0,.999];
 assert.equal(damageTaken({defense:0},"attack",()=>values.shift(),monster),4);
 assert.equal(values.length,0);
});
