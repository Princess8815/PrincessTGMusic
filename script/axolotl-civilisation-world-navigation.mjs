import {worldCity,worldCoordinate,WORLD_SIZE} from "./axolotl-civilisation-world-map.mjs?v=classic-parity-1";
const LEGACY_SIDE=160, LEGACY_AREA=LEGACY_SIDE**2, EXTENDED_START=2**48;
const expandedArea=WORLD_SIZE**2;
export function cityWorldId(place){
  const point=worldCity(place), region=Number.isSafeInteger(place?.region)&&place.region>0?place.region:1;
  if(point.x<LEGACY_SIDE&&point.y<LEGACY_SIDE)return (region-1)*LEGACY_AREA+point.y*LEGACY_SIDE+point.x+1;
  return EXTENDED_START+(region-1)*expandedArea+point.y*WORLD_SIZE+point.x+1;
}
export function worldPointForCityId(id){
  if(!Number.isSafeInteger(id)||id<=0||id===EXTENDED_START)return null;
  const large=id>EXTENDED_START, offset=id-1-(large?EXTENDED_START:0), side=large?WORLD_SIZE:LEGACY_SIDE;
  const region=Math.floor(offset/(side**2))+1;
  const x=offset%side,y=Math.floor(offset/side)%side;
  if(!worldCoordinate(x)||!worldCoordinate(y)||large&&x<LEGACY_SIDE&&y<LEGACY_SIDE)return null;
  return {x,y,region};
}
export function parseMapCoordinates(value){
  if(typeof value!=="string")return null;
  const pairs=value.match(/^\s*\(?\s*(\d{1,3})(?:\s*[,;]\s*|\s+)(\d{1,3})\s*\)?\s*$/);
  if(!pairs)return null;
  const x=Number(pairs[1]),y=Number(pairs[2]);
  return worldCoordinate(x)&&worldCoordinate(y)?{x,y}:null;
}
