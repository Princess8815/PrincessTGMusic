import {characterMode,modeLootMultiplier} from "./character-modes.js";
import {SKILLS} from "./skills.js";
import {collectDungeonLoot} from "./fisher-quest.js";
import {isQuestItem} from "./item-stacking.js";
import {needsBrokenRod} from "./dungeon-results.js";
import {readRpgCollection,optionalRpgCollection} from "./monster-config.js";
export const MAX_ROLLS=20,MAX_ENTRIES=40,MAX_CONDITIONS=6,LOOT_LIFETIME_MS=120000,MAX_GROUND_LOOT=300;
export const validLootId=id=>typeof id==="string"&&/^[a-z0-9_]{1,40}$/.test(id)&&!["__proto__","constructor","prototype"].includes(id);
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
export function validCondition(c,quests=null){return !!c&&(c.kind==="skill"?SKILLS.some(s=>s.id===c.id)&&integer(c.level,1,1000):c.kind==="quest"?validLootId(c.id)&&(!quests||Object.hasOwn(quests,c.id)):false);}
export function validLootEntry(e,items,quests=null){
 return !!e&&typeof e.item==="string"&&(e.item===""||Object.hasOwn(items,e.item))&&typeof e.guaranteed==="boolean"&&!(e.guaranteed&&e.item==="")&&integer(e.weight,1,1000000)&&integer(e.min,1,99)&&integer(e.max,e.min,99)&&Array.isArray(e.conditions)&&e.conditions.length<=MAX_CONDITIONS&&e.conditions.every(c=>validCondition(c,quests));
}
export function validLootTable(id,t,items,quests=null){return validLootId(id)&&!!t&&typeof t.name==="string"&&t.name.trim().length>0&&t.name.length<=60&&integer(t.rolls,0,MAX_ROLLS)&&Array.isArray(t.entries)&&t.entries.length<=MAX_ENTRIES&&t.entries.every(e=>validLootEntry(e,items,quests));}
export function eligible(entry,player){return entry.conditions.every(c=>c.kind==="skill"?(player.skills?.[c.id]?.level??0)>=c.level:c.kind==="quest"&&Array.isArray(player.completedQuests)&&player.completedQuests.includes(c.id));}
export function rollLoot(table,player,items,random=Math.random,mode=null){
 if(!table||!validLootTable("table",table,items))return [];
 const eligibleEntries=table.entries.filter(e=>eligible(e,player)),rolls=eligibleEntries.filter(e=>!e.guaranteed),base=rolls.reduce((n,e)=>n+e.weight,0);
 const factor=modeLootMultiplier(mode),rare=/^(rare|very rare|epic|legendary|mythic|unique)$/i;
 const weighted=rolls.map(e=>({...e,weight:e.weight*(e.item&&(rare.test(e.rarity??items[e.item]?.rarity??"")||(!e.rarity&&!items[e.item]?.rarity&&e.weight/base<=.01))?factor:1)})),total=weighted.reduce((n,e)=>n+e.weight,0),drops=new Map();
 const add=e=>{if(e.item==="")return;const qty=e.min+Math.floor(random()*(e.max-e.min+1));drops.set(e.item,(drops.get(e.item)??0)+qty);};
 for(const e of eligibleEntries.filter(e=>e.guaranteed))add(e);
 for(let i=0;i<table.rolls&&total>0;i++){let ticket=random()*total;for(const e of weighted){ticket-=e.weight;if(ticket<0){add(e);break;}}}
 return [...drops].map(([id,quantity])=>({id,quantity}));
}
export function pruneLoot(scene,now){scene.objects=scene.objects.filter(o=>!o.monsterLoot||(!o.collected&&o.expiresAt>now));}
export function dropMonsterLoot(game,enemy,now,random=Math.random){
 if(enemy.dummy||enemy.summonedBy)return [];
 const scene=game.scene,world=game.world;
 const base=Object.hasOwn(world.lootTables??{},enemy.def.lootTable)?world.lootTables[enemy.def.lootTable]:null;
 // Filter quest rods before rolling so stale admin tables cannot award duplicates or waste a normal roll.
 const table=base&&{...base,entries:base.entries.filter(e=>e.item!=="broken_fishing_rod"&&e.item!=="repaired_fishing_rod"&&world.items[e.item]?.status!=="Legacy equipment")};
 const drops=needsBrokenRod(game,enemy)?[{id:"broken_fishing_rod",quantity:1}]:rollLoot(table,game.player,world.items,random,characterMode(game));
 {const meat=enemy.monsterId==="chicken"?"raw_chicken":enemy.monsterId==="cow"?"raw_beef":null;if(meat&&Object.hasOwn(world.items,meat)&&!drops.some(d=>d.id===meat))drops.push({id:meat,quantity:1});}
 if(enemy.monsterId==="cow"&&world.items.cow_hide&&!drops.some(d=>d.id==="cow_hide"))drops.push({id:"cow_hide",quantity:1});
 if(scene.dungeon){const placed=[];for(const d of drops){if(isQuestItem(d.id,world.items[d.id])&&((d.id==="broken_fishing_rod"&&game.fisherQuest?.stage!==3)||game.inventory.count(d.id)||(game.dungeonRewards?.[d.id]??0)>0))continue;if(collectDungeonLoot(game,d.id,d.quantity))placed.push(d);}return placed;}
 if(!drops.length)return [];
 pruneLoot(scene,now);const x=enemy.x/scene.tileSize-.5,y=enemy.y/scene.tileSize-.5;
 const placed=new Map();let count=scene.objects.filter(o=>o.monsterLoot&&!o.collected).length;
 // Auto-collect nothing: the existing pickup interaction grants the item once.
 for(const d of drops){
  const limit=world.items[d.id].maxStack??99;
  // Keep equipment quantities individually collectible, but stack ordinary loot.
  let remaining=d.quantity;while(remaining>0){
   const quantity=Math.min(remaining,limit);remaining-=quantity;
   if(count>=MAX_GROUND_LOOT){game.notify("Ground loot limit reached; some drops could not be placed.");return [...placed].map(([id,quantity])=>({id,quantity}));}
   count++;placed.set(d.id,(placed.get(d.id)??0)+quantity);
   scene.objects.push({id:"monster-loot-"+crypto.randomUUID(),type:"pickup",monsterLoot:true,item:d.id,quantity,x,y,collected:false,expiresAt:now+LOOT_LIFETIME_MS});
  }
 }
 return [...placed].map(([id,quantity])=>({id,quantity}));
}
export async function readLootDefaults(){const r=await fetch(new URL("../json/loot-tables.json",import.meta.url));if(!r.ok)throw Error("Loot definitions unavailable");return r.json();}
export async function loadLootTables(items,strict=false,overrides){const [defaults,docs]=await Promise.all([readLootDefaults(),overrides??(strict?readRpgCollection("rpgLootTables"):optionalRpgCollection("rpgLootTables"))]);const out={...defaults};for(const [id,d] of Object.entries(docs))if(validLootTable(id,d.table,items))out[id]=d.table;return out;}
export async function loadQuestKeys(){const docs=await readRpgCollection("rpgQuestKeys");return Object.fromEntries([["fishermens_lost_rod","Fishermen’s Lost Rod"],...Object.entries(docs).filter(([id,d])=>validLootId(id)&&typeof d.name==="string"&&d.name.length>0&&d.name.length<=60).map(([id,d])=>[id,d.name])]);}
