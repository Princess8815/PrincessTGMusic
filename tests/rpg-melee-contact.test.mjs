import test from "node:test";
import assert from "node:assert/strict";
import {Combat,combatProfile,enemyMeleeSpacing} from "../rpg/script/combat.js";
import {bladeTouches,bodyGap,playerBody,monsterBody,MELEE_REACH_TILES} from "../rpg/script/melee-contact.js";

const tileSize=32, weapon={id:"bronze_dagger",name:"Bronze Dagger",weaponClass:"dagger"};
function create(mode="manual"){
 let equip=weapon;
 const actor={x:5*tileSize,y:5*tileSize,combatStyle:"attack",facing:"right",equipment:{item:slot=>slot==="sword"?equip:null,get:slot=>slot==="sword"?equip:null},skills:{}};
 const enemy={id:"slime",x:actor.x+tileSize*1.4,y:actor.y,hp:5,def:{name:"Slime",appearance:"slime",cooldown:2400}};
 const scene={id:"test-room",tileSize,enemies:[enemy],tiles:[]}, strikes=[], sounds=[];
 const game={scene,player:actor,canOccupy:()=>true,workQueue:{cancel(){}},notify(){},audio:{playEffect:s=>sounds.push(s)}};
 const combat=Object.assign(Object.create(Combat.prototype),{game,attackMode:mode,time:0,nextAttack:0,hud:{},applyHit:e=>strikes.push(e)});
 return {combat,game,actor,enemy,scene,strikes,sounds,equip:value=>{equip=value;}};
}

test("one tile of reach is measured edge-to-edge; the blade still needs height and direction overlap",()=>{
 const p={x:0,y:0},e={x:(.28+1+.41)*tileSize,y:0,def:{appearance:"slime"}};
 const body=playerBody(p),mob=monsterBody(e);
 assert.equal(MELEE_REACH_TILES,1);
 assert.ok(Math.abs(bodyGap(p,body,e,mob,tileSize)-1)<1e-8);
 assert.equal(bladeTouches(p,body,0,e,mob,0,tileSize,0),true);
 assert.equal(bladeTouches(p,body,0,{...e,x:e.x+.01},mob,0,tileSize,0),false);
 assert.equal(bladeTouches(p,body,0,e,mob,0,tileSize,Math.PI/2),false);
 assert.equal(bladeTouches(p,body,0,e,mob,2,tileSize,0),false);
 assert.equal(bladeTouches(p,body,2,e,mob,0,tileSize,0),false);
});
for(const mode of ["manual","hybrid","auto"]){
 test(mode+" cannot select or damage a remote target, and a close swing contacts once",()=>{
  const {combat,actor,enemy,strikes}=create(mode);
  enemy.x=actor.x+3.4*tileSize;
  assert.equal(combat.nearest(),null);
  assert.equal(combat.engage(enemy),false);
  assert.match(combat.tryAttack(enemy),/out of melee reach/);
  enemy.x=actor.x+1.5*tileSize;
  assert.equal(combat.nearest(),enemy);
  assert.equal(combat.engage(enemy),true);
  if(mode!=="manual")assert.equal(combat.tryAttack(enemy),"");
  assert.equal(strikes.length,0);
  combat.time=175;combat.resolveMelee();combat.resolveMelee();
  assert.deepEqual(strikes,[enemy]);
 });
}
test("moving sideways or behind cover during the windup prevents damage",()=>{
 for(const evade of [f=>{f.enemy.y+=tileSize;},f=>{f.game.canOccupy=()=>false;},f=>{f.enemy.jump={};},f=>{f.actor.jumpHeight=2;},f=>{f.equip({...weapon,id:"bronze_longsword"});}]) {
  const f=create();assert.equal(f.combat.tryAttack(f.enemy),"");
  evade(f);f.combat.time=175;f.combat.resolveMelee();
  assert.equal(f.strikes.length,0);
 }
});
test("normal mobs and bosses approach into melee range; bows keep their own range",()=>{
 const {combat,actor,enemy,scene,equip}=create();
 for(const boss of [false,true]){
  enemy.boss=boss;enemy.x=actor.x+enemyMeleeSpacing(scene,enemy,actor);
  assert.equal(combat.nearest(),enemy);
 }
 equip({id:"wooden_shortbow",name:"Wooden Shortbow",weaponClass:"bow",bowRange:10});
 assert.equal(combatProfile(actor,"attack",tileSize).range,10*tileSize);
});

test("both camera views aim melee where the player is looking",()=>{
 const {combat,game,enemy,strikes}=create();
 for(const view of [{firstPersonActive:true},{mode:"third",view:{shown:true}}]){
  game.renderer={...view,yaw:0};
  assert.equal(combat.nearest(),null);
  assert.match(combat.tryAttack(enemy),/out of melee reach/);
  game.renderer.yaw=Math.PI/2;
  assert.equal(combat.nearest(),enemy);
 }
 game.renderer={firstPersonActive:true,yaw:Math.PI/2,pitch:Math.PI/3};
 assert.equal(combat.nearest(),null);
 game.renderer.pitch=0;
 assert.equal(combat.tryAttack(enemy),"");
 combat.time=175;combat.resolveMelee();
 assert.deepEqual(strikes,[enemy]);
});
