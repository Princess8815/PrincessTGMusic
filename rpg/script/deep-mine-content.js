import {fishHealing} from "./food-catalog.js";
import {fungusById,fungusItemId,fungusItemDefinitions} from "./deep-mine-fungi.js";
// Deep Mine supplies and gathering. All per-floor objects are transient.
import {collectDungeonLoot} from "./fisher-quest.js";
import {grantShards} from "./stamina-shards.js";
import {isQuestItem} from "./item-stacking.js";
export const SWORD_PARTS=["deep_sword_tip","deep_sword_edge","deep_sword_spine","deep_sword_core"];
export const FINAL_BOSS_HILT="deep_sword_hilt"; // Reserved for the future final boss, never chest loot.
export const DEEP_DROPS={
 cave_bat:["bat_wing","bones"],cellar_rat:["rat_tail","bones"],slime:["slime"],cave_beetle:["cave_chitin"],bronze_knight:["bronze_scrap","bones"],tunnel_spider:["spider_silk","cave_chitin"],iron_knight:["iron_scrap","bones"],crystal_wisp:["wisp_dust"],steel_knight:["iron_scrap","bones"],deep_mole:["mole_claw","bones"],platinum_sentinel:["sentinel_shard"],frost_wraith:["frost_essence"],titanium_construct:["sentinel_shard","iron_scrap"],mithril_stalker:["mole_claw","bones"],abyssal_caster:["abyssal_essence"],adamantite_brute:["sentinel_shard"],runic_shade:["wisp_dust","abyssal_essence"],void_knight:["abyssal_essence","bones"],runite_guardian:["sentinel_shard"],abyssal_revenant:["abyssal_essence","bones"],
 bat_matriarch:["bat_wing","bones"],rat_king:["rat_tail","bones"],copper_golem:["bronze_scrap"],webspinner_queen:["spider_silk","cave_chitin"],iron_golem:["iron_scrap"],crystal_hydra:["hydra_scale","bones"],mirror_wraith:["wisp_dust"],obsidian_knight:["iron_scrap","bones"],nickel_burrower:["mole_claw","bones"],deep_gatekeeper:["sentinel_shard"],platinum_sentinel_prime:["sentinel_shard"],frostbound_leviathan:["frost_essence","hydra_scale"],titanium_golem:["sentinel_shard"],echo_weaver:["spider_silk","wisp_dust"],mithril_archmage:["abyssal_essence"],adamantite_colossus:["sentinel_shard"],hollow_choir:["wisp_dust","abyssal_essence"],runite_warden:["sentinel_shard","bones"],runite_dragon:["hydra_scale","bones"],abyssal_king:["abyssal_essence","bones"]
};
export function deepBonusLootAllowed(id,items){
 return !id||Object.hasOwn(items,id)&&!["kings_letter","abyssal_axolotl_token",FINAL_BOSS_HILT].includes(id)&&items[id].status!=="Legacy equipment"&&!isQuestItem(id,items[id]);
}
export function speciesLoot(e,floor){return (DEEP_DROPS[e.modelId]??["bones"]).map(id=>({id,quantity:e.boss?3+Math.floor(floor/10):1}));}
export function chestLoot(floor,random){const loot=[{id:"coin",quantity:8+floor*2},{id:"dungeon_wood",quantity:1+Math.floor(floor/20)}];if(random()<.01)loot.push({id:SWORD_PARTS[Math.floor(random()*SWORD_PARTS.length)],quantity:1});return loot;}
export const POTIONS=["deep_stamina_potion","deep_greater_stamina_potion","deep_superior_stamina_potion"];
export function registerDeepConsumables(items){
 Object.assign(items,fungusItemDefinitions());
 POTIONS.forEach((id,i)=>items[id]={name:["Stamina Potion","Greater Stamina Potion","Superior Stamina Potion"][i],category:"Food",icon:"🧪",maxStack:1,source:"The Deep Mine",status:"Available",deepConsumable:true,restoreStamina:[8,16,24][i]});
 if(items.dungeon_fish)Object.assign(items.dungeon_fish,{category:"Food",deepConsumable:true,maxStack:1});
}
export function barrelReward(floor,random){const r=random(),tier=Math.min(2,Math.floor((floor-1)/33));return r<.40?{kind:"food",id:["cooked_shrimp","cooked_trout","cooked_salmon"][tier],amount:1+Math.floor(floor/35)}:r<.70?{kind:"stamina",id:POTIONS[tier],amount:1}:r<.85?{kind:"shard",amount:1+Math.floor(floor/35)}:{kind:"empty",amount:0};}
export function fishEffects(level){level=Math.max(1,Math.floor(level||1));return {health:fishHealing(level),stamina:2+Math.floor(level/4)};}
export function deepContentPrompt(g,o){if(o.type==="deep-mushroom")return "Pick "+(fungusById(o.fungus)?.name??"fungus");if(o.type==="deep-healing-well")return o.used||o.sealed?"Healing well (depleted)":"Drink from healing well";if(o.type==="deep-supply-barrel")return o.opened?"Empty supply barrel":"Open supply barrel";if(o.type==="deep-treasure")return "Open treasure chest";if(o.type==="deep-wood")return "Chop cavewood ("+o.remaining+"/"+o.hardness+")";if(o.type==="deep-fishing")return o.remaining?"Fish in cave pool ("+o.remaining+" left)":"Pool depleted";return "";}
export function addDeepInventory(g,id,n){if(!g.inventory.add(id,n)){g.notify("Inventory full. Free enough slots and try again.");return false;}return true;}
export function useDeepContent(g,o){
 const s=g.scene,p=g.player,stats=p.stats;if(o.collected)return false;
 if(o.type==="deep-mushroom"){const id=fungusItemId(o.fungus);if(!addDeepInventory(g,id,1))return true;o.collected=true;s.assetRevision++;g.audio.playEffect("pickup");g.notify("Picked "+g.world.items[id].name+" added to inventory.");return true;}
 if(o.type==="deep-healing-well"){
  if(o.used||o.sealed||s.deepCleared||s.enemies.some(e=>e.boss&&e.hp<=0)){g.notify("The healing well is depleted.");return true;}
  if(!s.deepPlan?.boss||s.enemies.some(e=>e.boss&&e.hp>0&&e.alert)){g.notify("Use the healing well before engaging the boss.");return true;}
  if(stats.health>=stats.maxHealth){g.notify("Health is already full. The well remains available.");return true;}
  o.used=true;s.assetRevision++;stats.health=stats.maxHealth;g.regenElapsed=0;g.vitals.render(stats);g.audio.playEffect("pickup");g.notify("The healing well restored full health. It can only be used once.");return true;
 }
 if(o.type==="deep-supply-barrel"){
  if(o.opened){g.notify("This barrel has already been searched.");return true;}
  const r=o.reward;
  if(r.kind==="food"||r.kind==="stamina"){if(!addDeepInventory(g,r.id,r.amount))return true;g.notify("Barrel: "+g.world.items[r.id].name+" ×"+r.amount+" added to inventory.");}
  else if(r.kind==="shard"){if(g.deepRun?.testing)g.notify("Test barrel: "+r.amount+" instant stamina shards (not awarded).");else grantShards(g,r.amount);}
  else g.notify("The barrel is empty.");
  o.opened=true;s.assetRevision++;g.vitals.render(stats);g.audio.playEffect("barrel-open");return true;
 }
 if(o.type==="deep-treasure"){for(const d of o.loot){if(d.quantity>0&&collectDungeonLoot(g,d.id,d.quantity)){g.notify("Chest: "+g.world.items[d.id].name+" ×"+d.quantity+" (unsecured)");d.quantity=0;}}if(o.loot.every(d=>!d.quantity)){o.collected=true;s.assetRevision++;g.audio.playEffect("pickup");}return true;}
 if(o.type==="deep-wood"){const axe=p.equipment.item("hatchet");if(!axe){g.notify("Equip a hatchet to chop cavewood.");return true;}o.remaining=Math.max(0,o.remaining-Math.max(1,axe.strength??1));p.gatherAnim={start:performance.now()/1000,tool:{...axe,id:p.equipment.get("hatchet")?.id,toolType:"hatchet"}};g.audio.playEffect("mine");if(!o.remaining){if(!addDeepInventory(g,"dungeon_wood",o.quantity))return true;o.collected=true;s.assetRevision++;g.gainXp("woodcutting",o.xp);g.skillsHUD.render();g.notify("Cavewood ×"+o.quantity+" added to inventory.");}return true;}
 if(o.type==="deep-fishing"){if(!o.lake||s.tiles[o.lakeCenter?.y]?.[o.lakeCenter?.x]!=="W"){g.notify("No water here.");return true;}if(!o.remaining){g.notify("There are no fish left in this pool.");return true;}g.life.startDungeonFishing(o);return true;}
 return false;
}
export function consumableEffects(g,id){const item=g.world.items[id];if(!item)return null;if(id==="dungeon_fish")return fishEffects(g.player.skills.fishing.level);if(item.deepConsumable||item.heal>0)return {health:item.heal??0,stamina:item.restoreStamina??0,poison:item.poison??0};return null;}
export function consumeDeepItem(g,id,index=null){
 const e=consumableEffects(g,id),p=g.player,s=p.stats,bag=g.dungeonLoot??[],i=bag.findIndex(d=>d.id===id&&d.quantity>0),item=g.world.items[id];
 if(!e||g.dying||g.saves?.deathPending||g.developer?.active||p.mount)return false;
 if(index===null&&(!g.scene?.deepMineFloor||!g.deepRun||i<0))return false;
 if(index!==null&&(!g.inventory.isUnlocked(index)||g.inventory.slots[index]?.id!==id))return false;
 if((g.eatCooldown??0)>0){g.notify("Wait before consuming another item.");return false;}
 const hp=Math.max(0,Math.min(e.health??0,s.maxHealth-s.health)),sp=Math.max(0,Math.min(e.stamina??0,s.maxStamina-s.stamina));
 if(!hp&&!sp&&!e.poison){g.notify("The relevant stat is already full.");return false;}
 if(index===null){if(--bag[i].quantity===0)bag.splice(i,1);}else if(!g.inventory.consumeSlot(index,id))return false;
 s.health+=hp;s.stamina+=sp;g.eatCooldown=2;g.regenElapsed=0;
 if(e.poison){const time=g.combat.time;p.specialStatus??={};const old=p.specialStatus.fungusPoison;p.specialStatus.fungusPoison={until:time+4100,next:Math.min(old?.next??Infinity,time+1000),damage:Math.max(old?.damage??0,e.poison)};}
 g.vitals.render(s);g.audio.playEffect(e.poison?"hurt":"pickup");g.notify("Consumed "+item.name+(e.poison?" · "+e.poison+" poison damage/sec for 4 seconds":" · +"+hp+" HP · +"+sp+" SP"));return true;
}
export function eatDungeonFish(g){const index=g.inventory.slots.findIndex((s,i)=>s?.id==="dungeon_fish"&&g.inventory.isUnlocked(i));return index>=0&&consumeDeepItem(g,"dungeon_fish",index); }
export function renderDeepSupplies(g){
 const panel=document.getElementById("deep-supply-inventory"),list=document.getElementById("deep-supply-list"),fish=document.getElementById("deep-eat-fish");
 const entries=[]; // Supplies now use the ordinary inventory, not a second loot UI.
 if(panel)panel.hidden=!entries.length;if(fish){const n=g.scene?.deepMineFloor?g.inventory.count("dungeon_fish"):0;fish.hidden=!n;if(n)fish.textContent="Eat dungeon fish ("+n+")";}
 if(!list)return;const key=JSON.stringify(entries.map(d=>[d.id,d.quantity]));if(list.dataset.stamp===key)return;list.dataset.stamp=key;
 const active=document.activeElement?.dataset?.deepConsume;list.replaceChildren();
 for(const d of entries){const item=g.world.items[d.id],e=consumableEffects(g,d.id),b=document.createElement("button");b.type="button";b.className="inventory-close";b.dataset.deepConsume=d.id;b.textContent=(item.icon??"")+" "+item.name+" ×"+d.quantity+" · "+(e.poison?"Poison "+e.poison+"/sec":[e.health?"+"+e.health+" HP":"",e.stamina?"+"+e.stamina+" SP":""].filter(Boolean).join(" / "));b.onclick=()=>{consumeDeepItem(g,d.id);renderDeepSupplies(g);};list.append(b);if(active===d.id)b.focus();}
}
export function sealHealingWell(s){const well=s.objects?.find(o=>o.type==="deep-healing-well");if(!well||well.sealed)return false;well.sealed=true;s.assetRevision++;return true;}
