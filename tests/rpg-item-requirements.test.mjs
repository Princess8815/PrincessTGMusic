import {test} from "node:test";
import assert from "node:assert/strict";
import {validItemRequirements,itemRequirement,mergeItemRequirements} from "../rpg/script/item-requirements.js";
import {Equipment,equipRestriction} from "../rpg/script/equipment.js";
import {eatFood} from "../rpg/script/food.js";
const requirements={equip:{attack:3,mining:5},use:{crafting:8,fishing:3}};
const levels={attack:{level:3},mining:{level:5},crafting:{level:8},fishing:{level:3}};
test("multi-skill item requirements are validated and all skills must meet the appropriate list",()=>{
 assert.equal(validItemRequirements(requirements),true);
 assert.equal(validItemRequirements({equip:{bad_key:1},use:{}}),false);
 assert.equal(validItemRequirements({equip:{attack:1.5},use:{}}),false);
 assert.equal(validItemRequirements({equip:{attack:1,mining:1,cooking:1,strength:1,fishing:1,ranged:1,crafting:1},use:{}}),false);
 const item={name:"Tool",requirements};
 assert.equal(itemRequirement(item,{},"equip"),"Requires Attack 3 and Mining 5.");
 assert.equal(itemRequirement(item,{...levels,crafting:{level:7}},"use"),"Requires Crafting 8.");
 assert.equal(itemRequirement(item,levels,"use"),"");
 assert.equal(equipRestriction({...item,strengthLevel:40},levels),"Strength level 40 required.");
});
test("an equipped item from a save contributes nothing until both requirements pass, without deleting it",()=>{
 const defs=mergeItemRequirements({blade:{name:"Blade",equipmentSlot:"sword"}},{blade:requirements});
 const skills=structuredClone(levels);
 const worn=new Equipment(defs,()=>skills);
 worn.slots.sword={id:"blade",quantity:1};
 assert.equal(worn.item("sword").name,"Blade");
 skills.crafting.level=3;
 assert.equal(worn.item("sword"),null);
 assert.equal(worn.get("sword").id,"blade");
 skills.crafting.level=8;skills.attack.level=1;
 assert.equal(worn.item("sword"),null);
});
test("use requirements stop food before consuming any inventory",()=>{
 let removed=0;
 const game={inventory:{slots:[{id:"bread",quantity:1}],isUnlocked:()=>true,consumeSlot:()=>Boolean(++removed)},world:{items:{bread:{name:"Bread",heal:2,requirements:{equip:{},use:{cooking:5}}}}},player:{skills:{cooking:{level:1}},stats:{maxHealth:10,health:2,stamina:10,maxStamina:10}}};
 assert.deepEqual(eatFood(game,0),{ok:false,reason:"Requires Cooking 5."});
 assert.equal(removed,0);
 game.player.skills.cooking.level=5;assert.equal(eatFood(game,0).ok,true);assert.equal(removed,1);
});
