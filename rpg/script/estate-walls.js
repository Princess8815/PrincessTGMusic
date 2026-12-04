// A connected room shares an entire wall, not merely the doorway tile.
// Reservations count too, so an unfinished room cannot be overlapped by another plan.
export function exteriorWallSide(scene,x,y){
 if(!scene||scene.tiles?.[y]?.[x]!=="#")return -1;
 return y===0&&x>0&&x<scene.width-1?0:x===scene.width-1&&y>0&&y<scene.height-1?1:y===scene.height-1&&x>0&&x<scene.width-1?2:x===0&&y>0&&y<scene.height-1?3:-1;
}
function boundarySide(scene,x,y){return y===0&&x>0&&x<scene.width-1?0:x===scene.width-1&&y>0&&y<scene.height-1?1:y===scene.height-1&&x>0&&x<scene.width-1?2:x===0&&y>0&&y<scene.height-1?3:-1;}
export function sharedRoomWall(scene,sceneId,side,buildings){
 if(side<0)return false;
 for(const b of buildings??[]){if(!b.roomScene||b.retiredLegacy)continue;const s=b.side??1;
  if(b.parent===sceneId&&s===side)return true;
  if(b.roomScene===sceneId&&(s+2)%4===side)return true;
 }
 return (scene.portals??[]).some(p=>p.estatePortal&&boundarySide(scene,p.x,p.y)===side);
}
export function eligibleExteriorWall(scene,sceneId,x,y,buildings){const side=exteriorWallSide(scene,x,y);return side>=0&&!sharedRoomWall(scene,sceneId,side,buildings)?side:-1;}
