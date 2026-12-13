import {defenseAgainst} from "./combat-style-stats.js";
import {combatTotals} from "./equipment-stats.js";
import {equipmentBonus} from "./monster-config.js";

const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const defensiveStyle=style=>style===true||style==="defense";
const DEFAULT_MONSTER={attack:1,strength:1,maxHit:2};

export function hitChance(accuracy,defense){
 // Negative defense boosts effective accuracy rather than making the denominator unstable.
 const attack=Math.max(0,accuracy)+Math.max(0,-defense);
 return clamp((attack+2)/(attack+Math.max(0,defense)+4),.1,.95);
}
export function rollHit(accuracy,defense,maxHit,random=Math.random){
 return maxHit>0&&random()<hitChance(accuracy,defense)?1+Math.floor(random()*maxHit):0;
}

export function effectivePlayerDefense(level,armorBonus,style,mountDefense=0){
 return defenseAgainst(level+(defensiveStyle(style)?3:0),armorBonus)*(1+mountDefense/100);
}
export function incomingAttackProfile(monster=DEFAULT_MONSTER){
 return {
  damageType:monster.damageType??"crush",
  accuracy:monster.attack+equipmentBonus(monster,"equipmentAttack"),
  rawMaxHit:monster.maxHit+Math.floor(((monster.strength??1)-1)/4)+equipmentBonus(monster,"equipmentStrength"),
  attemptChance:monster.lootTable==="cellar_rat"?(monster.attack===1?.08:monster.attack===2?.35:.65):1
 };
}
export function incomingReduction(defense,style){
 return (defensiveStyle(style)?1:0)+Math.floor(Math.max(0,defense)/20);
}
export function applyIncomingReduction(raw,reduction){
 return Math.max(0,raw-reduction);
}
function gearBonus(gear,damageType){
 if(!gear)return 0;
 const key=damageType+"Defense";
 if(Number.isFinite(gear[key]))return gear[key];
 const equipment=typeof gear.item==="function"?gear:{item:slot=>gear[slot]};
 return combatTotals(equipment)[key]??0;
}

// This estimates the ordinary enemy attack, before boss phase modifiers or mount absorption.
// Armor bonus is a signed manual adjustment, in addition to any selected gear.
export function estimateIncomingCombat({
 monster=DEFAULT_MONSTER,defenderLevel=1,armorBonus=0,defenderGear=null,defenseStyle=false,mountDefense=0
}={}){
 const attacker=incomingAttackProfile(monster);
 const totalArmor=armorBonus+gearBonus(defenderGear,attacker.damageType);
 const defense=effectivePlayerDefense(defenderLevel,totalArmor,defenseStyle,mountDefense);
 const reduction=incomingReduction(defense,defenseStyle);
 const maxHit=applyIncomingReduction(attacker.rawMaxHit,reduction);
 const chance=attacker.rawMaxHit>0?attacker.attemptChance*hitChance(attacker.accuracy,defense):0;
 // A successful roll is uniform from 1 to rawMaxHit. Mitigation leaves maxHit
 // equally likely positive outcomes from 1 to maxHit, and turns the rest to zero.
 const damageChance=chance>0?chance*maxHit/attacker.rawMaxHit:0;
 const averageOnHit=maxHit>0?(maxHit+1)/2:0;
 return {...attacker,maxHit,averageHit:damageChance*averageOnHit,averageOnHit,
  hitChance:chance,damageChance,defense,reduction,armorBonus:totalArmor};
}
