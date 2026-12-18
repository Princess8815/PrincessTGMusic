import test from "node:test";
import assert from "node:assert/strict";
import {FURNITURE,RADIO_FURNITURE,nearbyRadio,dailyFurniture,registerFurnitureItems} from "../rpg/script/construction.js";
import {audibleRadio,RADIO_KINDS} from "../rpg/script/radio-acoustics.js";
import {assetCatalogue} from "../rpg/script/world-assets.js";
import {hasFurniturePrefab} from "../rpg/script/asset-prefab-3d.js";
import {readFileSync} from "node:fs";
const shop=JSON.parse(readFileSync(new URL("../rpg/json/shop.json",import.meta.url),"utf8"));
test("the Pocket Radio uses the radio controls and General Store, not Axkea",()=>{
 const id="pocket_radio",r={id:"r1",kind:id,scene:"house",x:3,y:5,rotation:0};
 assert.ok(RADIO_FURNITURE.includes(id)&&RADIO_KINDS.has(id)&&hasFurniturePrefab(id));
 assert.equal(shop.furniture_pocket_radio.price,100);
 const player={x:3.5*48,y:6.5*48,mapId:"house",facing:"up"};
 assert.equal(nearbyRadio({world:{tileSize:48},player,featureState:{construction:{furniture:[r]}}}),r);
 assert.equal(audibleRadio([{x:3,y:5,furniture:r}],player,48,()=>true).id,"r1");
 for(let day=0;day<90;day++)assert.ok(!dailyFurniture(day*86400000).includes(id));
});
test("the Willowfin statue can rotate into Axkea and appears in Dev Mode",()=>{
 const id="willowfin_axolotl_statue",items={};
 assert.ok(hasFurniturePrefab(id)&&FURNITURE[id].price>0);
 registerFurnitureItems(items,{});
 assert.equal(items["furniture_"+id].furnitureKind,id);
 assert.equal(shop["furniture_"+id],undefined);
 assert.ok(Array.from({length:90},(_,day)=>dailyFurniture(day*86400000)).some(ids=>ids.includes(id)));
 const w={id:"outside",monsters:{},rockTypes:{},treeTypes:{},interiors:{}};
 assert.ok(assetCatalogue(w).find(group=>group.name==="Objects").items.some(asset=>asset.id===id));
});
