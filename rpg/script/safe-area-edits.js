import {tileCoordinates} from "./tile-coordinates.js";

// Rectangles use global outdoor tiles, with exclusive right and bottom edges.
export const MAX_SAFE_AREA_SIDE=128;
export function safeAreaSelection(first,last=first){
 if(!first||!last||![first.x,first.y,last.x,last.y].every(Number.isFinite))return null;
 const ax=Math.floor(first.x),ay=Math.floor(first.y),bx=Math.floor(last.x),by=Math.floor(last.y);
 const rect={x:Math.min(ax,bx),y:Math.min(ay,by),width:Math.abs(ax-bx)+1,height:Math.abs(ay-by)+1};
 return validSafeArea(rect)?rect:null;
}
export function validSafeArea(r){
 return !!r&&[r.x,r.y,r.width,r.height].every(Number.isSafeInteger)&&
  r.width>=1&&r.height>=1&&r.width<=MAX_SAFE_AREA_SIDE&&r.height<=MAX_SAFE_AREA_SIDE&&
  !!tileCoordinates(r.x,r.y)&&!!tileCoordinates(r.x+r.width-1,r.y+r.height-1);
}
export function safeAreaContains(r,x,y){return x>=r.x&&y>=r.y&&x<r.x+r.width&&y<r.y+r.height;}
function subtract(r,cut){
 const x1=r.x+r.width,y1=r.y+r.height;
 const l=Math.max(r.x,cut.x),t=Math.max(r.y,cut.y),rr=Math.min(x1,cut.x+cut.width),b=Math.min(y1,cut.y+cut.height);
 if(l>=rr||t>=b)return [r];
 return [
  {x:r.x,y:r.y,width:r.width,height:t-r.y},{x:r.x,y:b,width:r.width,height:y1-b},
  {x:r.x,y:t,width:l-r.x,height:b-t},{x:rr,y:t,width:x1-rr,height:b-t}
 ].filter(p=>p.width>0&&p.height>0);
}
export function editSafeAreas(rects,rect,mark){
 const outside=rects.flatMap(r=>subtract(r,rect));
 return mark?[...outside,rect]:outside;
}
export function applySafeAreaEdit(w,e){
 if(w.id!=="outside"||e.mapId&&e.mapId!=="outside"||e.kind!=="safe-area"||
  !["place","remove"].includes(e.action)||typeof e.uid!=="string"||e.uid.length>100||!validSafeArea(e))return false;
 const {x,y,width,height}=e;
 w.customSafeAreas=editSafeAreas(w.customSafeAreas??[],{x,y,width,height},e.action==="place");
 return true;
}
