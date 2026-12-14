import {ejectFromSecretSkilling} from "./secret-skilling.js";
// Existing regions keep their coordinates; expand into empty corners.
export const EXPANSION_IDS=["fernwood","moonmere","gilded-grove"];
export function expansionAreas(west,eastX,farmHeight,southY,southHeight,eastWidth){
 return [
 {id:"fernwood",name:"Fernwood",startX:0,endX:west,startY:0,endY:farmHeight},
 {id:"gilded-grove",name:"Gilded Grove",startX:eastX,endX:eastX+eastWidth,startY:0,endY:farmHeight,paidRequired:true},
 {id:"moonmere",name:"Moonmere Lake",startX:eastX,endX:eastX+eastWidth,startY:southY,endY:southY+southHeight}
 ];
}
export function expandTiles(tiles,areas,west,eastX,farmHeight,southY){
 const rows=tiles.map(r=>r.split(""));
 for(const a of areas){
  const width=a.endX-a.startX,height=a.endY-a.startY;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const border=x===0||y===0||x===width-1||y===height-1;
   let tile=border?"T":((x*17+y*31)%19===0?"O":(x*13+y*7)%17===0?"T":(x*11+y*13)%9===0?"L":"G");
   if(!border&&a.id==="moonmere"&&((x-15)/6)**2+((y-11)/6)**2<1)tile="W";
   if(!border&&a.id==="gilded-grove"&&((x-17)/4)**2+((y-6)/3)**2<1)tile="W";
   if(!border&&a.id==="fernwood"&&((x-7)/4)**2+((y-5)/3)**2<1)tile="W";
   if((a.id==="moonmere"||a.id==="gilded-grove")&&[10,11].includes(x))tile="P";
   if(a.id==="fernwood"&&[10,11].includes(x))tile="P";
   // Only designated entrances pierce the perimeter.
   if(border&&!(a.id==="fernwood"&&y===height-1&&[10,11].includes(x))&&!(a.id==="gilded-grove"&&y===height-1&&[10,11].includes(x))&&!(a.id==="moonmere"&&y===0&&[10,11].includes(x)))tile="T";
   rows[a.startY+y][a.startX+x]=tile;
  }
 }
 // Corridors from the adjoining existing areas.
 for(const x of [10,11]){for(let y=farmHeight;y<=farmHeight+11;y++)rows[y][x]="P";for(let y=farmHeight;y<=farmHeight+11;y++)rows[y][eastX+x]="P";for(let y=southY-12;y<southY;y++)rows[y][eastX+x]="P";}
 return rows.map(r=>r.join(""));
}
export function paidAreaAt(world,x,y,radius=0){
 if(world.id!=="outside")return null;
 const t=world.tileSize;
 const local=world.regions.find(a=>a.paidRequired&&x+radius>=a.startX*t&&x-radius<a.endX*t&&y+radius>=a.startY*t&&y-radius<a.endY*t);if(local)return local;for(const dx of [-radius,radius])for(const dy of [-radius,radius]){const a=world.areaAt?.(Math.floor((x+dx)/t),Math.floor((y+dy)/t));if(a?.memberOnly)return a;}return null;
}
export function areaAccess(world,player,x,y,radius=0){return player.paidMembership===true||!paidAreaAt(world,x,y,radius);}
export function ejectFromPaidArea(world,player){
 if(ejectFromSecretSkilling(world,player))return true;
 if(player.paidMembership===true)return false;
 if(world.interiors?.[player.mapId]?.paidRequired===true){
  const t=world.tileSize;player.mapId="outside";player.x=(world.spawn.x+.5)*t;player.y=(world.spawn.y+.5)*t;player.moving=false;return true;
 }
 if(player.mapId!=="outside"||!paidAreaAt(world,player.x,player.y,player.radius))return false;
 const a=paidAreaAt(world,player.x,player.y,player.radius),t=world.tileSize;
 if(a.startX!==undefined){player.x=(a.startX+10.5)*t;player.y=(a.endY+1.5)*t;}else{player.x=(world.spawn.x+.5)*t;player.y=(world.spawn.y+.5)*t;}player.moving=false;return true;
}
