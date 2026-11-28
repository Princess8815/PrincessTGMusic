import {initializeRocks} from "./rock-system.js";
import {loadRockTypes} from "./rock-config.js";
import { createHouse } from "./house.js";
import { loadSkillSettings } from "./skill-config.js";
import { loadTreeTypes } from "./tree-config.js";
import { initializeTrees } from "./tree-system.js";
// World coordinates are pixels; JSON positions are tile indices.
export const TERRAIN = {
  "#": { name:"Interior wall",solid:true,speed:0 },
  ".": { name:"Wooden floor",solid:false,speed:1 },
  b: { name:"Bed",solid:true,speed:0 },
  J: { name:"Furniture",solid:true,speed:0 },
  D: { name:"Doorway",solid:false,speed:1 },
  G: { name:"Grass", solid:false, speed:1 },
  P: { name:"Path", solid:false, speed:1.08 },
  W: { name:"Deep water", solid:true, speed:0 },
  B: { name:"Wooden bridge", solid:false, speed:1 },
  T: { name:"Regular tree", solid:true, speed:0, treeType:"regular" },
  O: { name:"Oak tree", solid:true, speed:0, treeType:"oak" },
  H: { name:"Cottage", solid:true, speed:0 },
  R: { name:"Rock", solid:true, speed:0 },
  F: { name:"Farmhouse", solid:true, speed:0 },
  L: { name:"Tall grass", solid:false, speed:0.85 },
  S: { name:"Fallen sticks", solid:true, speed:0 }
};
async function readJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Cannot load " + url);
  return response.json();
}
export async function loadWorld() {
  const [map,farm,items,types,skillSettings,house,south,shop,blacksmith,forge,bank,services,rockTypes] = await Promise.all([
    readJson(new URL("../json/maps/willowfin.json",import.meta.url)),
    readJson(new URL("../json/maps/farm.json",import.meta.url)),
    readJson(new URL("../json/items.json",import.meta.url)),
    loadTreeTypes(),
    loadSkillSettings(),
    readJson(new URL("../json/maps/house.json",import.meta.url)),
    readJson(new URL("../json/maps/south-willowfin.json",import.meta.url)),
    readJson(new URL("../json/maps/shop.json",import.meta.url)),
    readJson(new URL("../json/maps/blacksmith.json",import.meta.url)),
    readJson(new URL("../json/maps/forge.json",import.meta.url)),
    readJson(new URL("../json/maps/bank.json",import.meta.url)),
    readJson(new URL("../json/services.json",import.meta.url)),
    loadRockTypes()
  ]);
  for (const region of [map,farm,south]) {
    if (!region.tiles.every(row=>row.length===region.width) || region.tiles.length!==region.height) throw new Error("Invalid map dimensions");
  }
  if (map.width!==farm.width || map.tileSize!==farm.tileSize||south.width!==map.width||south.tileSize!==map.tileSize) throw new Error("Incompatible region dimensions");
  // The farm is directly north. Shift the original village's tile coordinates by its height.
  const southY=farm.height+map.height;
  const southPortals=south.portals.map(p=>({...p,y:p.y+southY}));
  const world=initializeTrees({
    ...map, id:"outside", items, skillSettings, portals:[...(farm.portals??[]),...southPortals],houseReturn:farm.houseReturn,services,height:southY+south.height,
    tiles:[...farm.tiles,...map.tiles,...south.tiles],
    spawn:{...map.spawn,y:map.spawn.y+farm.height},
    regions:[{name:farm.name,startY:0,endY:farm.height},{name:map.name,startY:farm.height,endY:southY},{name:south.name,startY:southY,endY:southY+south.height}],
    buildings:[...farm.buildings,...south.buildings.map(b=>({...b,y:b.y+southY}))],
    objects:[...farm.objects,...map.objects.map(object=>({...object,y:object.y+farm.height})),...south.objects.map(object=>({...object,y:object.y+southY}))].map(object=>({...object,collected:false}))
  },types);
  initializeRocks(world,rockTypes);
  world.interiors=Object.fromEntries([house,shop,blacksmith,forge,bank].map(def=>[def.id,createHouse(def,world)]));
  world.house=world.interiors.house;
  world.returnPoints={house:farm.houseReturn,...Object.fromEntries(southPortals.map(p=>[p.target,{x:p.x,y:p.y}]))};
  return world;
}
export function tileAt(world,x,y) {
  return world.tiles[Math.floor(y/world.tileSize)]?.[Math.floor(x/world.tileSize)] ?? "W";
}
export function terrainAt(world,x,y) { const tile=tileAt(world,x,y);const rock=world.rockByTile?.[tile];if(rock)return {name:rock.name,solid:true,speed:0,rockType:rock.id};const tree=world.treeByTile?.[tile];return tree?{name:tree.name,solid:true,speed:0,treeType:tree.id}:TERRAIN[tile]??TERRAIN.W; }
export function centerOf(world,object) {
  return {x:(object.x+.5)*world.tileSize,y:(object.y+.5)*world.tileSize};
}
export function canOccupy(world,x,y,radius) {
  // Check all four corners of the small player collision box, not the decorative gills.
  for (const dx of [-radius,radius]) for (const dy of [-radius,radius]) {
    if (terrainAt(world,x+dx,y+dy).solid) return false;
  }
  for (const object of world.objects) {
    if (object.collected || !["sign","npc","chest"].includes(object.type)) continue;
    const p=centerOf(world,object);
    if (Math.abs(p.x-x)<radius+10 && Math.abs(p.y-y)<radius+10) return false;
  }
  return true;
}
export function nearestObject(world,player,range=64) {
  let nearest=null, distance=range;
  for (const object of world.objects) {
    if (object.collected) continue;
    const p=centerOf(world,object);
    const d=Math.hypot(p.x-player.x,p.y-player.y);
    if (d<distance) { nearest=object; distance=d; }
  }
  return nearest;
}

export function regionAt(world,y) {
  const tileY=Math.floor(y/world.tileSize);
  return world.regions.find(region=>tileY>=region.startY&&tileY<region.endY)?.name??world.name;
}
