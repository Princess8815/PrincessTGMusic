import test from "node:test";
import assert from "node:assert/strict";
import {CROPS} from "../rpg/script/farming.js";
import {registerCropItems,EXTRA_CROPS} from "../rpg/script/crop-catalog.js";
import {PLANS,normalizeConstruction} from "../rpg/script/construction.js";
import {ANIMALS,capacity,normalizeLivestock,horseDamage} from "../rpg/script/livestock.js";
test("250 unique crops and all additional crops have seeds and sell prices",()=>{assert.equal(Object.keys(CROPS).length,250);const items={};registerCropItems(items);for(const d of Object.values(EXTRA_CROPS)){assert.ok(items[d.id].sellPrice>0);assert.ok(items[d.id+"_seed"]);assert.ok(d.level>=1&&d.level<=99);}assert.equal(PLANS.seedmaker.level,5);});
test("building upgrade capacity and horse permanent death",()=>{const b={id:"stable",kind:"stable",x:1,y:1,tier:2,used:{...PLANS.stable.materials}};const construction=normalizeConstruction({buildings:[b]});assert.equal(capacity(construction.buildings[0]),4);const livestock=normalizeLivestock({mounted:"horse",animals:[{id:"horse",kind:"horse",home:b.id,hp:ANIMALS.horse.hp}]},construction.buildings);const g={featureState:{construction,livestock},player:{mapId:"outside",mount:{id:"horse"}},notify:()=>{}};assert.equal(horseDamage(g,15),15);assert.equal(livestock.animals[0].hp,35);assert.equal(horseDamage(g,40),35);assert.equal(livestock.animals.length,0);assert.equal(livestock.mounted,null);assert.equal(g.player.mount,null);});
