import {MONSTER_FIELDS,MONSTER_EQUIPMENT_FIELDS,validMonster} from "./monster-config.js";
import {validLootTable,validLootId} from "./loot-tables.js";

const core=["name","appearance","color","aggressive","lootTable","specials"];
export function editableMonster(id,source,fields={}){
 const next={};
 for(const key of [...core,...Object.keys(MONSTER_FIELDS),...Object.keys(MONSTER_EQUIPMENT_FIELDS)]){
  const value=Object.hasOwn(fields,key)?fields[key]:source?.[key];
  if(value!==undefined)next[key]=value;
 }
 if(!validLootId(id)||!validMonster(id,next))throw Error("Check the monster's stat ranges before saving.");
 return next;
}

export function validateWikiLoot(id,table,items){
 const tidy={name:table.name.trim(),rolls:table.rolls,entries:table.entries.map(e=>({item:e.item,min:e.min,max:e.max,weight:e.weight,guaranteed:e.guaranteed,conditions:e.conditions}))};
 if(!validLootTable(id,tidy,items))throw Error("Check the item IDs, quantities and weights before saving.");
 return tidy;
}

const normalized=value=>{
 if(Array.isArray(value))return value.map(normalized);
 if(value&&typeof value==="object")return Object.fromEntries(Object.keys(value).sort().map(key=>[key,normalized(value[key])]));
 return value??null;
};
export const wikiSame=(a,b)=>JSON.stringify(normalized(a))===JSON.stringify(normalized(b));
export function uniqueMonsterLootId(id,tables){
 const stem=id.slice(0,28)+"_drops";
 for(let i=0;i<100;i++){const candidate=i?stem+"_"+i:stem;if(!Object.hasOwn(tables,candidate))return candidate;}
 throw Error("Could not create a unique loot table ID.");
}
