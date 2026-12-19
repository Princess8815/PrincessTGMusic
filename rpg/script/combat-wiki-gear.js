import {registerArcaneItems} from "./arcane-crafting.js";
import {isBow,registerArcheryItems} from "./archery.js";
import {registerTextileItems} from "./textile-workshops.js";
import {registerRangePrizes} from "./arcade-range-prizes.js";
import {loadItemStats} from "./item-stats.js";
import {isArcaneStaff} from "./combat-style-stats.js";

const ARMOR_SLOTS=["head","chest","legs","boots","gloves","offhand"];
const ARMOR_PIECE= /_(?:helm(?:et)?|hood|hat|head|chest(?:plate)?|body|vest|shirt|robe|top|legs|leggings|chaps|trousers|pants|boot(?:s)?|gloves|gauntlets|vambraces|shield)$/;
const NAMES={bat_leather:"Bat Leather"};
const labelFor=id=>NAMES[id]??id.split("_").map(word=>word.charAt(0).toUpperCase()+word.slice(1)).join(" ");
const styleFor=item=>isBow(item)?"ranged":isArcaneStaff(item)?"magic":"melee";

/** Use catalogue rows, not a parallel set of hardcoded combat bonuses. */
export function listCalculatorGear(items={}){
 const groups=new Map(),weapons=[],arrows=[];
 for(const [id,item] of Object.entries(items)){
  if(!item||item.temporary||!/^[a-z0-9_]+$/.test(id)||/reserved/i.test(item.status??""))continue;
  const {equipmentSlot:slot,name=id}=item;
  if(item.category==="Armor"&&ARMOR_SLOTS.includes(slot)){
   const family=item.gearSet??id.replace(ARMOR_PIECE,"");
   if(!groups.has(family))groups.set(family,{id:family,name:item.gearSetName??labelFor(family),slots:{}});
   groups.get(family).slots[slot]??=item;
  }else if(slot==="sword"&&(item.category==="Weapon"||item.toolType==="sword")){
   weapons.push({id,item,name,style:styleFor(item)});
  }else if(slot==="ammo"&&item.category==="Ammo"&&id.endsWith("_arrow")){
   arrows.push({id,item,name});
  }
 }
 const armorSets=[...groups.values()].filter(set=>Object.keys(set.slots).length>=2);
 const asc=(a,b)=>(a.name??a.id).localeCompare(b.name??b.id);
 return {armorSets:armorSets.sort(asc),weapons:weapons.sort(asc),arrows:arrows.sort(asc)};
}

export function calculatorGearSlots(armorSet,weapon,ammo){
 const slots={...armorSet?.slots};
 if(weapon){slots.sword=weapon;if(weapon.twoHanded||isBow(weapon))delete slots.offhand;}
 if(ammo)slots.ammo=ammo;
 return slots;
}

export async function getCalculatorGear(game){
 if(game?.world?.items)return listCalculatorGear(game.world.items);
 const response=await fetch(new URL("../json/items.json",import.meta.url));
 if(!response.ok)throw Error("Gear catalogue unavailable");
 const base=await response.json(),shop={};
 registerTextileItems(base,shop);
 registerArcheryItems(base,shop);
 registerArcaneItems(base,shop);
 const items=await loadItemStats(base);
 registerRangePrizes(items);
 return listCalculatorGear(items);
}
