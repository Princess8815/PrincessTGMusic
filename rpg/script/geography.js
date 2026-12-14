import {onFishingDock,fishingDockWater} from "./fishing-dock.js";
import {optionalRpgCollection} from "./monster-config.js";
export const CLIMATES=["Moderate","Tropical","Arid","Mediterranean","Cold","Polar"];
export const WATER_TYPES=["River","Pond","Lake","Ocean","Swamp","Stream"];
export const PERIODS=["Morning","Noon","Night"];
export const AREA_IDS=["farm","village","south","mines","slime-meadow","fernwood","moonmere","gilded-grove"];
export const DEFAULT_GEOGRAPHY={regions:{willowfin:{name:"Willowfin Region",climate:"Moderate"}},areas:Object.fromEntries(AREA_IDS.map(id=>[id,{region:"willowfin",water:id==="moonmere"?"Lake":id==="fernwood"||id==="gilded-grove"?"Pond":"River"}])),waterTiles:{}};
const validId=id=>typeof id==="string"&&/^[a-z0-9_-]{1,40}$/.test(id)&&!["__proto__","constructor","prototype"].includes(id);
export function validGeography(g,world){
 if(!g||!g.regions||!g.areas||!g.waterTiles||Object.keys(g.regions).length<1||Object.keys(g.regions).length>30||Object.keys(g.waterTiles).length>2000)return false;
 if(!Object.entries(g.regions).every(([id,r])=>validId(id)&&typeof r?.name==="string"&&r.name.trim().length>0&&r.name.length<=60&&CLIMATES.includes(r.climate)))return false;
 if(!world.regions.every(a=>Object.hasOwn(g.areas,a.id)&&Object.hasOwn(g.regions,g.areas[a.id]?.region)&&WATER_TYPES.includes(g.areas[a.id]?.water)))return false;
 return Object.entries(g.waterTiles).every(([key,type])=>{const m=/^([a-z0-9_-]+):(\d+),(\d+)$/.exec(key);if(!m||!WATER_TYPES.includes(type))return false;const a=world.regions.find(a=>a.id===m[1]),x=Number(m[2]),y=Number(m[3]);return !!a&&x<a.endX-a.startX&&y<a.endY-a.startY&&world.tiles[y+a.startY]?.[x+a.startX]==="W";});
}
export function defaultGeography(world){const g=structuredClone(DEFAULT_GEOGRAPHY);for(const a of world.regions)g.areas[a.id]??={region:"willowfin",water:a.id==="moonmere"?"Lake":a.id==="fernwood"||a.id==="gilded-grove"?"Pond":"River"};const village=world.regions.find(a=>a.id==="village");if(village)for(let y=village.startY;y<village.endY;y++)for(let x=village.startX+30;x<village.endX;x++)if(world.tiles[y]?.[x]==="W")g.waterTiles["village:"+(x-village.startX)+","+(y-village.startY)]="Pond";return g;}
export async function loadGeography(world){const docs=await optionalRpgCollection("rpgGeography"),g=docs.world?.config;if(g?.areas&&g?.regions){const migrated=structuredClone(g),region=Object.hasOwn(migrated.regions,"willowfin")?"willowfin":Object.keys(migrated.regions)[0];for(const a of world.regions)migrated.areas[a.id]??={region,water:a.id==="moonmere"?"Lake":a.id==="fernwood"||a.id==="gilded-grove"?"Pond":"River"};if(validGeography(migrated,world))return migrated;}return defaultGeography(world);}
export function areaAt(world,x,y){return world.regions.find(a=>x>=a.startX&&x<a.endX&&y>=a.startY&&y<a.endY);}
export function regionAtTile(world,x,y){const area=areaAt(world,x,y),g=world.geography??DEFAULT_GEOGRAPHY,assignment=g.areas[area?.id],id=assignment?.region??"willowfin";return {id,...(g.regions[id]??DEFAULT_GEOGRAPHY.regions.willowfin),area};}
export function playerRegion(world,p){const pos=p.mapId&&p.mapId!=="outside"?world.returnPoints?.[p.mapId]:null;return regionAtTile(world,pos?.x??p.x/world.tileSize,pos?.y??p.y/world.tileSize);}
export function waterAt(world,x,y){const a=areaAt(world,x,y);if(!a||(world.visualTile?.(x,y)??world.tiles[y]?.[x])!=="W")return null;const g=world.geography??DEFAULT_GEOGRAPHY,key=a.id+":"+(x-a.startX)+","+(y-a.startY);return {type:g.waterTiles[key]??g.areas[a.id]?.water??"River",region:regionAtTile(world,x,y),x,y};}
export function nearbyWater(world,p){
 if(world.themePark||(world.id!=="outside"&&!world.secretSkilling))return null;
 const t=world.tileSize,x=p.x/t,y=p.y/t,[dx,dy]=Number.isFinite(p.fishingFacingYaw)?[Math.sin(p.fishingFacingYaw),-Math.cos(p.fishingFacingYaw)]:({up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[p.facing]??[0,-1]);
 for(let d=.15;d<=1.65;d+=.08){const i=Math.floor(x+dx*d),j=Math.floor(y+dy*d),water=waterAt(world,i,j);if(water)return onFishingDock(world,x,y)?{...water,type:"Ocean"}:water;const tile=world.visualTile?.(i,j)??world.tiles?.[j]?.[i];if(tile==null||tile==="#")break;}
 if(onFishingDock(world,x,y)){const q=fishingDockWater(world,p);if(q){const vx=q.x+.5-x,vy=q.y+.5-y;if(vx*dx+vy*dy>Math.hypot(vx,vy)*.6)return {...q,type:"Ocean",region:regionAtTile(world,q.x,q.y)};}}
 return null;
}
export function periodAt(minutes){const h=Math.floor(minutes/60)%24;return h>=5&&h<11?"Morning":h>=11&&h<18?"Noon":"Night";}
