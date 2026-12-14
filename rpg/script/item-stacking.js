import {ESSENCE} from "./arcane-catalog.js";
import {optionalRpgCollection} from "./monster-config.js";
export const QUEST_ITEMS=new Set(["broken_fishing_rod","repaired_fishing_rod","combat_xp_lamp"]);
export const isQuestItem=(id,item)=>QUEST_ITEMS.has(id)||item?.questItem===true;
const FISH_CONSUMABLES=new Set(["feather","worm_bait","minnow_bait","insect_bait"]);
export function stackLimit(id,item){
 if(id===ESSENCE||item?.arcaneStaff||item?.arcaneLocator)return 1;
 if(item?.arcaneRune)return 9999;
 if(!item||isQuestItem(id,item)||id==="bow_string"||id.endsWith("_bow_u"))return 1;
 if(item.category==="Plant")return Math.max(99,Math.min(9999,Number.isInteger(item.stackLimit)?item.stackLimit:99));
 if(id==="arrow_shaft"||id==="feather"||id.endsWith("_arrow_tip")||id.endsWith("_arrow")&&item.category==="Ammo")return 9999;
 if(FISH_CONSUMABLES.has(id))return Math.max(99,Math.min(9999,Number.isInteger(item.stackLimit)?item.stackLimit:99));
 if(id==="coin")return 9999; // Wallet currency, not an inventory slot.
 if(Number.isInteger(item.stackLimit)&&item.stackLimit>=1&&item.stackLimit<=9999)return item.stackLimit;
 if(id.endsWith("_nails"))return 9999;
 if(item.category==="Seed"||item.category==="Ammo")return Math.min(9999,item.maxStack??99);
 if(["stone","stick","slime","feather","spider_silk","wisp_dust"].includes(id))return 99;
 // Small, frequently used resources stack; bulky items and consumables do not.
 return 1;
}
export function mergeStackSettings(items,docs={}){
 return Object.fromEntries(Object.entries(items).map(([id,item])=>{const n=docs[id]?.limit;return [id,{...item,...(id===ESSENCE||item.arcaneStaff||item.arcaneLocator?{maxStack:1,stackLimit:1}:item.arcaneRune?{maxStack:9999,stackLimit:9999}:Number.isInteger(n)&&n>=1&&n<=9999?{stackLimit:FISH_CONSUMABLES.has(id)||item.category==="Plant"?Math.max(99,n):n}:{})}];}));
}
export async function loadStackSettings(items){return mergeStackSettings(items,await optionalRpgCollection("rpgItemStacking"));}
