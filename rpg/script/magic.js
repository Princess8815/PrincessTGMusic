import {ARCANE_RUNES} from "./arcane-catalog.js";

export const MAGIC_SKILL="magic";
export const MAGIC_SPELLS=Object.freeze(Object.fromEntries([
 ["air","Air Dart",1,3,5,1],
 ["fire","Fire Spark",5,5,5.5,1],
 ["earth","Earth Shard",10,7,6,1],
 ["water","Water Surge",15,9,6.5,1]
].map(([id,name,level,base,range,cost])=>[id,Object.freeze({id,name,level,base,range,color:ARCANE_RUNES[id].color,rune:ARCANE_RUNES[id].rune,cost})])));
export const magicSpell=id=>Object.hasOwn(MAGIC_SPELLS,id)?MAGIC_SPELLS[id]:null;
export function spellRestriction(spell,level,inventory){
 if(!spell)return "";
 if(level<spell.level)return "Magic level "+spell.level+" required for "+spell.name+".";
 if(inventory.count(spell.rune)<spell.cost)return "Not enough "+ARCANE_RUNES[spell.id].name.toLowerCase()+" runes for "+spell.name+".";
 return "";
}
export function spendSpellRunes(spell,level,inventory){
 const reason=spellRestriction(spell,level,inventory);
 if(reason||!spell)return reason;
 return inventory.exchange([{id:spell.rune,quantity:spell.cost}],[])?"":"Not enough runes.";
}
