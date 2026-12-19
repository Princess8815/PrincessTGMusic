import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {ARCANE_RUNES, ARCANE_SKILL, ESSENCE, ROD_OF_RUNECRAFTING, registerArcaneItems, arcanePortableRecipes, plainStaffId, attunedStaffId, altarUpgrades, itemMembershipRestriction} from "../rpg/script/arcane-catalog.js";
import {craftAltarRunes,attuneStaff} from "../rpg/script/arcane-crafting.js";
import {tradeable} from "../rpg/script/exchange-eligibility.js";
import {mergeStackSettings,stackLimit} from "../rpg/script/item-stacking.js";
import {produce,recipeRestriction,validRecipe,mergeRecipes} from "../rpg/script/recipes.js";
import {awardXp,createSkills,xpForLevel} from "../rpg/script/skills.js";
import {Equipment,equipRestriction} from "../rpg/script/equipment.js";
const json=f=>JSON.parse(readFileSync(new URL("../rpg/json/"+f,import.meta.url),"utf8"));
const items=registerArcaneItems(json("items.json")),recipes=arcanePortableRecipes({},items);
const isAtCenter=()=>true;
function mock(initial={},paidMembership=false){
 let bag={...initial},deny=false;
 const player={skills:createSkills(),paidMembership,equipment:{slots:{}}};
 return {featureState:{essenceQuest:{stage:7}},active:true,player,world:{items,recipes},inventory:{count:id=>bag[id]??0,exchange(cost,get){
   if(deny||cost.some(i=>(bag[i.id]??0)<i.quantity))return false;
   for(const a of cost)bag[a.id]-=a.quantity;
   for(const a of get)bag[a.id]=(bag[a.id]??0)+a.quantity;
   return true;
 }},deny:()=>deny=true,gainXp:(id,n)=>awardXp(player.skills,id,n)};
}
test("every wood drop has a fletchable staff and a rune upgrade",()=>{
 for(const log of new Set(Object.values(json("tree-types.json")).map(t=>t.dropItem))){
  const id=plainStaffId(log),enchanted=items[attunedStaffId(log)];
  assert.ok(validRecipe(recipes[id],items,id),log);
  assert.equal(recipes[id].ingredients[0].id,log);
  assert.ok(enchanted.arcaneBaseDamage>items[id].arcaneBaseDamage);
  assert.ok(enchanted.magicAttack>items[id].magicAttack);
  assert.ok(altarUpgrades(items,enchanted.arcaneType).some(r=>r.id===attunedStaffId(log)));
 }
});
test("all fifteen locators have recipes; protected loot is not tradable; essence slots never stack",()=>{
 assert.equal(Object.keys(ARCANE_RUNES).length,15);
 const server=JSON.parse(readFileSync(new URL("../rpg-exchange-functions/catalog.json",import.meta.url),"utf8"));
 for(const r of Object.values(ARCANE_RUNES)){
  assert.ok(validRecipe(recipes[r.locator],items,r.locator));
  assert.equal(items[r.rune].memberOnly??false,["astral","blood","arcana","axorune"].includes(r.id));
  if(r.memberOnly){assert.match(itemMembershipRestriction(items[r.rune],{}),/Paid/);assert.equal(tradeable(r.rune,items[r.rune]),false);assert.ok(!server[r.rune]?.tradeable);}
  assert.equal(stackLimit(r.rune,items[r.rune]),9999);
 }
 assert.equal(stackLimit(ESSENCE,mergeStackSettings(items,{[ESSENCE]:{limit:9999}})[ESSENCE]),1);
 assert.equal(tradeable(ROD_OF_RUNECRAFTING,items[ROD_OF_RUNECRAFTING]),false);
 assert.equal(items[ROD_OF_RUNECRAFTING].equipmentSlot,undefined);
 assert.ok(!server[ROD_OF_RUNECRAFTING]?.tradeable);
});
test("locators enforce active membership and can be crafted using starter materials",()=>{
 const g=mock({stone:2,stick:2});
 assert.equal(produce(g,"rune_locator_air","portable").ok,true);
 assert.match(recipeRestriction(g,recipes.rune_locator_astral,"portable","rune_locator_astral"),/Paid membership/);
 assert.equal(produce(g,"rune_locator_astral","portable").ok,false);
 g.player.paidMembership=true;
 assert.equal(produce(g,"rune_locator_astral","portable").ok,true);
});
test("rune crafting requires altar center, level and resources and grants XP after exchange only",()=>{
 const g=mock({[ESSENCE]:5});
 assert.equal(craftAltarRunes(g,"air",2,()=>false).ok,false);
 assert.equal(craftAltarRunes(g,"fire",2,isAtCenter).ok,false);
 assert.equal(craftAltarRunes(g,"air",6,isAtCenter).ok,false);
 assert.equal(craftAltarRunes(g,"air",2,isAtCenter).ok,true);
 assert.equal(g.inventory.count(ESSENCE),3);
 assert.equal(g.inventory.count("rune_air"),2);
 assert.equal(g.player.skills[ARCANE_SKILL].xp,18n);
 g.deny();
 assert.equal(craftAltarRunes(g,"air",1,isAtCenter).ok,false);
 assert.equal(g.player.skills[ARCANE_SKILL].xp,18n);
});
test("a lapsed member cannot use previously acquired runes or attuned staves",()=>{
 const id=attunedStaffId("frost_log"),base=plainStaffId("frost_log"),g=mock({[base]:1,rune_astral:50});
 g.gainXp(ARCANE_SKILL,xpForLevel(100,g.player.skills[ARCANE_SKILL].curve));
 assert.match(attuneStaff(g,"astral",id,isAtCenter).reason,/Paid membership/);
 assert.match(equipRestriction(items[id],g.player.skills,g.player),/Paid membership/);
 g.player.paidMembership=true;
 assert.equal(attuneStaff(g,"air",id,isAtCenter).ok,false);
 assert.equal(attuneStaff(g,"astral",id,isAtCenter).ok,true);
 const e=new Equipment(items,()=>g.player.skills,()=>g.player);
 e.slots.sword={id,quantity:1};
 assert.equal(e.item("sword"),items[id]);
 g.player.paidMembership=false;
 assert.equal(e.item("sword"),null);
});
test("item overrides cannot turn protected runes or the incomplete rod into portable outputs",()=>{
 const fake={skill:"crafting",level:1,xp:1,quantity:1,ingredients:[{id:"stick",quantity:1}],requires:[]};
 const out=mergeRecipes(recipes,{[ROD_OF_RUNECRAFTING]:fake,rune_astral:fake,[ESSENCE]:fake},items);
 assert.ok(!out[ROD_OF_RUNECRAFTING]&&!out.rune_astral&&!out[ESSENCE]);
});
