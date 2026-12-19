import {isArcaneStaff,magicAttackProfile} from "./combat-style-stats.js";

export const BASIC_STAFF_SPELL=Object.freeze({id:"staff_pulse",name:"Staff pulse",kind:"damage",range:5,cooldownMs:1800,color:"#ac9bff"});
export const MAGIC_GLOBAL_COOLDOWN_MS=250;
export const MAGIC_AUTO_RETRY_MS=350;
const finite=(v,fallback=0)=>Number.isFinite(v)?v:fallback;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));

export function staffAttackStats(weapon,totals={},level=1,spell=null){
 if(!isArcaneStaff(weapon))return null;
 const base=Math.max(1,finite(weapon.arcaneBaseDamage,1));
 if(!spell||spell.id===BASIC_STAFF_SPELL.id)return magicAttackProfile({
  level,magicAttack:finite(totals.magicAttack),magicDamage:finite(totals.magicDamage),spellBase:base
 });
 // Rune spells supply the damage and reward using an accurate staff rather than
 // replacing a weak spell's base with a completely different weapon's damage.
 const skill=Math.max(1,finite(level,1));
 if(!(spell.base>0))return {accuracy:Math.max(0,skill+finite(totals.magicAttack)/4),maxHit:0};
 const staffExtra=clamp(Math.floor((base-1)/4),0,4);
 const skillExtra=clamp(Math.floor((skill-1)/12),0,4);
 const damageFactor=1+clamp(finite(totals.magicDamage)/200,-.4,.25);
 return {
  accuracy:Math.max(0,skill+finite(totals.magicAttack)/4),
  maxHit:Math.max(1,Math.floor(finite(spell.base,1)*damageFactor+staffExtra+skillExtra))
 };
}

export function spellCooldownMs(spell){
 return clamp(finite(spell?.cooldownMs??spell?.cooldown,spell?.id===BASIC_STAFF_SPELL.id?1800:2400),MAGIC_GLOBAL_COOLDOWN_MS,60000);
}
export function targetSpell(spell){
 return !["teleport","ward","restore"].includes(spell?.kind);
}
export function isBoundEnemy(enemy,now){
 return Boolean(enemy&&enemy.boundUntil>now&&enemy.hp>0);
}
export function canBindEnemy(enemy){
 return Boolean(enemy&&enemy.hp>0&&!enemy.dummy&&!enemy.boss&&!enemy.large&&!enemy.def?.boss&&!enemy.def?.bindImmune&&!enemy.def?.large&&
 !["large","huge","giant"].includes(enemy.def?.size)&&!["golem","abyssal"].includes(enemy.def?.appearance)&&
 finite(enemy.def?.positiveScale??enemy.def?.scale,1)<1.7);
}
export function bindEnemy(enemy,spell,now,random=Math.random){
 if(!canBindEnemy(enemy))return false;
 const duration=clamp(finite(spell.bindMs,0),0,8000);
 if(!duration||isBoundEnemy(enemy,now)||random()>=clamp(finite(spell.bindChance,1),0,1))return false;
 enemy.boundUntil=now+duration;enemy.patrolTarget=null;enemy.nav=null;enemy.moving=false;
 return true;
}
export function healFromVampirism(player,spell,damage){
 if(player?.paidMembership!==true||spell?.kind!=="vampirism"||player.stats.health<=0||!(damage>0))return 0;
 const fraction=clamp(finite(spell.healFraction,.25),0,1);
 const wanted=fraction>0?Math.min(damage,Math.max(1,Math.floor(damage*fraction))):0;
 const applied=Math.max(0,Math.min(wanted,player.stats.maxHealth-player.stats.health));
 player.stats.health+=applied;
 return applied;
}
export function wardedHit(player,raw,now){
 const ward=player?.magicWard;
 return ward?.until>now?Math.max(0,Math.round(raw*(1-clamp(finite(ward.reduction,.25),0,.65)))):raw;
}
export function monsterMagicDefense(monster,equipmentBonus){
 const typed=Number.isFinite(monster.magicDefense)?monster.magicDefense:null;
 return monster.defense+(typed===null?equipmentBonus(monster,"equipmentDefense"):typed);
}

/** One straight aim ray. The first body or obstruction on it wins, never the selected enemy. */
export function traceSpellAim({x,y,z},aim,range,tile,bodies,blocked){
 const point=t=>({x:x+aim.dx*t,y:y+aim.dy*t,z:z+aim.dz*t/tile,t});
 let contact=null;
 const speed=aim.dx**2+aim.dy**2;
 for(const {enemy,x:cx,y:cy,bottom,height,radius} of bodies){
  const r=radius*tile,ox=x-cx,oy=y-cy;
  let low=0,high=range;
  if(speed>1e-8){
   const b=ox*aim.dx+oy*aim.dy,disc=b*b-speed*(ox*ox+oy*oy-r*r);
   if(disc<0)continue;
   const root=Math.sqrt(disc);low=Math.max(low,(-b-root)/speed);high=Math.min(high,(-b+root)/speed);
  }else if(ox*ox+oy*oy>r*r)continue;
  const dz=aim.dz/tile;
  if(Math.abs(dz)>1e-8){
   const a=(bottom-z)/dz,b=(bottom+height-z)/dz;
   low=Math.max(low,Math.min(a,b));high=Math.min(high,Math.max(a,b));
  }else if(z<bottom||z>bottom+height)continue;
  if(low<=high&&(!contact||low<contact.t))contact={...point(low),enemy};
 }
 const limit=contact?.t??range,step=Math.max(1,tile/8);
 for(let t=Math.min(step,limit);t>0;){
  const p=point(t);if(blocked(p))return {...p,enemy:null};
  if(t>=limit)break;
  t=Math.min(t+step,limit);
 }
 return contact??{...point(range),enemy:null};
}
