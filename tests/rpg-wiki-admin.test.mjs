import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {test} from "node:test";
import {editableMonster,validateWikiLoot,wikiSame,uniqueMonsterLootId} from "../rpg/script/wiki-admin-data.js";
const read=file=>JSON.parse(readFileSync(new URL("../rpg/json/"+file+".json",import.meta.url)));
const worldMonsters=read("monsters"),items=read("items");
test("wiki saves only rules-supported monster fields and validates safe stat bounds",()=>{
 const monster={...worldMonsters.slime,wikiRewards:[],runtimeExample:true};
 const next=editableMonster("slime",monster,{attack:20});
 assert.equal(next.attack,20);assert.equal(next.maxHealth,monster.maxHealth);
 assert.equal(Object.hasOwn(next,"runtimeExample"),false);
 assert.throws(()=>editableMonster("slime",monster,{attack:0}),/stat ranges/);
 assert.throws(()=>editableMonster("__proto__",monster),/stat ranges/);
});
test("wiki table validates item IDs and preserves quantities, weights and requirements",()=>{
 const t={name:" Demo table ",rolls:1,entries:[{item:"coin",min:1,max:4,weight:8,guaranteed:false,conditions:[{kind:"skill",id:"attack",level:4}]}]};
 assert.deepEqual(validateWikiLoot("demo_table",t,items),{...t,name:"Demo table"});
 assert.throws(()=>validateWikiLoot("demo_table",{...t,entries:[{...t.entries[0],max:0}]},items),/weights/);
 assert.throws(()=>validateWikiLoot("demo_table",{...t,entries:[{...t.entries[0],item:"not_a_real_item"}]},items),/weights/);
});
test("stale-data detection ignores Firestore map order but catches changes inside rows",()=>{
 assert.equal(wikiSame({rolls:1,entries:[{item:"coin",weight:8}]},{entries:[{weight:8,item:"coin"}],rolls:1}),true);
 assert.equal(wikiSame({entries:[{weight:7,item:"coin"}]},{entries:[{weight:8,item:"coin"}]}),false);
 assert.equal(uniqueMonsterLootId("slime",{slime_drops:{}}),"slime_drops_1");
});
