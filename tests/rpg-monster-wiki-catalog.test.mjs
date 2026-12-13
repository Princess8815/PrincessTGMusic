import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {buildMonsterWikiCatalog} from "../rpg/script/monster-wiki-catalog.js";
const data=name=>JSON.parse(readFileSync(new URL("../rpg/json/"+name+".json",import.meta.url)));
const world={monsters:data("monsters"),items:{...data("items"),cow_hide:{name:"Cow Hide"}},lootTables:data("loot-tables")};
const row=(item,weight,conditions=[],extra={})=>({item,weight,min:1,max:1,guaranteed:false,conditions,...extra});
test("every real bundled enemy and table gets a page, including entries with no table",()=>{
 const {monsters,tables}=buildMonsterWikiCatalog(world);
 assert.deepEqual(monsters.map(p=>p.id).sort(),Object.keys(world.monsters).sort());
 assert.deepEqual(tables.map(p=>p.id).sort(),Object.keys(world.lootTables).sort());
 assert.ok(tables.every(t=>t.valid));
 assert.deepEqual(tables.find(t=>t.id==="cellar_rat").monsters.map(m=>m.id),["cellar_rat","rat_king"]);
 assert.equal(monsters.find(m=>m.id==="abyssal_king").table,undefined);
 assert.ok(monsters.find(m=>m.id==="bronze_knight").attacks.includes("Wide slash"));
});
test("shows all-eligible weighted odds, guaranteed rows, no-drop rolls, quantities and both requirement types",()=>{
 const table={name:"Conditional loot",rolls:3,entries:[
  row("cow_hide",1,[],{guaranteed:true,min:1,max:3}),
  row("raw_beef",1,[{kind:"skill",id:"attack",level:20},{kind:"quest",id:"test_quest"}]),
  row("",3),row("broken_fishing_rod",50)
 ]};
 const t=buildMonsterWikiCatalog({...world,lootTables:{test:table}},{test_quest:"The Lantern Trial"}).tables[0];
 assert.equal(t.rolls,3);
 assert.deepEqual(t.rows.map(x=>[x.item,x.quantity,x.rarity,x.requirements]),[
  ["cow_hide","1–3","Guaranteed",[]],["raw_beef","1","25% per roll",["Attack level 20+","Complete The Lantern Trial"]],["","—","75% per roll",[]]
 ]);
});
test("loot tables with no weighted rolls do not report phantom chance",()=>{
 const table={name:"No weighted roll",rolls:0,entries:[row("cow_hide",1),row("raw_beef",1,[],{guaranteed:true})]};
 const t=buildMonsterWikiCatalog({...world,lootTables:{test:table}}).tables[0];
 assert.deepEqual(t.rows.map(r=>r.rarity),["Not rolled","Guaranteed"]);
});
test("separate runtime rewards show quest, livestock and dungeon clear conditions",()=>{
 const {monsters}=buildMonsterWikiCatalog(world);
 const find=(id,item)=>monsters.find(m=>m.id===id).rewards.filter(r=>r.item===item);
 assert.match(find("giant_slime","broken_fishing_rod")[0].requirements.join(" "),/Replaces normal boss loot/);
 assert.match(find("rat_king","combat_xp_lamp")[0].requirements.join(" "),/60 minutes/);
 assert.equal(find("cow","cow_hide")[0].rarity,"Guaranteed minimum");
 assert.equal(find("chicken","raw_chicken").length,0);
 assert.deepEqual(find("abyssal_king","coin").map(r=>r.quantity),["100","150","250"]);
 assert.match(find("abyssal_king","kings_letter")[0].requirements[0],/First Abyssal Mines clear/);
});
test("procedural wiki entries and extension reward rows remain separate from live settings",()=>{
 const wikiMonsters={cave_test:{...world.monsters.slime,name:"Cave Test",wikiProcedural:true,wikiRewards:[{name:"Floor key",quantity:"1",rarity:"Guaranteed",requirements:["Floor 2"]}]}};
 const {monsters}=buildMonsterWikiCatalog({...world,wikiMonsters});
 const page=monsters.find(m=>m.id==="cave_test");
 assert.ok(page.definition.wikiProcedural);
 assert.ok(page.rewards.some(r=>r.name==="Floor key"));
 assert.equal(world.monsters.cave_test,undefined);
});
