import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {RADIO_FURNITURE,FURNITURE,nearbyRadio,normalizeConstruction,registerFurnitureItems,dailyFurniture} from "../rpg/script/construction.js";
import {furnitureModel} from "../rpg/script/furniture-3d.js";
test("three radios are part of the normal rotating catalogue",()=>{
 const items={};registerFurnitureItems(items,{});
 const catalogRadios=RADIO_FURNITURE.filter(kind=>FURNITURE[kind].price>0);
 assert.deepEqual(catalogRadios,["tabletop_radio","boombox_radio","console_radio"]);
 for(const kind of catalogRadios){
  const def=FURNITURE[kind],item=items["furniture_"+kind];
  assert.ok(def.price>0&&def.radio);assert.equal(item.furnitureKind,kind);
  assert.match(readFileSync(new URL("../rpg/"+item.iconAsset,import.meta.url),"utf8"),/^<svg/);
  const dates=Array.from({length:90},(_,i)=>dailyFurniture(Date.UTC(2026,11,1+i)));
  assert.ok(dates.some(ids=>ids.includes(kind)));assert.ok(dates.some(ids=>!ids.includes(kind)));
  const parts=[];assert.equal(furnitureModel((...args)=>parts.push(args),def.name,0,0,0),def.name.toLowerCase());assert.ok(parts.length>=9);
 }
});
test("saved radios are targetable on either tile of the console only in their scene",()=>{
 const c=normalizeConstruction({furniture:[{id:"r1",kind:"console_radio",scene:"house",x:3,y:5,rotation:0}]});
 const player={x:4.5*48,y:6.5*48,mapId:"house",facing:"up"};
 const game={player,featureState:{construction:c},world:{tileSize:48}};
 assert.equal(nearbyRadio(game)?.id,"r1");player.facing="down";assert.equal(nearbyRadio(game),null);
 player.facing="up";player.mapId="outside";assert.equal(nearbyRadio(game),null);
});
