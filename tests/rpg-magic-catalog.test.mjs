import test from "node:test";
import assert from "node:assert/strict";
import {ARCANE_RUNES,ESSENCE,LAW_RUNE,registerArcaneItems} from "../rpg/script/arcane-catalog.js";
import {MAGIC_SPELLS,magicSpell,spellRestriction,spendSpellRunes} from "../rpg/script/magic.js";
import {craftAltarRunes} from "../rpg/script/arcane-crafting.js";
const items=registerArcaneItems({});
function inventory(initial={}){
 const bag={...initial};let exchanges=0;
 return {count:id=>bag[id]??0,get exchanges(){return exchanges;},exchange(needs,rewards){
  exchanges++;if(needs.some(i=>(bag[i.id]??0)<i.quantity))return false;
  for(const {id,quantity} of needs)bag[id]-=quantity;
  for(const {id,quantity} of rewards)bag[id]=(bag[id]??0)+quantity;
  return true;
 }};
}
test("full elemental progression has four damage schools and seven ascending tiers",()=>{
 const all=Object.values(MAGIC_SPELLS).filter(s=>s.school==="elemental");
 assert.equal(all.length,28);assert.deepEqual(all.slice(0,4).map(s=>[s.name,s.level]),[["Air Dust",1],["Water Dust",5],["Earth Dust",7],["Fire Dust",10]]);
 assert.deepEqual(all.slice(-4).map(s=>s.name),["Tornado","Tsunami","Landslide","Infernal Space"]);assert.equal(all.at(-1).level,120);
 for(const element of ["air","water","earth","fire"]){
  const group=all.filter(s=>s.element===element);
  assert.equal(group.length,7,element);
  for(let i=0;i<group.length;i++){
   const s=group[i];assert.equal(s.kind,"damage");assert.equal(s.rank,i+1);assert.equal(s.rune,ARCANE_RUNES[element].rune);
   assert.ok(s.range>=6&&s.range<=9&&s.cost>=1&&s.cost<=5);
   if(i)assert.ok(s.level>group[i-1].level&&s.base>group[i-1].base);
  }
 }
});
test("previous elemental selections and invalid names resolve safely",()=>{
 for(const id of ["air","water","earth","fire"])assert.equal(magicSpell(id),magicSpell(id+"_dust"));
 assert.equal(magicSpell("dust"),magicSpell("air_dust"));assert.equal(magicSpell("constructor"),null);
});
test("all runes exist, flags match the item catalog, and spell charges are atomic",()=>{
 for(const spell of Object.values(MAGIC_SPELLS)){
  assert.ok(spell.runes.length>0);
  for(const {id,quantity} of spell.runes){assert.ok(items[id]?.arcaneRune);assert.ok(quantity>=1);}
  assert.equal(spell.memberOnly,spell.runes.some(r=>items[r.id].memberOnly===true));
  const inv=inventory(Object.fromEntries(spell.runes.map(r=>[r.id,r.quantity+1])));
  assert.equal(spendSpellRunes(spell,spell.level,inv,{paidMembership:true}),"");
  assert.equal(inv.exchanges,1);assert.ok(spell.runes.every(r=>inv.count(r.id)===1));
 }
 const teleport=magicSpell("farm_teleport"),missing=inventory({rune_law:1});
 assert.equal(teleport.destination,"farm");assert.match(spendSpellRunes(teleport,23,missing,{}),/earth runes/);
 assert.equal(missing.count("rune_law"),1);assert.equal(missing.exchanges,0);
 assert.match(spellRestriction(teleport,22,missing,{}),/level 23/);
 const vamp=magicSpell("vampirism"),bag=inventory({rune_blood:2,rune_death:1});
 assert.match(spendSpellRunes(vamp,vamp.level,bag,{}),/Paid membership/);assert.equal(bag.exchanges,0);
 assert.ok(vamp.healFraction>0&&vamp.healFraction<.5);assert.ok(magicSpell("bind").bindMs>0);
});
test("Law Runes use essence only at the solved Law Altar",()=>{
 const inv=inventory({[ESSENCE]:3});let xp=0;
 const game={featureState:{essenceQuest:{stage:7}},active:true,inventory:inv,world:{items},player:{skills:{arcane_crafting:{level:LAW_RUNE.level-1}}},gainXp(_id,n){xp+=n;return {amount:n};}};
 assert.match(craftAltarRunes(game,"law",1,()=>true).reason,/level 18/);
 game.player.skills.arcane_crafting.level++;
 assert.equal(craftAltarRunes(game,"earth",1,()=>true,"law").ok,false);
 assert.equal(craftAltarRunes(game,"air",1,()=>true,"law").ok,false);
 assert.equal(craftAltarRunes(game,"law",1,()=>false).ok,false);
 assert.equal(inv.exchanges,0);
 assert.equal(craftAltarRunes(game,"law",2,()=>true).ok,true);
 assert.equal(inv.count(ESSENCE),1);assert.equal(inv.count("rune_law"),2);assert.equal(xp,2*LAW_RUNE.xp);
 assert.equal(items.rune_law.stackLimit,9999);assert.equal(items.rune_locator_law.arcaneLocator,"law");assert.equal(items.rune_law.source,"Law Altar");
});

test("elemental cooldown rises from fast Dust to slower endgame casts",()=>{
 const tiers=["air_dust","air_spark","air_bolt","air_blast","air_wave","air_surge","tornado"].map(id=>magicSpell(id).cooldownMs);
 assert.ok(tiers[0]<1600);
 assert.ok(tiers.every((v,i)=>i===0||v>tiers[i-1]));
});
