import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {filterLoadoutSpells,runeLabel} from "../rpg/script/combat-loadout-ui.js";
import {WHEEL_POSITIONS,nextWheelChoice} from "../rpg/script/quick-wheel-input.js";

test("spellbook search accepts words across name, element, category and required level",()=>{
 const spells=[
  {id:"ember_dart",name:"Ember Dart",element:"Fire",category:"Damage",level:12},
  {id:"frost_bind",name:"Frost Bind",element:"Water",category:"Bind",level:12}
 ];
 assert.deepEqual(filterLoadoutSpells(spells,"fire 12").map(x=>x.id),["ember_dart"]);
 assert.deepEqual(filterLoadoutSpells(spells," BIND  water ").map(x=>x.id),["frost_bind"]);
 assert.equal(filterLoadoutSpells(spells,"  ").length,2);
 assert.deepEqual(filterLoadoutSpells(spells,"attack 99"),[]);
});

test("combat loadout dialogs expose distinct named controls and load through the RPG home entry",()=>{
 const read=rel=>readFileSync(new URL(rel,import.meta.url),"utf8");
 const page=read("../rpg/index.html"),home=read("../rpg/script/home.js"),ui=read("../rpg/script/combat-loadout-ui.js");
 for(const [,id] of ui.matchAll(/by\("([^"]+)"\)/g)){
  assert.equal((page.match(new RegExp(`\\bid="${id}"`,"g"))??[]).length,1,id);
 }
 for(const id of ["rpg-spellbook-dialog","rpg-combat-loadouts-dialog","combat-settings-dialog"]){
  assert.match(page,new RegExp(`<dialog id="${id}"[^>]+aria-labelledby=`));
  assert.ok(page.includes(`data-close="${id}"`));
 }
 assert.match(home,/game\.combatLoadoutUI=mountCombatLoadoutUI\(game\)/);
 assert.match(home,/openCombat:view=>game\.combatLoadoutUI\.open\(view\)/);
 assert.match(page,/href="styles\/combat-loadout-ui\.css(?:\?[^"]+)?"/);
 assert.match(page,/disabled>Weapon Spec/);
});

test("all three new actions occupy the wheel’s left column and are reachable without a stick",()=>{
 for(const id of ["spellbook","loadouts","settings"])assert.equal(WHEEL_POSITIONS[id][0],0);
 const spellbook=nextWheelChoice("wiki",-1,0,false);
 const loadouts=nextWheelChoice(spellbook,0,1,false);
 const settings=nextWheelChoice(loadouts,0,1,false);
 assert.deepEqual([spellbook,loadouts,settings],["spellbook","loadouts","settings"]);
});

test("rune cost labels show quantity, name and staff coverage",()=>{
 const spell={runes:[{id:"rune_air",quantity:2},{id:"rune_mind",quantity:1}]},items={rune_air:{name:"Air Rune"},rune_mind:{name:"Mind Rune"}};
 assert.equal(runeLabel(spell,items),"2 × Air Rune, 1 × Mind Rune");
 assert.equal(runeLabel(spell,items,"rune_air"),"2 × Air Rune (covered by equipped wand or staff), 1 × Mind Rune");
});
