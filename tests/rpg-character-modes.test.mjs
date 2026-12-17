import test from "node:test";
import assert from "node:assert/strict";
import {modeXpMultiplier,modeLootMultiplier,canCharacterTrade,canUsePurchasedStarCoins,canCharacterFastTravel,unlockCharacterSkill,characterSkillUnlocked,initializeAdventurousCharacter,ADVENTUROUS_BRONZE} from "../rpg/script/character-modes.js";
import {rollLoot} from "../rpg/script/loot-tables.js";
test("character modes stack independently and affect only their own permissions",()=>{
 assert.equal(modeXpMultiplier(),1);
 assert.equal(modeXpMultiplier({difficulty:"easy"}),.5);
 assert.equal(modeXpMultiplier({iron:true, traveler:true, adventurous:true,difficulty:"hardcore"}),5);
 assert.equal(modeXpMultiplier({difficulty:"easy",iron:true}),1.5);
 const game={featureState:{characterMode:{iron:true,traveler:true}}};
 assert.equal(canCharacterTrade(game),false);assert.equal(canCharacterFastTravel(game),false);assert.equal(canUsePurchasedStarCoins(game),false);
});
test("Adventurous buys a specific skill once and awards bronze starter set once",()=>{
 const skills={woodcutting:{},attack:{}};
 const equipment={slots:{}};
 const items=Object.fromEntries(ADVENTUROUS_BRONZE.map((id,i)=>[id,{equipmentSlot:"slot"+i}]));
 let coins=99;
 const g={player:{skills,equipment},featureState:{characterMode:{adventurous:true}},world:{items},inventory:{exchange:([{quantity}])=>{if(coins<quantity)return false;coins-=quantity;return true;}}};
 assert.equal(characterSkillUnlocked(g,"attack"),true);assert.equal(characterSkillUnlocked(g,"woodcutting"),false);
 assert.match(unlockCharacterSkill(g,"woodcutting"),/Not enough/);coins=100;
 assert.equal(unlockCharacterSkill(g,"woodcutting"),"");assert.equal(coins,0);assert.equal(characterSkillUnlocked(g,"woodcutting"),true);
 assert.match(unlockCharacterSkill(g,"woodcutting"),/already/);
 assert.equal(initializeAdventurousCharacter(g),true);assert.equal(Object.keys(equipment.slots).length,7);assert.equal(initializeAdventurousCharacter(g),false);
});
test("rare loot odds move slightly and guaranteed drops stay guaranteed",()=>{
 const e=(item,weight,guaranteed=false)=>({item,min:1,max:1,weight,conditions:[],guaranteed});
 const tbl={name:"test",rolls:1,entries:[e("bonus",1,true),e("common",99),e("rare",1)]};
 const items={bonus:{},common:{rarity:"Common"},rare:{rarity:"Rare"}};
 const roll=(n,mode)=>{let i=0;return rollLoot(tbl,{},items,()=>[0,n,0][i++]??0,mode).map(d=>d.id);};
 assert.equal(modeLootMultiplier({difficulty:"hardcore"}),1.05);
 assert.deepEqual(roll(.9898,{difficulty:"hardcore"}),["bonus","rare"]);assert.deepEqual(roll(.9898,{}),["bonus","common"]);
 assert.deepEqual(roll(.9901,{difficulty:"easy"}),["bonus","common"]);assert.deepEqual(roll(.9901,{}),["bonus","rare"]);
});

import {recipeRestriction} from "../rpg/script/recipes.js";
import {ExpeditionWindow} from "../rpg/script/expedition.js";
import {LifeSkills} from "../rpg/script/life-skills.js";
test("locked skills block real action entry points and Traveler cannot use expedition teleport",()=>{
 const g={featureState:{characterMode:{adventurous:true,traveler:true}},notify(s){this.notice=s;}};
 assert.match(recipeRestriction(g,{skill:"smelting"},"forge"),/Unlock Smithing/);
 assert.equal(ExpeditionWindow.prototype.teleport.call({},g,{}),false);
 assert.equal(LifeSkills.prototype.cook.call({game:g},{}),true);assert.match(g.notice,/Unlock Cooking/);
});
