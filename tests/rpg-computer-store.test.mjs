import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {loadWorld,canOccupy,nearestObject} from "../rpg/script/world.js";
import {moveThroughPortal,sceneFor} from "../rpg/script/house.js";
import {Inventory} from "../rpg/script/inventory.js";
import {normalizeConstruction,nearbyComputer,FURNITURE,registerFurnitureItems,furniturePreview} from "../rpg/script/construction.js";
import {COMPUTER_SHOP,COMPUTER_PARTS,COMPUTER_BUILD,COMPUTER_ITEM,registerComputerParts,buyComputerPart,assembleComputer} from "../rpg/script/computer-store.js";

test("the Byte Shop is a real travel destination with an accessible parts counter and assembly bench",async()=>{
 const oldFetch=globalThis.fetch,oldWarn=console.warn;
 globalThis.fetch=async url=>new Response(await readFile(new URL(url)));console.warn=()=>{};
 try{
  const world=await loadWorld({placements:false}),door=world.portals.find(p=>p.target===COMPUTER_SHOP),room=world.interiors[COMPUTER_SHOP],tile=world.tileSize;
  assert.ok(room);assert.ok(door);assert.ok(world.buildings.find(b=>b.id===COMPUTER_SHOP));assert.equal(world.returnPoints[COMPUTER_SHOP].x,door.x);
  assert.equal(world.tiles[door.y][door.x],"P");
  const player={mapId:"outside",x:(door.x+.5)*tile,y:(door.y+.5)*tile,radius:11,facing:"up"};
  assert.equal(moveThroughPortal(world,player,door).id,COMPUTER_SHOP);
  assert.equal(sceneFor(world,player.mapId),room);
  assert.ok(canOccupy(room,player.x,player.y,11));
  assert.equal(nearestObject(room,{...player,x:6.5*tile,y:4.5*tile}).type,"computer-shop-counter");
  assert.equal(nearestObject(room,{...player,x:2.5*tile,y:4.5*tile}).type,"computer-shop-bench");
  assert.ok(room.furniture.some(f=>f.type==="workbench"&&f.x===2&&f.y===3));
  assert.ok(!room.furniture.some(f=>f.type==="Willowfin Desktop"));
  assert.equal(canOccupy(room,2.5*tile,3.5*tile,11),false);
  assert.equal(moveThroughPortal(world,player,room.portals[0]).id,"outside");
  assert.ok(world.items[COMPUTER_ITEM]);assert.ok(COMPUTER_PARTS.every(p=>world.items[p.id]));
  const art=COMPUTER_PARTS.map(p=>world.items[p.id].iconAsset);
  assert.equal(new Set(art).size,4);
  for(const [i,asset] of art.entries()){
   assert.equal(asset,COMPUTER_PARTS[i].iconAsset);
   assert.match(asset,/^assets\/item-icons\/pc-.*\.svg$/);
   assert.match(await readFile(new URL("../rpg/"+asset,import.meta.url),"utf8"),/<svg\b[^>]*viewBox="0 0 64 64"/);
  }
 }finally{globalThis.fetch=oldFetch;console.warn=oldWarn;}
});
test("buying all four parts and assembling is atomic and leaves one placeable computer",()=>{
 const items={coin:{stackLimit:1000}};
 registerFurnitureItems(items,{});registerComputerParts(items);
 const inventory=Object.assign(Object.create(Inventory.prototype),{items,coins:140,slots:Array(8).fill(null),unlockedSlots:8,render(){}});
 assert.equal(assembleComputer(inventory),false);
 for(const part of COMPUTER_PARTS)assert.equal(buyComputerPart(inventory,part.id),true);
 assert.equal(inventory.coins,0);assert.equal(COMPUTER_BUILD.length,4);
 assert.equal(assembleComputer(inventory),true);assert.equal(assembleComputer(inventory),false);
 assert.equal(inventory.count(COMPUTER_ITEM),1);assert.ok(COMPUTER_PARTS.every(p=>inventory.count(p.id)===0));
 const g={world:{tileSize:48},player:{mapId:"house",x:4.25*48,y:6.5*48,facing:"up"},featureState:{construction:normalizeConstruction({furniture:[{id:"pc1",kind:"willowfin_desktop",scene:"house",x:3,y:5,rotation:0}]})}};
 assert.equal(nearbyComputer(g).id,"pc1");g.player.facing="down";assert.equal(nearbyComputer(g),null);
 assert.equal(FURNITURE.willowfin_desktop.price,0);
 const full=Object.assign(Object.create(Inventory.prototype),{items,coins:140,slots:[{id:COMPUTER_PARTS[0].id,quantity:10}],unlockedSlots:1,render(){}});
 assert.equal(buyComputerPart(full,COMPUTER_PARTS[1].id),false);assert.equal(full.coins,140);
});
