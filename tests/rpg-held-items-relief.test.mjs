import test from "node:test";import assert from "node:assert/strict";import {heldModel,heldPalette,heldType,ROTATING_TOOLS} from "../rpg/script/held-items-3d.js";import {Equipment,TOOL_TYPES} from "../rpg/script/equipment.js";import {ToolSlot} from "../rpg/script/tools.js";import {visualElevation,reliefShade} from "../rpg/script/landscape-3d.js";
test("all tool tiers have shaped models and correct metal colors",()=>{for(const tier of ["rusty","tin","copper","bronze","iron","zinc","steel","brass","nickel","stainless_steel","platinum","titanium","mithril","adamantite","runite","axolotlite"])for(const type of ["sword","hatchet","pickaxe","hoe","watering_can"]){const id=tier+"_"+type,rows=[];assert.equal(heldModel((...a)=>rows.push(a),{id,toolType:type}),type);assert.ok(rows.length>=4);assert.ok(rows.every(a=>a.slice(2,10).every(Number.isFinite)));assert.ok(rows.some(a=>a[1]===heldPalette(id)[0]&&a.at(-1)==="metal"));if(type==="sword")assert.ok(rows.some(a=>a[0]==="blade"));}assert.notDeepEqual(heldPalette("bronze_sword"),heldPalette("steel_sword"));assert.equal(heldType({id:"oak_bow"}),"bow");});
test("resource tools remain equipped without occupying the cycling hotbar",()=>{
 const equipment=new Equipment(Object.fromEntries(TOOL_TYPES.map(type=>["rusty_"+type,{toolType:type}])));
 const available=farmContext=>ToolSlot.prototype.availableTypes.call({equipment,farmContext});
 assert.deepEqual(ROTATING_TOOLS,["sword","hoe","seed_bag","watering_can"]);
 assert.deepEqual(available(true),["sword","hoe","seed_bag","watering_can"]);
 assert.deepEqual(available(false),["sword"]);
 for(const type of ["hatchet","pickaxe","fishing_rod"]){
  assert.equal(equipment.get(type)?.id,"rusty_"+type);
  assert.equal(available(true).includes(type),false);
 }
});
test("elevation relief is stronger outdoors, flat rooms stay flat",()=>{assert.equal(visualElevation(2,true),.88);assert.equal(visualElevation(2,false),.32);assert.equal(visualElevation(0,true),0);assert.ok(visualElevation(-4,true)<-.64);assert.equal(reliefShade(()=>0,0,0),1);assert.ok(reliefShade(x=>x,0,0)<1);});

test("common selected supplies have distinct models",()=>{for(const [id,type] of [["raw_salmon","fish"],["cooked_shrimp","shrimp"],["barley_seed","seed"],["iron_ore","rock"],["oak_log","log"],["plank","plank"],["slime","slime"],["berry","berries"]]){const rows=[];assert.equal(heldModel((...r)=>rows.push(r),{id}),type);assert.ok(rows.length>0);}});
