// Separate interior map; doors transfer the same player, never create a new one.
export function createHouse(def,world){
  if(def.width!==10||def.height!==10||def.tiles.length!==10||def.tiles.some(row=>row.length!==10))throw Error("Invalid house dimensions");
  if(def.tileSize!==world.tileSize)throw Error("House tile size mismatch");
  return {...def,items:world.items,objects:[],buildings:[],trees:new Map(),treeByTile:{},regions:[{name:def.name,startY:0,endY:def.height}]};
}
export function sceneFor(world,id){return id==="house"?world.house:world;}
export function portalNear(scene,player){
  let nearest=null,distance=scene.tileSize*.95;
  for(const portal of scene.portals??[]){
    const x=(portal.x+.5)*scene.tileSize,y=(portal.y+.5)*scene.tileSize;
    const d=Math.hypot(player.x-x,player.y-y);
    if(d<distance){nearest=portal;distance=d;}
  }
  return nearest;
}
export function moveThroughPortal(world,player,portal){
  const destination=sceneFor(world,portal.target);
  const spawn=portal.target==="house"?destination.spawn:world.houseReturn;
  player.mapId=portal.target==="house"?"house":"outside";
  player.x=(spawn.x+.5)*destination.tileSize;
  player.y=(spawn.y+.5)*destination.tileSize;
  player.facing=portal.target==="house"?"up":"down";
  player.moving=false;
  return destination;
}
