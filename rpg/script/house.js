import {interactionScore} from "./interaction-reach.js";
// Separate interior map; doors transfer the same player, never create a new one.
export function createHouse(def,world){
  if(def.width!==10||def.height!==10||def.tiles.length!==10||def.tiles.some(row=>row.length!==10))throw Error("Invalid house dimensions");
  if(def.tileSize!==world.tileSize)throw Error("House tile size mismatch");
  return {...def,items:world.items,objects:(def.objects??[]).map(o=>({...o,collected:false})),buildings:[],trees:new Map(),treeByTile:{},rocks:new Map(),rockByTile:{},regions:[{name:def.name,startY:0,endY:def.height}]};
}
export function sceneFor(world,id){return world.interiors&&Object.hasOwn(world.interiors,id)?world.interiors[id]:world;}
export function validMapId(world,id){return sceneFor(world,id)===world?"outside":id;}
export function portalNear(scene,player){
  let nearest=null,distance=Infinity;
  for(const portal of scene.portals??[]){
    const x=(portal.x+.5)*scene.tileSize,y=(portal.y+.5)*scene.tileSize;
    const d=interactionScore(player,x,y,scene.tileSize*.95,scene.tileSize*.15);
    if(d<distance){nearest=portal;distance=d;}
  }
  return nearest;
}
export function moveThroughPortal(world,player,portal){
  const destination=sceneFor(world,portal.target);
  const entering=destination!==world;
  const spawn=portal.arrival??(player.mapId==="rat-cellar"&&portal.target==="townhall"?{x:8,y:3}:entering?destination.spawn:world.returnPoints?.[player.mapId]??world.houseReturn);
  player.mapId=entering?destination.id:"outside";
  player.x=(spawn.x+.5)*destination.tileSize;
  player.y=(spawn.y+.5)*destination.tileSize;
  player.facing=entering?"up":"down";
  player.moving=false;
  return destination;
}
