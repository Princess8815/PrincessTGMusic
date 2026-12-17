import {family,opening} from "./landscape-assets.js";
import {PATH_PRESETS} from "./world-assets.js";
import {onFishingDock} from "./fishing-dock.js";
import {liveTrains} from "./railway-service.js";
import {railPorts} from "./railway.js";
import {playerMapDirection,drawPlayerArrow,drawHomeMapKey} from "./player-map-arrow.js";
import {entranceKind} from "./dungeon-approach.js";
import {homeVector,drawHomeArrow,rotateMapVector,homeMapMarker} from "./combat-grounds.js";
import {areaTileBounds,tileCoordinates,tileCoordinateLabel} from "./tile-coordinates.js";
import {DetailedWorldMap,worldPins} from "./detailed-world-map.js?v=map-perf-1";
import {paintSafeZones} from "./weapon-zones.js";
import {landState,landColor,describeLand,selectLand} from "./farm-land.js";
import {areaAtGlobal,toAtlasAxis,fromAtlasAxis,HOME_X,HOME_Y} from "./expedition.js";
import {regionInfo,areaInfo,areaCoordinateLabel,areaColors,legacyArea,access,CHUNK,LODESTONES} from "./world-atlas.js";
// Maps read the actual current tile data, including trees removed by the player.
import {regionAtTile} from "./geography.js";
import {questMarkers,minimapQuestMarkers,drawQuestIcon} from './quest-log.js?v=fishing-checkpoint-1';
import {trackedQuestTarget,drawQuestArrow,aimMapDestination} from './quest-tracking.js?v=fishing-checkpoint-1';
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
    c.fillStyle=sharedMapColor(w,x,y)??w.rockByTile?.[tile]?.color??(w.treeByTile?.[tile]?"#426e4b":(w.hedgeMaze&&tile==="#"?"#285c35":COLORS[tile])??(tile?"#8bb678":"#263d48"));
    c.fillRect(i*size,j*size,size,size);
   }
  }
  return canvas;
 }
}
function sharedMapColor(w,x,y){const d=w.sharedLandscape?.get(x+","+y);if(d)return family(d.id)?opening(d.id)&&d.memberOnly?"#dbb54d":family(d.id)==="wall"?"#7d8180":"#866447":"#7b9b50";const path=w.assetPaths?.get(x+","+y),preset=path&&PATH_PRESETS.find(p=>p.id===path.id);return preset?"#"+preset.color.toString(16).padStart(6,"0"):null;}
const COLORS={"♠":"#c2b08a","♣":"#d68a48","♥":"#c55d49","♦":"#d9a041","?":"#d6a644","^":"#777f87","|":"#987f6b","!":"#d6a644","@":"#e8c993","~":"#dceaf0","%":"#718953",G:"#8bb678",P:"#dbbe88",W:"#528ba8",B:"#ae8c59",T:"#3e7351",O:"#536e3d",H:"#ad7977",R:"#89958d",F:"#c68f83",L:"#68985c",S:"#9a805b","#":"#785c4b",".":"#d6b68d",b:"#d483a2",J:"#777f87",D:"#e8d6a0"};
export function mapBounds(world,scene,player,mode){
 if(mode==="world")return {world,x:0,y:0,width:world.width,height:world.height};
 if(scene.id==="expedition")return {world:scene,x:CHUNK,y:CHUNK,width:CHUNK,height:CHUNK};
 if(scene!==world)return {world:scene,x:0,y:0,width:scene.width,height:scene.height};
 const y=player.y/world.tileSize,x=player.x/world.tileSize;if(world.continuousOutdoor&&(x<0||y<0||x>=world.width||y>=world.height)){const a=areaAtGlobal(x,y);if(a){const left=fromAtlasAxis(a.x*CHUNK,HOME_X),top=fromAtlasAxis(a.y*CHUNK,HOME_Y);return {world,x:left,y:top,width:CHUNK,height:CHUNK};}}
 if(world.continuousOutdoor){const b=areaTileBounds(areaAtGlobal(x,y));if(b)return {world,...b};}
 const region=world.regions.find(r=>y>=r.startY&&y<r.endY&&x>=(r.startX??0)&&x<(r.endX??world.width))??world.regions[0];
 return {world,x:region.startX??0,y:region.startY,width:(region.endX??world.width)-(region.startX??0),height:region.endY-region.startY};
}
// Compare in screen pixels so pad aim assistance works at every zoom and aspect ratio.
export function hitMapMarker(hits,point,scaleX=1,scaleY=1,radius=17){
 let best=null,dist=radius;
 for(const hit of hits){
  const d=Math.hypot((hit.px-point.x)*scaleX,(hit.py-point.y)*scaleY);
  if(d<dist){dist=d;best=hit;}
 }
 return best??hits.find(h=>h.bounds&&point.x>=h.bounds[0]&&point.x<=h.bounds[2]&&point.y>=h.bounds[1]&&point.y<=h.bounds[3])??null;
}
export function localMapView(width,height,view){
 const zoom=view.zoom,cx=Math.max(.5/zoom,Math.min(1-.5/zoom,view.x)),cy=Math.max(.5/zoom,Math.min(1-.5/zoom,view.y));
 return {zoom,x:cx,y:cy,left:(cx-.5/zoom)*width,top:(cy-.5/zoom)*height};
}
export class MapHUD{
 constructor(game){
  this.game=game;this.mode="area";this.dialog=document.getElementById("map-dialog");
  this.canvas=document.getElementById("rpg-map-canvas");this.title=document.getElementById("rpg-map-title");this.legend=document.getElementById("rpg-map-caption");
  this.area=document.getElementById("rpg-area-map");this.world=document.getElementById("rpg-world-map");
  this.nearby=document.getElementById("rpg-nearby-map");this.selection=document.getElementById("rpg-atlas-selection");this.travel=document.getElementById("rpg-atlas-travel");this.back=document.getElementById("rpg-atlas-return");this.mini=document.getElementById("rpg-minimap");this.nearby.onclick=()=>this.setMode("nearby");document.getElementById("rpg-minimap-button").onclick=()=>this.toggle();this.canvas.onclick=e=>{if(this.mode!=="world")this.inspectPoint(this.detail.point(e));};this.canvas.addEventListener("contextmenu",e=>{e.preventDefault();this.dropWaypoint(this.detail.point(e));});this.landButton=document.createElement("button");this.landButton.type="button";this.landButton.hidden=true;document.getElementById("rpg-map-places").append(this.landButton);this.detail=new DetailedWorldMap(this);this.setupMapControls();this.travel.onclick=()=>{if(this.selected&&this.game.expedition.enter(this.game,this.selected.x,this.selected.y))this.close();};this.back.onclick=null;
  this.placeButton=document.getElementById("rpg-waypoint-place");this.clearWaypointButton=document.getElementById("rpg-waypoint-clear");this.waypointStatus=document.getElementById("rpg-waypoint-status");
  this.placeButton.onclick=()=>{this.placingWaypoint=!this.placingWaypoint;this.syncWaypointTools();this.setMarkerSettings(false);this.canvas.focus({preventScroll:true});};
  this.clearWaypointButton.onclick=()=>{this.commitWaypoint(null);this.setMarkerSettings(false);this.canvas.focus({preventScroll:true});};
  this.canvas.addEventListener("keydown",e=>{if(e.key==="Enter"&&this.placingWaypoint){e.preventDefault();this.placeOnMap({x:this.canvas.width/2,y:this.canvas.height/2});}});
  this.area.addEventListener("click",()=>this.setMode("area"));this.world.addEventListener("click",()=>this.setMode("world"));
  document.getElementById("close-map").addEventListener("click",()=>this.dialog.close());
  this.dialog.addEventListener("close",()=>{this.placingWaypoint=false;this.controllerAim=this.mouseAim=null;this.hint.hidden=true;this.setMarkerSettings(false);game.clearKeys();if(game.active)game.canvas.focus();});
  window.addEventListener("resize",()=>{if(this.dialog.open)this.draw();});
 }
 toggle(){
  if(!this.game.active||!this.game.world||document.querySelector("dialog[open]:not(#map-dialog)"))return;
  this.game.clearKeys();if(this.dialog.open)this.dialog.close();else{this.mode=this.lastMode??"area";this.dialog.showModal();this.draw();this.canvas.focus({preventScroll:true});}
 }
 close(){if(this.dialog.open)this.dialog.close();}
 setMode(mode){this.mode=this.lastMode=mode;this.selected=null;this.localView={zoom:1,x:.5,y:.5};this.mouseAim=null;this.draw();}
 setupMapControls(){
  const get=id=>document.getElementById(id);
  this.markerToggle=get("rpg-map-markers");this.markerPanel=get("rpg-map-marker-panel");
  this.hint=get("rpg-map-controller-help");this.hoverName=get("rpg-map-hit-name");
  this.aim=get("rpg-map-aim");this.highlight=document.createElement("div");this.highlight.className="rpg-map-highlight";this.highlight.hidden=true;this.aim.after(this.highlight);
  this.zoomLabel=get("world-map-zoom");
  const zoom=f=>this.zoomMap(f,{x:this.canvas.width/2,y:this.canvas.height/2});
  get("world-map-plus").onclick=()=>zoom(1.5);get("world-map-minus").onclick=()=>zoom(1/1.5);
  get("world-map-reset").onclick=()=>{if(this.mode==="world"){this.detail.zoom=1;this.detail.cx=this.detail.cy=48;this.detail.draw();}else{this.localView={zoom:1,x:.5,y:.5};this.paintLocalView();}this.setMarkerSettings(false);this.canvas.focus({preventScroll:true});};
  get("world-map-center").onclick=()=>{if(this.mode==="world"){const p=worldPins(this.game).find(p=>p.type==="player");if(p){this.detail.cx=p.x;this.detail.cy=p.y;this.detail.zoom=Math.max(this.detail.zoom,55);this.setMarkerSettings(false);if(this.controllerAim)this.controllerAim={x:.5,y:.5};this.canvas.focus({preventScroll:true});this.detail.draw();}}else{this.localView={zoom:1,x:.5,y:.5};this.paintLocalView();}};
  this.canvas.addEventListener("wheel",e=>{if(this.mode==="world")return;e.preventDefault();if(e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)){this.panMap(e.deltaX||e.deltaY,e.shiftKey?0:e.deltaY);return;}this.zoomMap(Math.exp(-Math.max(-200,Math.min(200,e.deltaY))*.003),this.detail.point(e));},{passive:false});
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
   const d={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}[key];
   if(d&&this.mode!=="world"){e.preventDefault();const a=this.controllerAim??{x:.5,y:.5};this.controllerAim={x:Math.max(.015,Math.min(.985,a.x+d[0]*.035)),y:Math.max(.015,Math.min(.985,a.y+d[1]*.035))};this.refreshMapAim();}
   if(this.mode!=="world"&&["+","=","-"].includes(key)){e.preventDefault();this.zoomMap(key==="-"?1/1.35:1.35,point);}
  });
 }
 setMarkerSettings(open,focus=false){
  this.markerPanel.hidden=!open;this.markerToggle.setAttribute("aria-expanded",String(open));
  if(open)this.mouseAim=null;
  else this.dialog.scrollTop=0;
  if(focus)(open?this.markerPanel.querySelector("input"):this.markerToggle)?.focus({preventScroll:true});
  this.refreshMapAim();
 }
 refreshMarkerVisibility(){
  const detail=this.selection.textContent;
  if(this.mode==="world")this.detail.draw();else{this.draw();this.selection.textContent=detail;}
 }
 pointFor(aim){return {x:aim.x*this.canvas.width,y:aim.y*this.canvas.height};}
 get mapView(){return this.localView??{zoom:1,x:.5,y:.5};}
 localPoint(point){const v=localMapView(this.canvas.width,this.canvas.height,this.mapView);return {x:v.left+point.x/v.zoom,y:v.top+point.y/v.zoom};}
 zoomMap(factor,point){
  if(this.mode==="world"){this.detail.scale(factor,point);return;}
  const c=this.canvas,p=this.localPoint(point),zoom=Math.max(1,Math.min(16,this.mapView.zoom*factor));
  if(zoom===this.mapView.zoom)return;
  this.localView=localMapView(c.width,c.height,{zoom,x:(p.x+(c.width/2-point.x)/zoom)/c.width,y:(p.y+(c.height/2-point.y)/zoom)/c.height});this.paintLocalView();
 }
 panMap(dx,dy){
  if(this.mode==="world"){this.detail.pan(-dx,-dy);return;}
  const c=this.canvas,v=this.mapView;if(v.zoom<=1)return;
  this.localView=localMapView(c.width,c.height,{zoom:v.zoom,x:v.x+dx/(c.width*v.zoom),y:v.y+dy/(c.height*v.zoom)});
  if(v.x!==this.localView.x||v.y!==this.localView.y)this.paintLocalView();
 }
 captureLocalMap(){
  const c=this.canvas,b=this.localRaster??=document.createElement("canvas");b.width=c.width;b.height=c.height;b.getContext("2d").drawImage(c,0,0);
  this.paintLocalView();
 }
 paintLocalView(){
  const c=this.canvas,b=this.localRaster;if(!b)return;
  const v=localMapView(c.width,c.height,this.mapView),ctx=c.getContext("2d");
  ctx.imageSmoothingEnabled=false;ctx.drawImage(b,v.left,v.top,b.width/v.zoom,b.height/v.zoom,0,0,c.width,c.height);
  this.zoomLabel.textContent=Number(v.zoom.toFixed(1))+"\u00d7";this.refreshMapAim();
 }
 mapHit(point){
  const rect=this.canvas.getBoundingClientRect(),isWorld=this.mode==="world",zoom=isWorld?1:this.mapView.zoom;
  return hitMapMarker(isWorld?this.detail.hits:this.localHits??[],isWorld?point:this.localPoint(point),rect.width/this.canvas.width*zoom,rect.height/this.canvas.height*zoom);
 }
 refreshMapAim(){
  if(!this.aim)return;
  const aim=this.controllerAim??this.mouseAim,shown=!!aim&&this.dialog.open&&this.markerPanel.hidden,point=shown?this.pointFor(aim):null;
  const hit=point&&this.mapHit(point),c=this.canvas,rect=c.getBoundingClientRect(),stage=c.parentElement.getBoundingClientRect();
  const locate=(el,x,y)=>{
   el.style.left=(rect.left-stage.left+(x/c.width)*rect.width-c.parentElement.clientLeft)+"px";
   el.style.top=(rect.top-stage.top+(y/c.height)*rect.height-c.parentElement.clientTop)+"px";
  };
  this.aim.hidden=!shown||!this.controllerAim;
  if(!this.aim.hidden)locate(this.aim,point.x,point.y);
  this.highlight.hidden=!hit;
  if(hit){
   let x=hit.px,y=hit.py;
   if(this.mode!=="world"){const v=localMapView(c.width,c.height,this.mapView);x=(x-v.left)*v.zoom;y=(y-v.top)*v.zoom;}
   this.highlight.hidden=x<0||y<0||x>c.width||y>c.height;
   if(!this.highlight.hidden)locate(this.highlight,x,y);
  }
  const label=hit?hit.name:shown?"Aim at a building, quest, or marker to highlight it.":"Hover over a marker to highlight it.";
  if(this.hoverName.textContent!==label)this.hoverName.textContent=label;
 }
 inspectHit(hit){
  this.landButton.hidden=true;
  const coordinates=Number.isFinite(hit.x)?areaCoordinateLabel({x:Math.floor(hit.x),y:Math.floor(hit.y)}):tileCoordinateLabel(tileCoordinates(hit.tileX,hit.tileY,hit.scene??"outside"));
  this.selection.textContent=[hit.name,hit.detail,coordinates].filter(Boolean).join(" · ");
 }
 inspectPoint(point){
  if(this.mode==="world"){this.detail.select(point);return;}
  if(this.placingWaypoint){this.placeOnMap(point);return;}
  const hit=this.mapHit(point);
  if(hit){this.inspectHit(hit);return;}
  const native=this.localPoint(point),r=this.canvas.getBoundingClientRect();
  this.selectAtlas({clientX:r.left+native.x/this.canvas.width*r.width,clientY:r.top+native.y/this.canvas.height*r.height});
 }
 dropWaypoint(point){
  const hit=this.mapHit(point);
  if(hit?.waypoint){this.commitWaypoint(hit.waypoint);return true;}
  return this.placeOnMap(hit?.mapPoint??point);
 }
 addLocalHit(hit){const c=this.canvas;if(this.detail.enabled.has(hit.type)&&hit.px>=0&&hit.py>=0&&hit.px<c.width&&hit.py<c.height)this.localHits.push(hit);}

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
 if(this.mode!=="world")point=this.localPoint(point);
  let x,y,scene="outside";
  if(this.mode==="world"){
   const atlas=this.detail.atlasPoint(point);
   if(!atlas||atlas.x<0||atlas.x>=96||atlas.y<0||atlas.y>=96)return false;
   ({x,y}=atlasWaypoint(atlas.x,atlas.y));
  }else if(this.mode==="nearby"){
   if(point.x<0||point.x>=this.canvas.width||point.y<0||point.y>=this.canvas.height)return false;
   const area=this.position(),span=this.canvas.width/3;
   const ax=area.x-1+point.x/span,ay=area.y-1+point.y/span;
   if(ax<0||ax>=96||ay<0||ay>=96)return false;
   ({x,y}=atlasWaypoint(ax,ay));
  }else{
   if(point.x<0||point.x>=this.canvas.width||point.y<0||point.y>=this.canvas.height)return false;
   const g=this.game,b=mapBounds(g.world,g.scene,g.player,"area");
   scene=b.world===g.world?"outside":b.world.id;
   x=Math.floor(b.x+point.x/this.canvas.width*b.width)+.5;
   y=Math.floor(b.y+point.y/this.canvas.height*b.height)+.5;
  }
  this.commitWaypoint({x,y,scene});return true;
 }
 mapNavigation(scene){
  const g=this.game,query=scene===g.scene?g:Object.create(g,{scene:{value:scene},player:{value:{...g.player,
   x:((g.world.returnPoints?.[g.player.mapId]?.x??g.world.houseReturn?.x??0)+.5)*scene.tileSize,
   y:((g.world.returnPoints?.[g.player.mapId]?.y??g.world.houseReturn?.y??0)+.5)*scene.tileSize,mapId:scene.id}}});
  return {quest:g.player.devEditing?null:trackedQuestTarget(query,g.questLog?.tracked),waypoint:this.waypoint?aimMapDestination(query,this.waypoint):null};
 }
 drawNavigation(ctx,scene,project,width,height,hits=this.localHits){
  const {quest,waypoint}=this.mapNavigation(scene);
  for(const [q,type,color,name] of [[quest,"quest","#55baff",quest?.label??"Tracked quest"],[waypoint,"waypoint","#ff626b","Your waypoint"]]){
   if(!q||(type==="quest"&&!this.detail.enabled.has("quest")))continue;
   const p=project(q);drawMapPointer(ctx,p,width,height,color);
   if(p.x>=0&&p.y>=0&&p.x<width&&p.y<height)hits?.push({type,name,detail:type==="quest"?"Tracked objective":"Red waypoint",px:p.x,py:p.y,waypoint:{x:q.x,y:q.y,scene:scene.id}});
  }
 }
 position(){const g=this.game;return g.player.mapId==="outside"?areaAtGlobal(g.player.x/g.world.tileSize,g.player.y/g.world.tileSize)??legacyArea(g.world,g.player):legacyArea(g.world,g.player);}
 selectAtlas(e){
  if(this.mode==="area"){
   const g=this.game,b=mapBounds(g.world,g.scene,g.player,"area"),r=this.canvas.getBoundingClientRect();
   const x=Math.floor((e.clientX-r.left)/r.width*b.width),z=Math.floor((e.clientY-r.top)/r.height*b.height);
   if(x<0||z<0||x>=b.width||z>=b.height)return;
   this.landButton.hidden=true;const a=g.scene===g.world?areaAtGlobal(b.x+x+.5,b.y+z+.5):null;if(a&&selectLand(this,a.x,a.y))return;
   this.selection.textContent=tileCoordinateLabel(tileCoordinates(b.x+x,b.y+z,g.scene===g.world?"outside":g.scene.id));
   return;
  }
  if(!["world","nearby"].includes(this.mode))return;
  const r=this.canvas.getBoundingClientRect(),p=this.position(),n=this.mode==="world"?32:3;
  const x=Math.min(n-1,Math.max(0,Math.floor((e.clientX-r.left)/r.width*n))),y=Math.min(n-1,Math.max(0,Math.floor((e.clientY-r.top)/r.height*n)));
  if(this.mode==="world"){const a=regionInfo(x,y);this.selection.textContent=a.name+(a.memberOnly?" · Members only":"");this.travel.hidden=true;return;}
  const a=areaInfo(p.x+x-1,p.y+y-1);this.selected=a;this.drawAtlas();
 }
 drawAtlas(){
  const p=this.position(),world=this.mode==="world",n=world?32:3,size=world?16:150,ctx=this.canvas.getContext("2d");
  this.canvas.width=this.canvas.height=n*size;
  this.title.textContent=world?"World map · 32×32 regions":"Nearby areas · 3×3";
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const a=world?regionInfo(x,y):areaInfo(p.x+x-1,p.y+y-1);
   ctx.fillStyle=areaColors(a);ctx.fillRect(x*size,y*size,size,size);
   if(a?.memberOnly){ctx.strokeStyle="#ffd34d";ctx.lineWidth=world?2:4;ctx.strokeRect(x*size+2,y*size+2,size-4,size-4);}
   if(!world&&a){const land=landState(this.game.world,a.x,a.y);if(land){ctx.fillStyle=landColor(land);ctx.fillRect(x*size+3,y*size+3,size-6,size-6);ctx.fillStyle="#152f29";ctx.font="bold 12px system-ui";ctx.textAlign="center";ctx.fillText(describeLand(this.game.world,a.x,a.y),x*size+size/2,y*size+size*.82,size-8);}const lock=access(a,this.game.player);if(lock){ctx.fillStyle="#17232b88";ctx.fillRect(x*size,y*size,size,size);}
    ctx.fillStyle="#fff";ctx.font="bold 12px system-ui";ctx.textAlign="center";ctx.fillText(a.name,x*size+size/2,y*size+size/2,size-8);ctx.font="11px system-ui";ctx.fillText(a.x+","+a.y+" · Sub "+a.subX+","+a.subZ,x*size+size/2,y*size+size/2+17,size-8);if(lock)ctx.fillText(lock,x*size+size/2,y*size+size/2+32,size-8);}
   ctx.strokeStyle="#182d38a0";ctx.lineWidth=1;ctx.strokeRect(x*size,y*size,size,size);
  }
  const a0=atlasWaypoint(p.x-1,p.y-1),a1=atlasWaypoint(p.x+2,p.y+2);
  paintSafeZones(ctx,this.game.world,{x:a0.x-1,y:a0.y-1,width:a1.x-a0.x+1,height:a1.y-a0.y+1},(x,y)=>[(toAtlasAxis(x,HOME_X)/CHUNK-p.x+1)*size,(toAtlasAxis(y,HOME_Y)/CHUNK-p.y+1)*size]);
  for(const l of LODESTONES){const x=world?Math.floor(l.x/3):l.x-p.x+1,y=world?Math.floor(l.y/3):l.y-p.y+1;if(x<0||y<0||x>=n||y>=n)continue;ctx.fillStyle=this.game.player.lodestones?.includes(l.id)?"#f9de75":"#b9a6e8";ctx.beginPath();const cx=(x+.82)*size,cy=(y+.18)*size,r=world?3:8;ctx.moveTo(cx,cy-r);ctx.lineTo(cx+r,cy);ctx.lineTo(cx,cy+r);ctx.lineTo(cx-r,cy);ctx.closePath();ctx.fill();}
  const px=world?Math.floor(p.x/3):1,py=world?Math.floor(p.y/3):1;
  drawPlayerArrow(ctx,(px+.5)*size,(py+.5)*size,playerMapDirection(this.game.player,this.game.renderer),world?5:10);
  this.legend.textContent=world?"Gold outlines: membership territories · Pink: your region":"Farm land: green owned · yellow for sale · brown adjoining purchase required · Pink arrow: your facing direction";
  this.localHits=[];
  for(const h of worldPins(this.game).filter(h=>h.type!=="player")){
   const px=(h.x-p.x+1)*size,py=(h.y-p.y+1)*size;
   if(px<0||py<0||px>=this.canvas.width||py>=this.canvas.height||!this.detail.enabled.has(h.type))continue;
   ctx.beginPath();ctx.arc(px,py,4,0,Math.PI*2);ctx.fillStyle=h.color??"#fff1cc";ctx.fill();ctx.strokeStyle="#18313a";ctx.stroke();
   this.addLocalHit({...h,px,py,waypoint:{...atlasWaypoint(h.x,h.y),scene:"outside"}});
  }
  this.drawNavigation(ctx,this.game.world,q=>({x:(toAtlasAxis(q.x,HOME_X)/CHUNK-p.x+1)*size,y:(toAtlasAxis(q.y,HOME_Y)/CHUNK-p.y+1)*size}),this.canvas.width,this.canvas.height);
  this.legend.textContent+=" · Blue: tracked quest · Red: waypoint · Cyan outlines: safe zones";
  const a=this.selected;this.selection.textContent=a?a.name+" · "+areaCoordinateLabel(a)+" · "+(access(a,this.game.player)||"Open"):"";
  this.travel.hidden=true;
  this.back.hidden=true;
  if(a)selectLand(this,a.x,a.y);
  this.captureLocalMap();
 }
 drawMinimap(now){
  const g=this.game,w=g.scene,p=g.player,c=this.mini.getContext("2d"),size=6,t=w.tileSize,center=72;
  const yaw=g.renderer?.movementYaw??0,px=p.x/t,py=p.y/t,ix=Math.floor(px),iy=Math.floor(py);
  // Redraw immediately when walking or turning the camera, otherwise at 5Hz.
  const moved=Math.abs(px-(this.miniX??Infinity))+Math.abs(py-(this.miniY??Infinity))>.035;
  const facingChanged=this.miniFacing!==p.facing;this.miniFacing=p.facing;
  const turned=Math.abs(Math.atan2(Math.sin(yaw-(this.miniYaw??0)),Math.cos(yaw-(this.miniYaw??0))))>.025;
  const questStamp=JSON.stringify([g.questLog?.tracked,g.tutorial?.stage,g.fisherQuest?.stage,g.ratQuest?.stage,g.fisherQuest?.highestClear,g.inventory?.count("broken_fishing_rod"),g.inventory?.count("repaired_fishing_rod"),g.dungeonRewards?.broken_fishing_rod,p.completedQuests,p.slimeBurrowDiscovered===true,this.waypoint]);const questChanged=this.miniQuestStamp!==questStamp;this.miniQuestStamp=questStamp;
  if(this.miniScene===w&&!questChanged&&now-(this.lastMini??-1000)<83)return;
  if(!moved&&!turned&&!facingChanged&&!questChanged&&this.miniScene===w&&now-(this.lastMini??-1000)<200)return;
  if(this.mode==="world"&&this.dialog.open&&w.id&&now-(this.lastTrainMap??-Infinity)>1000&&g.world.railway?.size){this.lastTrainMap=now;this.detail.draw();}
  this.lastMini=now;this.miniX=px;this.miniY=py;this.miniYaw=yaw;this.miniScene=w;
  const radius=18,home=homeVector(g),v=rotateMapVector(home,yaw),marker=homeMapMarker(v,t,size,53);
  c.clearRect(0,0,144,144);c.save();c.beginPath();c.rect(0,0,144,144);c.clip();c.translate(center,center);c.rotate(-yaw);c.translate(-px*size,-py*size);
  const raster=this.miniTerrain??=new MinimapTerrain(document.createElement("canvas"));
  c.drawImage(raster.draw(w,ix,iy,now,radius,size),(ix-radius)*size,(iy-radius)*size);
  for(const b of w.buildings??[]){if(Math.abs(b.x-px)>radius+(b.width??1)||Math.abs(b.y-py)>radius+(b.height??1))continue;c.fillStyle=b.id==="player-house"?"#d39b87":"#a57775";c.fillRect(b.x*size,b.y*size,b.width*size,b.height*size);}
  paintSafeZones(c,w,{x:px-radius,y:py-radius,width:radius*2,height:radius*2},(x,y)=>[x*size,y*size],1.4);
  for(const portal of w.portals??[]){if(portal.target==="slime-dungeon"&&!p.slimeBurrowDiscovered&&!p.devEditing)continue;const x=(portal.x+.5)*size,y=(portal.y+.5)*size;if(Math.abs(portal.x-px)>radius||Math.abs(portal.y-py)>radius)continue;c.fillStyle=entranceKind(portal)?"#e3aa68":/down|enter/i.test(portal.label)?"#86ceff":/up/i.test(portal.label)?"#ffd47c":"#a1f0a6";c.fillRect(x-3,y-3,6,6);c.strokeStyle="#20343c";c.strokeRect(x-3,y-3,6,6);}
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
  const tracker=document.getElementById("rpg-tracked-quest");if(tracker){const label=target?target.label:"";if(tracker.textContent!==label){tracker.textContent=label;tracker.title=label;}tracker.hidden=!target;}
  const north=rotateMapVector({dx:0,dy:-1},yaw);c.fillStyle="#18382e";c.font="bold 10px system-ui";c.textAlign="center";c.textBaseline="middle";c.fillText("N",center+north.dx*63,center+north.dy*63);
  const status=document.getElementById("rpg-home-distance");if(status){const label=marker?(marker.tiles<.7?"At home":home.label+" · "+Math.max(1,Math.round(marker.tiles))+" tiles"):"Home unavailable";if(status.textContent!==label)status.textContent=label;status.hidden=!marker;}
 }

 draw(){
  this.syncWaypointTools();
  this.area.setAttribute("aria-pressed",String(this.mode==="area"));this.world.setAttribute("aria-pressed",String(this.mode==="world"));this.nearby.setAttribute("aria-pressed",String(this.mode==="nearby"));
  this.travel.hidden=true;this.back.hidden=true;this.landButton.hidden=true;this.selection.textContent="";
  document.getElementById("world-map-center").hidden=this.mode!=="world";this.canvas.classList.toggle("detailed-atlas",this.mode==="world");this.canvas.tabIndex=0;
  if(this.mode==="world"){this.detail.draw();return;}
  if(this.mode!=="area"){this.drawAtlas();return;}
  this.localHits=[];
  const g=this.game,b=mapBounds(g.world,g.scene,g.player,this.mode),w=b.world,overview=this.mode==="world";
  const ctx=this.canvas.getContext("2d"),size=overview?Math.min(7,Math.max(3,Math.floor(400/b.height))):Math.min(24,Math.max(6,Math.floor(660/Math.max(b.width,b.height))));
  const width=b.width*size,height=b.height*size;
  this.canvas.width=width;this.canvas.height=height;
  this.area.setAttribute("aria-pressed",String(!overview));this.world.setAttribute("aria-pressed",String(overview));
  this.title.textContent=overview?"World map":w===g.world?(w.regions.find(r=>r.startY===b.y&&(r.startX??0)===b.x)?.name??w.name):w.name;
  this.canvas.setAttribute("aria-label",this.title.textContent+" showing terrain, boundaries and player position");
  for(let y=0;y<b.height;y++)for(let x=0;x<b.width;x++){
   const tile=onFishingDock(w,b.x+x+.5,b.y+y+.5)?"B":w.visualTile?.(b.x+x,b.y+y)??w.tiles[b.y+y]?.[b.x+x];ctx.fillStyle=sharedMapColor(w,b.x+x,b.y+y)??w.rockByTile?.[tile]?.color??(w.treeByTile?.[tile]?"#426e4b":(w.hedgeMaze&&tile==="#"?"#285c35":COLORS[tile])??"#8bb678");ctx.fillRect(x*size,y*size,size,size);
   if(!overview){ctx.strokeStyle="#273c3430";ctx.lineWidth=.5;ctx.strokeRect(x*size+.25,y*size+.25,size-.5,size-.5);}
  }
  paintSafeZones(ctx,w,b,(x,y)=>[(x-b.x)*size,(y-b.y)*size]);
  const label=(name,x,y)=>{
   ctx.font="bold "+(overview?10:Math.max(10,Math.min(14,size*.8)))+"px system-ui";
   ctx.textAlign="center";ctx.textBaseline="middle";
   const tw=ctx.measureText(name).width+8;ctx.fillStyle="#102b30e8";ctx.fillRect(x-tw/2,y-8,tw,16);ctx.fillStyle="#fff2d0";ctx.fillText(name,x,y);
  };
  for(const building of w.buildings??[]){
   if(building.y>=b.y+b.height||building.y+building.height<=b.y||building.x>=b.x+b.width||building.x+building.width<=b.x)continue;
   ctx.fillStyle=({shop:"#d3a05e",blacksmith:"#6c8792",forge:"#ae6650",bank:"#8da587",sawmill:"#b88650"})[building.type]??"#b97278";
   ctx.fillRect((building.x-b.x)*size,(building.y-b.y)*size,building.width*size,building.height*size);
   const left=(building.x-b.x)*size,top=(building.y-b.y)*size,right=left+building.width*size,bottom=top+building.height*size;
   if(building.label&&this.detail.enabled.has("building")){
    label(building.label,(left+right)/2,(top+bottom)/2);
    const entry=(w.portals??[]).find(q=>q.x>=building.x-1&&q.y>=building.y-1&&q.x<=building.x+building.width&&q.y<=building.y+building.height&&(/^Enter /.test(q.label??"")));
    this.addLocalHit({type:"building",name:building.label,detail:"Building",px:(left+right)/2,py:(top+bottom)/2,bounds:[left,top,right,bottom],tileX:building.x,tileY:building.y,scene:w.id,waypoint:{x:(entry?.x??Math.floor(building.x+building.width/2))+.5,y:(entry?.y??Math.floor(building.y+building.height/2))+.5,scene:w.id}});
   }
  }
  if(!overview)for(const o of w.objects??[]){
   if(o.collected||o.y<b.y||o.y>=b.y+b.height||o.x<b.x||o.x>=b.x+b.width)continue;
   ctx.fillStyle=o.type==="lodestone"?"#d8b5ff":o.type==="npc"?"#f4d393":o.type==="sign"?"#795c3d":"#f7eee0";
   ctx.beginPath();ctx.arc((o.x+.5-b.x)*size,(o.y+.5-b.y)*size,Math.max(2,size*.14),0,Math.PI*2);ctx.fill();
   if(o.type==="npc"&&o.name)this.addLocalHit({type:"building",name:o.name,detail:"Villager",px:(o.x+.5-b.x)*size,py:(o.y+.5-b.y)*size,tileX:Math.floor(o.x),tileY:Math.floor(o.y),scene:w.id,waypoint:{x:Math.floor(o.x)+.5,y:Math.floor(o.y)+.5,scene:w.id}});
  }
  if(!overview)for(const e of w.enemies??[]){if(e.hp<=0||e.x/w.tileSize<b.x||e.x/w.tileSize>=b.x+b.width||e.y/w.tileSize<b.y||e.y/w.tileSize>=b.y+b.height)continue;ctx.fillStyle="#dc6271";ctx.beginPath();ctx.arc((e.x/w.tileSize-b.x)*size,(e.y/w.tileSize-b.y)*size,Math.max(2,size*.2),0,Math.PI*2);ctx.fill();}
  if(overview){
   for(const region of w.regions){
    ctx.strokeStyle="#fff1cc";ctx.lineWidth=1.5;ctx.strokeRect((region.startX??0)*size+.75,region.startY*size+.75,((region.endX??w.width)-(region.startX??0))*size-1.5,(region.endY-region.startY)*size-1.5);
    label(region.name+(region.paidRequired?" (Members)":""),((region.startX??0)+(region.endX??w.width))*size/2,(region.startY+region.endY)*size/2);const gRegion=regionAtTile(w,region.startX,region.startY);label(gRegion.name,((region.startX??0)+(region.endX??w.width))*size/2,(region.startY+region.endY)*size/2+17);
   }
  }else{ctx.strokeStyle="#fff1cc";ctx.lineWidth=2;ctx.strokeRect(1,1,width-2,height-2);}
  const pos=overview&&g.player.mapId!=="outside"?g.world.returnPoints[g.player.mapId]:null;
  const px=((pos?pos.x+.5:g.player.x/w.tileSize)-b.x)*size,py=((pos?pos.y+.5:g.player.y/w.tileSize)-b.y)*size;
  drawPlayerArrow(ctx,px,py,playerMapDirection(g.player,g.renderer),Math.max(8,Math.min(13,size*.55)));
  for(const portal of w.portals??[]){if(portal.target!=="hedge-maze"||portal.x<b.x||portal.y<b.y||portal.x>=b.x+b.width||portal.y>=b.y+b.height)continue;const x=(portal.x+.5-b.x)*size,y=(portal.y+.5-b.y)*size;drawMoleMarker(ctx,x,y,Math.max(6,size*.36));label("Mole\'s Hedge Maze",Math.max(75,Math.min(width-75,x)),Math.max(10,y-16));}
  const markers=this.detail.enabled.has("quest")?questMarkers(g,b):[];
  for(const q of markers){const x=q.x+b.x,y=q.y+b.y;drawQuestIcon(ctx,{...q,x:q.x*size,y:q.y*size},Math.max(8,Math.min(13,size*.43)));this.addLocalHit({type:"quest",name:q.name,detail:q.status+" | "+q.label,px:q.x*size,py:q.y*size,tileX:Math.floor(x),tileY:Math.floor(y),scene:w.id,waypoint:{x,y,scene:w.id}});}
  this.drawNavigation(ctx,w,q=>({x:(q.x-b.x)*size,y:(q.y-b.y)*size}),width,height);
  drawHomeMapKey(ctx,homeVector(g),width);
  this.canvas.setAttribute("aria-label",this.title.textContent+" showing terrain, player position"+(markers.length?", quests: "+markers.map(q=>q.name+" ("+q.status+")").join(", "):""));
  this.legend.textContent=overview?"All outdoor regions • pale lines mark borders • pink dot: "+(pos?"current building entrance":"you"):"Current area • pink arrow: your facing direction · gold arrow: home · green: trees · blue: water · tan: path · gold dots: NPCs";
  this.legend.textContent+=" · "+tileCoordinateLabel(tileCoordinates(Math.floor(g.player.x/w.tileSize),Math.floor(g.player.y/w.tileSize),g.scene===g.world?"outside":g.scene.id))+" · Click any tile for its building coordinates";
  if((w.portals??[]).some(p=>p.target==="hedge-maze"&&p.x>=b.x&&p.x<b.x+b.width&&p.y>=b.y&&p.y<b.y+b.height))this.legend.textContent+=" · Purple diamond: Mole’s Hedge Maze";
  this.legend.textContent+=" · Blue arrow: tracked quest · Red: waypoint · Cyan outlines: safe zones";
  this.captureLocalMap();
  if(markers.length)this.legend.textContent+=" · ! Quest (blue: available, yellow: active)";
 }
}
