import {areaInfo,CHUNK} from "./world-atlas.js";
import {areaAtGlobal,fromAtlasAxis,HOME_X,HOME_Y} from "./expedition.js";
// Actual tile indices, never scaled atlas pixels: legacy areas have varying sizes.
export function areaTileBounds(a){
 if(!a)return null;
 const x=fromAtlasAxis(a.x*CHUNK,HOME_X),y=fromAtlasAxis(a.y*CHUNK,HOME_Y);
 return {x,y,width:fromAtlasAxis((a.x+1)*CHUNK,HOME_X)-x,height:fromAtlasAxis((a.y+1)*CHUNK,HOME_Y)-y};
}
export function tileCoordinates(x,z,sceneId="outside"){
 if(!Number.isInteger(x)||!Number.isInteger(z))return null;
 if(sceneId!=="outside")return x>=0&&z>=0?{sceneId,tileX:x,tileZ:z,coordinateId:sceneId+":"+x+","+z}:null;
 const a=areaAtGlobal(x+.5,z+.5),b=areaTileBounds(a);if(!b)return null;
 const tileX=x-b.x,tileZ=z-b.y;
 return {sceneId,areaX:a.x,areaZ:a.y,regionX:a.rx,regionZ:a.ry,subX:a.subX,subZ:a.subZ,tileX,tileZ,globalX:x,globalZ:z,coordinateId:a.x+","+a.y+":"+tileX+","+tileZ};
}
export function globalTileFromAddress(areaX,areaZ,tileX,tileZ){
 const b=areaTileBounds(areaInfo(areaX,areaZ));
 if(!b||!Number.isInteger(tileX)||!Number.isInteger(tileZ)||tileX<0||tileZ<0||tileX>=b.width||tileZ>=b.height)return null;
 return {x:b.x+tileX,z:b.y+tileZ};
}
export function tileCoordinateLabel(c){
 if(!c)return "Outside world";
 return (c.sceneId==="outside"?"Area "+c.areaX+","+c.areaZ:"Scene "+c.sceneId)+" · Tile "+c.tileX+","+c.tileZ+(c.sceneId==="outside"?" · Global tile "+c.globalX+","+c.globalZ:"");
}
