import test from "node:test";
import assert from "node:assert/strict";
import {Combat,combatProfile,staffStrikeProfile} from "../rpg/script/combat.js";
import {estimateCombat} from "../rpg/script/combat-wiki-calculator.js";
import {listCalculatorGear} from "../rpg/script/combat-wiki-gear.js";
import {magicSpell} from "../rpg/script/magic.js";
import {bindEnemy,canBindEnemy,healFromVampirism,isBoundEnemy,staffAttackStats,wardedHit} from "../rpg/script/spell-combat.js";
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
 const calc=estimateCombat({style:"magic",magic:1,attack:120,attackerGear:{sword:staff}});
 assert.equal(calc.maxHit,2);
 assert.equal(calc.damageType,"crush");
 assert.equal(calc.accuracy,staffStrikeProfile(p).accuracy);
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
 const p={x:0,y:0,facing:"right",paidMembership:paid,stats:{health:4,maxHealth:12},skills:{...createSkills(),magic:{level}},equipment:{item:slot=>slot==="sword"?staff:null,get:()=>({id:"staff"})}};
 const e={x:enemyX,y:0,hp:100,def:{defense:0,cooldown:1500,name:"Beetle"}};
 const casts=[],costs=[],notices=[],targets=[];
 const bag={count:()=>hasRunes?quantity:0,exchange:cost=>{costs.push(cost);return true;}};
 const c=Object.assign(Object.create(Combat.prototype),{game:{
  active:true,player:p,renderer:{},canOccupy,scene:{tileSize:32,enemies:[e]},inventory:bag,paused:()=>false,
  combatLoadouts:{active:true,settings:()=>({autoSpell:auto,manualSpell:manual})},workQueue:{cancel(){}},audio:{playEffect(){}},notify:m=>notices.push(m)
 },time:100,nextAttack:0,magicGlobalUntil:0,spellReady:new Map(),nextMagicAttempt:0,attackMode:"manual",hud:{hidden:true},label:{},hint:{},bar:{},
 applyHit:(enemy,profile)=>{targets.push(enemy);casts.push(profile);return "";}});
 return {c,e,p,casts,costs,notices,targets,quantity:n=>quantity=n};
}
test("configured Air Dust spends runes; an empty rune stack only permits a close crush hit",()=>{
 const f=castFixture({auto:"air"});
 assert.equal(f.c.tryAttack(f.e),"");
 assert.deepEqual(f.costs,[magicSpell("air").runes]);
 f.quantity(0);f.c.time+=6000;
 assert.match(f.c.tryAttack(f.e),/melee reach/);
 assert.equal(f.casts.length,1);
 f.e.x=32;
 assert.equal(f.c.tryAttack(f.e),"");
 assert.equal(f.p.attackAnim.magic,undefined);
 assert.equal(f.c.meleeSwing.profile.damageType,"crush");
 f.c.time+=215;f.c.resolveMelee();
 const hit=f.casts.at(-1);
 assert.equal(hit.damageType,"crush");assert.equal(hit.maxHit,2);assert.equal(hit.cast,null);
 assert.equal(f.costs.length,1);
 assert.equal(magicSpell("constructor"),null);
});
test("no spell means no ranged pulse; the attack button only swings in melee reach",()=>{
 const f=castFixture({manual:"",auto:"",quantity:0});
 assert.equal(f.c.manualCast(),false);
 assert.equal(f.c.attackWithStaff(),false);
 f.e.x=-32;assert.equal(f.c.attackWithStaff(),false);
 f.e.x=32;assert.equal(f.c.attackWithStaff(),true);
 assert.equal(f.c.lastMagicCast,undefined);
 assert.equal(f.c.magicCastState("auto").strike,true);
 f.c.time+=216;f.c.resolveMelee();assert.equal(f.casts[0].damageType,"crush");
 assert.deepEqual(f.costs,[]);
});
test("out-of-rune attack falls back up close even before the enemy is aggroed",()=>{
 const f=castFixture({auto:"air",quantity:0,enemyX:32});
 assert.equal(f.c.attackWithStaff(),true);
 assert.equal(f.c.meleeSwing.profile.damageType,"crush");
 assert.equal(f.c.lastMagicCast,undefined);
});
test("invalid spell casts never consume runes",()=>{
 for(const [opts,error] of [[{auto:"water"},/Magic level 5/],[{auto:"vampirism",level:100},/Paid membership/]]){
  const r=castFixture(opts);assert.match(r.c.tryAttack(r.e),error);assert.equal(r.costs.length,0);
 }
 const f=castFixture({manual:"",quantity:0,enemyX:90});assert.match(f.c.tryAttack(f.e),/melee reach/);
 assert.equal(f.costs.length,0);
});
test("an RT attack casts the selected auto spell once, and LT uses a different spell on the shared cooldown",()=>{
 const r=castFixture({manual:"fire",auto:"air",level:20});
 assert.equal(r.casts.length,0);
 assert.equal(r.c.attackWithStaff(),true);
 assert.equal(r.casts.at(-1).cast.id,"air_dust");
 assert.equal(r.c.lastMagicCast.channel,"auto");
 assert.match(r.c.castSelected("manual"),/cooling down/);
 r.c.time+=249;
 assert.match(r.c.castSelected("manual"),/cooling down/);
 r.c.time+=1;
 assert.equal(r.c.manualCast(),true);
 assert.equal(r.casts.at(-1).cast.id,"fire_dust");
 assert.equal(r.c.lastMagicCast.channel,"manual");
 assert.ok(r.c.magicCastState("auto").cooldownMs>0);
 r.c.time+=10000;
 assert.equal(r.casts.length,2);
 assert.equal(r.c.attackWithStaff(),true);
 assert.equal(r.casts.at(-1).cast.id,"air_dust");
});
test("the tutorial can cast into open air and includes element and tier in the animation",()=>{
 const f=castFixture({auto:"air",manual:"air"});let finished=0;
 f.c.game.scene.enemies=[];
 f.c.game.tutorial={canPracticeMagic:spell=>spell?.id==="air_dust",finishMagicPractice(){finished++;}};
 assert.equal(f.c.manualCast(),true);
 assert.equal(f.p.attackAnim.element,"air");
 assert.equal(f.p.attackAnim.rank,1);
 assert.equal(f.p.attackAnim.spellId,"air_dust");
 assert.equal(finished,1);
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
 assert.match(r.c.castSelected("auto"),/manual only/);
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


test("a selected or nearer off-axis enemy cannot steer a cast away from its aim",()=>{
 const f=castFixture({auto:"air"});
 const side={...f.e,x:32,y:32};f.c.target=side;
 f.c.game.scene.enemies=[side,f.e];
 assert.equal(f.c.tryAttack(side),"");
 assert.deepEqual(f.targets,[f.e]);
 assert.equal(f.p.facing,"right");
 assert.equal(f.p.attackAnim.angle,0);
});
test("armed RT casts without enemies, and walls stop a spell before the enemy",()=>{
 for(const opts of [{enemyX:2000},{canOccupy:(_scene,x)=>x<64},{}]){
  const f=castFixture({auto:"air",...opts});
  if(Object.keys(opts).length===0)f.c.game.scene.enemies=[];
  assert.equal(f.c.attackWithStaff(),true);
  assert.equal(f.costs.length,1);
  assert.equal(f.targets.length,0);
  assert.equal(f.p.attackAnim.impactHit,false);
  if(opts.canOccupy)assert.equal(f.p.attackAnim.x,64);
  assert.equal(f.c.attackWithStaff(),true);
  assert.equal(f.costs.length,1);
 }
});
test("first-person pitch changes spell trajectory rather than snapping to the enemy",()=>{
 const f=castFixture({auto:"air"});
 f.c.game.renderer={firstPersonActive:true,yaw:Math.PI/2,pitch:.45};
 assert.equal(f.c.attackWithStaff(),true);
 assert.equal(f.targets.length,0);
 assert.ok(f.p.attackAnim.toZ>f.p.attackAnim.fromZ);
});
test("weapon shows the spell cooldown after the last rune was used",()=>{
 const f=castFixture({auto:"air"});
 f.c.attackWithStaff();f.quantity(0);
 const state=f.c.weaponCastState();
 assert.ok(state.cooldownMs>250);
 assert.equal(state.cooldownMs,state.cooldownTotal);
 f.c.time+=state.cooldownMs/2;
 assert.equal(f.c.weaponCastState().cooldownMs,state.cooldownMs/2);
});
