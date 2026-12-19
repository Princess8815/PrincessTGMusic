export const BROKEN_SPINDLE="quest_broken_focus_spindle";
export const RUNE_BOOK="quest_windwork_book",ENCHANTED_LOG="quest_vey_enchanted_log",FOCUS_SPINDLE="quest_focus_spindle",SPELL_SCROLL="quest_trial_scroll",BROKEN_LOCATOR="quest_broken_locator";
export const RUNE_QUEST_ITEMS=Object.freeze({
 [BROKEN_SPINDLE]:{name:"Broken focus spindle",icon:"🪵"},
 [RUNE_BOOK]:{name:"Windwork and Waystones",icon:"📖"},
 [ENCHANTED_LOG]:{name:"Vey’s enchanted log",icon:"🪵"},
 [FOCUS_SPINDLE]:{name:"Focus spindle",icon:"🪄"},
 [SPELL_SCROLL]:{name:"Folded teleport scroll",icon:"📜"},
 [BROKEN_LOCATOR]:{name:"Broken altar locator",icon:"🧭"}
});
export const FOCUS_RECIPE=Object.freeze({skill:"fletching",level:1,xp:10,quantity:1,ingredients:[{id:ENCHANTED_LOG,quantity:1}],requires:[]});
export function registerRuneQuestItems(items){
 for(const [id,data] of Object.entries(RUNE_QUEST_ITEMS))items[id]={...data,category:"Quest",questItem:true,recipeLocked:true};
}
