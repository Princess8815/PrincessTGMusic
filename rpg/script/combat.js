import {combatLevel,playerCombatLevel} from "./monster-config.js";
import {combatTotals} from "./equipment-stats.js";
export const STYLES=["attack","strength","defense"];
export const SLIME={name:"Slime",level:1,maxHealth:5,attack:1,defense:1,maxHit:2,cooldown:2400,respawn:10000};
export function weaponCooldown(weapon){return Math.max(1,weapon?.attackSpeed??4)*600;}
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export function combatProfile(player,style){
 const t=combatTotals(player.equipment),weapon=player.equipment.item("sword"),ranged=weapon?.category==="Weapon",level=id=>player.skills[id]?.level??1;
 const accuracy=level("attack")+Math.max(0,ranged?t.rangedAttack:Math.max(t.stabAttack,t.slashAttack,t.crushAttack))/4+(style==="attack"?3:0);
 const maxHit=Math.max(1,Math.floor(1+(level("strength")+(ranged?t.rangedStrength:t.strengthBonus)+(style==="strength"?4:0))/4));
 const defense=level("defense")+Math.max(0,t.crushDefense)/4+(style==="defense"?3:0);
 return {accuracy,maxHit,defense,ranged,range:ranged?192:64,cooldown:weaponCooldown(weapon)};
}
export function hitChance(accuracy,defense){return clamp((accuracy+2)/(accuracy+defense+4),.1,.95);}
export function rollHit(accuracy,defense,maxHit,random=Math.random){return random()<hitChance(accuracy,defense)?1+Math.floor(random()*maxHit):0;}
export function damageTaken(profile,style,random=Math.random,monster=SLIME){const raw=rollHit(monster.attack,profile.defense,monster.maxHit+Math.floor(((monster.strength??1)-1)/4),random);return Math.max(0,raw-(style==="defense"?1:0)-Math.floor(profile.defense/20));}
export function createEnemies(scene,monsters=scene.monsters){return (scene.enemySpawns??[]).flatMap(s=>{const def=monsters?.[s.monster??"slime"];if(!def)return [];const x=(s.x+.5)*scene.tileSize,y=(s.y+.5)*scene.tileSize;return [{id:s.id,def,x,y,homeX:x,homeY:y,hp:def.maxHealth,maxHp:def.maxHealth,level:combatLevel(def),respawn:0,attackAt:0}];});}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const homeDistance=(e,p)=>Math.hypot(p.x-e.homeX,p.y-e.homeY);
function stepToward(e,x,y,step,scene,canOccupy){const dx=x-e.x,dy=y-e.y,d=Math.hypot(dx,dy);if(d<=0)return;const n=Math.min(d,step);if(canOccupy(scene,e.x+dx/d*n,e.y+dy/d*n,10)){e.x+=dx/d*n;e.y+=dy/d*n;}}
export class Combat{
 constructor(game){this.game=game;this.target=null;this.time=0;this.nextAttack=0;this.style=document.getElementById("combat-style");this.hud=document.getElementById("combat-status");this.label=document.getElementById("combat-label");this.bar=document.getElementById("combat-cooldown");this.style.addEventListener("change",()=>{if(game.player&&STYLES.includes(this.style.value)){game.player.combatStyle=this.style.value;this.stop();}});}
 init(){this.target=null;this.time=0;this.nextAttack=0;const w=this.game.world;for(const scene of [w,...Object.values(w.interiors)])scene.enemies=createEnemies(scene,w.monsters);this.style.value=this.game.player.combatStyle;}
 stop(){this.target=null;this.hud.hidden=true;}
 nearest(){const g=this.game,p=g.player,profile=combatProfile(p,p.combatStyle);let best=null,d=profile.range;for(const e of g.scene.enemies??[]){const dist=distance(e,p);if(e.hp>0&&dist<=d){best=e;d=dist;}}return best;}
 engage(enemy=this.nearest()){
  const g=this.game,p=g.player;if(!enemy||enemy.hp<=0)return false;
  if(this.target===enemy){this.stop();g.notify("Combat stopped.");return true;}
  if(!p.equipment.item("sword")||g.tools.currentType!=="sword"){g.notify("Switch to your equipped weapon first.");return true;}
  if(distance(p,enemy)>combatProfile(p,p.combatStyle).range)return false;
  g.workQueue.cancel("");this.target=enemy;if(!enemy.alert)enemy.attackAt=this.time+enemy.def.cooldown;enemy.alert=true;this.hud.hidden=false;return true;
 }
 tick(dt,canOccupy){
  const g=this.game,p=g.player,scene=g.scene,style=p.combatStyle,profile=combatProfile(p,style);this.time+=dt*1000;
  p.combatLevel=playerCombatLevel(p);
  const enemies=scene.enemies??[];
  for(const other of [g.world,...Object.values(g.world.interiors??{})])if(other!==scene)for(const e of other.enemies??[])e.alert=false;
  if(this.target&&(!enemies.includes(this.target)||this.target.hp<=0||p.moving||g.tools.currentType!=="sword"||!p.equipment.item("sword")||distance(p,this.target)>profile.range+5))this.stop();
  for(const e of enemies){
   if(e.hp<=0){if(this.time>=e.respawn){e.hp=e.maxHp;e.x=e.homeX;e.y=e.homeY;e.alert=false;e.attackAt=this.time+e.def.cooldown;}continue;}
   const leash=Math.max(192,e.def.aggroRange*2);
   if(e.def.aggressive&&distance(e,p)<=e.def.aggroRange&&homeDistance(e,p)<=leash&&!e.alert){e.alert=true;e.attackAt=this.time+e.def.cooldown;}
   if(e.alert&&(homeDistance(e,p)>leash||(!e.def.aggressive&&this.target!==e))){e.alert=false;}
   if(e.alert){
    if(g.workQueue.job)g.workQueue.cancel("Production interrupted by a monster.");
    if(!this.target&&!p.moving&&g.tools.currentType==="sword"&&p.equipment.item("sword")&&distance(e,p)<=profile.range){this.target=e;this.hud.hidden=false;g.workQueue.cancel("");}
    const d=distance(e,p);if(d>38)stepToward(e,p.x,p.y,Math.min(d-38,dt*e.def.speed),scene,canOccupy);
    if(distance(e,p)<=48&&this.time>=e.attackAt){e.attackAt=this.time+e.def.cooldown;const hit=damageTaken(profile,style,Math.random,e.def);p.stats.health=Math.max(0,p.stats.health-hit);const now=performance.now()/1000;e.attackAnim={start:now,angle:Math.atan2(p.y-e.y,p.x-e.x)};p.damageFlash=now+.35;p.hitDisplay={hit,start:now};if(p.stats.health<=0){this.stop();g.defeated();return;}}
   }else{const phase=this.time/1000+e.homeX/48;stepToward(e,e.homeX+Math.sin(phase*.55)*25,e.homeY+Math.cos(phase*.43)*25,dt*Math.min(26,e.def.speed),scene,canOccupy);}
  }
  const e=this.target;if(!e)return;
  if(this.time>=this.nextAttack){
   if(profile.ranged){const ammo=p.equipment.get("ammo");if(!ammo){g.notify("Equip arrows first.");this.stop();return;}if(--ammo.quantity<=0)p.equipment.slots.ammo=null;g.equipmentHUD.render();}
   this.nextAttack=this.time+profile.cooldown;const hit=Math.min(e.hp,rollHit(profile.accuracy,e.def.defense,profile.maxHit));e.hp-=hit;const now=performance.now()/1000;e.hit=hit;e.hitUntil=now+.75;p.attackAnim={start:now,angle:Math.atan2(e.y-p.y,e.x-p.x),ranged:profile.ranged,x:e.x,y:e.y};p.facing=Math.abs(e.x-p.x)>Math.abs(e.y-p.y)?(e.x>p.x?"right":"left"):(e.y>p.y?"down":"up");
   if(hit){g.gainXp(style,hit*4);const previous=p.stats.maxHealth;g.gainXp("health",hit);p.stats.maxHealth=p.skills.health.level;if(p.stats.maxHealth>previous)p.stats.health=Math.min(p.stats.maxHealth,p.stats.health+p.stats.maxHealth-previous);g.skillsHUD.render();}
   if(e.hp<=0){e.respawn=this.time+e.def.respawn;e.alert=false;g.notify(e.def.name+" defeated!");this.stop();return;}
  }
  this.label.textContent=e.def.name+" · Lv "+e.level+" · "+e.hp+"/"+e.maxHp+" HP · "+style;
  this.bar.value=clamp(1-(this.nextAttack-this.time)/profile.cooldown,0,1);
 }
}
