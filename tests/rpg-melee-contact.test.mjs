import test from "node:test";
import assert from "node:assert/strict";
import {Combat,combatProfile,enemyMeleeSpacing} from "../rpg/script/combat.js";
import {bladePose,bladeContact,bladeLength,monsterBody,playerBody,SWING_MS,CONTACT_START,CONTACT_END} from "../rpg/script/melee-contact.js";
import {readFileSync} from "node:fs";

const tileSize=32, weapon={id:"bronze_longsword",name:"Bronze Longsword",weaponClass:"long_sword"};
const aim={angle:0,pitch:0},mid=(CONTACT_START+CONTACT_END)/2;
function create(mode="manual"){
 let equip=weapon;
 const actor={x:5*tileSize,y:5*tileSize,facing:"right",combatStyle:"attack",equipment:{item:slot=>slot==="sword"?equip:null,get:slot=>slot==="sword"?equip:null},skills:{}};
 const enemy={id:"slime",x:actor.x+tileSize*1.4,y:actor.y,hp:5,def:{name:"Slime",appearance:"slime",cooldown:2400}};
 const scene={id:"test-room",tileSize,enemies:[enemy],tiles:[]}, strikes=[],sounds=[];
 const game={scene,player:actor,canOccupy:()=>true,workQueue:{cancel(){}},notify(){},audio:{playEffect:s=>sounds.push(s)},tools:{currentType:"sword"}};
 const combat=Object.assign(Object.create(Combat.prototype),{game,attackMode:mode,time:0,nextAttack:0,hud:{},label:{},hint:{},bar:{},switchTarget:{},applyHit:e=>strikes.push(e)});
 return {combat,game,actor,enemy,scene,strikes,sounds,equip:value=>{equip=value;}};
}
const tick=(f,ms)=>{f.combat.time=ms;f.combat.resolveMelee();};
const finish=f=>tick(f,SWING_MS);

test("a longsword extends one full tile from the character; dagger and greatsword have distinct lengths",()=>{
 const {actor,enemy}=create(),mob=monsterBody(enemy),body=playerBody(actor);
 const blade=bladePose(actor,0,tileSize,aim,bladeLength(weapon),mid);
 assert.ok(Math.abs(blade.tipX-(actor.x/tileSize+body.radius)-1)<1e-8);
 enemy.x=actor.x+tileSize*(body.radius+1+mob.radius);
 assert.ok(bladeContact(blade,enemy,mob,0,tileSize));
 assert.equal(bladeContact(bladePose(actor,0,tileSize,aim,bladeLength({weaponClass:"dagger"}),mid),enemy,mob,0,tileSize),null);
 assert.ok(bladeLength({weaponClass:"two_handed_sword"})>bladeLength(weapon));
 enemy.x+=tileSize*.06;
 assert.equal(bladeContact(blade,enemy,mob,0,tileSize),null);
});

test("both the middle and tip are active; the blade does not reach through other floors",()=>{
 const {actor,enemy}=create(),blade=bladePose(actor,0,tileSize,aim,1,mid),mob=monsterBody(enemy);
 enemy.x=actor.x+.76*tileSize;
 const contact=bladeContact(blade,enemy,mob,0,tileSize);
 assert.ok(contact.t>.25&&contact.t<.75);
 assert.equal(bladeContact(blade,enemy,mob,2,tileSize),null);
});

for(const mode of ["manual","hybrid","auto"]){
 test(mode+" swings at empty air immediately, without selecting a target",()=>{
  const f=create(mode);f.scene.enemies=[];
  assert.equal(f.combat.swingMelee(),true);
  assert.ok(f.actor.attackAnim);
  assert.equal(f.combat.hud.hidden,true);
  const ready=f.combat.weaponCastState();
  assert.ok(ready.cooldownMs>0);
  assert.equal(ready.cooldownMs,ready.cooldownTotal);
  const swing=f.combat.meleeSwing;
  assert.equal(f.combat.swingMelee(),true);
  assert.equal(f.combat.meleeSwing,swing,"cooldown prevents restarting the swing");
  finish(f);f.combat.renderCombatHud();
  assert.deepEqual(f.strikes,[]);
  assert.ok(f.combat.weaponCastState().cooldownMs>0&&f.combat.weaponCastState().cooldownMs<ready.cooldownTotal);
  f.combat.time=f.combat.nextAttack;f.combat.renderCombatHud();
  assert.equal(f.combat.hud.hidden,true);
 });
}

test("a sweep finds every contacted body once, including off-axis and close to the hilt",()=>{
 const f=create();
 f.enemy.x=f.actor.x+.80*tileSize;
 const offAxis={...f.enemy,id:"other",x:f.actor.x+tileSize*1.2,y:f.actor.y+tileSize*.77};
 const behind={...f.enemy,id:"behind",x:f.actor.x-tileSize};
 f.scene.enemies.push(offAxis,behind);
 f.combat.swingMelee();
 assert.deepEqual(f.strikes,[]);
 tick(f,160);finish(f);finish(f);
 assert.equal(f.strikes.length,2);
 assert.deepEqual(new Set(f.strikes),new Set([f.enemy,offAxis]));
});

test("behind cover, airborne, out of range, and weapon switches do not cause damage",()=>{
 for(const evade of [f=>{f.enemy.x+=tileSize*2;},f=>{f.game.canOccupy=()=>false;},f=>{f.enemy.jump={};},f=>{f.actor.jumpHeight=2;},f=>{f.equip({...weapon,id:"new_sword"});}]) {
  const f=create();assert.equal(f.combat.swingMelee(),true);
  evade(f);finish(f);assert.equal(f.strikes.length,0);
 }
});

test("sheathed weapons, farming tools and bows do not consume interact as melee",()=>{
 const f=create();
 f.actor.weaponSheathed=true;assert.equal(f.combat.swingMelee(),false);
 f.actor.weaponSheathed=false;f.game.tools.currentType="watering_can";assert.equal(f.combat.swingMelee(),false);
 f.game.tools.currentType="sword";f.equip({id:"wooden_shortbow",name:"Wooden Shortbow",weaponClass:"bow",bowRange:10});
 assert.equal(f.combat.swingMelee(),false);
 assert.equal(combatProfile(f.actor,"attack",tileSize).range,10*tileSize);
});

test("mobs approach into dagger distance instead of stopping out of reach",()=>{
 const f=create();f.equip({id:"bronze_dagger",name:"Bronze Dagger",weaponClass:"dagger"});
 for(const boss of [false,true]){
  f.enemy.boss=boss;f.enemy.x=f.actor.x+enemyMeleeSpacing(f.scene,f.enemy,f.actor);
  assert.equal(f.combat.nearest(),f.enemy);
 }
});

test("both camera views aim the sweep forward, with no target snapping",()=>{
 for(const view of [{firstPersonActive:true},{mode:"third",view:{shown:true}}]){
  const f=create();
  f.game.renderer={...view,yaw:-Math.PI/2};
  assert.equal(f.combat.swingMelee(),true);finish(f);assert.equal(f.strikes.length,0);
  f.combat.time=f.combat.nextAttack;const t=f.combat.time;
  f.game.renderer.yaw=Math.PI/2;
  assert.equal(f.combat.swingMelee(),true);tick(f,t+SWING_MS);
  assert.deepEqual(f.strikes,[f.enemy]);
 }
});

test("controller RT reaches free melee before doors, NPCs or gathering",()=>{
 const pad=readFileSync(new URL("../rpg/script/gamepad-controls.js",import.meta.url),"utf8");
 const game=readFileSync(new URL("../rpg/script/game.js",import.meta.url),"utf8");
 assert.match(pad,/if\(edge\(7\)\)g\.beginInteraction\("controller"\)/);
 const start=game.indexOf("  interact(forcedPortal=");
 for(const downstream of ["interactClimb(this)","const portal=forcedPortal", "const npc=this.talkTarget(scene)"]){
  assert.ok(game.indexOf("this.combat.swingMelee()",start)<game.indexOf(downstream,start));
 }
});

test("a damaging swing shows its weapon cooldown even after the target is gone",()=>{
 const f=create();const {combat,actor,enemy}=f;
 actor.stats={health:15,maxHealth:15};actor.skills.health={level:15};enemy.def.defense=2;enemy.maxHp=5;
 Object.assign(f.game,{gainXp(){},skillsHUD:{render(){}}});
 Object.assign(combat,{label:{},bar:{},hint:{},switchTarget:{},applyHit:Combat.prototype.applyHit});
 f.game.audio.creatureSound=()=>{};
 combat.swingMelee();tick(f,190);
 assert.ok(enemy.meleeImpact.damage>0);
 const started=combat.weaponCastState().cooldownMs;
 assert.ok(started>0);
 combat.target=null;combat.time+=200;combat.renderCombatHud();
 assert.equal(combat.hud.hidden,true);assert.equal(combat.weaponCastState().cooldownMs,started-200);
 assert.equal(combat.switchTarget.hidden,true);
 combat.time=combat.nextAttack;combat.renderCombatHud();
 assert.equal(combat.hud.hidden,true);
});
