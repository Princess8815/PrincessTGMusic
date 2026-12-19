import {FLOORS} from "./deep-mine-data.js";
import {deepMonsterDefinition,deepWikiMonsterId} from "./deep-mine.js";
import {registerDeepConsumables,speciesLoot,deepBonusLootAllowed} from "./deep-mine-content.js";
import {BAT_MATRIARCH_LOOT} from "./loot-tables.js";
import {bossShardCount} from "./stamina-shards.js";

export function extendDeepMineWiki(source){
 const items={...source.items};registerDeepConsumables(items);
 const wikiMonsters={...source.wikiMonsters},lootTables={...source.lootTables};
 for(const [id,t] of Object.entries(lootTables))if(id.startsWith("deep_wiki_"))lootTables[id]={...t,entries:t.entries.filter(e=>deepBonusLootAllowed(e.item,items))};
 for(const plan of FLOORS){
  const f=plan.floor,candidates=(plan.normalCount||f<=20||f>50&&f<=75)?plan.monsters.map(m=>({id:m.id,boss:false})):[];
  if(plan.boss)candidates.push({id:plan.boss.id,boss:true});
  for(const {id,boss} of candidates){
   const key=deepWikiMonsterId(id,f),def=deepMonsterDefinition(source,f,id,boss);
   const drops=[...speciesLoot({modelId:id,boss},f),{id:"coin",quantity:boss?f*3:Math.max(1,Math.ceil(f/5))}];
   const wikiRewards=drops.filter(d=>Object.hasOwn(items,d.id)).map(d=>({name:items[d.id].name,quantity:String(d.quantity),rarity:"Guaranteed",requirements:["Secure your expedition loot at an exit."]}));
   if(boss)wikiRewards.push({name:"Stamina Shards",quantity:String(bossShardCount(null,{maxHp:def.maxHealth})),rarity:"Guaranteed",requirements:["Secure at an exit."]});
   if(id==="bat_matriarch"&&boss){
    const weights=BAT_MATRIARCH_LOOT.entries.reduce((n,e)=>n+e.weight,0);
    for(const row of BAT_MATRIARCH_LOOT.entries)if(row.item&&items[row.item])wikiRewards.push({name:items[row.item].name,quantity:"1",rarity:100*row.weight/weights+"% per kill",requirements:["Ranged 20 to equip."]});
   }
   const member=f>50?" · Members":"";
   wikiMonsters[key]={...def,lootTable:def.deepBonusLootTable??"",wikiProcedural:true,wikiEditable:true,wikiRewards,
    wikiDisplayName:def.name+" · Deep Mine "+f,
    wikiDescription:"Deep Mine · Floor "+f+member+(boss?" · Boss. "+plan.boss.mechanic+".":plan.normalCount?" · Standard encounter.":" · Can appear as a clue guard."),
   };
  }
 }
 // The temporary runtime variants duplicate these reference pages. Keep just
 // the shared registered definitions and one page per actual dungeon variant.
 const monsters=Object.fromEntries(Object.entries(source.monsters).filter(([id])=>!/^deep_.*_\d+$/.test(id)));
 return {...source,monsters,wikiMonsters,lootTables,items};
}
