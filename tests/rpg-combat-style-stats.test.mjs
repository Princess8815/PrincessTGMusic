import test from "node:test";
import assert from "node:assert/strict";
import {armorMatchup} from "../rpg/script/combat-style-stats.js";
import {combatProfile, damageTaken, rollHit} from "../rpg/script/combat.js";
import {mergeItemStats} from "../rpg/script/item-stats.js";
import {registerRangePrizes} from "../rpg/script/arcade-range-prizes.js";
import {registerTextileItems} from "../rpg/script/textile-workshops.js";
import {readFileSync} from "node:fs";
const items=()=>JSON.parse(readFileSync(new URL("../rpg/json/items.json",import.meta.url)));
const player=gear=>({skills:{attack:{level:30},strength:{level:30},ranged:{level:30},defense:{level:10}},equipment:{item:slot=>gear[slot]}});

test("metal, crafted leather and arcade gear have their expected strengths and weaknesses",()=>{
 const raw=items();registerTextileItems(raw,{});
 const defs=mergeItemStats(raw);registerRangePrizes(defs);
 assert.ok(defs.iron_chestplate.magicDefense<0);
 assert.ok(defs.iron_chestplate.rangedDefense>0);
 for(const id of ["leather_chestplate","bat_leather_body"]){
  for(const type of ["stab","slash","crush"])assert.ok(defs[id][type+"Defense"]<0,id);
  assert.ok(defs[id].magicDefense>0,id);
 }
 const magic=armorMatchup("magic",20);
 assert.ok(magic.rangedDefense<0);
 assert.ok(magic.crushDefense>0);
});

test("the live bow profile uses ranged gear strength at full and partial draw, and not melee strength",()=>{
 const p=player({sword:{category:"Weapon",weaponClass:"bow",rangedStrength:10,rangedAttack:20},ammo:{category:"Ammo",rangedStrength:10},chest:{category:"Armor",strengthBonus:40}});
 for(const charge of [.35,1]){
  const base=combatProfile(p,"attack",32,charge);
  const armor=p.equipment.item("chest");
  armor.rangedStrength=15;
  const stronger=combatProfile(p,"strength",32,charge);
  assert.ok(stronger.maxHit>base.maxHit);
  assert.equal(stronger.accuracy,base.accuracy);
  armor.rangedStrength=0;
 }
 const bowWithoutAmmo=combatProfile(player({sword:p.equipment.item("sword")}),"attack");
 assert.equal(bowWithoutAmmo.maxHit,0);
 assert.equal(rollHit(99,0,0,()=>0),0);
});

test("actual incoming hits pick a matching signed defense instead of always using crush",()=>{
 const helm={category:"Armor",...armorMatchup("melee",28)};
 const prof=combatProfile(player({head:helm}),"attack");
 assert.equal(prof.defenseByType.magic,6.5);
 assert.equal(prof.defenseByType.ranged,17);
 const monster={attack:10,maxHit:8};
 const rolls=()=>{let i=0;return ()=>i++===0?.43:.95;};
 assert.equal(damageTaken(prof,"attack",rolls(),{...monster,damageType:"magic"}),8);
 assert.equal(damageTaken(prof,"attack",rolls(),{...monster,damageType:"ranged"}),0);
});
