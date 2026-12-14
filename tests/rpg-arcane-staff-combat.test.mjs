import test from "node:test";
import assert from "node:assert/strict";
import {Combat,combatProfile} from "../rpg/script/combat.js";
import {estimateCombat} from "../rpg/script/combat-wiki-calculator.js";
import {listCalculatorGear} from "../rpg/script/combat-wiki-gear.js";
import {magicSpell} from "../rpg/script/magic.js";
import {BASIC_STAFF_SPELL,bindEnemy,canBindEnemy,healFromVampirism,isBoundEnemy,staffAttackStats,wardedHit} from "../rpg/script/spell-combat.js";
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
 assert.equal(hit.maxHit,9);
 assert.equal(hit.range,6*32);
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

function castFixture({manual="air",auto="",level=1,quantity=1,enemyX=128,canOccupy=()=>true,hasRunes=true,paid=false}={}){
 const p={x:0,y:0,paidMembership:paid,stats:{health:4,maxHealth:12},skills:{...createSkills(),magic:{level}},equipment:{item:slot=>slot==="sword"?staff:null,get:()=>({id:"staff"})}};
 const e={x:enemyX,y:0,hp:100,def:{defense:0,cooldown:1500,name:"Beetle"}};
 const casts=[],costs=[],notices=[];
 const bag={count:()=>hasRunes?quantity:0,exchange:cost=>{costs.push(cost);return true;}};
 const c=Object.assign(Object.create(Combat.prototype),{game:{
  active:true,player:p,canOccupy,scene:{tileSize:32,enemies:[e]},inventory:bag,paused:()=>false,
  combatLoadouts:{active:true,settings:()=>({autoSpell:auto,manualSpell:manual})},workQueue:{cancel(){}},audio:{playEffect(){}},notify:m=>notices.push(m)
 },time:100,magicGlobalUntil:0,spellReady:new Map(),nextMagicAttempt:0,attackMode:"manual",hud:{hidden:true},
 applyHit:(_enemy,profile)=>{casts.push(profile);assert.equal(profile.damageType,"magic");return "";}});
 return {c,e,p,casts,costs,notices,quantity:n=>quantity=n};
}
test("a rune cast spends exact costs even on a miss; an elemental spell out of runes falls back to a pulse",()=>{
 const r=castFixture();
 assert.equal(r.c.tryAttack(r.e),"");
 assert.deepEqual(r.costs,[magicSpell("air").runes]);
 r.quantity(0);r.c.time+=6000;
 assert.equal(r.c.tryAttack(r.e),"");
 assert.equal(r.casts.at(-1).cast.id,BASIC_STAFF_SPELL.id);
 assert.equal(r.costs.length,1);
 assert.match(r.notices.at(-1),/free staff pulse/);
 assert.equal(magicSpell("constructor"),null);
});
test("invalid spell casts never consume runes",()=>{
 for(const [opts,error] of [[{manual:"water"},/Magic level 5/],[{enemyX:200},/out of range/],[{canOccupy:()=>false},/blocked/],[{manual:"vampirism",level:100},/Paid membership/]]){
  const r=castFixture(opts);assert.match(r.c.tryAttack(r.e),error);assert.equal(r.costs.length,0);
 }
 const pulse=castFixture({manual:"",quantity:0,enemyX:90});assert.equal(pulse.c.tryAttack(pulse.e),"");
 assert.equal(pulse.costs.length,0);
});
test("auto-cast must be armed, and manual cast can use a different ready spell between auto attacks",()=>{
 const r=castFixture({manual:"fire",auto:"air",level:20});
 assert.equal(r.c.tickMagicAuto(),"");
 assert.equal(r.casts.length,0);
 assert.equal(r.c.autoCastToggle(),true);
 assert.equal(r.c.tickMagicAuto(),"");
 assert.equal(r.casts.at(-1).cast.id,"air_dust");
 assert.match(r.c.castSelected("manual"),/cooling down/);
 r.c.time+=650;
 assert.equal(r.c.manualCast(),true);
 assert.equal(r.casts.at(-1).cast.id,"fire_dust");
 assert.ok(r.c.magicCastState("auto").cooldownMs>0);
 assert.equal(r.c.magicCastState("auto").enabled,true);
 r.c.autoCastToggle();r.c.time+=10000;
 assert.equal(r.c.tickMagicAuto(),"");assert.equal(r.casts.length,2);
});
test("Bind cannot affect bosses or large enemies and holds ordinary enemies without a damage roll",()=>{
 const r=castFixture({manual:"bind",level:30,quantity:4});
 r.e.boss=true;
 assert.match(r.c.castSelected("manual"),/immune/);
 assert.deepEqual(r.costs,[]);
 r.e.boss=false;r.e.def.large=true;
 assert.equal(canBindEnemy(r.e),false);
 r.e.def.large=false;
 assert.equal(r.c.castSelected("manual"),"");assert.equal(r.casts.at(-1).maxHit,0);
 assert.equal(bindEnemy(r.e,magicSpell("bind"),200,()=>0),true);
 assert.equal(isBoundEnemy(r.e,3199),true);
 assert.equal(isBoundEnemy(r.e,3200),false);
});
test("vampirism only heals members and never exceeds actual damage or missing health",()=>{
 const r=castFixture({paid:true});
 const vamp=magicSpell("vampirism");
 r.p.stats.health=11;
 assert.equal(healFromVampirism(r.p,vamp,50),1);
 r.p.paidMembership=false;r.p.stats.health=4;
 assert.equal(healFromVampirism(r.p,vamp,10),0);
 assert.equal(r.p.stats.health,4);
});
test("Farm Teleport is manual and validates destination before rune spending",()=>{
 const r=castFixture({manual:"farm_teleport",auto:"farm_teleport",level:30,quantity:10});
 const checks=[];
 r.c.game.combatTeleportFarm=({checkOnly})=>{checks.push([checkOnly,r.costs.length]);return "Not here.";};
 assert.equal(r.c.autoCastToggle(),true);
 assert.equal(r.c.autoMagic!==true,true);
 assert.equal(r.c.castSelected("manual"),"Not here.");
 assert.deepEqual(r.costs,[]);
 r.c.game.combatTeleportFarm=({checkOnly})=>{checks.push([checkOnly,r.costs.length]);return "";};
 assert.equal(r.c.castSelected("manual"),"");
 assert.deepEqual(checks,[[true,0],[true,0],[false,1]]);
 assert.deepEqual(r.costs,[magicSpell("farm_teleport").runes]);
});
test("ward and restore affect hit and health values, not only the HUD",()=>{
 const ward=castFixture({manual:"ward",level:70,quantity:10});
 assert.equal(ward.c.castSelected("manual"),"");
 assert.equal(wardedHit(ward.p,20,101),16);
 assert.equal(wardedHit(ward.p,20,9000),20);
 const restore=castFixture({manual:"restore",level:70,quantity:10});
 restore.p.paidMembership=true;
 assert.equal(restore.c.castSelected("manual"),"");
 assert.equal(restore.p.stats.health,10);
});
test("rune spell power mainly comes from the spell, while staff magic bonus chiefly affects accuracy",()=>{
 const magic={magicAttack:16,magicDamage:0};
 const low={...staff,arcaneBaseDamage:2},high={...staff,arcaneBaseDamage:100};
 const simple=staffAttackStats(low,magic,30,magicSpell("air"));
 const sameHigh=staffAttackStats(high,magic,30,magicSpell("air"));
 const upgradedSpell=staffAttackStats(low,magic,30,magicSpell("tornado"));
 assert.ok(upgradedSpell.maxHit-simple.maxHit>sameHigh.maxHit-simple.maxHit);
 const betterStaff=staffAttackStats(low,{...magic,magicAttack:160},30,magicSpell("air"));
 assert.ok(betterStaff.accuracy>simple.accuracy);assert.equal(betterStaff.maxHit,simple.maxHit);
});

test("a successful magic hit awards Magic and Health XP instead of melee XP",t=>{
 t.mock.method(Math,"random",()=>0);
 const p={x:1,y:0,combatStyle:"strength",skills:createSkills(),stats:{health:10,maxHealth:10}};
 const e={x:2,y:0,hp:100,def:{defense:0}};
 const expected=[];
 const game={player:p,scene:{},workQueue:{},audio:{playEffect(){},creatureSound(){}},gainXp(id,n){expected.push([id,n]);awardXp(p.skills,id,n);},skillsHUD:{render(){}}};
 const c=Object.assign(Object.create(Combat.prototype),{game,time:1});
 assert.equal(c.applyHit(e,{magic:true,ranged:false,accuracy:10,maxHit:1},staff),"");
 assert.deepEqual(expected,[["magic",4],["health",1]]);
 assert.equal(p.skills.magic.xp,4n);assert.equal(p.skills.strength.xp,0n);
});
