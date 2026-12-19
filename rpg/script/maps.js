import {paintLoomMap} from "./essence-trial-world.js";
import {minimapTileBounds} from "./render-budget.js";
import {regionAt} from "./world.js";
import {airRiftAt} from "./air-ruin-floor.js";
import {isMapSign} from "./map-signs.js";
import {arcaneLocatorStatus} from "./arcane-altars.js";
import {family,opening} from "./landscape-assets.js";
import {PATH_PRESETS} from "./world-assets.js?v=map-safe-1";
import {onFishingDock} from "./fishing-dock.js";
import {liveTrains} from "./railway-service.js";
import {railPorts} from "./railway.js";
import {playerMapDirection,drawPlayerArrow} from "./player-map-arrow.js";
import {entranceKind} from "./dungeon-approach.js";
import {homeVector,drawHomeArrow,rotateMapVector,homeMapMarker} from "./combat-grounds.js";
import {tileCoordinates,tileCoordinateLabel} from "./tile-coordinates.js";
import {DetailedWorldMap} from "./detailed-world-map.js?v=coralie-catch-scene";
import {paintSafeZones,weaponZone} from "./weapon-zones.js?v=map-safe-1";
import {fromAtlasAxis,HOME_X,HOME_Y} from "./expedition.js";
import {MAX_WORLD_EDITS,publishWorldLayout} from "./world-assets.js";
import {applySafeAreaEdit,editSafeAreas,safeAreaSelection} from "./safe-area-edits.js";
import {areaCoordinateLabel,CHUNK} from "./world-atlas.js";
// Maps read the actual current tile data, including trees removed by the player.
import {regionAtTile} from "./geography.js";
import {questLocations,questMarkers,minimapQuestMarkers,drawQuestIcon} from './quest-log.js';
import {trackedQuestTarget,drawQuestArrow,aimMapDestination} from './quest-tracking.js?v=coralie-catch-scene';
export function drawMoleMarker(ctx,x,y,r=6){ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r,0);ctx.lineTo(0,r);ctx.lineTo(-r,0);ctx.closePath();ctx.fillStyle="#ca91f7";ctx.strokeStyle="#352447";ctx.lineWidth=1.5;ctx.fill();ctx.stroke();ctx.restore();}
// Draw visible destinations at their projected coordinates, not at a fixed bearing.
export function drawMinimapDestination(c,v,center,scale,kind){
 if(!v)return;
 const x=center+v.dx*scale,y=center+v.dy*scale,side=center*2,home=kind==="home",waypoint=kind==="waypoint";
 if(!Number.isFinite(x)||!Number.isFinite(y))return;
 if(x<0||x>=side||y<0||y>=side){
  if(waypoint)drawMapPointer(c,{x,y},side,side,"#ff626b");
  else if(home)drawHomeArrow(c,v,center,center,53);
  else drawQuestArrow(c,v,center,center);
  return;
 }
 // Distinct ring sizes keep both colours visible if the objective is at home.
 // Keep the full ring inside the minimap even when its tile is just entering view.
 const r=waypoint?12:home?9:6,pad=r+2,clamp=n=>Math.max(pad,Math.min(side-pad,n));
 c.save();c.beginPath();c.arc(clamp(x),clamp(y),r,0,Math.PI*2);
 c.strokeStyle=home?"#26362a":"#092940";c.lineWidth=4;c.stroke();
 c.strokeStyle=waypoint?"#ff626b":home?"#ffdf72":"#55baff";c.lineWidth=2;c.stroke();c.restore();
}
export function atlasWaypoint(x,y){
 return {x:Math.floor(fromAtlasAxis(x*CHUNK,HOME_X))+.5,y:Math.floor(fromAtlasAxis(y*CHUNK,HOME_Y))+.5};
}
// Large maps use a downward pin on a visible destination, or a bearing at the edge.
export function drawMapPointer(c,at,width,height,color){
 if(!at||!Number.isFinite(at.x)||!Number.isFinite(at.y)||width<24||height<24)return;
 const cx=width/2,cy=height/2,pad=12;
 const visible=at.x>=0&&at.x<width&&at.y>=0&&at.y<height;
 let x,y,angle;
 if(visible){x=Math.max(6,Math.min(width-6,at.x));y=Math.max(13,Math.min(height-4,at.y));angle=Math.PI/2;}
 else{
  const dx=at.x-cx,dy=at.y-cy,m=Math.min((cx-pad)/Math.abs(dx),(cy-pad)/Math.abs(dy));
  x=cx+dx*m;y=cy+dy*m;angle=Math.atan2(dy,dx);
 }
 c.save();c.translate(x,y);c.rotate(angle);c.beginPath();
 c.moveTo(visible?2:8,0);c.lineTo(visible?-9:-5,-6);c.lineTo(visible?-6:-2,0);c.lineTo(visible?-9:-5,6);
 c.closePath();c.fillStyle=color;c.strokeStyle="#102632";c.lineWidth=2;c.fill();c.stroke();c.restore();
}
export class MinimapTerrain {
 constructor(canvas){this.canvas=canvas;}
 draw(w,ix,iy,now,radius,size){
  const {canvas}=this,tiles=w.tiles,rev=w.terrainRevision,asset=w.assetRevision,path=w.pathRevision;
  const side=(radius*2+1)*size;
  // Refresh unversioned changes (e.g. chopped trees) on the old idle cadence.
  if(this.world!==w||this.tiles!==tiles||this.rev!==rev||this.asset!==asset||this.path!==path||this.ix!==ix||this.iy!==iy||this.radius!==radius||this.size!==size||now-this.at>=200){
   Object.assign(this,{world:w,tiles,rev,asset,path,ix,iy,radius,size,at:now});
   if(canvas.width!==side)canvas.width=side;
   if(canvas.height!==side)canvas.height=side;
   const c=canvas.getContext("2d");
   for(let j=0;j<=radius*2;j++)for(let i=0;i<=radius*2;i++){
    const x=ix-radius+i,y=iy-radius+j,tile=onFishingDock(w,x+.5,y+.5)?"B":w.visualTile?.(x,y)??tiles?.[y]?.[x];
    c.fillStyle=sharedMapColor(w,x,y,tile)??w.rockByTile?.[tile]?.color??(w.treeByTile?.[tile]?"#426e4b":(w.hedgeMaze&&tile==="#"?"#285c35":COLORS[tile])??(tile?"#8bb678":"#263d48"));
    c.fillRect(i*size,j*size,size,size);
   }
  }
  return canvas;
 }
}
function sharedMapColor(w,x,y,tile){const d=w.sharedLandscape?.get(x+","+y);if(d)return family(d.id)?opening(d.id)&&d.memberOnly?"#dbb54d":family(d.id)==="wall"?"#7d8180":"#866447":"#7b9b50";const key=x+","+y,path=w.assetPaths?.get(key)??(tile==="P"?w.outdoorBoardwalk?.paths.get(key):null),preset=path&&PATH_PRESETS.find(p=>p.id===path.id);return preset?"#"+preset.color.toString(16).padStart(6,"0"):null;}
const COLORS={"♠":"#c2b08a","♣":"#d68a48","♥":"#c55d49","♦":"#d9a041","?":"#d6a644","^":"#777f87","|":"#987f6b","!":"#d6a644","@":"#e8c993","~":"#dceaf0","%":"#718953",G:"#8bb678",P:"#dbbe88",W:"#528ba8",B:"#ae8c59",T:"#3e7351",O:"#536e3d",H:"#ad7977",R:"#89958d",F:"#c68f83",L:"#68985c",S:"#9a805b","#":"#785c4b",".":"#d6b68d",b:"#d483a2",J:"#777f87",D:"#e8d6a0"};
// Compare in screen pixels so pad aim assistance works at every zoom and aspect ratio.
export function hitMapMarker(hits,point,scaleX=1,scaleY=1,radius=17){
 let best=null,dist=radius;
 for(const hit of hits){
  const d=Math.hypot((hit.px-point.x)*scaleX,(hit.py-point.y)*scaleY);
  if(hit.type!=="safe"&&d<dist){dist=d;best=hit;}
 }
 return best??hits.find(h=>h.bounds&&point.x>=h.bounds[0]&&point.x<=h.bounds[2]&&point.y>=h.bounds[1]&&point.y<=h.bounds[3])??null;
}
export function updateMinimapArea(label,scene,player){
 if(!label)return;
 const name=scene&&player?regionAt(scene,player.y,player.x)??"":"";
 if(label.textContent!==name)label.textContent=name;
 label.hidden=!name;
}
export class MapHUD{
 constructor(game){
  this.game=game;this.mode="world";this.dialog=document.getElementById("map-dialog");
  this.canvas=document.getElementById("rpg-map-canvas");this.title=document.getElementById("rpg-map-title");this.legend=document.getElementById("rpg-map-caption");
  this.selection=document.getElementById("rpg-atlas-selection");this.mini=document.getElementById("rpg-minimap");this.miniArea=document.getElementById("rpg-minimap-area");
  document.getElementById("rpg-minimap-button").onclick=()=>this.toggle();
  this.canvas.addEventListener("contextmenu",e=>{e.preventDefault();this.dropWaypoint(this.detail.point(e));});
  this.landButton=document.createElement("button");this.landButton.type="button";this.landButton.hidden=true;document.getElementById("rpg-map-places").append(this.landButton);
  this.detail=new DetailedWorldMap(this);this.setupMapControls();
  this.placeButton=document.getElementById("rpg-waypoint-place");this.clearWaypointButton=document.getElementById("rpg-waypoint-clear");this.waypointStatus=document.getElementById("rpg-waypoint-status");
  this.placeButton.onclick=()=>{this.placingWaypoint=!this.placingWaypoint;this.syncWaypointTools();this.setMarkerSettings(false);this.canvas.focus({preventScroll:true});};
  this.clearWaypointButton.onclick=()=>{this.commitWaypoint(null);this.setMarkerSettings(false);this.canvas.focus({preventScroll:true});};
  this.canvas.addEventListener("keydown",e=>{if(e.key==="Enter"&&this.placingWaypoint){e.preventDefault();this.placeOnMap({x:this.canvas.width/2,y:this.canvas.height/2});}});
  document.getElementById("close-map").addEventListener("click",()=>this.dialog.close());
  this.dialog.addEventListener("close",()=>{this.placingWaypoint=false;this.controllerAim=this.mouseAim=null;this.hint.hidden=true;this.setMarkerSettings(false);game.clearKeys();if(game.active)game.canvas.focus();});
  window.addEventListener("resize",()=>{if(this.dialog.open)this.draw();});
 }
 toggle(){
  if(!this.game.active||!this.game.world||document.querySelector("dialog[open]:not(#map-dialog)"))return;
  if(this.safeAreaDraft?.world!==this.game.world)this.safeAreaDraft=null;
  this.game.clearKeys();if(this.dialog.open)this.dialog.close();else{this.detail.centerOnPlayer();this.dialog.showModal();this.draw();this.canvas.focus({preventScroll:true});}
 }
 close(){if(this.dialog.open)this.dialog.close();}
 openQuestObjective(id){
  const g=this.game;if(!g.active||!g.world||this.dialog.open||document.querySelector("dialog[open]"))return false;
  const point=questLocations(g,g.world).find(q=>q.id===id);if(!point)return false;
  g.clearKeys();this.detail.centerOnWorld(point.x,point.y);this.dialog.showModal();this.draw();this.canvas.focus({preventScroll:true});return true;
 }
 setupMapControls(){
  const get=id=>document.getElementById(id);
  this.markerToggle=get("rpg-map-markers");this.markerPanel=get("rpg-map-marker-panel");
  this.hint=get("rpg-map-controller-help");this.hoverName=get("rpg-map-hit-name");
  this.aim=get("rpg-map-aim");this.highlight=document.createElement("div");this.highlight.className="rpg-map-highlight";this.highlight.hidden=true;this.aim.after(this.highlight);
  const zoom=f=>this.zoomMap(f,{x:this.canvas.width/2,y:this.canvas.height/2});
  get("world-map-plus").onclick=()=>zoom(1.5);get("world-map-minus").onclick=()=>zoom(1/1.5);
  this.adminButton=get("rpg-map-admin-tiles");
  this.adminButton.onclick=()=>{
   if(!this.game.developer?.allowed)return;
   this.adminTiles=!this.adminTiles;this.adminTile=this.adminEnd=null;this.placingWaypoint=false;this.syncWaypointTools();
   this.selection.textContent=this.adminTiles?"Select a tile with A or click. Select a second tile for a rectangle.":"";
   this.setMarkerSettings(false);this.canvas.focus({preventScroll:true});this.detail.draw();
  };
  this.safeTools=get("rpg-map-safe-tools");this.safeStatus=get("rpg-map-safe-status");
  this.safeAdd=get("rpg-map-safe-add");this.safeRemove=get("rpg-map-safe-remove");
  this.safePublish=get("rpg-map-safe-publish");this.safeDiscard=get("rpg-map-safe-discard");
  this.safeAdd.onclick=()=>this.stageSafeArea(true);this.safeRemove.onclick=()=>this.stageSafeArea(false);
  this.safePublish.onclick=()=>void this.publishSafeAreas();this.safeDiscard.onclick=()=>this.discardSafeAreas();
  get("world-map-reset").onclick=()=>{this.detail.zoom=1;this.detail.cx=this.detail.cy=48;this.setMarkerSettings(false);this.detail.draw();this.canvas.focus({preventScroll:true});};
  get("world-map-center").onclick=()=>{this.detail.centerOnPlayer();this.setMarkerSettings(false);if(this.controllerAim)this.controllerAim={x:.5,y:.5};this.canvas.focus({preventScroll:true});this.detail.draw();};
  this.markerToggle.onclick=()=>this.setMarkerSettings(this.markerPanel.hidden,true);
  get("rpg-map-markers-done").onclick=()=>this.setMarkerSettings(false,true);
  this.canvas.addEventListener("pointermove",e=>{if(!e.isTrusted)return;this.controllerAim=null;const r=this.canvas.getBoundingClientRect();this.mouseAim={x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};this.refreshMapAim();});
  this.canvas.addEventListener("pointerleave",()=>{this.mouseAim=null;this.refreshMapAim();});
  this.canvas.addEventListener("keydown",e=>{
   if(e.ctrlKey||e.altKey||e.metaKey)return;
   const key=e.key.toLowerCase(),point=this.pointFor(this.controllerAim??{x:.5,y:.5});
   if(key==="x"){e.preventDefault();this.setMarkerSettings(this.markerPanel.hidden,true);}
   if(key==="y"){e.preventDefault();this.dropWaypoint(point);}
   if(key==="enter"&&!this.placingWaypoint){e.preventDefault();this.inspectPoint(point);}
  });
 }
 setMarkerSettings(open,focus=false){
  if(this.adminButton){this.adminButton.hidden=!this.game.developer?.allowed;this.adminButton.setAttribute("aria-pressed",String(this.adminTileMode));this.adminButton.textContent="Admin tile selector: "+(this.adminTileMode?"On":"Off");}
  this.syncSafeTools();this.markerPanel.hidden=!open;this.markerToggle.setAttribute("aria-expanded",String(open));
  if(open){this.mouseAim=null;this.markerPanel.scrollTop=0;}
  else this.dialog.scrollTop=0;
  if(focus)(open?this.markerPanel.querySelector("#world-map-minus"):this.markerToggle)?.focus({preventScroll:true});
  this.refreshMapAim();
 }
 refreshMarkerVisibility(){this.detail.draw();}
 pointFor(aim){return {x:aim.x*this.canvas.width,y:aim.y*this.canvas.height};}
 zoomMap(factor,point){this.detail.scale(factor,point);}
 panMap(dx,dy){this.detail.pan(-dx,-dy);}
 get adminTileMode(){return Boolean(this.adminTiles&&this.game.developer?.allowed);}
 mapHit(point){
  const rect=this.canvas.getBoundingClientRect();
  return hitMapMarker(this.detail.hits,point,rect.width/this.canvas.width,rect.height/this.canvas.height);
 }
 adminTileAt(point){
  const at=this.detail.atlasPoint(point);
  return at&&at.x>=0&&at.x<96&&at.y>=0&&at.y<96?atlasWaypoint(at.x,at.y):null;
 }
 pickAdminTile(point){
  if(!this.adminTileMode)return false;
  const tile=this.adminTileAt(point);if(!tile)return false;
  if(!this.adminTile||this.adminEnd){this.adminTile=tile;this.adminEnd=null;}
  else if(!safeAreaSelection(this.adminTile,tile)){this.selection.textContent="Select an area no larger than 128 × 128 tiles.";return false;}
  else this.adminEnd=tile;
  this.landButton.hidden=true;
  const w=this.game.world,safe=weaponZone(w,{x:tile.x*w.tileSize,y:tile.y*w.tileSize})?.kind==="safe";
  const box=safeAreaSelection(this.adminTile,this.adminEnd??this.adminTile);
  this.selection.textContent=tileCoordinateLabel(tileCoordinates(Math.floor(tile.x),Math.floor(tile.y)))+
   (safe?" | Safe zone":"")+(this.adminEnd?" | "+box.width+" × "+box.height+" tiles selected":"");
  this.syncSafeTools?.();this.detail.draw();return true;
 }
 get safeDraft(){
  return this.game.developer?.allowed&&this.safeAreaDraft?.world===this.game.world?this.safeAreaDraft:null;
 }
 syncSafeTools(message){
  if(!this.safeTools)return;
  const draft=this.safeDraft,canEdit=this.adminTileMode&&!this.game.developer?.active&&!this.game.developer?.busy&&!this.safeAreaPublishing;
  this.safeTools.hidden=!this.game.developer?.allowed||!this.adminTileMode&&!draft?.edits.length;
  this.safeAdd.disabled=this.safeRemove.disabled=!canEdit||!this.adminTile;
  this.safePublish.disabled=this.safeDiscard.disabled=!(draft?.edits.length)||this.safeAreaPublishing||
   this.game.developer?.active||this.game.developer?.busy;
  if(message!==undefined)this.safeStatus.textContent=message;
  else if(this.safeAreaPublishing)this.safeStatus.textContent="Publishing…";
  else if(draft?.edits.length)this.safeStatus.textContent=draft.edits.length+" unpublished safe-area edit(s). Built-in town and farm safety is unchanged.";
  else this.safeStatus.textContent="Select one tile or two corners. Clear only removes custom safety.";
 }
 stageSafeArea(mark){
  const g=this.game;
  if(!this.adminTileMode||g.developer.active||g.developer.busy||this.safeAreaPublishing)return false;
  const rect=safeAreaSelection(this.adminTile,this.adminEnd??this.adminTile);
  if(!rect){this.syncSafeTools("Select a tile or an area first.");return false;}
  if(!g.worldLayout){this.syncSafeTools("The shared world layout is not loaded.");return false;}
  const draft=this.safeDraft??{world:g.world,base:g.worldLayout,edits:[],rects:g.world.customSafeAreas??[]};
  if(draft.base!==g.worldLayout){this.syncSafeTools("The layout changed. Discard this draft and select the area again.");return false;}
  if(draft.base.edits.length+draft.edits.length>=MAX_WORLD_EDITS){this.syncSafeTools("The shared layout edit limit has been reached.");return false;}
  if(!mark&&!draft.rects.some(r=>r.x<rect.x+rect.width&&rect.x<r.x+r.width&&r.y<rect.y+rect.height&&rect.y<r.y+r.height)){
   this.syncSafeTools("No custom safety in this selection.");this.selection.textContent="No custom safety to clear. Built-in safety stays in place.";return false;
  }
  draft.edits.push({kind:"safe-area",action:mark?"place":"remove",uid:crypto.randomUUID(),...rect});
  draft.rects=editSafeAreas(draft.rects,rect,mark);this.safeAreaDraft=draft;
  this.adminTile=this.adminEnd=null;
  this.selection.textContent=(mark?"Marked ":"Cleared custom safety from ")+rect.width+" × "+rect.height+" tiles in draft. X → Publish safe areas.";
  this.setMarkerSettings(false);this.canvas.focus({preventScroll:true});this.detail.draw();return true;
 }
 discardSafeAreas(){
  if(!this.safeDraft||this.safeAreaPublishing)return;
  this.safeAreaDraft=null;this.syncSafeTools("Draft discarded.");this.selection.textContent="Safe-area draft discarded.";this.detail.draw();
 }
 async publishSafeAreas(verify=async()=> (await import("../../script/staff-auth.js")).verifyStaff()){
  const g=this.game,draft=this.safeDraft;
  if(!draft?.edits.length||this.safeAreaPublishing||g.developer.active||g.developer.busy)return false;
  this.safeAreaPublishing=true;let notice;
  try{
   this.syncSafeTools();
   if(!g.saves?.uid||g.saves.auth?.currentUser?.uid!==g.saves.uid||!await verify()||
    !g.developer.allowed||g.saves.auth?.currentUser?.uid!==g.saves.uid)throw Error("Verified staff access is required.");
   if(draft.world!==g.world||draft.base!==g.worldLayout||g.developer.active||g.developer.busy)throw Error("The world layout changed. Reopen the game before publishing.");
   const edits=[...draft.base.edits,...draft.edits],revision=await publishWorldLayout(g.saves,draft.base,edits);
   if(g.world!==draft.world)return true;
   for(const e of draft.edits)applySafeAreaEdit(g.world,e);
   g.worldLayout={revision,edits,available:true};this.safeAreaDraft=null;this.miniScene=null;
   notice="Safe areas published for new game sessions.";this.selection.textContent=notice;
   if(this.dialog?.open)this.detail.draw();
   return true;
  }catch(e){notice=e.message||"Could not publish safe areas.";this.selection.textContent=notice;return false;}
  finally{this.safeAreaPublishing=false;this.syncSafeTools(notice);}
 }
  refreshMapAim(){
  if(!this.aim)return;
  const aim=this.controllerAim??this.mouseAim,shown=!!aim&&this.dialog.open&&this.markerPanel.hidden,point=shown?this.pointFor(aim):null;
  const tile=point&&this.adminTileMode?this.adminTileAt(point):null;
  const hit=tile?{type:"admin",name:tileCoordinateLabel(tileCoordinates(Math.floor(tile.x),Math.floor(tile.y))),bounds:this.detail.tileScreenBounds(tile)}:point&&this.mapHit(point),c=this.canvas,rect=c.getBoundingClientRect(),stage=c.parentElement.getBoundingClientRect();
  const locate=(el,x,y)=>{
   el.style.left=(rect.left-stage.left+(x/c.width)*rect.width-c.parentElement.clientLeft)+"px";
   el.style.top=(rect.top-stage.top+(y/c.height)*rect.height-c.parentElement.clientTop)+"px";
  };
  this.aim.hidden=!shown||!this.controllerAim;
  if(!this.aim.hidden)locate(this.aim,point.x,point.y);
  this.highlight.hidden=!hit;
  if(hit){
   const bounds=(hit.type==="admin"||hit.type==="safe"||hit.type==="monster")?hit.bounds:null;
   this.highlight.classList.toggle("map-highlight-rect",!!bounds);
   if(bounds){
    const l=Math.max(0,bounds[0]),t=Math.max(0,bounds[1]),r=Math.min(c.width,bounds[2]),b=Math.min(c.height,bounds[3]);
    this.highlight.style.width=(r-l)/c.width*rect.width+"px";this.highlight.style.height=(b-t)/c.height*rect.height+"px";locate(this.highlight,(l+r)/2,(t+b)/2);
   }else{this.highlight.style.width=this.highlight.style.height="";locate(this.highlight,hit.px,hit.py);}
  }
  const label=hit?hit.name:shown?"Aim at a town, building, quest, or marker to highlight it.":"Hover over a marker to highlight it.";
  if(this.hoverName.textContent!==label)this.hoverName.textContent=label;
 }
 inspectHit(hit){
  this.landButton.hidden=true;
  const coordinates=Number.isFinite(hit.x)?areaCoordinateLabel({x:Math.floor(hit.x),y:Math.floor(hit.y)}):tileCoordinateLabel(tileCoordinates(hit.tileX,hit.tileY,hit.scene??"outside"));
  this.selection.textContent=[hit.name,hit.detail,hit.type==="safe"?null:coordinates].filter(Boolean).join(" · ");
 }
 inspectPoint(point){this.detail.select(point);}
 dropWaypoint(point){
  const hit=this.adminTileMode?null:this.mapHit(point);
  if(hit?.waypoint){this.commitWaypoint(hit.waypoint);return true;}
  return this.placeOnMap(hit?.mapPoint??point);
 }

 get waypoint(){
  const wp=this.game.featureState?.mapWaypoint;
  return wp&&typeof wp.scene==="string"&&Number.isFinite(wp.x)&&Number.isFinite(wp.y)?wp:null;
 }
 syncWaypointTools(){
  this.placeButton.setAttribute("aria-pressed",String(Boolean(this.placingWaypoint)));
  this.placeButton.textContent=this.placingWaypoint?"Cancel placement":this.waypoint?"Move waypoint":"Set waypoint";
  this.clearWaypointButton.hidden=!this.waypoint;
  this.canvas.classList.toggle("placing-waypoint",Boolean(this.placingWaypoint));
  this.waypointStatus.hidden=!this.placingWaypoint&&!this.waypoint;
  this.waypointStatus.textContent=this.placingWaypoint?"Choose a spot on the map.":this.waypoint?"Red waypoint active.":"";
 }
 commitWaypoint(wp){
  const features=this.game.featureState??={};
  if(wp)features.mapWaypoint=wp;else delete features.mapWaypoint;
  this.placingWaypoint=false;this.draw();void this.game.saves?.save?.();
 }
 placeOnMap(point){
  const tile=this.adminTileAt(point);if(!tile)return false;
  this.commitWaypoint({...tile,scene:"outside"});return true;
 }
 mapNavigation(scene){
  const g=this.game,query=scene===g.scene?g:Object.create(g,{scene:{value:scene},player:{value:{...g.player,
   x:((g.world.returnPoints?.[g.player.mapId]?.x??g.world.houseReturn?.x??0)+.5)*scene.tileSize,
   y:((g.world.returnPoints?.[g.player.mapId]?.y??g.world.houseReturn?.y??0)+.5)*scene.tileSize,mapId:scene.id}}});
  return {quest:g.player.devEditing?null:trackedQuestTarget(query,g.questLog?.tracked),waypoint:this.waypoint?aimMapDestination(query,this.waypoint):null};
 }
 drawNavigation(ctx,scene,project,width,height,hits){
  const {quest,waypoint}=this.mapNavigation(scene);
  for(const [q,type,color,name] of [[quest,"quest","#55baff",quest?.label??"Tracked quest"],[waypoint,"waypoint","#ff626b","Your waypoint"]]){
   if(!q||(type==="quest"&&!this.detail.enabled.has("quest")))continue;
   const p=project(q);drawMapPointer(ctx,p,width,height,color);
   if(p.x>=0&&p.y>=0&&p.x<width&&p.y<height)hits?.push({type,name,detail:type==="quest"?"Tracked objective":"Red waypoint",px:p.x,py:p.y,waypoint:{x:q.x,y:q.y,scene:scene.id}});
  }
 }
 drawMinimap(now){
  const g=this.game,w=g.scene,p=g.player,c=this.mini.getContext("2d"),size=6,t=w.tileSize,center=72;
  const yaw=g.renderer?.movementYaw??0,px=p.x/t,py=p.y/t;
  if(this.miniScene===w&&now-(this.lastMini??-1000)<83)return;
  // Redraw immediately when walking or turning the camera, otherwise at 5Hz.
  const moved=Math.abs(px-(this.miniX??Infinity))+Math.abs(py-(this.miniY??Infinity))>.035;
  const facingChanged=this.miniFacing!==p.facing;this.miniFacing=p.facing;
  const turned=Math.abs(Math.atan2(Math.sin(yaw-(this.miniYaw??0)),Math.cos(yaw-(this.miniYaw??0))))>.025;
  const questStamp=JSON.stringify([g.questLog?.tracked,g.tutorial?.stage,g.fisherQuest?.stage,g.ratQuest?.stage,g.fisherQuest?.highestClear,g.inventory?.count("broken_fishing_rod"),g.inventory?.count("repaired_fishing_rod"),g.dungeonRewards?.broken_fishing_rod,p.completedQuests,p.slimeBurrowDiscovered===true,g.featureState?.essenceQuest?.stage,g.featureState?.essenceQuest?.brokenSpindleFound,g.inventory?.count("quest_broken_focus_spindle"),g.featureState?.themePark?.stage,g.inventory?.count("rune_locator_air"),g.inventory?.count("rune_essence"),g.inventory?.count("rune_air"),this.waypoint]);const questChanged=this.miniQuestStamp!==questStamp;this.miniQuestStamp=questStamp;
  if(this.miniScene===w&&!questChanged&&now-(this.lastMini??-1000)<83)return;
  if(!moved&&!turned&&!facingChanged&&!questChanged&&this.miniScene===w&&now-(this.lastMini??-1000)<200)return;
  if(this.miniArea)updateMinimapArea(this.miniArea,w,p);
  if(this.mode==="world"&&this.dialog.open&&w.id&&now-(this.lastTrainMap??-Infinity)>1000&&g.world.railway?.size){this.lastTrainMap=now;this.detail.draw();}
  this.lastMini=now;this.miniX=px;this.miniY=py;this.miniYaw=yaw;this.miniScene=w;
  const radius=18,home=homeVector(g),v=rotateMapVector(home,yaw),marker=homeMapMarker(v,t,size,53);
  c.clearRect(0,0,144,144);c.save();c.beginPath();c.rect(0,0,144,144);c.clip();c.translate(center,center);c.rotate(-yaw);c.translate(-px*size,-py*size);
  if(w.essenceTrialHub||w.airSanctuary){
  const [x0,y0,x1,y1]=minimapTileBounds(px,py,yaw,center/size);
  if(w.essenceTrialHub){c.fillStyle="#36465f";c.fillRect(x0*size,y0*size,(x1-x0+1)*size,(y1-y0+1)*size);paintLoomMap(c,size);}
  else for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const tile=onFishingDock(w,x+.5,y+.5)?"B":w.visualTile?.(x,y)??w.tiles[y]?.[x];c.fillStyle=(w.airSanctuary&&airRiftAt(x+.5,y+.5)?"#3e6879":null)??sharedMapColor(w,x,y,tile)??w.rockByTile?.[tile]?.color??(w.treeByTile?.[tile]?"#426e4b":(w.hedgeMaze&&tile==="#"?"#285c35":COLORS[tile])??(tile?"#8bb678":"#263d48"));c.fillRect(x*size,y*size,size+.15,size+.15);
  }
  }else{
  const ix=Math.floor(px),iy=Math.floor(py),raster=this.miniTerrain??=new MinimapTerrain(document.createElement("canvas"));
  c.drawImage(raster.draw(w,ix,iy,now,radius,size),(ix-radius)*size,(iy-radius)*size);
  }
  for(const b of w.buildings??[]){if(Math.abs(b.x-px)>radius+(b.width??1)||Math.abs(b.y-py)>radius+(b.height??1))continue;c.fillStyle=b.id==="player-house"?"#d39b87":"#a57775";c.fillRect(b.x*size,b.y*size,b.width*size,b.height*size);}
  paintSafeZones(c,w,{x:px-radius,y:py-radius,width:radius*2,height:radius*2},(x,y)=>[x*size,y*size],1.4);
  for(const portal of w.portals??[]){if(portal.hideMapPin)continue;if(portal.target==="slime-dungeon"&&!p.slimeBurrowDiscovered&&!p.devEditing)continue;const x=(portal.x+.5)*size,y=(portal.y+.5)*size;if(Math.abs(portal.x-px)>radius||Math.abs(portal.y-py)>radius)continue;c.fillStyle=entranceKind(portal)?"#e3aa68":/down|enter/i.test(portal.label)?"#86ceff":/up/i.test(portal.label)?"#ffd47c":"#a1f0a6";c.fillRect(x-3,y-3,6,6);c.strokeStyle="#20343c";c.strokeRect(x-3,y-3,6,6);}
  for(const a of w.railway?.values()??[]){if(Math.abs(a.x-px)>radius||Math.abs(a.y-py)>radius)continue;c.strokeStyle="#455363";c.lineWidth=2;for(const d of railPorts(a)){const [dx,dy]=[[0,-1],[1,0],[0,1],[-1,0]][d];c.beginPath();c.moveTo((a.x+.5)*size,(a.y+.5)*size);c.lineTo((a.x+.5+dx*.5)*size,(a.y+.5+dy*.5)*size);c.stroke();}if(a.id==="rail-station"){c.fillStyle="#ffd36b";c.fillRect(a.x*size,a.y*size,size,size);}}
  for(const a of liveTrains(w)){c.fillStyle="#ff7358";c.strokeStyle="#fff";c.lineWidth=1;c.beginPath();c.arc(a.x*size,a.z*size,4,0,Math.PI*2);c.fill();c.stroke();}
  c.restore();
  for(const portal of w.portals??[]){if(portal.target!=="hedge-maze")continue;const dx=(portal.x+.5-px)*size,dy=(portal.y+.5-py)*size,co=Math.cos(yaw),si=Math.sin(yaw),xx=center+dx*co+dy*si,yy=center-dx*si+dy*co;if(xx>7&&xx<137&&yy>7&&yy<137)drawMoleMarker(c,xx,yy,6);}
  // Draw quest icons in screen space so their exclamation marks remain upright.
  for(const marker of minimapQuestMarkers(g,w,px,py,yaw,size,center))drawQuestIcon(c,marker,7);
  drawMinimapDestination(c,v,center,size/t,"home");
  const waypoint=this.waypoint?aimMapDestination(g,this.waypoint):null;
  if(waypoint)drawMinimapDestination(c,rotateMapVector({dx:waypoint.x-px,dy:waypoint.y-py},yaw),center,size,"waypoint");
  const target=g.player.devEditing?null:trackedQuestTarget(g,g.questLog?.tracked);
  const questVector=target?rotateMapVector({dx:target.x-px,dy:target.y-py},yaw):null;
  drawMinimapDestination(c,questVector,center,size,"quest");
  // Keep the pink player heading legible when standing on a destination.
  drawPlayerArrow(c,center,center,playerMapDirection(p,g.renderer,yaw),7);
  const al=document.getElementById("rpg-arcane-locator");
  if(al){const status=arcaneLocatorStatus(g);if(al.textContent!==status)al.textContent=status;al.hidden=!status;}
  const tracker=document.getElementById("rpg-tracked-quest");if(tracker){const label=target?target.label:"";if(tracker.textContent!==label){tracker.textContent=label;tracker.title=label;}tracker.hidden=!target;}
  const north=rotateMapVector({dx:0,dy:-1},yaw);c.fillStyle="#18382e";c.font="bold 10px system-ui";c.textAlign="center";c.textBaseline="middle";c.fillText("N",center+north.dx*63,center+north.dy*63);
  const status=document.getElementById("rpg-home-distance");if(status){const label=marker?(marker.tiles<.7?"At home":home.label+" · "+Math.max(1,Math.round(marker.tiles))+" tiles"):"Home unavailable";if(status.textContent!==label)status.textContent=label;status.hidden=!marker;}
 }

 draw(){
  this.syncWaypointTools();this.selection.textContent="";this.landButton.hidden=true;this.detail.draw();
 }
}
