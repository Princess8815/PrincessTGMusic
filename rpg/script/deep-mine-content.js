// Deep Mine supplies and gathering. All per-floor objects are transient.
import {collectDungeonLoot} from "./fisher-quest.js";
import {grantShards} from "./stamina-shards.js";
export const SWORD_PARTS=["deep_sword_tip","deep_sword_edge","deep_sword_spine","deep_sword_core"];
export const FINAL_BOSS_HILT="deep_sword_hilt"; // Reserved for the future final boss, never chest loot.
export const DEEP_DROPS={
 cave_bat:["bat_wing","bones"],cellar_rat:["rat_tail","bones"],slime:["slime"],cave_beetle:["cave_chitin"],bronze_knight:["bronze_scrap","bones"],tunnel_spider:["spider_silk","cave_chitin"],iron_knight:["iron_scrap","bones"],crystal_wisp:["wisp_dust"],steel_knight:["iron_scrap","bones"],deep_mole:["mole_claw","bones"],platinum_sentinel:["sentinel_shard"],frost_wraith:["frost_essence"],titanium_construct:["sentinel_shard","iron_scrap"],mithril_stalker:["mole_claw","bones"],abyssal_caster:["abyssal_essence"],adamantite_brute:["sentinel_shard"],runic_shade:["wisp_dust","abyssal_essence"],void_knight:["abyssal_essence","bones"],runite_guardian:["sentinel_shard"],abyssal_revenant:["abyssal_essence","bones"],
 bat_matriarch:["bat_wing","bones"],rat_king:["rat_tail","bones"],copper_golem:["bronze_scrap"],webspinner_queen:["spider_silk","cave_chitin"],iron_golem:["iron_scrap"],crystal_hydra:["hydra_scale","bones"],mirror_wraith:["wisp_dust"],obsidian_knight:["iron_scrap","bones"],nickel_burrower:["mole_claw","bones"],deep_gatekeeper:["sentinel_shard"],platinum_sentinel_prime:["sentinel_shard"],frostbound_leviathan:["frost_essence","hydra_scale"],titanium_golem:["sentinel_shard"],echo_weaver:["spider_silk","wisp_dust"],mithril_archmage:["abyssal_essence"],adamantite_colossus:["sentinel_shard"],hollow_choir:["wisp_dust","abyssal_essence"],runite_warden:["sentinel_shard","bones"],runite_dragon:["hydra_scale","bones"],abyssal_king:["abyssal_essence","bones"]
};
export function speciesLoot(e,floor){return (DEEP_DROPS[e.modelId]??["bones"]).map(id=>({id,quantity:e.boss?3+Math.floor(floor/10):1}));}
export function chestLoot(floor,random){const loot=[{id:"coin",quantity:8+floor*2},{id:"dungeon_wood",quantity:1+Math.floor(floor/20)}];if(random()<.01)loot.push({id:SWORD_PARTS[Math.floor(random()*SWORD_PARTS.length)],quantity:1});return loot;}
export function barrelReward(floor,random){const r=random();return r<.40?{kind:"food",amount:3+Math.floor(floor/12)}:r<.70?{kind:"stamina",amount:5+Math.floor(floor/8)}:r<.85?{kind:"shard",amount:1+Math.floor(floor/35)}:{kind:"empty",amount:0};}
export function fishEffects(level){level=Math.max(1,Math.floor(level||1));return {health:2+Math.floor(level/5),stamina:2+Math.floor(level/4)};}
export function deepContentPrompt(g,o){if(o.type==="deep-supply-barrel")return "Open supply barrel";if(o.type==="deep-treasure")return "Open treasure chest";if(o.type==="deep-wood")return "Chop cavewood ("+o.remaining+"/"+o.hardness+")";if(o.type==="deep-fishing")return o.remaining?"Fish in cave pool ("+o.remaining+" left)":"Pool depleted";return "";}
export function useDeepContent(g,o){
 const s=g.scene,p=g.player,stats=p.stats;if(o.collected)return false;
 if(o.type==="deep-supply-barrel"){
  const r=o.reward;if(r.kind==="food"&&stats.health>=stats.maxHealth){g.notify("This barrel contains food. Return when you need healing.");return true;}if(r.kind==="stamina"&&stats.stamina>=stats.maxStamina){g.notify("This barrel contains a stamina potion. Return when you need stamina.");return true;}
  if(r.kind==="food"){const n=Math.min(r.amount,stats.maxHealth-stats.health);stats.health+=n;g.notify("Ate barrel provisions: +"+n+" HP.");}
  else if(r.kind==="stamina"){const n=Math.min(r.amount,stats.maxStamina-stats.stamina);stats.stamina+=n;g.notify("Drank stamina potion: +"+n+" SP.");}
  else if(r.kind==="shard"){if(g.deepRun?.testing)g.notify("Test barrel: "+r.amount+" instant stamina shards (not awarded).");else grantShards(g,r.amount);}
  else g.notify("The barrel is empty.");
  o.collected=true;s.assetRevision++;g.vitals.render(stats);g.audio.playEffect("pickup");return true;
 }
 if(o.type==="deep-treasure"){for(const d of o.loot){if(d.quantity>0&&collectDungeonLoot(g,d.id,d.quantity)){g.notify("Chest: "+g.world.items[d.id].name+" ×"+d.quantity+" (unsecured)");d.quantity=0;}}if(o.loot.every(d=>!d.quantity)){o.collected=true;s.assetRevision++;g.audio.playEffect("pickup");}return true;}
 if(o.type==="deep-wood"){const axe=p.equipment.item("hatchet");if(!axe){g.notify("Equip a hatchet to chop cavewood.");return true;}o.remaining=Math.max(0,o.remaining-Math.max(1,axe.strength??1));p.gatherAnim={start:performance.now()/1000,tool:{...axe,id:p.equipment.get("hatchet")?.id,toolType:"hatchet"}};g.audio.playEffect("mine");if(!o.remaining){if(!collectDungeonLoot(g,"dungeon_wood",o.quantity))return true;o.collected=true;s.assetRevision++;g.gainXp("woodcutting",o.xp);g.skillsHUD.render();g.notify("Cavewood ×"+o.quantity+" added to unsecured loot.");}return true;}
 if(o.type==="deep-fishing"){if(!o.remaining){g.notify("There are no fish left in this pool.");return true;}g.life.startDungeonFishing(o);return true;}
 return false;
}
export function eatDungeonFish(g){if(!g.scene?.deepMineFloor||!g.deepRun)return false;const bag=g.dungeonLoot??[],i=bag.findIndex(d=>d.id==="dungeon_fish"&&d.quantity>0);if(i<0)return false;const p=g.player,s=p.stats,e=fishEffects(p.skills.fishing.level),hp=Math.min(e.health,s.maxHealth-s.health),sp=Math.min(e.stamina,s.maxStamina-s.stamina);if(!hp&&!sp){g.notify("Health and stamina are full.");return false;}if(--bag[i].quantity===0)bag.splice(i,1);s.health+=hp;s.stamina+=sp;g.vitals.render(s);g.audio.playEffect("pickup");g.notify("Ate dungeon fish: +"+hp+" HP · +"+sp+" SP.");return true;}
export function renderDeepSupplies(g){const b=document.getElementById("deep-eat-fish");if(!b)return;const n=g.scene?.deepMineFloor?(g.dungeonLoot??[]).find(d=>d.id==="dungeon_fish")?.quantity??0:0;b.hidden=!n;if(n){const e=fishEffects(g.player.skills.fishing.level),label="Eat dungeon fish ("+n+") · +"+e.health+" HP / "+e.stamina+" SP";if(b.textContent!==label)b.textContent=label;}}
