import test from "node:test";
import assert from "node:assert/strict";
import {Combat,combatProfile} from "../rpg/script/combat.js";
import {estimateCombat} from "../rpg/script/combat-wiki-calculator.js";
import {listCalculatorGear} from "../rpg/script/combat-wiki-gear.js";
import {MAGIC_SPELLS,magicSpell} from "../rpg/script/magic.js";
import {awardXp,createSkills,xpForLevel} from "../rpg/script/skills.js";
import {playerCombatLevel} from "../rpg/script/monster-config.js";
const staff={category:"Weapon",equipmentSlot:"sword",weaponClass:"staff",arcaneStaff:true,arcaneBaseDamage:7,magicAttack:16,magicDamage:50};
test("staff uses its own magic damage and never borrows melee Strength",()=>{
 const p={skills:{attack:{level:120},strength:{level:120}},equipment:{item:slot=>slot==="sword"?staff:null}};
 const hit=combatProfile(p,"strength");
 assert.equal(hit.damageType,"magic");
 assert.equal(hit.accuracy,5);
 assert.equal(hit.maxHit,10);
 assert.equal(hit.ranged,false);
 const calc=estimateCombat({style:"magic",magic:1,attackerGear:{sword:staff}});
 assert.equal(calc.maxHit,hit.maxHit);
 assert.equal(calc.accuracy,hit.accuracy);
 assert.equal(listCalculatorGear({air_oak_staff:staff}).weapons[0].style,"magic");
});

test("Magic levels increase staff accuracy and max hit and match the calculator",()=>{
 const p={skills:createSkills(),equipment:{item:slot=>slot==="sword"?staff:null},magicSpell:"water"};
 awardXp(p.skills,"magic",xpForLevel(17));
 assert.equal(p.skills.magic.level,17);
 const hit=combatProfile(p,"attack",32);
 assert.equal(hit.maxHit,28);
 assert.equal(hit.range,6.5*32);
 assert.equal(hit.accuracy,21);
 const calc=estimateCombat({style:"magic",magic:17,magicSpell:"water",attackerGear:{sword:staff}});
 assert.equal(calc.maxHit,hit.maxHit);assert.equal(calc.accuracy,hit.accuracy);
 assert.equal(playerCombatLevel({...p,stats:{maxHealth:10}}),10);
});

test("spell selection never changes a non-staff profile",()=>{
 for(const weapon of [null,{category:"Weapon",slashAttack:8},{weaponClass:"bow",rangedAttack:4,rangedStrength:4}]){
  const p={skills:createSkills(),equipment:{item:slot=>slot==="sword"?weapon:null}};
  const before=combatProfile(p,"attack");
  p.magicSpell="air";
  assert.deepEqual(combatProfile(p,"attack"),before);
 }
});

function castFixture({spell="air",level=1,quantity=1,enemyX=128,cooldown=0,canOccupy=()=>true}={}){
 const p={x:0,y:0,skills:{...createSkills(),magic:{level}},magicSpell:spell,equipment:{item:slot=>slot==="sword"?staff:null,get:()=>({id:"staff"})}};
 const e={x:enemyX,y:0,hp:100};
 const bag={count:id=>id===MAGIC_SPELLS[spell]?.rune?quantity:0,exchange:cost=>{assert.deepEqual(cost,[{id:MAGIC_SPELLS[spell].rune,quantity:1}]);quantity--;return true;}};
 const c=Object.assign(Object.create(Combat.prototype),{game:{player:p,canOccupy,scene:{tileSize:32,enemies:[e]},inventory:bag},time:100,nextAttack:cooldown,attackMode:"manual",
  applyHit:(_enemy,profile)=>{assert.equal(profile.damageType,"magic");return "";}});
 return {c,e,remaining:()=>quantity};
}
test("staff casts spend exactly one rune, even on a miss, but invalid attacks never spend",()=>{
 const run=castFixture();
 assert.equal(run.c.tryAttack(run.e),"");assert.equal(run.remaining(),0);
 run.c.time+=6000;
 assert.match(run.c.tryAttack(run.e),/Not enough air runes/);
 for(const [opts,error] of [[{spell:"water"},/Magic level 15/],[{cooldown:500},/cooling down/],[{enemyX:200},/out of range/],[{canOccupy:()=>false},/blocked/]]){
  const r=castFixture(opts);assert.match(r.c.tryAttack(r.e),error);assert.equal(r.remaining(),1);
 }
 const pulse=castFixture({spell:"",quantity:0,enemyX:90});assert.equal(pulse.c.tryAttack(pulse.e),"");
 assert.equal(magicSpell("constructor"),null);
});

test("a successful magic hit awards Magic and Health XP instead of melee XP",()=>{
 const p={x:1,y:0,combatStyle:"strength",skills:createSkills(),stats:{health:10,maxHealth:10}};
 const e={x:2,y:0,hp:100,def:{defense:0}};
 const expected=[];
 const game={player:p,scene:{},workQueue:{},audio:{playEffect(){},creatureSound(){}},gainXp(id,n){expected.push([id,n]);awardXp(p.skills,id,n);},skillsHUD:{render(){}}};
 const c=Object.assign(Object.create(Combat.prototype),{game,time:1});
 assert.equal(c.applyHit(e,{magic:true,ranged:false,accuracy:10,maxHit:1},staff),"");
 assert.deepEqual(expected,[["magic",4],["health",1]]);
 assert.equal(p.skills.magic.xp,4n);assert.equal(p.skills.strength.xp,0n);
});
