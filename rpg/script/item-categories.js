import {statKeys,statRange} from "./item-stats.js";
export const ITEM_TABS={Equipment:["All","Weapons","Armor","Tools","Ammo"],Resources:["All","Rocks","Trees","Plants","Bars","Food","Supplies","Misc"],Misc:["All","Currency","Misc"]};
export function itemCategory(id,item){
 if(item.category==="Weapon"||item.toolType==="sword")return ["Equipment","Weapons"];
 if(item.category==="Armor")return ["Equipment","Armor"];
 if(item.category==="Tool")return ["Equipment","Tools"];
 if(item.category==="Ammo")return ["Equipment","Ammo"];
 if(item.category==="Ore"||["stone","coal"].includes(id))return ["Resources","Rocks"];
 if(id==="wood"||id.endsWith("_log"))return ["Resources","Trees"];
 if(item.category==="Food"&&item.heal)return ["Resources","Food"];
 if(["Food","Forage","Plant","Seed"].includes(item.category))return ["Resources","Plants"];
 if(item.category==="Bar")return ["Resources","Bars"];
 if(item.category==="Supply")return ["Resources","Supplies"];
 if(item.category==="Material")return ["Resources","Misc"];
 return ["Misc",item.category==="Currency"?"Currency":"Misc"];
}
export const ARMOR_WEIGHTS={chest:28,legs:24,offhand:18,head:14,boots:8,gloves:8};
export function materialArmor(items,material){return Object.entries(items).filter(([id,item])=>id.startsWith(material+"_")&&item.category==="Armor"&&Object.hasOwn(ARMOR_WEIGHTS,item.equipmentSlot));}
export function bulkTargets(items,material,scope){
 return Object.entries(items).filter(([id,item])=>id.startsWith(material+"_")&&(scope==="armor"?item.category==="Armor":scope==="weapon"?item.toolType==="sword"||item.category==="Weapon":scope==="tools"?item.category==="Tool"&&item.toolType!=="sword":scope==="ammo"?item.category==="Ammo":item.toolType===scope));
}
export function bulkPlan(items,material,scope,key,total){
 if(scope==="armor"&&!key.endsWith("Level"))return distributeArmor(items,material,key,total);
 if(!Number.isInteger(total))return {};
 return Object.fromEntries(bulkTargets(items,material,scope).filter(([,item])=>statKeys(item).includes(key)).map(([id])=>[id,total]));
}
export function distributeArmor(items,material,key,total){
 const entries=materialArmor(items,material).filter(([,item])=>statKeys(item).includes(key));
 if(!entries.length||!Number.isInteger(total)||key.endsWith("Level")||key==="attackSpeed")return {};
 const weight=entries.reduce((n,[,item])=>n+ARMOR_WEIGHTS[item.equipmentSlot],0),sign=Math.sign(total),abs=Math.abs(total);
 const pieces=entries.map(([id,item])=>{const raw=abs*ARMOR_WEIGHTS[item.equipmentSlot]/weight;return {id,n:Math.floor(raw),fraction:raw-Math.floor(raw),weight:ARMOR_WEIGHTS[item.equipmentSlot]};});
 let remaining=abs-pieces.reduce((n,p)=>n+p.n,0);
 pieces.sort((a,b)=>b.fraction-a.fraction||b.weight-a.weight||a.id.localeCompare(b.id));
 for(const piece of pieces){if(!remaining)break;if(/_(boots|gloves)$/.test(piece.id))continue;piece.n++;remaining--;}
 if(remaining===2){for(const piece of pieces.filter(p=>/_(boots|gloves)$/.test(p.id)))piece.n++;remaining=0;}
 if(remaining){for(const piece of pieces){if(!remaining)break;if(/_(boots|gloves)$/.test(piece.id))continue;piece.n++;remaining--;}}
 return Object.fromEntries(pieces.map(p=>[p.id,p.n*sign]));
}
