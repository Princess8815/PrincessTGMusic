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
export function damageTaken(profile,style,random=Math.random){const raw=rollHit(SLIME.attack,profile.defense,SLIME.maxHit,random);return Math.max(0,raw-(style==="defense"?1:0)-Math.floor(profile.defense/20));}
export function createEnemies(world){return world.enemySpawns.map(s=>({id:s.id,x:(s.x+.5)*world.tileSize,y:(s.y+.5)*world.tileSize,homeX:(s.x+.5)*world.tileSize,homeY:(s.y+.5)*world.tileSize,hp:SLIME.maxHealth,maxHp:SLIME.maxHealth,level:SLIME.level,respawn:0,attackAt:0}));}
export class Combat{
 constructor(game){this.game=game;this.target=null;this.time=0;this.nextAttack=0;this.style=document.getElementById("combat-style");this.hud=document.getElementById("combat-status");this.label=document.getElementById("combat-label");this.bar=document.getElementById("combat-cooldown");this.style.addEventListener("change",()=>{if(game.player&&STYLES.includes(this.style.value)){game.player.combatStyle=this.style.value;this.stop();}});}
 init(){this.target=null;this.time=0;this.nextAttack=0;this.game.world.enemies=createEnemies(this.game.world);this.style.value=this.game.player.combatStyle;}
 stop(){this.target=null;this.hud.hidden=true;}
 nearest(){const g=this.game,p=g.player;if(p.mapId!=="outside")return null;const profile=combatProfile(p,p.combatStyle);let best=null,d=profile.range;for(const e of g.world.enemies??[]){const dist=Math.hypot(e.x-p.x,e.y-p.y);if(e.hp>0&&dist<=d){best=e;d=dist;}}return best;}
 engage(enemy=this.nearest()){
  const g=this.game,p=g.player;if(!enemy||enemy.hp<=0||p.mapId!=="outside")return false;
  if(!p.equipment.item("sword")||g.tools.currentType!=="sword"){g.notify("Switch to your equipped weapon with T.");return true;}
  if(Math.hypot(p.x-enemy.x,p.y-enemy.y)>combatProfile(p,p.combatStyle).range)return false;
  if(this.target===enemy){this.stop();g.notify("Combat stopped.");return true;}
  g.workQueue.cancel("");this.target=enemy;enemy.attackAt=this.time+SLIME.cooldown;this.hud.hidden=false;return true;
 }
 tick(dt,canOccupy){
  const g=this.game,p=g.player;this.time+=dt*1000;
  for(const e of g.world.enemies??[]){
   if(e.hp<=0){if(this.time>=e.respawn){e.hp=e.maxHp;e.x=e.homeX;e.y=e.homeY;}continue;}
   if(e===this.target)continue;
   const phase=this.time/1000+e.homeX/48;
   const tx=e.homeX+Math.sin(phase*.55)*25,ty=e.homeY+Math.cos(phase*.43)*25,dx=tx-e.x,dy=ty-e.y,d=Math.hypot(dx,dy),step=Math.min(d,dt*26);
   if(d>0&&canOccupy(g.world,e.x+dx/d*step,e.y+dy/d*step,10)){e.x+=dx/d*step;e.y+=dy/d*step;}
  }
  const e=this.target;if(!e)return;
  const style=p.combatStyle,profile=combatProfile(p,style);
  if(p.mapId!=="outside"||p.moving||g.tools.currentType!=="sword"||!p.equipment.item("sword")||e.hp<=0||Math.hypot(e.x-p.x,e.y-p.y)>profile.range+5){this.stop();return;}
  if(this.time>=this.nextAttack){
   if(profile.ranged){const ammo=p.equipment.get("ammo");if(!ammo){g.notify("Equip arrows first.");this.stop();return;}if(--ammo.quantity<=0)p.equipment.slots.ammo=null;g.equipmentHUD.render();}
   this.nextAttack=this.time+profile.cooldown;const hit=Math.min(e.hp,rollHit(profile.accuracy,SLIME.defense,profile.maxHit));e.hp-=hit;e.hit=hit;e.hitUntil=performance.now()/1000+.75;p.attackFlash=performance.now()/1000+.25;
   if(hit){g.gainXp(style,hit*4);const previous=p.stats.maxHealth;g.gainXp("health",hit);p.stats.maxHealth=p.skills.health.level;if(p.stats.maxHealth>previous)p.stats.health=Math.min(p.stats.maxHealth,p.stats.health+p.stats.maxHealth-previous);g.skillsHUD.render();}
   if(e.hp<=0){e.respawn=this.time+SLIME.respawn;g.notify("Slime defeated!");this.stop();return;}
  }
  const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy);if(d>38){const step=Math.min(d-38,dt*60);if(canOccupy(g.world,e.x+dx/d*step,e.y+dy/d*step,10)){e.x+=dx/d*step;e.y+=dy/d*step;}}
  if(d<=48&&this.time>=e.attackAt){e.attackAt=this.time+SLIME.cooldown;const hit=damageTaken(profile,style);p.stats.health=Math.max(0,p.stats.health-hit);p.damageFlash=performance.now()/1000+.35;if(p.stats.health<=0){this.stop();g.defeated();return;}}
  this.label.textContent="Slime · Lv 1 · "+e.hp+"/"+e.maxHp+" HP · "+style;
  this.bar.value=clamp(1-(this.nextAttack-this.time)/profile.cooldown,0,1);
 }
}
