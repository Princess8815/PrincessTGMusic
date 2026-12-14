export const MELEE_DAMAGE_TYPES=Object.freeze(["stab","slash","crush"]);
export const DAMAGE_TYPES=Object.freeze([...MELEE_DAMAGE_TYPES,"ranged","magic"]);
const numeric=value=>Number.isFinite(value)?value:0;
const weakness=rating=>-Math.max(1,Math.ceil(rating/2));

// Armor has a strong matchup, a vulnerable matchup, and a neutral/middle one.
export function armorMatchup(type,rating){
 const n=Math.max(0,Math.round(numeric(rating))),weak=n?weakness(n):0,mid=Math.floor(n/2);
 const [physical,ranged,magic]=type==="melee"?[n,n,weak]:type==="ranged"?[weak,mid,n]:type==="magic"?[n,weak,mid]:[0,0,0];
 return {stabDefense:physical,slashDefense:physical,crushDefense:physical,rangedDefense:ranged,magicDefense:magic};
}
export function armorDefaults(item){
 if(item.category!=="Armor")return {};
 const type=item.armorType??(item.rangedLevel!=null?"ranged":"melee");
 const rating=Math.max(1,item.tier??item.defense??1,...DAMAGE_TYPES.map(key=>Math.abs(numeric(item[key+"Defense"]))));
 const match=armorMatchup(type,rating);
 // Keep authored physical tradeoffs such as the Matriarch's light power armor.
 // Legacy ranged armor used positive melee defense before the triangle existed.
 for(const key of Object.keys(match))if(match[key]>=0&&Number.isFinite(item[key]))match[key]=item[key];
 for(const key of Object.keys(match))if(match[key]<0&&item[key]<0)match[key]=item[key];
 if(type==="ranged")match.magicDefense=Math.max(rating,match.magicDefense);
 return match;
}
export function defenseAgainst(level,bonus=0){return Math.max(0,numeric(level))+numeric(bonus)/4;}
export function bestMeleeType(totals,preferred){
 if(MELEE_DAMAGE_TYPES.includes(preferred))return preferred;
 return MELEE_DAMAGE_TYPES.reduce((best,type)=>totals[type+"Attack"]>totals[best+"Attack"]?type:best,"crush");
}
export const isArcaneStaff=item=>item?.arcaneStaff===true;
// Shared by ordinary staff hits and the calculator’s spell theorycrafting.
export function magicAttackProfile({level=1,magicAttack=0,magicDamage=0,spellBase=1}={}){
 return {accuracy:Math.max(0,Math.max(1,level)+magicAttack/4),
  maxHit:Math.max(1,Math.floor((Math.max(1,spellBase)+Math.floor((Math.max(1,level)-1)/4))*Math.max(0,1+magicDamage/100)))};
}
