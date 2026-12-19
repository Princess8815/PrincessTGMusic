import {coachBlocked} from "./passenger-coach-layout.js?v=clear-aisle-1-boarding-solid-1-coach-display-1-all-coach-doors-1";
import {centralBlocked,boardwalkFootbridgeBlocked} from "./terminal-public-layout.js?v=station-sweep-1-full-size-1-level-boarding-1-station-approach-1-east-loop-1-forecourt-1-vestibule-scale-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1";
import {installPracticeYard,practiceBlocked} from "./willowfin-practice-yard.js";
import {installMissingRuneWorld} from "./missing-rune-world.js";
import {installSecretSkilling} from "./secret-skilling.js";
import {airGapAt} from "./air-sanctuary.js";
import {isMapSign,stripWorldSignboards} from "./map-signs.js";
import {registerArcaneItems} from "./arcane-crafting.js";
import {addThemePark,boardwalkRailAccess} from "./theme-park-world.js?v=rail-pass-1-boardwalk-access-1-boardwalk-gardens-1-law-garden-1-whole-park-1-normal-grade-1-axolotl-slidewheel-1";
import {installStarterAirAltar,installThemeParkLawAltar} from "./arcane-altars.js";
import {addMountainBatCave} from "./mountain-bat-cave.js";
import {ensureItemArt} from "./item-art.js?v=catalog-pc-art-3";
import {registerBowlingFood,HALL,laneX} from "./bowling-hall.js";
import {registerArcadePrizes} from "./village-arcade.js";
import {registerRangeItems} from "./archery-range.js";
import {registerArcheryItems} from "./archery.js";
import {registerSeedBagItems} from "./seed-bags.js";
import {registerTextileItems} from "./textile-workshops.js";
import {registerFishingGear,registerFoodItems} from "./food-catalog.js";
import {registerDeepConsumables} from "./deep-mine-content.js";
import {pitCollision} from "./custom-mines.js";
import {shaftBlocked} from "./mine-shaft.js";
import {objectBlocked,objectFootprint} from "./world-object-collision.js?v=rat-cellar-clues-1-midway-in-world-1-boardwalk-gardens-1-law-garden-1-whole-park-1-normal-grade-1-ride-queues-1";
import {barrierBlocked} from "./landscape-assets.js";
import {clearGroveShopSite,groveShopBlocked} from "./grove-shop-site.js";
import {onFishingDock} from "./fishing-dock.js";
import {installWillowfinHeadwaters} from "./willowfin-headwaters.js";
import {preserveCrossingWater} from "./willowfin-crossing.js";
import {naturalRadius,overlapsNatural,naturalExit} from "./natural-collision.js";
import {interactionScore,cabinetInteractionScore} from "./interaction-reach.js";
import {addCombatGrounds} from "./combat-grounds.js";
import {registerCropItems,EXTRA_CROPS} from "./crop-catalog.js";
import {addNorthernCity} from "./northern-city.js";
import {addRegionalCities} from "./regional-cities.js";
import {addFurnitureStore,constructionBlocked,registerFurnitureItems} from "./construction.js";
import {addComputerStore,COMPUTER_SHOP,registerComputerParts} from "./computer-store.js";
import {addSawmill} from "./sawmill.js";
import {relocateFarm,FARM_X,FARM_Z} from "./farm-land.js";
import {addCloverFarm,cloverInterior,cloverAnimalInteriors,CROP_TILES} from "./clover-farm.js";
import {installDeepMine} from "./deep-mine.js";
import {registerRuneQuestItems} from "./rune-quest-items.js";
import {placeEssenceSorcerer} from "./essence-quest.js";
import {installEssenceTrials} from "./essence-trials.js";
import {addMiningDungeon} from "./mining-dungeon.js";
import {scatterHomeTrees} from "./woodland.js";
import {addMayorWorld} from "./mayor-quest.js?v=rat-cellar-clues-1";
import {areaAtGlobal,elevationAtGlobal,sampleTile,toAtlasAxis,fromAtlasAxis,HOME_X,HOME_Y} from "./expedition.js?v=boardwalk-access-1-boardwalk-guards-1";
import {areaInfo,access,CHUNK} from "./world-atlas.js";
import {applySeedInfo} from "./seed-info.js";
import {createDungeon,DUNGEON_ID} from "./fisher-quest.js";
import {expansionAreas,expandTiles} from "./expansion-areas.js";
import {loadGeography} from "./geography.js";
import {loadLife} from "./life-skills.js";
import {loadLootTables} from "./loot-tables.js";
import {loadMonsters,optionalRpgCollection} from "./monster-config.js";
import {applyPlacements} from "./area-placements.js";
import {loadItemStats} from "./item-stats.js";
import {loadStackSettings} from "./item-stacking.js";
import {loadItemRequirements} from "./item-requirements.js";
import {loadRecipes} from "./recipes.js";
import {initializeRocks} from "./rock-system.js";
import {loadRockTypes} from "./rock-config.js";
import { createHouse } from "./house.js";
import { loadSkillSettings } from "./skill-config.js";
import { loadTreeTypes } from "./tree-config.js";
import { initializeTrees } from "./tree-system.js";
// World coordinates are pixels; JSON positions are tile indices.
export const TERRAIN = {
 ...Object.fromEntries(Object.entries(CROP_TILES).map(([tile,name])=>[tile,{name:"Private "+name+" crop",solid:false,speed:1} ])),
 ":":{name:"Mine floor",solid:false,speed:1},"=":{name:"Minecart track",solid:false,speed:1},
 "^":{name:"Cliff",solid:true,speed:0},"|":{name:"Stone wall",solid:true,speed:0},"!":{name:"Locked gate",solid:true,speed:0},"?":{name:"Membership gate",solid:false,speed:1},"@":{name:"Sand",solid:false,speed:.9},"~":{name:"Snow",solid:false,speed:.85},"%":{name:"Marsh",solid:false,speed:.75},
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
export async function loadWorld({placements=true}={}) {
  const [map,farm,items,types,skillSettings,house,south,shop,blacksmith,forge,bank,services,rockTypes,mines,shopStock,east] = await Promise.all([
    readJson(new URL("../json/maps/willowfin.json",import.meta.url)),
    readJson(new URL("../json/maps/farm.json",import.meta.url)),
    readJson(new URL("../json/items.json?v=dagger-art",import.meta.url)),
    loadTreeTypes(),
    loadSkillSettings(),
    readJson(new URL("../json/maps/house.json",import.meta.url)),
    readJson(new URL("../json/maps/south-willowfin.json",import.meta.url)),
    readJson(new URL("../json/maps/shop.json",import.meta.url)),
    readJson(new URL("../json/maps/blacksmith.json",import.meta.url)),
    readJson(new URL("../json/maps/forge.json",import.meta.url)),
    readJson(new URL("../json/maps/bank.json",import.meta.url)),
    readJson(new URL("../json/services.json",import.meta.url)),
    loadRockTypes(),
    readJson(new URL("../json/maps/mines.json",import.meta.url)),
    readJson(new URL("../json/shop.json",import.meta.url)),
    readJson(new URL("../json/maps/slime-meadow.json",import.meta.url))
  ]);
  for (const region of [map,farm,south,mines,east]) {
    if (!region.tiles.every(row=>row.length===region.width) || region.tiles.length!==region.height) throw new Error("Invalid map dimensions");
  }
  if (map.width!==farm.width || map.tileSize!==farm.tileSize||south.width!==map.width||south.tileSize!==map.tileSize) throw new Error("Incompatible region dimensions");
  // The farm is directly north. Shift the original village's tile coordinates by its height.
  const southY=farm.height+map.height,west=mines.width;
  const shift=(o,dy=0)=>({...o,x:o.x+west,y:o.y+dy,...(o.wander?{wander:o.wander.map(p=>({...p,x:p.x+west,y:p.y+dy}))}:{})});
  const southPortals=south.portals.map(p=>shift(p,southY));
  const houseReturn=shift(farm.houseReturn);
  const mainTiles=[...farm.tiles,...map.tiles,...south.tiles];
  const eastX=west+map.width;
  if(east.height!==map.height||east.tileSize!==map.tileSize)throw Error("Invalid east map");
  let tiles=mainTiles.map((row,y)=>{const middle=y>=farm.height&&y<southY;return (middle?mines.tiles[y-farm.height]:"W".repeat(west))+row+(middle?east.tiles[y-farm.height]:"W".repeat(east.width));});
  // A refill pond in the farm, away from the farmhouse and paths.
  for(let y=2;y<=4;y++)for(let x=west+29;x<=west+32;x++){const row=tiles[y];tiles[y]=row.slice(0,x)+"W"+row.slice(x+1);}
  const additions=expansionAreas(west,eastX,farm.height,southY,south.height,east.width);tiles=expandTiles(tiles,additions,west,eastX,farm.height,southY);
  // Remove old perimeter walls wherever they are not actual membership boundaries.
  const borders=tiles.map(row=>row.split(""));
  for(let y=0;y<borders.length;y++)for(let x=0;x<borders[y].length;x++){
   const edge=x===0||y===0||x===borders[y].length-1||y===borders.length-1;
   const seam=[west-1,west,eastX-1,eastX].includes(x)||[farm.height-1,farm.height,southY-1,southY].includes(y);
   if(x>=eastX&&y<farm.height&&["T","O","|","?","!"].includes(borders[y][x])&&(seam||edge))borders[y][x]="G";
   if((edge||seam)&&["T","O","^","|","#"].includes(borders[y][x]))borders[y][x]="G";
   if(edge&&borders[y][x]!=="P"&&borders[y][x]!=="B"){
    const a=areaAtGlobal(x+.5,y+.5);
    if(a?.terrain!=="w")borders[y][x]=sampleTile(toAtlasAxis(x+.5,HOME_X),toAtlasAxis(y+.5,HOME_Y),{paidMembership:true});
   }
  }
  // Blend the old rectangular lake/sea masks into the continuous atlas at their edges.
  // Keep paths, buildings and all authored non-water resources intact.
  const original=borders.map(row=>row.slice());
  for(let y=0;y<borders.length;y++)for(let x=0;x<borders[y].length;x++){
    if(original[y][x]!=="W"||preserveCrossingWater(x,y,original[y][x]))continue;
    let distance=99;
    for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){
      const v=original[y+dy]?.[x+dx];if(v&&v!=="W"&&v!=="B")distance=Math.min(distance,Math.hypot(dx,dy));
    }
    const wave=1.5+.85*Math.sin(x*.47+y*.24)+.65*Math.cos(y*.61-x*.19);
    if(distance<=wave)borders[y][x]=distance<1.2?"G":"@";
  }
  tiles=borders.map(row=>row.join(""));
  const world=initializeTrees({
    ...map,id:"outside",width:eastX+east.width,legacyOffsetX:west,items,skillSettings,services,height:southY+south.height,
    tiles,spawn:shift(map.spawn,farm.height),
    portals:[...(farm.portals??[]).map(p=>shift(p)),...southPortals],houseReturn,
    regions:[{id:"farm",name:farm.name,startX:west,endX:west+map.width,startY:0,endY:farm.height},{id:"village",name:map.name,startX:west,endX:west+map.width,startY:farm.height,endY:southY},{id:"south",name:south.name,startX:west,endX:west+map.width,startY:southY,endY:southY+south.height},{id:"mines",name:mines.name,startX:0,endX:west,startY:farm.height,endY:southY},{id:east.id,name:east.name,startX:eastX,endX:eastX+east.width,startY:farm.height,endY:southY},...additions],
    enemySpawns:[...east.spawns.map(s=>({...s,x:s.x+eastX,y:s.y+farm.height})),...(map.dummies??[]).map(s=>shift(s,farm.height))],
    buildings:[...farm.buildings.map(o=>shift(o)),...south.buildings.map(o=>shift(o,southY))],
    objects:[...farm.objects.map(o=>shift(o)),...map.objects.map(o=>shift(o,farm.height)),...south.objects.map(o=>shift(o,southY)),...mines.objects.map(o=>({...o,y:o.y+farm.height,wander:o.wander.map(p=>({...p,y:p.y+farm.height}))})),...east.objects.map(o=>({...o,x:o.x+eastX,y:o.y+farm.height}))].map(o=>({...o,collected:false}))
  },types);
  world.objects.push({id:"gilded-grove-merchant",type:"collectible-shop",x:eastX+12,y:12,name:"Gilded Grove Collectibles",paidRequired:true});
  world.farmPlots={};world.objects.push({id:"bramble-jobs",type:"npc",name:"Bramble",role:"Village job broker",x:west+12,y:farm.height+13,skin:"#d8b98c",gills:"#b97554",facing:"down",collected:false});
  registerDeepConsumables(items);registerCropItems(items);registerFoodItems(items);registerFishingGear(items,shopStock);registerFurnitureItems(items,shopStock);registerComputerParts(items);registerTextileItems(items,shopStock);registerSeedBagItems(items,shopStock);registerArcheryItems(items,shopStock);shopStock.wild_seed={stock:5,price:25};shopStock.salt={stock:100,price:4};for(const d of Object.values(EXTRA_CROPS))if(d.store)shopStock[d.id+"_seed"]={stock:30,price:d.seedPrice};
  registerArcadePrizes(items);registerBowlingFood(items);registerArcaneItems(items,shopStock);registerRuneQuestItems(items);
  const [recipes,balancedItems,requiredItems]=await Promise.all([loadRecipes(items),loadItemStats(items),loadItemRequirements({...items})]);world.recipes=recipes;world.items=await loadStackSettings(balancedItems);for(const [id,item] of Object.entries(requiredItems))if(item.requirements&&world.items[id])world.items[id].requirements=item.requirements;registerRangeItems(world.items);ensureItemArt(world.items);world.shopStock=shopStock;
  initializeRocks(world,rockTypes);

  world.interiors=Object.fromEntries([house,shop,blacksmith,forge,bank].map(def=>[def.id,createHouse(def,world)]));
  world.house=world.interiors.house;
  world.interiors[DUNGEON_ID]=createDungeon(world);
  world.portals.push({x:eastX+12,y:farm.height+14,target:DUNGEON_ID,label:"Enter Slime Burrow"});
  world.objects.push({id:"slime-burrow-dirt",type:"dirt",x:eastX+12,y:farm.height+14});
  const [monsters,placementDocs,lootTables]=await Promise.all([loadMonsters(),placements?optionalRpgCollection("rpgAreaPlacements"):Promise.resolve({}),loadLootTables(world.items)]);world.monsters=monsters;world.lootTables=lootTables;[world.life,world.geography]=await Promise.all([loadLife(world.items),loadGeography(world)]);
  for(const crop of Object.values(world.life.crop)){if(world.shopStock[crop.id+"_seed"])world.shopStock[crop.id+"_seed"].price=crop.seedPrice;world.items[crop.id].sellPrice=crop.sell;}
  applySeedInfo(world.items,world.life.crop);
  addCloverFarm(world);world.interiors["clover-farmhouse"]=cloverInterior(world);Object.assign(world.interiors,cloverAnimalInteriors(world));
  addSawmill(world,createHouse);
  addFurnitureStore(world,createHouse);
  addComputerStore(world,createHouse);
  world.interiors[DUNGEON_ID].originalObjects=structuredClone(world.interiors[DUNGEON_ID].objects);
  // Move NPCs and merchants off roads onto nearby free grass, without moving service entrances.
  const occupied=new Set(world.objects.map(o=>o.x+","+o.y));
  for(const o of world.objects){if(!["npc","collectible-shop"].includes(o.type)||world.tiles[Math.floor(o.y)]?.[Math.floor(o.x)]!=="P")continue;const region=world.regions.find(a=>o.x>=a.startX&&o.x<a.endX&&o.y>=a.startY&&o.y<a.endY);if(!region)continue;let moved=false;for(let d=1;d<=5&&!moved;d++)for(const [dx,dy] of [[d,0],[-d,0],[0,d],[0,-d]]){const x=o.x+dx,y=o.y+dy;if(x<region.startX||x>=region.endX||y<region.startY||y>=region.endY||world.tiles[y]?.[x]!=="G"||occupied.has(x+","+y))continue;occupied.delete(o.x+","+o.y);o.x=x;o.y=y;delete o.wander;occupied.add(x+","+y);moved=true;break;}}
  scatterHomeTrees(world);
  if(placements)applyPlacements(world,placementDocs);
  world.interiors[DUNGEON_ID].originalObjects=structuredClone(world.interiors[DUNGEON_ID].objects);
  // Terrain symbols must never overlap the resource catalog.
  for(const symbol of [":","="])if(world.treeByTile[symbol]||world.rockByTile[symbol])throw Error("Mine terrain symbol collision: "+symbol);
  for(let y=0;y<world.height;y++){const row=world.tiles[y].split("");for(let x=0;x<world.width;x++){if(world.rockByTile[row[x]])row[x]="G";else if(row[x]===":"||row[x]==="=")row[x]="G";}world.tiles[y]=row.join("");}
  // Move the existing boss entrance underground rather than duplicate it on the surface.
  initializeTrees(world,types);initializeRocks(world,rockTypes);
  world.resourceOriginal={trees:new Map([...world.trees].map(([k,t])=>[k,{...t}])),rocks:new Map([...world.rocks].map(([k,t])=>[k,{...t}])),tiles:[...world.tiles]};
  world.objects.push({id:"home-reward-chest",type:"reward-chest",x:west+17,y:7,collected:false});
  world.returnPoints={...(world.computerShopReturn?{[COMPUTER_SHOP]:world.computerShopReturn}:{}),ikea:world.ikeaReturn,sawmill:world.sawmillReturn,...world.cloverAnimalReturns,"clover-farmhouse":world.cloverReturn,[DUNGEON_ID]:{x:eastX+12,y:farm.height+15},house:houseReturn,...Object.fromEntries(southPortals.map(p=>[p.target,{x:p.x,y:p.y}]))};
  world.objects.push({id:'lodestone-willowfin',type:'lodestone',name:'Willowfin',lodestone:'willowfin',x:35,y:35});
  addMayorWorld(world,west,farm.height);
  addMiningDungeon(world,farm.height);
  const sorcererTile={x:west+7,y:farm.height+2};
  placeEssenceSorcerer(world,sorcererTile);
  world.alwaysStarterAir=true;installStarterAirAltar(world);
  installEssenceTrials(world,{x:sorcererTile.x,y:sorcererTile.y+1});
  world.mineSites=[];world.customMines=new Map();
  world.portals=world.portals.filter(p=>p.target!=="mining-dungeon"&&!String(p.target).startsWith("ore-mine-"));
  world.objects=world.objects.filter(o=>o.id!=="abyssal-mine-entrance"&&!mines.objects.some(m=>m.id===o.id)&&o.type!=="mine-entrance");
  delete world.returnPoints["mining-dungeon"];
  addNorthernCity(world);
  relocateFarm(world,fromAtlasAxis(FARM_X*CHUNK,HOME_X),fromAtlasAxis(FARM_Z*CHUNK,HOME_Y));
  addCombatGrounds(world);
  addMountainBatCave(world);
  installWillowfinHeadwaters(world);
  clearGroveShopSite(world);
  installDeepMine(world);
  addRegionalCities(world,elevationAtGlobal,(x,z)=>sampleTile(toAtlasAxis(x+.5,HOME_X),toAtlasAxis(z+.5,HOME_Y),{}));
  addThemePark(world);installThemeParkLawAltar(world);
  installSecretSkilling(world);
  installMissingRuneWorld(world);
  installPracticeYard(world);
  world.resourceOriginal.tiles=[...world.tiles];
  return stripWorldSignboards(world);
}
export function tileAt(world,x,y) {
  if(onFishingDock(world,x/world.tileSize,y/world.tileSize))return "B";
  const tx=Math.floor(x/world.tileSize),ty=Math.floor(y/world.tileSize);return world.visualTile?.(tx,ty)??world.tiles[ty]?.[tx]??"W";
}
export function terrainAt(world,x,y) { if(world.essenceTrialHub&&x>=0&&y>=0&&x<world.width*world.tileSize&&y<world.height*world.tileSize)return {name:world.parkourSupports(x/world.tileSize,y/world.tileSize)?"Weathered stone":"Open sky",solid:false,speed:1}; if(onFishingDock(world,x/world.tileSize,y/world.tileSize))return {name:"Fishing dock",solid:false,speed:1};const tile=tileAt(world,x,y);if(world.airSanctuary&&tile===".")return {name:airGapAt(x/world.tileSize,y/world.tileSize)?"Open chasm":"Carved limestone",solid:false,speed:1};const rock=world.rockByTile?.[tile];if(rock)return {name:rock.name,solid:true,speed:0,rockType:rock.id};const tree=world.treeByTile?.[tile];return tree?{name:tree.name,solid:true,speed:0,treeType:tree.id}:TERRAIN[tile]??TERRAIN.W; }
export function centerOf(world,object) {
  return {x:(object.x+.5)*world.tileSize,y:(object.y+.5)*world.tileSize};
}
// Outdoor cliff tiles describe rocky terrain, not a full-height invisible wall.
export function usesSlopeCollision(world,tile){return tile==="^"&&world.id==="outside"&&typeof world.elevationAt==="function";}
// Sweep the actual slope surface, not a second solid column above it.
export function blocksViewAboveGround(world,tile){return !!(TERRAIN[tile]?.solid&&tile!=="W"&&!usesSlopeCollision(world,tile));}
export function movementTerrainSpeed(world,x,y){const t=terrainAt(world,x,y);if(usesSlopeCollision(world,tileAt(world,x,y)))return .85;return naturalRadius(t,world.tileSize)!==null?1:t.speed;}
export function canOccupy(world,x,y,radius,{allowWater=false,fromX,fromY,terrainSlopes=false,allowPitDrop=false,allowShaftDrop=false,railArrival=false}={}) {
  if(world.railCar)return !coachBlocked(world,x/world.tileSize,y/world.tileSize,radius/world.tileSize);
  if(!boardwalkRailAccess(world,world.assetPlayer,x/world.tileSize,y/world.tileSize,railArrival))return false;
  if(centralBlocked(world,x/world.tileSize,y/world.tileSize,radius/world.tileSize)||boardwalkFootbridgeBlocked(world,x/world.tileSize,y/world.tileSize,radius/world.tileSize))return false;
  if(practiceBlocked(world,x/world.tileSize,y/world.tileSize,radius/world.tileSize,fromX/world.tileSize,fromY/world.tileSize))return false;
  if(world.arcade&&radius>1){const a=x/world.tileSize,b=y/world.tileSize;if(a<10&&b<9)return false;if(b>HALL.foul&&b<51.6&&a>Math.min(laneX(0),laneX(HALL.count-1))-1.02&&a<Math.max(laneX(0),laneX(HALL.count-1))+1.02)return false;}
  if(groveShopBlocked(world,x/world.tileSize,y/world.tileSize,radius/world.tileSize)||barrierBlocked(world,x/world.tileSize,y/world.tileSize,radius/world.tileSize,world.assetPlayer,fromX/world.tileSize,fromY/world.tileSize))return false;
  // Check all four corners of the small player collision box, not the decorative gills.
  for (const dx of [-radius,radius]) for (const dy of [-radius,radius]) {
    if(world.accessTile&&!world.accessTile(Math.floor((x+dx)/world.tileSize),Math.floor((y+dy)/world.tileSize)))return false;
    if(world.customMineFloor&&world.buildings.some(b=>(x+dx)/world.tileSize>=b.x&&(x+dx)/world.tileSize<b.x+b.width&&(y+dy)/world.tileSize>=b.y&&(y+dy)/world.tileSize<b.y+b.height))return false;
    const terrain=terrainAt(world,x+dx,y+dy),natural=naturalRadius(terrain,world.tileSize);
    if ((terrain.solid&&natural===null&&!(terrainSlopes&&usesSlopeCollision(world,tileAt(world,x+dx,y+dy)))&&!(allowWater&&tileAt(world,x+dx,y+dy)==="W"))||constructionBlocked(world,Math.floor((x+dx)/world.tileSize),Math.floor((y+dy)/world.tileSize))) return false;
  }
  const t=world.tileSize;for(let ty=Math.floor((y-radius-t*.3)/t);ty<=Math.floor((y+radius+t*.3)/t);ty++)for(let tx=Math.floor((x-radius-t*.3)/t);tx<=Math.floor((x+radius+t*.3)/t);tx++){const cx=(tx+.5)*t,cy=(ty+.5)*t,obstacle=naturalRadius(terrainAt(world,cx,cy),t);if(obstacle>0&&overlapsNatural(x,y,radius,cx,cy,obstacle)&&!(overlapsNatural(fromX,fromY,radius,cx,cy,obstacle)&&naturalExit(x,y,fromX,fromY,cx,cy)))return false;}
  if(pitCollision(world,x/t,y/t,radius/t,fromX/t,fromY/t,allowPitDrop)||!allowShaftDrop&&shaftBlocked(world,x/t,y/t,radius/t)||objectBlocked(world,x/t,y/t,radius/t,fromX/t,fromY/t))return false;
  return true;
}
export function nearestObject(world,player,range=64) {
  if(range===64){let best=null,score=Infinity;for(const o of world.objects){if(o.type!=="arcade-station"||o.collected)continue;const footprint=objectFootprint(o);if(!footprint)continue;const q=cabinetInteractionScore(player,footprint,world.tileSize,range);if(q<score){score=q;best=o;}}if(best)return best;}
  let nearest=null, distance=Infinity;
  for (const object of world.objects) {
    if (object.collected||isMapSign(object)||(range===64&&object.type==="arcade-station")||object.type==="bowling-hall"||object.type==="bowling-seat"||object.type==="deep-fishing"||object.type==="deep-lava"||object.type==="deep-void"||object.type==="cellar-sconce"||object.type==="cellar-clue"||object.type==="cellar-debris"||object.type==="rat-key"||object.type==="rat-door") continue;
    const p=centerOf(world,object);
    const d=interactionScore(player,p.x,p.y,range,range===64?10:0);
    if (d<distance) { nearest=object; distance=d; }
  }
  return nearest;
}

export function regionFor(world,x,y){const tx=Math.floor(x/world.tileSize),ty=Math.floor(y/world.tileSize);return world.regions.find(r=>tx>=(r.startX??0)&&tx<(r.endX??world.width)&&ty>=r.startY&&ty<r.endY);}
export function regionAt(world,y,x=0){return regionFor(world,x,y)?.name??world.areaAt?.(Math.floor(x/world.tileSize),Math.floor(y/world.tileSize))?.name??world.name;}
