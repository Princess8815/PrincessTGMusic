import {optionalRpgCollection} from "./monster-config.js";
export const QUEST_ITEMS=new Set(["broken_fishing_rod","repaired_fishing_rod","combat_xp_lamp"]);
export const isQuestItem=(id,item)=>QUEST_ITEMS.has(id)||item?.questItem===true;
export function stackLimit(id,item){
 if(id==="plank"||id.endsWith("_plank"))return 1;
 if(id.endsWith("_nails"))return 9999;
 if(!item||isQuestItem(id,item)||item.equipmentSlot&&item.equipmentSlot!=="ammo")return 1;
 if(Number.isInteger(item.stackLimit)&&item.stackLimit>=1&&item.stackLimit<=9999)return item.stackLimit;
 if(id==="coin")return 9999;
 if(["wood","stone","stick","slime"].includes(id))return 99;
 if(Number.isInteger(item.maxStack)&&item.maxStack>=1)return Math.min(9999,item.maxStack);
 return ["Tool","Weapon","Armor","Ammo","Material","Ore","Fuel","Bar","Forage","Supply","Food"].includes(item.category)?1:99;
}
export function mergeStackSettings(items,docs={}){
 return Object.fromEntries(Object.entries(items).map(([id,item])=>{const n=docs[id]?.limit;return [id,{...item,...(Number.isInteger(n)&&n>=1&&n<=9999?{stackLimit:n}:{})}];}));
}
export async function loadStackSettings(items){return mergeStackSettings(items,await optionalRpgCollection("rpgItemStacking"));}
