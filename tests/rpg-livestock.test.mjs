import test from "node:test";
import assert from "node:assert/strict";
import {CROPS} from "../rpg/script/farming.js";
import {registerCropItems,EXTRA_CROPS} from "../rpg/script/crop-catalog.js";
import {PLANS,normalizeConstruction} from "../rpg/script/construction.js";
import {ANIMALS,capacity,normalizeLivestock,horseDamage,inheritHorseStats,mature,advanceSeedMakers,SEED_MINUTES,advanceLivestock} from "../rpg/script/livestock.js";
test("250 unique crops and all additional crops have seeds and sell prices",()=>{assert.equal(Object.keys(CROPS).length,250);const items={};registerCropItems(items);for(const d of Object.values(EXTRA_CROPS)){assert.ok(items[d.id].sellPrice>0);assert.ok(items[d.id+"_seed"]);assert.ok(d.level>=1&&d.level<=99);}assert.equal(PLANS.seedmaker.level,5);});
test("building upgrade capacity and horse permanent death",()=>{const b={id:"stable",kind:"stable",x:1,y:1,tier:2,used:{...PLANS.stable.materials}};const construction=normalizeConstruction({buildings:[b]});assert.equal(capacity(construction.buildings[0]),4);const livestock=normalizeLivestock({mounted:"horse",animals:[{id:"horse",kind:"horse",home:b.id,hp:ANIMALS.horse.hp}]},construction.buildings);const g={featureState:{construction,livestock},player:{mapId:"outside",mount:{id:"horse"}},notify:()=>{}};assert.equal(horseDamage(g,15),15);assert.equal(livestock.animals[0].hp,35);assert.equal(horseDamage(g,40),35);assert.equal(livestock.animals.length,0);assert.equal(livestock.mounted,null);assert.equal(g.player.mount,null);});

test("horse genetics use parental average with independent five percent variation",()=>{
 const a={speed:160,attack:10,health:40,defense:20},b={speed:180,attack:20,health:60,defense:30};
 assert.deepEqual(inheritHorseStats(a,b,()=>.5),{speed:170,attack:15,health:50,defense:25});
 assert.deepEqual(inheritHorseStats(a,b,()=>0),{speed:161.5,attack:14.25,health:47.5,defense:23.75});
 assert.equal(mature({kind:"horse",age:9}),false);assert.equal(mature({kind:"horse",age:10}),true);
});
test("seed maker processes elapsed game hours without requiring inventory space",()=>{
 const b={id:"maker",kind:"seedmaker",used:{...PLANS.seedmaker.materials}};
 const m={queue:["turnip","turnip","carrot"],output:{},next:360+SEED_MINUTES};
 const g={clock:{minutes:360+SEED_MINUTES*2},featureState:{construction:{buildings:[b]},seedMakers:{maker:m}}};
 advanceSeedMakers(g,()=>.5);assert.deepEqual(m.queue,["carrot"]);assert.equal(m.output.turnip_seed,4+2);assert.equal(m.next,360+SEED_MINUTES*3);
});
test("only fed babies advance growth and full pens cannot reproduce",()=>{
 const b={id:"stable",kind:"stable",x:1,y:1,used:{...PLANS.stable.materials}};
 const a={id:"a",kind:"horse",home:"stable",hp:50,age:9,fedDay:0,breedDay:-5},other={...a,id:"b",fedDay:-1};
 const g={clock:{minutes:1800},featureState:{construction:{buildings:[b]},livestock:normalizeLivestock({animals:[a,other],lastDay:0},[b])},player:{mapId:"outside"}};
 advanceLivestock(g,()=>0);assert.equal(g.featureState.livestock.animals[0].age,10);assert.equal(g.featureState.livestock.animals[1].age,9);assert.equal(g.featureState.livestock.animals.length,2);
});
