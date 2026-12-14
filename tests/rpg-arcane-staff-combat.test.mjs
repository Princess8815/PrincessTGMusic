import test from "node:test";
import assert from "node:assert/strict";
import {combatProfile} from "../rpg/script/combat.js";
import {estimateCombat} from "../rpg/script/combat-wiki-calculator.js";
import {listCalculatorGear} from "../rpg/script/combat-wiki-gear.js";
const staff={category:"Weapon",equipmentSlot:"sword",weaponClass:"staff",arcaneStaff:true,arcaneBaseDamage:7,magicAttack:16,magicDamage:50};
test("staff uses its own magic damage and never borrows melee Strength",()=>{
 const p={skills:{attack:{level:120},strength:{level:120}},equipment:{item:slot=>slot==="sword"?staff:null}};
 const hit=combatProfile(p,"strength");
 assert.equal(hit.damageType,"magic");
 assert.equal(hit.accuracy,5);
 assert.equal(hit.maxHit,10);
 assert.equal(hit.ranged,false);
 const calc=estimateCombat({style:"magic",magic:120,attackerGear:{sword:staff}});
 assert.equal(calc.maxHit,hit.maxHit);
 assert.equal(calc.accuracy,hit.accuracy);
 assert.equal(listCalculatorGear({air_oak_staff:staff}).weapons[0].style,"magic");
});
