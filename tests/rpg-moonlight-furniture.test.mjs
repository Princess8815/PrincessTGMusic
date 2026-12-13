import test from "node:test";
import assert from "node:assert/strict";
import {Inventory} from "../rpg/script/inventory.js";
import {MOONLIGHT_PRIZES,moonlightItemId,moonlightFurnitureKind} from "../rpg/script/moonlight-claw-catalog.js";
import {claimMoonlightPrizes,recordMoonlightPrize,pendingMoonlightPrizes} from "../rpg/script/moonlight-claw.js";
import {plushSideMeshData} from "../rpg/script/moonlight-claw-3d.js";
import {FURNITURE,HAMMER_ITEM,furnitureKind,registerFurnitureItems,dailyFurniture,initConstruction,furniturePreview,placeFurnitureHotbar,useConstructionHammer,normalizeConstruction} from "../rpg/script/construction.js";
import {tradeable} from "../rpg/script/exchange-eligibility.js";

function fixture(n=5){
 const items={};registerFurnitureItems(items,{});
 const inv=Object.assign(Object.create(Inventory.prototype),{items,slots:Array(n).fill(null),coins:0,unlockedSlots:n,selected:0,render(){}});
 const house={id:"house",tiles:Array.from({length:10},()=>".........."),objects:[],portals:[]};
 const world={id:"outside",tileSize:48,items,house,interiors:{house},tiles:Array.from({length:10},()=>"GGGGGGGGGG"),objects:[],portals:[],areaAt:()=>({x:49,y:51})};
 const game={inventory:inv,world,featureState:{},player:{x:120,y:120,mapId:"house",facing:"down"},notify(){}};
 initConstruction(game);return game;
}
test("all 60 prizes resolve to non-tradable furniture with original art and real side thickness",()=>{
 const g=fixture(),all=MOONLIGHT_PRIZES.map(p=>moonlightItemId(p.id));
 assert.equal(new Set(all).size,60);
 for(const [i,p] of MOONLIGHT_PRIZES.entries()){
  const id=all[i],def=g.world.items[id],kind=moonlightFurnitureKind(p.id),mesh=plushSideMeshData(i);
  assert.equal(def.moonlightPlush,p);assert.equal(furnitureKind(id),kind);assert.equal(FURNITURE[kind].moonlightPlush,p);
  assert.equal(tradeable(id,def),false);assert.ok(!dailyFurniture().includes(kind));
  assert.ok(mesh.coords.length>=54&&mesh.coords.every(Number.isFinite));
  assert.ok(mesh.coords.filter((_,i)=>i%3===2).includes(.0625)&&mesh.coords.filter((_,i)=>i%3===2).includes(-.0625));
 }
});
test("past catches are delivered once and a full bag keeps unclaimed wins in the album",()=>{
 const g=fixture(2),prize=MOONLIGHT_PRIZES[7],id=moonlightItemId(prize.id);
 g.featureState.moonlightClaw={prizes:{[prize.id]:1}};
 assert.equal(claimMoonlightPrizes(g),1);
 assert.equal(g.inventory.count(id),1);
 assert.equal(recordMoonlightPrize(g,prize),true);
 assert.equal(g.inventory.count(id),2);
 assert.equal(recordMoonlightPrize(g,prize),true);
 assert.equal(pendingMoonlightPrizes(g),1);
 assert.equal(claimMoonlightPrizes(g),0);
 assert.equal(g.inventory.exchange([{id,quantity:2}],[]),true);
 g.featureState=JSON.parse(JSON.stringify(g.featureState));
 assert.equal(claimMoonlightPrizes(g),1);
 assert.equal(claimMoonlightPrizes(g),0);
 assert.equal(g.inventory.count(id),1);
 assert.equal(g.featureState.moonlightClaw.prizes[prize.id],3);
});
test("plush can be rotated, picked up and moved between house and owned farm",()=>{
 const g=fixture(),p=MOONLIGHT_PRIZES[3],id=moonlightItemId(p.id),kind=moonlightFurnitureKind(p.id);
 recordMoonlightPrize(g,p);assert.ok(g.inventory.add(HAMMER_ITEM,1));
 g.furnitureRotation=3;assert.equal(furniturePreview(g).valid,true);
 assert.ok(placeFurnitureHotbar(g));
 assert.equal(g.inventory.count(id),0);assert.equal(claimMoonlightPrizes(g),0);
 assert.deepEqual(normalizeConstruction(g.featureState.construction).furniture.map(({kind,scene,rotation})=>[kind,scene,rotation]),[[kind,"house",3]]);
 g.inventory.selected=1;assert.ok(useConstructionHammer(g));
 assert.equal(g.inventory.count(id),1);
 assert.equal(g.world.house.estateObjects.length,0);
 g.inventory.selected=0;g.player.mapId="outside";
 assert.ok(placeFurnitureHotbar(g));
 assert.equal(g.world.estateObjects[0].furniture.kind,kind);
 assert.equal(g.inventory.count(id),0);assert.equal(claimMoonlightPrizes(g),0);
});
