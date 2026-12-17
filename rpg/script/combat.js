import {rangeHit} from "./archery-range.js";
import {achievementEvent} from "./achievements.js";
import {walkHeight} from "./landscape-3d.js";
import {isWeaponSheathed,isBow,isArrow,bowCharge,arrowDistance,ballisticArrowStep,bowAim,arrowDrift,rangedAccuracy,rangedMaxHit,launchVelocity,arrowSurvives,OUTDOOR_PURSUIT_TILES} from "./archery.js";
import {dungeonDetection,patrolEnemy,navigateEnemy,detectEnemy,bossArena,inBossArena,enemyLeash} from "./enemy-navigation.js";
import {roomDungeonScenes} from "./dev-rooms.js";
import {enemySpecial,specialTick,specialAttackGuard,specialAttackMultiplier,specialAttackCooldown,clearSpecials} from "./enemy-specials.js";
import {spawnSettings} from "./enemy-placement.js";
import {moleBurrow} from "./combat-grounds.js";
import {horseDamage} from "./livestock.js";
import {rollShards} from "./stamina-shards.js";
import {MINE,KING,mineAttackGuard,miningTick,miningSpecial,miningKill,miningVictory} from "./mining-dungeon.js";
import {CELLAR,ratBossClear} from "./mayor-quest.js";
import {questKill,bossJump,clearDungeon} from "./fisher-quest.js";
import {dropMonsterLoot,pruneLoot} from "./loot-tables.js";
import {combatLevel,playerCombatLevel,equipmentBonus} from "./monster-config.js";
import {combatTotals} from "./equipment-stats.js";
import {MELEE_REACH_TILES,playerBody,monsterBody,bladeLength,bladePose,bladeContact,bodyGap,SWING_MS,CONTACT_START,CONTACT_END} from "./melee-contact.js";
export const ATTACK_MODES=["auto","manual","hybrid"];
export const normalizeAttackMode=mode=>ATTACK_MODES.includes(mode)?mode:"auto";
export const STYLES=["attack","strength","defense"];
export const SLIME={name:"Slime",level:1,maxHealth:5,attack:1,defense:1,maxHit:2,cooldown:2400,respawn:10000};
export function weaponCooldown(weapon){return Math.max(1,weapon?.attackSpeed??4)*600;}
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export {MELEE_REACH_TILES};
const enemyReach=e=>e.boss?.92:.60;
export function enemyMeleeSpacing(scene,e,p){return scene.tileSize*(playerBody(p).radius+monsterBody(e).radius+Math.min(.43,enemyReach(e)*.78));}
const meleeAim=(g,p)=>bowAim(g.renderer,p.facing);
const ground=(scene,actor)=>walkHeight(scene,actor.x/scene.tileSize,actor.y/scene.tileSize);
function playerCanReach(scene,p,e,aim,length){
 const enemy=monsterBody(e),t=scene.tileSize;
 if(e.jump||p.climb||p.swimY!=null||bodyGap(p,playerBody(p),e,enemy,t)>length+.04+1e-8)return false;
 const base=ground(scene,p)+(p.jumpHeight??0),bottom=ground(scene,e);
 for(let i=0;i<=8;i++)if(bladeContact(bladePose(p,base,t,aim,length,CONTACT_START+(CONTACT_END-CONTACT_START)*i/8),e,enemy,bottom,t))return true;
 return false;
}
function enemyCanReach(scene,e,p){
 const enemy=monsterBody(e),player=playerBody(p),t=scene.tileSize;
 if(bodyGap(e,enemy,p,player,t)>enemyReach(e))return false;
 const z=ground(scene,e),pz=ground(scene,p)+(p.jumpHeight??0);
 return pz<=z+enemy.height+.15&&pz+player.height>=z+.08;
}
export function combatProfile(player,style,tileSize=32){
 const t=combatTotals(player.equipment),weapon=player.equipment.item("sword"),ranged=isBow(weapon),level=id=>player.skills[id]?.level??1;
 const accuracy=ranged?rangedAccuracy(level("ranged"),{...weapon,rangedAttack:t.rangedAttack}):level("attack")+Math.max(0,Math.max(t.stabAttack,t.slashAttack,t.crushAttack))/4+(style==="attack"?3:0);
 const maxHit=ranged?rangedMaxHit(weapon,player.equipment.item("ammo"),1,level("ranged")):Math.max(1,Math.floor(1+(level("strength")+t.strengthBonus+(style==="strength"?4:0))/4));
 const defense=level("defense")+Math.max(0,t.crushDefense)/4+(style==="defense"?3:0);
 return {accuracy:accuracy*(1+(player.mount?.attack??0)/100),maxHit:Math.max(1,Math.round(maxHit*(1+(player.mount?.attack??0)/100))),defense:defense*(1+(player.mount?.defense??0)/100),ranged,range:ranged?tileSize*(weapon.bowRange??10):tileSize*bladeLength(weapon),cooldown:weaponCooldown(weapon)};
}
export function hitChance(accuracy,defense){return clamp((accuracy+2)/(accuracy+defense+4),.1,.95);}
export function rollHit(accuracy,defense,maxHit,random=Math.random){return random()<hitChance(accuracy,defense)?1+Math.floor(random()*maxHit):0;}
export function damageTaken(profile,style,random=Math.random,monster=SLIME){if(monster.lootTable==="cellar_rat"&&random()>(monster.attack===1?.08:monster.attack===2?.35:.65))return 0;const raw=rollHit(monster.attack+equipmentBonus(monster,"equipmentAttack"),profile.defense,monster.maxHit+Math.floor(((monster.strength??1)-1)/4)+equipmentBonus(monster,"equipmentStrength"),random);return Math.max(0,raw-(style==="defense"?1:0)-Math.floor(profile.defense/20));}
export const DUMMY={name:"Training Dummy",attack:1,strength:1,defense:1,maxHealth:10,maxHit:1,cooldown:2400,respawn:1000,speed:0,appearance:"dummy",color:"#ad8759",aggressive:false,aggroRange:48};
export function createEnemies(scene,monsters=scene.monsters){return (scene.enemySpawns??[]).flatMap(s=>{const base=s.dummy?DUMMY:spawnSettings(monsters?.[s.monster??"slime"],s.settings);const baseRange=s.respawnMs&&scene.id===CELLAR?Math.min(135,base?.aggroRange??100):null;const def=base&&scene.dungeon&&!s.dummy?{...base,aggressive:true,aggroRange:baseRange??dungeonDetection(scene,s.boss===true,base.aggroRange)}:base;if(!def)return [];const x=(s.x+.5)*scene.tileSize,y=(s.y+.5)*scene.tileSize;return [{id:s.id,monsterId:s.monster??"slime",modelId:s.modelId??null,def,boss:s.boss===true,dummy:s.dummy===true,x,y,homeX:x,homeY:y,hp:def.maxHealth,maxHp:def.maxHealth,respawnMs:!s.boss&&Number.isFinite(s.respawnMs)&&s.respawnMs>0?s.respawnMs:null,level:combatLevel(def),respawn:0,attackAt:0}];});}
// One persistent enemy record per authored spawner. It returns to its home
// instead of appending another live enemy or reviving a dungeon boss.
export function enemyRespawnAt(scene,e,time){
 if(e.summonedBy)return Infinity;
 if(scene.dungeon)return e.boss||!e.respawnMs?Infinity:time+e.respawnMs;
 return time+e.def.respawn;
}
export function respawnEnemy(scene,e,time,player,enemies=[]){
 if(e.hp>0||!(time>=e.respawn)||e.respawn===Infinity)return false;
 if(scene.dungeon&&(e.boss||e.summonedBy||!e.respawnMs))return false;
 if(e.respawnMs&&[player,...enemies.filter(other=>other!==e&&other.hp>0)].some(actor=>actor&&Math.hypot(actor.x-e.homeX,actor.y-e.homeY)<scene.tileSize*.8))return false;
 e.deathAnim=null;e.hp=e.maxHp;e.regenCarry=0;e.x=e.homeX;e.y=e.homeY;e.alert=false;e.returning=false;e.attackAt=time+e.def.cooldown;e.nav=null;e.navRetry=0;e.detectAt=0;e.patrolTarget=null;e.patrolAt=0;e.hit=null;e.hitUntil=0;e.attackAnim=null;
 return true;
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const homeDistance=(e,p)=>Math.hypot(p.x-e.homeX,p.y-e.homeY);
export const pursuitRange=(e,scene)=>Math.max(192,e.def.aggroRange*2,scene?.id==="outside"&&!e.boss?scene.tileSize*OUTDOOR_PURSUIT_TILES:0);
// Full recovery takes at most three active seconds after disengaging.
export function regenerateMonster(e,dt){if(e.dummy||e.alert||e.hp<=0||e.hp>=e.maxHp)return;e.regenCarry=(e.regenCarry??0)+dt*e.maxHp/3;const heal=Math.floor(e.regenCarry+1e-9);if(heal>0){e.hp=Math.min(e.maxHp,e.hp+heal);e.regenCarry=Math.max(0,e.regenCarry-heal);}if(e.hp===e.maxHp)e.regenCarry=0;}
export function attackPathClear(scene,a,b,canOccupy,step=12){const d=distance(a,b),steps=Math.ceil(d/step);for(let i=1;i<steps;i++){const q=i/steps;if(!canOccupy(scene,a.x+(b.x-a.x)*q,a.y+(b.y-a.y)*q,1))return false;}return true;}
function stepToward(e,x,y,step,scene,canOccupy){const dx=x-e.x,dy=y-e.y,d=Math.hypot(dx,dy);if(d<=0)return;e.facingAngle=Math.atan2(dy,dx);const n=Math.min(d,step),nx=e.x+dx/d*n,ny=e.y+dy/d*n;if(canOccupy(scene,nx,ny,10)){e.x=nx;e.y=ny;}else{if(canOccupy(scene,nx,e.y,10))e.x=nx;if(canOccupy(scene,e.x,ny,10))e.y=ny;}}
export class Combat{
 constructor(game){
  this.game=game;this.target=null;this.draw=null;this.projectiles=[];this.shotSerial=0;this.time=0;this.nextAttack=0;this.lastCooldown=2400;this.confirmedCooldown=null;this.attackMode="auto";this.style=document.getElementById("combat-style");this.mode=document.getElementById("combat-mode");this.hud=document.getElementById("combat-status");this.label=document.getElementById("combat-label");this.bar=document.getElementById("combat-cooldown");this.hint=document.getElementById("combat-hint");this.switchTarget=document.getElementById("combat-switch-target");this.dummyHud=document.getElementById("dummy-damage");this.dummyUntil=0;
  this.switchTarget.addEventListener("click",()=>{if(game.active&&!game.paused())this.cycleTarget();});
  try{this.attackMode=normalizeAttackMode(localStorage.getItem("rpg-combat-mode"));}catch{}this.mode.value=this.attackMode;
  this.mode.addEventListener("change",()=>{this.attackMode=normalizeAttackMode(this.mode.value);this.stop();try{localStorage.setItem("rpg-combat-mode",this.mode.value);}catch{}});
  this.style.addEventListener("change",()=>{if(game.player&&STYLES.includes(this.style.value))game.player.combatStyle=this.style.value;});
 }
 get manual(){return this.attackMode==="manual";}
 get autoInitiate(){return this.attackMode==="auto";}
 init(){this.stop();this.projectiles=[];this.time=0;this.nextAttack=0;this.confirmedCooldown=null;const w=this.game.world;for(const scene of [w,...Object.values(w.interiors)])scene.enemies=createEnemies(scene,w.monsters);this.style.value=this.game.player.combatStyle;}
 stop(preserveDraw=false){if(!preserveDraw){this.meleeSwing=null;this.cancelBowDraw();}this.target=null;this.game.player&&(this.game.player.combatTarget=null);this.hud.hidden=true;}
 hostile(){if(!this.game.world||!this.game.player)return false;return (this.game.scene?.enemies??[]).some(e=>!e.dummy&&e.hp>0&&e.alert);}
 clearEncounter(){this.projectiles=[];if(this.game.player)this.game.player.arrowProjectiles=[];if(this.game.player)this.game.player.specialStatus={};for(const scene of [this.game.world,...Object.values(this.game.world?.interiors??{})])for(const e of scene?.enemies??[]){e.alert=false;e.returning=true;e.jump=null;e.impact=null;e.nextJump=0;e.burrow=null;e.nextBurrow=0;clearSpecials(scene,e);if(e.hp>0&&!e.dummy){e.hp=e.maxHp;e.regenCarry=0;}}this.stop();this.dummyHud.hidden=true;}
 targetable(e){const g=this.game;return e?.hp>0&&!e.burrow&&!(g.scene.id===MINE&&e.monsterId===KING&&g.scene.enemies.some(a=>a.mini&&a.hp>0));}
 inReach(e,profile){const g=this.game,p=g.player;return profile.ranged?distance(e,p)<=profile.range:playerCanReach(g.scene,p,e,meleeAim(g,p),profile.range/g.scene.tileSize);}
 nearest(){const g=this.game,p=g.player,profile=combatProfile(p,p.combatStyle,g.scene.tileSize);let best=null,d=Infinity;for(const e of g.scene.enemies??[]){const dist=distance(e,p);if(this.targetable(e)&&dist<=d&&this.inReach(e,profile)&&attackPathClear(g.scene,p,e,g.canOccupy)){best=e;d=dist;}}return best;}
 cycleTarget(){
  const g=this.game,p=g.player;if(!p||isWeaponSheathed(p)||!p.equipment.item("sword"))return false;
  const profile=combatProfile(p,p.combatStyle,g.scene.tileSize);
  const candidates=(g.scene.enemies??[]).filter(e=>this.targetable(e)&&this.inReach(e,profile)&&attackPathClear(g.scene,p,e,g.canOccupy)).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
  if(!candidates.length){g.notify("No reachable targets.");return false;}
  const next=candidates[(candidates.indexOf(this.target)+1)%candidates.length];this.target=next;this.hud.hidden=false;g.workQueue.cancel("");
  if(!next.dummy&&!isBow(p.equipment.item("sword"))){if(!next.alert)next.attackAt=this.time+next.def.cooldown;next.alert=true;next.returning=false;next.regenCarry=0;}
  g.notify("Target: "+next.def.name);return true;
 }
 preferredTarget(){const e=this.target,g=this.game,p=g.player;return this.targetable(e)&&this.inReach(e,combatProfile(p,p.combatStyle,g.scene.tileSize))&&attackPathClear(g.scene,p,e,g.canOccupy)?e:this.nearest();}
 focusEnemy(enemy){
  const g=this.game;
  this.target=enemy;this.hud.hidden=false;
  if(!enemy.dummy){if(!enemy.alert)enemy.attackAt=this.time+enemy.def.cooldown;enemy.alert=true;enemy.regenCarry=0;enemy.returning=false;}
 }
 engage(enemy=this.preferredTarget()){
  const g=this.game,p=g.player;if(isWeaponSheathed(p))return false;
  if(!p.equipment.item("sword"))return false;
  if(isBow(p.equipment.item("sword")))return !!g.interactionSource&&this.beginBowDraw(g.interactionSource);
  if(!this.targetable(enemy)||!this.inReach(enemy,combatProfile(p,p.combatStyle,g.scene.tileSize))||!attackPathClear(g.scene,p,enemy,g.canOccupy))return false;
  g.workQueue.cancel("");this.focusEnemy(enemy);
  if(this.manual)this.swingMelee();
  return true;
 }
 drawnMelee(){
  const g=this.game,p=g.player,w=p?.equipment.item("sword");
  return !!w&&!isBow(w)&&!isWeaponSheathed(p)&&!p.climb&&p.swimY==null&&(!g.tools?.currentType||g.tools.currentType==="sword")&&!g.scene?.arcade&&!g.scene?.arcadeBar;
 }
 swingMelee(){
  const g=this.game,p=g.player;if(!this.drawnMelee())return false;
  if(this.time<this.nextAttack)return true;
  const profile=combatProfile(p,p.combatStyle,g.scene.tileSize),weapon={...p.equipment.item("sword"),id:p.equipment.get("sword")?.id};
  const aim=meleeAim(g,p),length=bladeLength(weapon),start=this.time;
  this.lastCooldown=profile.cooldown+(this.manual?0:500);this.nextAttack=start+this.lastCooldown;
  g.workQueue.cancel("");
  this.meleeSwing={scene:g.scene,profile,weapon,aim,length,start,previous:0,hit:new Set()};
  p.attackAnim={tool:weapon,start:performance.now()/1000,combatStart:start,angle:aim.angle,aim,length,ranged:false};
  g.audio.playEffect("miss");
  return true;
 }
 cancelBowDraw(){
  this.draw=null;const p=this.game.player;if(p){p.bowDraw=null;}
  const hud=document.getElementById("bow-draw-hud");if(hud)hud.hidden=true;
 }
 beginBowDraw(source,target=null){
  const g=this.game,p=g.player,weapon=p?.equipment.item("sword"),ammo=p?.equipment.get("ammo");
  if(!g.active||g.paused()||isWeaponSheathed(p)||!isBow(weapon)||p.climb||p.swimY!=null||g.developer?.active||g.dying||g.doorTravel)return false;
  if(g.rangeRun&&performance.now()<g.rangeRun.start)return true;
  if(this.draw)return true;
  if(!ammo||!isArrow(ammo.id)||ammo.quantity<1){g.notify("Equip arrows first.");return true;}
  const required=p.equipment.item("ammo")?.rangedLevel??1;if(!g.rangeRun&&(p.skills.ranged?.level??1)<required){g.notify("Ranged level "+required+" required to use these arrows.");return true;}
  const profile=combatProfile(p,p.combatStyle,g.scene.tileSize);
  this.draw={source,start:this.time,scene:g.scene,weaponId:p.equipment.get("sword").id,target,profile};
  g.workQueue.cancel("");this.updateBowDraw();return true;
 }
 updateBowDraw(){
  const d=this.draw,g=this.game,p=g.player;if(!d)return;
  if(isWeaponSheathed(p)||g.scene!==d.scene||p.equipment.get("sword")?.id!==d.weaponId||g.paused()||g.mobile?.menuOpen||p.climb||p.swimY!=null||g.developer?.active){this.cancelBowDraw();return;}
  const q=bowCharge(this.time-d.start,d.profile.cooldown);
  p.bowDraw={charge:q,weaponId:d.weaponId,target:d.target};
  const hud=document.getElementById("bow-draw-hud");if(hud){hud.hidden=false;document.getElementById("bow-draw-progress").value=q;document.getElementById("bow-draw-label").textContent="Draw "+Math.round(q*100)+"% · "+(q*d.profile.range/g.scene.tileSize).toFixed(1)+" / "+(d.profile.range/g.scene.tileSize)+" tiles";}
 }
 releaseBow(source){
  const d=this.draw,g=this.game,p=g.player;if(!d||d.source!==source)return false;
  const q=bowCharge(this.time-d.start,d.profile.cooldown);
  this.cancelBowDraw();
  if(isWeaponSheathed(p)||g.paused()||g.mobile?.menuOpen||g.scene!==d.scene||p.equipment.get("sword")?.id!==d.weaponId||p.climb||p.swimY!=null||g.dying||g.doorTravel)return false;
  if(q<.06)return true;
  const ammo=p.equipment.get("ammo");if(!ammo||!isArrow(ammo.id)||ammo.quantity<1){g.notify("Equip arrows first.");return true;}
  const required=p.equipment.item("ammo")?.rangedLevel??1;if(!g.rangeRun&&(p.skills.ranged?.level??1)<required){g.notify("Ranged level "+required+" required to use these arrows.");return true;}
  const profile=combatProfile(p,p.combatStyle,g.scene.tileSize),weapon={...p.equipment.item("sword"),id:d.weaponId};
  const aim=bowAim(g.renderer,p.facing),angle=aim.angle;profile.maxHit=Math.max(1,Math.round(rangedMaxHit(weapon,p.equipment.item("ammo"),q,p.skills.ranged?.level??1)*(1+(p.mount?.attack??0)/100)));
  const range=arrowDistance(profile.range,q);
  const height=walkHeight(g.scene,p.x/g.scene.tileSize,p.y/g.scene.tileSize)+(p.jumpHeight??0)+1.05;
  // Third person and top-down use a modest upward launch, first person follows pitch.
  const launch=g.renderer.firstPersonActive?aim:{...aim,pitch:.32,dx:Math.cos(angle)*Math.cos(.32),dy:Math.sin(angle)*Math.cos(.32),dz:Math.sin(.32)};
  const shot={id:++this.shotSerial,scene:g.scene,x:p.x,y:p.y,originX:p.x,originY:p.y,height,age:0,...launchVelocity(profile.range/g.scene.tileSize,q,launch),...arrowDrift(launch,p.skills.ranged?.level??1,weapon.rangedAttack??0,q),dx:launch.dx,dy:launch.dy,angle,pitch:launch.pitch,hitRadius:g.scene.tileSize*.48,profile,weapon,ammoId:ammo.id};
  shot.rangeShot=!!g.rangeRun;
  if(!shot.rangeShot&&--ammo.quantity<=0)p.equipment.slots.ammo=null;g.equipmentHUD.render();
  this.projectiles.push(shot);p.arrowProjectiles=this.projectiles;if(!shot.rangeShot)achievementEvent(g,"shots");
  p.attackAnim={tool:weapon,start:performance.now()/1000,angle,ranged:true,projectile:true,x:p.x+shot.dx*range,y:p.y+shot.dy*range};
  g.audio.playEffect("miss");return true;
 }
 tickArrows(dt,canOccupy){
  const g=this.game,p=g.player;const next=[];
  for(const shot of this.projectiles){
   if(shot.scene!==g.scene||g.dying)continue;
   const result=ballisticArrowStep(shot,dt,g.scene,canOccupy,g.scene.enemies??[],e=>e.hp>0&&!e.burrow,(x,y)=>walkHeight(shot.scene,x/shot.scene.tileSize,y/shot.scene.tileSize),p);
   if(!result.done){next.push(shot);continue;}
   if(shot.rangeShot){if(result.enemy)rangeHit(g,result.enemy);continue;}
   if(result.reason==="self"){
    const hit=Math.min(p.stats.health,Math.max(1,Math.ceil(Math.abs(shot.vz)/3)));
    p.stats.health-=hit;p.damageFlash=performance.now()/1000+.35;p.hitDisplay={hit,start:performance.now()/1000};achievementEvent(g,"selfHit");g.audio.playEffect("hurt");g.notify("Your falling arrow hit you for "+hit+" damage!",true);
    if(p.stats.health<=0){g.defeated();break;}
   }
   if(result.enemy){
    const e=result.enemy,before=e.hp;
    if(!e.dummy){if(!e.alert)e.attackAt=this.time+e.def.cooldown;e.alert=true;e.returning=false;e.regenCarry=0;this.target=e;this.hud.hidden=false;}
    if(this.targetable(e))this.applyHit(e,shot.profile,shot.weapon,true);
    if(!e.dummy&&e.hp<before){achievementEvent(g,"arrowHits");achievementEvent(g,"longestHit",Math.hypot(e.x-shot.originX,e.y-shot.originY)/shot.scene.tileSize);if(e.hp<=0)achievementEvent(g,"arrowKills");}
   }
   if(result.reason!=="expired"){
    if(arrowSurvives(result.reason)&&g.scene===shot.scene){
     const drops=g.scene.objects,active=drops.filter(o=>o.arrowRecovery&&!o.collected&&o.expiresAt>this.time);
     if(active.length<200){const x=shot.x/g.scene.tileSize-.5,y=shot.y/g.scene.tileSize-.5;drops.push({id:"recovered-arrow-"+crypto.randomUUID(),type:"pickup",monsterLoot:true,arrowRecovery:true,item:shot.ammoId,quantity:1,x,y,collected:false,expiresAt:this.time+120000});}
    }else achievementEvent(g,"broken");
   }
   if(g.dying||g.dungeonVictoryPending)break;
  }
  this.projectiles=next;p.arrowProjectiles=next;
 }
 tryAttack(e){
  const g=this.game,p=g.player,profile=combatProfile(p,p.combatStyle,g.scene.tileSize);
  if(!this.drawnMelee())return "Draw a melee weapon first.";
  if(!this.targetable(e)||!(g.scene.enemies??[]).includes(e))return "No target.";
  if(!this.inReach(e,profile))return "Target is out of melee reach.";
  if(!attackPathClear(g.scene,p,e,g.canOccupy))return "Attack path is blocked.";
  if(this.time<this.nextAttack)return "Weapon is cooling down.";
  this.swingMelee();return "";
 }
 resolveMelee(){
  const swing=this.meleeSwing;if(!swing)return;
  const g=this.game,p=g.player,{scene,aim,weapon,profile,length,start,hit}=swing;
  if(g.scene!==scene||g.dying||g.doorTravel||!this.drawnMelee()||p.equipment.get("sword")?.id!==weapon.id){this.meleeSwing=null;return;}
  const q=Math.max(0,Math.min(1,(this.time-start)/SWING_MS)),end=Math.min(CONTACT_END,q),from=Math.max(CONTACT_START,swing.previous);
  if(end>=from){
   const tile=scene.tileSize,base=ground(scene,p)+(p.jumpHeight??0),body=playerBody(p);
   const candidates=(scene.enemies??[]).flatMap(e=>{
    if(hit.has(e)||e.jump||!this.targetable(e))return [];
    const bounds=monsterBody(e);
    if(bodyGap(p,body,e,bounds,tile)>length+.04)return [];
    return [{e,bounds,bottom:ground(scene,e)}];
   });
   // Substep skipped frames so a quick swipe cannot tunnel over a monster.
   const steps=Math.max(1,Math.ceil((end-from)*32));
   for(let n=0;n<=steps&&candidates.length;n++){
    const blade=bladePose(p,base,tile,aim,length,from+(end-from)*n/steps);
    for(let k=candidates.length-1;k>=0;k--){
     const {e,bounds,bottom}=candidates[k];
     if(!this.targetable(e))continue;
     const contact=weapon.weaponClass==="maul"?bladeContact({...blade,x:blade.tipX,y:blade.tipY,z:blade.tipZ},e,bounds,bottom,tile,.15):bladeContact(blade,e,bounds,bottom,tile);
     if(!contact||!attackPathClear(scene,p,contact,g.canOccupy,4)||!g.canOccupy(scene,contact.x,contact.y,1))continue;
     candidates.splice(k,1);hit.add(e);this.focusEnemy(e);
     this.applyHit(e,profile,weapon,false,{x:contact.x/tile,y:contact.y/tile,z:blade.z+(blade.tipZ-blade.z)*contact.t,angle:Math.atan2(blade.tipY-blade.y,blade.tipX-blade.x)});
     if(g.dying||g.dungeonVictoryPending||g.scene!==scene)return;
    }
   }
  }
  if(this.meleeSwing===swing){swing.previous=q;if(q>=1)this.meleeSwing=null;}
 }
 applyHit(e,profile,weapon,projectile=false,contact=null){
  const g=this.game,p=g.player;
  const damage=rollHit(profile.accuracy,e.def.defense+equipmentBonus(e.def,"equipmentDefense"),profile.maxHit),rolled=projectile?damage:Math.max(1,damage);const special=specialAttackGuard(g,e,rolled,this.time);if(special.blocked){g.notify(special.message);return special.message;}const hit=e.dummy?rolled:Math.min(e.hp,special.hit);
  const guard=mineAttackGuard(g,e,rolled,this.time);if(guard){if(!e.shield)g.notify(guard);return guard;}
  g.audio.playEffect(hit?"hit":"miss");if(hit&&e.hp>hit&&!e.dummy)g.audio.creatureSound(e,"hurt");if(!e.dummy)e.hp-=hit;const now=performance.now()/1000;e.hit=hit;e.hitUntil=now+.75;
  if(hit&&contact){e.meleeImpact={...contact,damage:hit,at:this.time};this.confirmedCooldown={name:weapon.name??"Weapon",ends:this.nextAttack,duration:this.lastCooldown,scene:g.scene};this.renderCombatHud();}
  if(e.dummy){this.dummyHud.textContent=(hit?"Damage: "+hit:"Miss")+" · Max hit: "+profile.maxHit;this.dummyHud.hidden=false;this.dummyUntil=this.time+1600;return "";}
  if(hit){g.gainXp(profile.ranged?"ranged":p.combatStyle,hit*4);const previous=p.stats.maxHealth;g.gainXp("health",hit);p.stats.maxHealth=p.skills.health.level;if(p.stats.maxHealth>previous)p.stats.health=Math.min(p.stats.maxHealth,p.stats.health+p.stats.maxHealth-previous);g.skillsHUD.render();}
  if(e.hp<=0){achievementEvent(g,"kills");if(e.boss)achievementEvent(g,"bossKills");clearSpecials(g.scene,e);e.deathAnim={start:now};g.audio.playEffect("monster-death");g.audio.creatureSound(e,"death");e.respawn=enemyRespawnAt(g.scene,e,this.time);e.alert=false;e.jump=null;e.impact=null;questKill(g,e);g.tutorial?.defeatedEnemy?.(e,projectile);miningKill(g,e);rollShards(g,"monster",e);const drops=dropMonsterLoot(g,e,this.time);g.notify(e.def.name+" defeated!"+(drops.length?(g.scene.dungeon?" Loot collected: ":" Loot dropped: ")+drops.map(d=>g.world.items[d.id].name+" ×"+d.quantity).join(", "):""));if(e.boss&&g.scene.dungeon&&(g.scene.devRoom?roomDungeonScenes(g.world,g.scene).every(f=>(f.enemies??[]).every(other=>!other.boss||other.hp<=0)):g.scene.enemies.every(other=>!other.boss||other.hp<=0))){const scene=g.scene;g.dungeonVictoryPending=true;g.dungeonVictoryAt=performance.now();g.player.moving=false;g.clearKeys();setTimeout(()=>{if(g.active&&g.scene===scene){if(scene.id===CELLAR)ratBossClear(g);else if(scene.id===MINE)miningVictory(g);else clearDungeon(g);}g.dungeonVictoryPending=false;g.dungeonVictoryAt=null;},1250);}if(this.target===e){this.target=null;p.combatTarget=null;this.renderCombatHud();}}return "";
 }
 tick(dt,canOccupy){
  const g=this.game,p=g.player,scene=g.scene,style=p.combatStyle,profile=combatProfile(p,style,scene.tileSize);this.time+=dt*1000;p.combatLevel=playerCombatLevel(p);this.updateBowDraw();this.tickArrows(dt,canOccupy);if(g.dying||g.dungeonVictoryPending){this.renderCombatHud(profile);return;}
  if(this.time>=this.dummyUntil)this.dummyHud.hidden=true;
  if(miningTick(g,this.time,dt)||specialTick(g,this.time,dt))return;
  const enemies=scene.enemies??[];
  for(const s of [g.world,...Object.values(g.world.interiors??{})])if(s!==scene)for(const e of s.enemies??[])regenerateMonster(e,dt);
  if(this.time>=(this.nextLootPrune??0)){this.nextLootPrune=this.time+1000;for(const s of [g.world,...Object.values(g.world.interiors??{})])pruneLoot(s,this.time);}

  if(this.target&&(!enemies.includes(this.target)||!this.targetable(this.target)||(this.target.dummy&&(distance(p,this.target)>profile.range+scene.tileSize*2.5||enemies.some(e=>!e.dummy&&e.alert)))))this.stop(true);
  for(const e of enemies){
   if(e.dummy)continue;
   if(e.hp<=0){respawnEnemy(scene,e,this.time,p,enemies);continue;}
   if(e.monsterId==="maze_mole"&&moleBurrow(g,e,this.time,canOccupy)){if(this.target===e)this.stop();continue;}
   const arena=bossArena(scene,e),leash=enemyLeash(scene,e,pursuitRange(e,scene));if(scene.id==="outside"&&!e.alert&&!e.returning&&distance(e,p)>scene.tileSize*24)continue;
   if(e.alert&&!e.jump&&(arena?.authored?!inBossArena(scene,e,p):homeDistance(e,p)>leash)){e.alert=false;e.returning=true;e.jump=null;e.nextJump=0;clearSpecials(scene,e);if(this.target===e){this.stop(true);g.notify(e.def.name+" lost interest.");}}
   if(e.monsterId!=="maze_mole")regenerateMonster(e,dt);
   if(e.returning&&arena&&detectEnemy(scene,e,p,canOccupy,this.time,leash)){e.returning=false;e.alert=true;e.nav=null;e.regenCarry=0;e.attackAt=this.time+e.def.cooldown;}
   if(e.returning){navigateEnemy(scene,e,{x:e.homeX,y:e.homeY},dt*Math.max(20,e.def.speed),canOccupy,this.time,Math.max(leash,homeDistance(e,e)),2);if(Math.hypot(e.x-e.homeX,e.y-e.homeY)<=3||e.def.speed===0)e.returning=false;continue;}
   if(e.def.aggressive&&!e.alert&&detectEnemy(scene,e,p,canOccupy,this.time,leash)){e.alert=true;e.patrolTarget=null;e.nav=null;e.regenCarry=0;e.attackAt=this.time+e.def.cooldown;}
   if(e.alert){
    if(enemySpecial(g,e,this.time)){if(g.dying||g.scene!==scene)return;continue;}
    if(scene.id===MINE&&miningSpecial(g,e,this.time)){if(g.dying)return;continue;}
    if(scene.id!==MINE&&!e.def.specials?.length&&e.monsterId!=="rat_king"&&e.monsterId!=="maze_mole"&&bossJump(g,e,dt,canOccupy,this.time)){if(g.scene!==scene)return;continue;}
    if(g.workQueue.job)g.workQueue.cancel("Production interrupted by a monster.");
    if(this.drawnMelee()&&!this.target&&this.autoInitiate&&this.targetable(e)&&this.inReach(e,profile)&&attackPathClear(scene,p,e,canOccupy)&&p.equipment.item("sword")){this.target=e;this.hud.hidden=false;}
    const d=distance(e,p),stop=enemyMeleeSpacing(scene,e,p),clear=attackPathClear(scene,e,p,canOccupy);if(d>stop+.5)navigateEnemy(scene,e,p,dt*Math.max(20,e.def.speed),canOccupy,this.time,leash,stop);else if(e.boss&&d<stop-.5&&d>0){const step=Math.min(stop-d,dt*Math.max(20,e.def.speed)),x=e.x+(e.x-p.x)/d*step,y=e.y+(e.y-p.y)/d*step;if((!arena||!arena.authored||inBossArena(scene,e,{x,y}))&&canOccupy(scene,x,y,10)){e.x=x;e.y=y;}}if(d<=stop+.5&&clear)e.facingAngle=Math.atan2(p.y-e.y,p.x-e.x);
    if(this.time>=e.attackAt&&enemyCanReach(scene,e,p)&&attackPathClear(scene,e,p,canOccupy)){g.unsheatheWeapon?.(true);e.attackAt=this.time+e.def.cooldown*specialAttackCooldown(e,this.time);e.facingAngle=Math.atan2(p.y-e.y,p.x-e.x);const hit=Math.round(damageTaken(profile,style,Math.random,e.def)*specialAttackMultiplier(e,this.time));g.audio.playEffect(hit?"hurt":"miss");g.audio.creatureSound(e,"attack");p.stats.health=Math.max(0,p.stats.health-Math.max(0,hit-horseDamage(g,hit)));const now=performance.now()/1000;e.attackAnim={start:now,angle:Math.atan2(p.y-e.y,p.x-e.x)};p.damageFlash=now+.35;p.hitDisplay={hit,start:now};if(p.stats.health<=0){this.clearEncounter();g.defeated();return;}}
   }else patrolEnemy(scene,e,dt,canOccupy,this.time);
  }
  this.resolveMelee();if(g.dying||g.dungeonVictoryPending){this.renderCombatHud(profile);return;}
  if(this.target&&!this.targetable(this.target))this.stop(true);
  if(this.drawnMelee()&&this.autoInitiate&&(!this.target||!this.inReach(this.target,profile))){const next=this.nearest();if(next&&next!==this.target&&!next.dummy&&p.equipment.item("sword"))this.engage(next);}
  const e=this.target;if(!e){this.renderCombatHud(profile);return;}
  if(g.dying||g.dungeonVictoryPending)return;
  if(!profile.ranged&&this.attackMode==="hybrid"&&distance(p,e)>profile.range+scene.tileSize*2.5){this.stop();this.renderCombatHud(profile);return;}
  const reason=isWeaponSheathed(p)?"Weapon sheathed":profile.ranged?"Hold interact to draw, release to shoot.":this.manual?"Swing your weapon to attack":this.tryAttack(e);
  this.renderCombatHud(profile,reason);
 }
 renderCombatHud(profile=null,reason=""){
  const g=this.game,p=g.player,e=this.target?.hp>0?this.target:null,c=this.confirmedCooldown;
  const cooldown=c?.scene===g.scene&&this.time<c.ends?c:null;
  this.hud.hidden=!e&&!cooldown;
  if(this.switchTarget)this.switchTarget.hidden=!e;
  if(!e&&!cooldown)return;
  if(cooldown){
   const remaining=Math.max(0,cooldown.ends-this.time);
   this.label.textContent=cooldown.name+" cooldown";
   this.hint.textContent=(remaining/1000).toFixed(1)+" s until ready"+(e?" · "+e.def.name+" "+e.hp+"/"+(e.maxHp??e.hp)+" HP":"");
   this.bar.value=clamp(1-remaining/Math.max(1,cooldown.duration),0,1);
   return;
  }
  profile??=combatProfile(p,p.combatStyle,g.scene.tileSize);
  this.label.textContent=e.def.name+(e.dummy?" · Practice":" · Lv "+e.level+" · "+e.hp+"/"+e.maxHp+" HP")+" · "+(profile.ranged?"Ranged":p.combatStyle);
  this.hint.textContent=reason||(this.manual?"Swing your weapon to attack":"Automatic combat");
  this.bar.value=profile.ranged?(this.draw?bowCharge(this.time-this.draw.start,profile.cooldown):0):clamp(1-(this.nextAttack-this.time)/this.lastCooldown,0,1);
 }
}
