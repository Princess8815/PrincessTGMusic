// Mirror relevant rules locally, without printing account identity or save contents.
const map=v=>!!v&&typeof v==="object"&&!Array.isArray(v);
const same=(a,b)=>map(a)&&map(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>a[k]===b[k]);
const skillIds=new Set(["attack","strength","defense","health","woodcutting","mining","smithing","crafting","fletching","fishing","cooking","firemaking","farming"]);
const shopIds=new Set(["day","knife","thread","bucket","leather","cooked_shrimp","tinderbox","turnip_seed","carrot_seed","tomato_seed","pumpkin_seed","willow_fishing_rod","reinforced_fishing_rod","iron_nails"]);
export function saveDiagnostics(state,previous){
 if(!state)return [];
 const problems=[],pos=state.position,inv=state.inventory,old=previous??{};
 const check=(ok,message)=>{if(!ok)problems.push(message);};
 check(map(pos),"position");
 check(!pos?.farmPlots||(map(pos.farmPlots)&&Object.keys(pos.farmPlots).length<=1000),"legacy farm plot map");
 check(!pos?.farmTiles||(Array.isArray(pos.farmTiles)&&pos.farmTiles.length<=5000),"farm tile list");
 check(!pos?.waterSupply||(map(pos.waterSupply)&&Object.keys(pos.waterSupply).length<=100),"watering can storage");
 check(map(state.skills)&&Object.keys(state.skills).every(k=>skillIds.has(k)),"skill names");
 check(map(state.shopPurchases)&&Object.keys(state.shopPurchases).every(k=>shopIds.has(k)),"shop item names");
 check(Array.isArray(inv?.slots)&&inv.slots.length>=30&&inv.slots.length<=100&&[10,20,30,40,50,60,70,80,90,100].includes(inv.unlockedSlots)&&inv.slots.length>=inv.unlockedSlots,"inventory format");
 check(Number.isSafeInteger(inv?.coins??0)&&(inv?.coins??0)>=0&&(inv?.coins??0)<=1000000000,"currency pouch balance");
 check(inv?.unlockedSlots===(old.inventory?.unlockedSlots??10),"inventory capacity authorization");
 check(state.bank?.capacity===(old.bank?.capacity??100),"bank capacity authorization");
 check(!old.character?.name?(!state.character?.name||pos?.mapId==="house"):state.character?.name===old.character.name&&(same(state.character,old.character)||pos?.mapId==="house"),"character name/wardrobe authorization");
 check(map(state.equipment)&&Object.keys(state.equipment).length<=13,"equipment slots");
 check(["sword","hatchet","pickaxe","hoe","watering_can","fishing_rod"].includes(state.activeTool),"active tool");
 for(const k of ["trees","felled","rocks","mined","collected","messages"]){check(Array.isArray(state[k])&&state[k].length<=(k==="messages"?100:2000),k+" size");}
 check([0,1,2,3].includes(state.fisherQuest?.highestClear??0),"dungeon progression");
 check(map(state.fisherQuest)&&Number.isInteger(state.fisherQuest.stage)&&state.fisherQuest.stage>=0&&state.fisherQuest.stage<=7&&Number.isInteger(state.fisherQuest.kills)&&state.fisherQuest.kills>=0&&state.fisherQuest.kills<=5,"quest state");
 return problems;
}
