import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {SPECIALS,enemySpecial,specialTick,randomSpecial,specialAttackGuard,clearSpecials} from "../rpg/script/enemy-specials.js";
import {validMonster} from "../rpg/script/monster-config.js";
import {spawnSettings} from "../rpg/script/enemy-placement.js";
import {defaultRoom,validateRoom,applyRoomTemplate,applyRoomEntrance,linkRoomEntrance} from "../rpg/script/dev-rooms.js";
import {dungeonSavePosition} from "../rpg/script/dungeon-exit.js";
import {equipRestriction} from "../rpg/script/equipment.js";
import {mergeRecipes,produce} from "../rpg/script/recipes.js";
import {ensureItemArt,itemArtUrl} from "../rpg/script/item-art.js";
import {knightPose} from "../rpg/script/knight-rig.js";
import {WorkQueue} from "../rpg/script/work-queue.js";
const json=name=>JSON.parse(readFileSync(new URL("../rpg/json/"+name+".json",import.meta.url),"utf8"));
const monsters=json("monsters"),items=json("items"),recipes=json("recipes");
test("200 new enemy definitions and per-spawn override validation",()=>{
 assert.equal(Object.keys(monsters).filter(id=>id.startsWith("wild_")).length,200);
 for(const [id,def] of Object.entries(monsters))assert.ok(validMonster(id,def),id);
 assert.equal(spawnSettings(monsters.slime,{maxHealth:100,specials:["rockfall"]}).maxHealth,100);
 assert.equal(spawnSettings(monsters.slime,{maxHealth:-1}),null);
 assert.equal(spawnSettings(monsters.slime,{specials:["not_an_ability"]}),null);
});
function fixture(id){const e={id:"monster",monsterId:"bronze_knight",x:100,y:100,hp:30,maxHp:100,level:12,alert:true,def:{...monsters.bronze_knight,specials:[id]},specialNext:1};const scene={id:"outside",enemies:[e],objects:[],tileSize:48};const p={x:145,y:100,radius:10,stats:{health:1000,maxHealth:1000,stamina:1000}};return {e,g:{scene,player:p,canOccupy:()=>true,audio:{playEffect(){}},notify(){},combat:{clearEncounter(){}},defeated(){throw Error("unexpected defeat");}}};}
test("every one of 50 selectable specials warns, resolves and has a finite cooldown",()=>{
 assert.equal(Object.keys(SPECIALS).length,50);
 for(const id of Object.keys(SPECIALS)){const {e,g}=fixture(id),def=SPECIALS[id];assert.equal(enemySpecial(g,e,100,()=>.5),true,id);assert.equal(e.specialCast.id,id);assert.equal(enemySpecial(g,e,100+def.warning-1,()=>.5),true);assert.equal(enemySpecial(g,e,100+def.warning,()=>.5),true);assert.equal(e.specialCast,null);assert.ok(e.specialNext>100+def.warning,id);assert.ok(Number.isFinite(e.specialNext));for(let t=100+def.warning;t<100+def.warning+6500;t+=100)specialTick(g,t,.1);assert.ok(Number.isFinite(g.player.stats.health));assert.ok(Number.isFinite(e.hp));assert.ok(Number.isFinite(e.x));clearSpecials(g.scene,e);assert.equal(e.specialCast,null);}
});
test("rock shield spawns falling rocks, blocks attacks, and resolves to mineable rocks",()=>{
 const {e,g}=fixture("rock_shield");enemySpecial(g,e,100,()=>.5);enemySpecial(g,e,1600,()=>.5);assert.equal(e.shield,true);assert.equal(g.scene.mineHazards.length,3);assert.ok(g.scene.mineHazards.every(h=>h.kind==="fall"));assert.ok(specialAttackGuard(g,e,12,1700).blocked);specialTick(g,2800,.1);assert.ok(g.scene.mineHazards.every(h=>h.kind==="shield-rock"&&h.hp===3));clearSpecials(g.scene,e);assert.equal(e.shield,false);assert.equal(g.scene.mineHazards.length,0);
});
test("knights randomize specials and animate separate warning poses",()=>{
 const ids=monsters.bronze_knight.specials;assert.equal(ids.length,3);assert.notEqual(randomSpecial(ids,ids[0],()=>0),ids[0]);const e={specialCast:{kind:"rockShield",start:0,until:1000}};const rock=knightPose(e,1,0,0,900);const slash=knightPose({specialCast:{kind:"cone",start:0,until:1000}},1,0,0,900);assert.ok(rock.leftArm<-1);assert.notEqual(rock.leftArm,slash.leftArm);
});
test("room templates validate connectivity, require boss for a dungeon and preserve exit",()=>{
 const room=defaultRoom(60,60,"room-test");assert.equal(validateRoom(room,monsters),"");room.enemies=[{x:3,y:3,monster:"slime",settings:{maxHealth:50},boss:true}];assert.equal(validateRoom(room,monsters),"");
 const root={id:"outside",tileSize:48,items,monsters,interiors:{},returnPoints:{},portals:[],buildings:[],areaAt:()=>({memberOnly:false})};
 assert.ok(applyRoomTemplate(root,{id:room.id,room}));assert.ok(applyRoomEntrance(root,root,{id:room.id,uid:"test",action:"place",x:10,y:12,dungeon:true},()=>""));
 const scene=root.interiors["dev-room-test"];assert.equal(scene.width,60);assert.equal(scene.enemySpawns[0].settings.maxHealth,50);assert.deepEqual(dungeonSavePosition(root,{mapId:scene.id}),{x:504,y:600,mapId:"outside",facing:"down"});assert.ok(linkRoomEntrance(root,root,{id:room.id,source:"room-entry:test"}));
 const bad=structuredClone(room);bad.tiles[2]="#".repeat(60);assert.notEqual(validateRoom(bad,monsters),"");
});
test("bronze still uses ores and smithing unlocks by item; legacy equipment recipes stay retired",()=>{
 assert.deepEqual(recipes.bronze_bar.ingredients,[{id:"copper_ore",quantity:1},{id:"tin_ore",quantity:1}]);assert.ok(recipes.tin_bar&&recipes.copper_bar);assert.equal(recipes.bronze_dagger.level,1);assert.ok(recipes.bronze_chestplate.level>recipes.bronze_dagger.level);assert.ok(recipes.iron_chestplate.level>recipes.iron_dagger.level);
 const types=["dagger","scimitar","short_sword","long_sword","two_handed_sword","maul"];for(let i=1;i<types.length;i++){const a=items["bronze_"+types[i-1]],b=items["bronze_"+types[i]];assert.ok(a.attackSpeed<=b.attackSpeed);assert.ok(a.strengthBonus<b.strengthBonus);}assert.equal(items.bronze_maul.attackSpeed,items.bronze_two_handed_sword.attackSpeed);assert.match(equipRestriction(items.bronze_maul,{attack:{level:100},strength:{level:1}}),/Strength/);
 assert.equal(recipes.tin_sword,undefined);assert.equal(recipes.copper_chestplate,undefined);assert.ok(items.tin_sword);assert.equal(mergeRecipes(recipes,{tin_sword:{...recipes.bronze_dagger,ingredients:[{id:"tin_bar",quantity:1}]}},items).tin_sword,undefined);
});
test("cooking queue automatically consumes exactly the selected quantity",()=>{
 const q=Object.create(WorkQueue.prototype),fish={raw:"raw_shrimp",cooked:"cooked_shrimp",cookLevel:1,cookXp:5,burn:0},fire={expiresAt:99999};let raw=3,cooked=0,xp=0;const p={x:1,y:2,mapId:"outside",skills:{cooking:{level:1}}};q.game={player:p,scene:{objects:[fire]},world:{items},inventory:{count:()=>raw,exchange(a,b){raw--;cooked+=b.length;return true;}},combat:{hostile:()=>false},paused:()=>false,gainXp:(_,n)=>xp+=n,skillsHUD:{render(){}},notify(){}};q.panel={};q.label={};q.bar={};assert.equal(q.startCooking(fish,fire,2,0),"");q.tick(1999);assert.equal(raw,3);q.tick(2000);q.tick(4000);assert.equal(raw,1);assert.equal(cooked,2);assert.equal(xp,10);assert.equal(q.job,null);
});

test("smithing uses no wood and a new player can forge one dagger from one bronze bar",()=>{
 const bronze=[{id:"bronze_bar",quantity:1}], wood={id:"wood",quantity:1};
 assert.deepEqual(recipes.bronze_dagger.ingredients,bronze);
 assert.ok(Object.values(recipes).filter(r=>r.skill==="smithing").every(r=>!r.ingredients.some(i=>i.id==="wood")&&!r.requires.includes("wood")));
 const old={...recipes.bronze_dagger,ingredients:[...bronze,wood]};
 const oldAxe={...recipes.bronze_hatchet,ingredients:[...recipes.bronze_hatchet.ingredients,wood]};
 const effective=mergeRecipes(recipes,{bronze_dagger:old,bronze_hatchet:oldAxe},items);
 assert.deepEqual(effective.bronze_dagger.ingredients,bronze);
 assert.deepEqual(effective.bronze_hatchet.ingredients,recipes.bronze_hatchet.ingredients);
 assert.ok(Object.values(recipes).some(r=>r.skill==="fletching"&&r.ingredients.some(i=>i.id==="wood")));
 let result;const inventory={count:id=>id==="bronze_bar"?1:0,exchange(cost,output){assert.deepEqual(cost,bronze);result=output;return true;}};
 assert.equal(produce({world:{recipes:effective,items},player:{skills:{smithing:{level:1}}},inventory,gainXp:()=>null},"bronze_dagger","blacksmith").ok,true);
 assert.deepEqual(result,[{id:"bronze_dagger",quantity:1}]);
});
test("item art covers built-in equipment and preserves bespoke and album artwork",()=>{
 const catalog=ensureItemArt(structuredClone(items)),root=new URL("../rpg/",import.meta.url);
 for(const [id,item] of Object.entries(catalog)){
  assert.ok(item.iconAsset,id);
  if(item.iconAsset.startsWith("data:"))assert.match(decodeURIComponent(item.iconAsset),/<svg .*viewBox="0 0 64 64".*<path/);
  else assert.ok(readFileSync(new URL(item.iconAsset,root)).byteLength>0,id);
 }
 assert.match(catalog.bronze_dagger.iconAsset,/bronze_dagger\.svg$/);
 assert.notEqual(catalog.iron_dagger.iconAsset,catalog.iron_maul.iconAsset);
 assert.notEqual(catalog.iron_dagger.iconAsset,catalog.runite_dagger.iconAsset);
 assert.equal(itemArtUrl({albumArt:"https://example.invalid/cover.png"},import.meta.url),"https://example.invalid/cover.png");
});