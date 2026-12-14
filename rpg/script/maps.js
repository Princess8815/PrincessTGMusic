import {hubSupported} from "./essence-trial-world.js";
import {minimapTileBounds} from "./render-budget.js";
import {regionAt} from "./world.js";
import {airRiftAt} from "./air-ruin-floor.js";
import {isMapSign} from "./map-signs.js";
import {arcaneLocatorStatus,arcaneLocatorWaypoint} from "./arcane-altars.js";
import {essenceSupported} from "./essence-mine.js";
import {family,opening} from "./landscape-assets.js";
import {PATH_PRESETS} from "./world-assets.js";
import {onFishingDock} from "./fishing-dock.js";
import {liveTrains} from "./railway-service.js";
import {railPorts} from "./railway.js";
import {playerMapDirection,drawPlayerArrow,drawHomeMapKey} from "./player-map-arrow.js";
import {entranceKind} from "./dungeon-approach.js";
import {homeVector,drawHomeArrow,rotateMapVector,homeMapMarker} from "./combat-grounds.js";
import {areaTileBounds,tileCoordinates,tileCoordinateLabel} from "./tile-coordinates.js";
import {DetailedWorldMap} from "./detailed-world-map.js";
import {landState,landColor,describeLand,selectLand} from "./farm-land.js";
import {areaAtGlobal,fromAtlasAxis,HOME_X,HOME_Y} from "./expedition.js";
import {regionInfo,areaInfo,areaCoordinateLabel,areaColors,legacyArea,access,CHUNK,LODESTONES} from "./world-atlas.js";
// Maps read the actual current tile data, including trees removed by the player.
import {regionAtTile} from "./geography.js";
import {questLocations,questMarkers,minimapQuestMarkers,drawQuestIcon} from './quest-log.js';
export function drawMoleMarker(ctx,x,y,r=6){ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r,0);ctx.lineTo(0,r);ctx.lineTo(-r,0);ctx.closePath();ctx.fillStyle="#ca91f7";ctx.strokeStyle="#352447";ctx.lineWidth=1.5;ctx.fill();ctx.stroke();ctx.restore();}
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
export function updateMinimapArea(label,scene,player){
 if(!label)return;
 const name=scene&&player?regionAt(scene,player.y,player.x)??"":"";
 if(label.textContent!==name)label.textContent=name;
 label.hidden=!name;
}
export class MapHUD{
 constructor(game){
  this.game=game;this.mode="area";this.dialog=document.getElementById("map-dialog");
  this.canvas=document.getElementById("rpg-map-canvas");this.title=document.getElementById("rpg-map-title");this.legend=document.getElementById("rpg-map-caption");
  this.area=document.getElementById("rpg-area-map");this.world=document.getElementById("rpg-world-map");
  this.nearby=document.getElementById("rpg-nearby-map");this.selection=document.getElementById("rpg-atlas-selection");this.travel=document.getElementById("rpg-atlas-travel");this.back=document.getElementById("rpg-atlas-return");this.mini=document.getElementById("rpg-minimap");this.miniArea=document.getElementById("rpg-minimap-area");this.nearby.onclick=()=>this.setMode("nearby");document.getElementById("rpg-minimap-button").onclick=()=>this.toggle();this.canvas.onclick=e=>{if(this.mode!=="world")this.selectAtlas(e);};this.landButton=document.createElement("button");this.landButton.type="button";this.landButton.hidden=true;this.selection.after(this.landButton);this.detail=new DetailedWorldMap(this);this.travel.onclick=()=>{if(this.selected&&this.game.expedition.enter(this.game,this.selected.x,this.selected.y))this.close();};this.back.onclick=null;
  this.area.addEventListener("click",()=>this.setMode("area"));this.world.addEventListener("click",()=>this.setMode("world"));
  document.getElementById("close-map").addEventListener("click",()=>this.dialog.close());
  this.dialog.addEventListener("close",()=>{this.questFocus=null;game.clearKeys();if(game.active&&!document.querySelector("dialog[open]"))game.canvas.focus();});
  window.addEventListener("resize",()=>{if(this.dialog.open)this.draw();});
 }
 toggle(){
  if(!this.game.active||!this.game.world||document.querySelector("dialog[open]:not(#map-dialog)"))return;
  this.game.clearKeys();if(this.dialog.open)this.dialog.close();else{this.mode="area";this.questFocus=null;this.dialog.showModal();this.draw();}
 }
 close(){if(this.dialog.open)this.dialog.close();}
 openQuestObjective(id){
  const g=this.game;
  if(!g.active||!g.world||this.dialog.open||document.querySelector("dialog[open]"))return false;
  const target=questLocations(g,g.world).find(q=>q.id===id);
  if(!target)return false;
  g.clearKeys();this.questFocus=target;this.mode="area";this.selected=null;this.dialog.showModal();this.draw();
  return true;
 }
 currentBounds(){
  const g=this.game,q=this.questFocus;
  return q&&this.mode==="area"?{world:g.world,x:Math.floor(q.x)-17,y:Math.floor(q.y)-17,width:35,height:35}:mapBounds(g.world,g.scene,g.player,this.mode);
 }
 setMode(mode){this.mode=mode;this.selected=null;this.questFocus=null;this.draw();}
 position(){const g=this.game;return g.player.mapId==="outside"?areaAtGlobal(g.player.x/g.world.tileSize,g.player.y/g.world.tileSize)??legacyArea(g.world,g.player):legacyArea(g.world,g.player);}
 selectAtlas(e){
  if(this.mode==="area"){
   const g=this.game,b=this.currentBounds(),r=this.canvas.getBoundingClientRect();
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
  for(const l of LODESTONES){const x=world?Math.floor(l.x/3):l.x-p.x+1,y=world?Math.floor(l.y/3):l.y-p.y+1;if(x<0||y<0||x>=n||y>=n)continue;ctx.fillStyle=this.game.player.lodestones?.includes(l.id)?"#f9de75":"#b9a6e8";ctx.beginPath();const cx=(x+.82)*size,cy=(y+.18)*size,r=world?3:8;ctx.moveTo(cx,cy-r);ctx.lineTo(cx+r,cy);ctx.lineTo(cx,cy+r);ctx.lineTo(cx-r,cy);ctx.closePath();ctx.fill();}
  const px=world?Math.floor(p.x/3):1,py=world?Math.floor(p.y/3):1;
  drawPlayerArrow(ctx,(px+.5)*size,(py+.5)*size,playerMapDirection(this.game.player,this.game.renderer),world?5:10);
  this.legend.textContent=world?"Gold outlines: membership territories · Pink: your region":"Farm land: green owned · yellow for sale · brown adjoining purchase required · Pink arrow: your facing direction";
  const a=this.selected;this.selection.textContent=a?a.name+" · "+areaCoordinateLabel(a)+" · "+(access(a,this.game.player)||"Open"):"";
  this.travel.hidden=true;
  this.back.hidden=true;
  if(a)selectLand(this,a.x,a.y);
 }
 drawMinimap(now){
  const g=this.game,w=g.scene,p=g.player,c=this.mini.getContext("2d"),size=6,t=w.tileSize,center=72;
  const yaw=g.renderer?.movementYaw??0,px=p.x/t,py=p.y/t;
  if(this.miniScene===w&&now-(this.lastMini??-1000)<83)return;
  // Redraw immediately when walking or turning the camera, otherwise at 5Hz.
  const moved=Math.abs(px-(this.miniX??Infinity))+Math.abs(py-(this.miniY??Infinity))>.035;
  const facingChanged=this.miniFacing!==p.facing;this.miniFacing=p.facing;
  const turned=Math.abs(Math.atan2(Math.sin(yaw-(this.miniYaw??0)),Math.cos(yaw-(this.miniYaw??0))))>.025;
  const questStamp=JSON.stringify([g.fisherQuest?.stage,g.ratQuest?.stage,g.fisherQuest?.highestClear,g.inventory?.count("broken_fishing_rod"),g.inventory?.count("repaired_fishing_rod"),g.dungeonRewards?.broken_fishing_rod,p.completedQuests,p.slimeBurrowDiscovered===true,g.featureState?.essenceQuest?.stage,g.featureState?.essenceQuest?.brokenSpindleFound,g.inventory?.count("quest_broken_focus_spindle"),g.featureState?.themePark?.stage,g.inventory?.count("rune_locator_air"),g.inventory?.count("rune_essence"),g.inventory?.count("rune_air")]);const questChanged=this.miniQuestStamp!==questStamp;this.miniQuestStamp=questStamp;
  if(!moved&&!turned&&!facingChanged&&!questChanged&&this.miniScene===w&&now-(this.lastMini??-1000)<200)return;
  updateMinimapArea(this.miniArea,w,p);
  if(this.mode==="world"&&this.canvas.offsetParent&&w.id&&now-(this.lastTrainMap??-Infinity)>1000&&g.world.railway?.size){this.lastTrainMap=now;this.detail.draw();}
  this.lastMini=now;this.miniX=px;this.miniY=py;this.miniYaw=yaw;this.miniScene=w;
  const radius=18,home=homeVector(g),v=rotateMapVector(home,yaw),marker=homeMapMarker(v,t,size,53);
  c.clearRect(0,0,144,144);c.save();c.beginPath();c.rect(0,0,144,144);c.clip();c.translate(center,center);c.rotate(-yaw);c.translate(-px*size,-py*size);
  const [x0,y0,x1,y1]=minimapTileBounds(px,py,yaw,center/size);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const tile=onFishingDock(w,x+.5,y+.5)?"B":w.visualTile?.(x,y)??w.tiles[y]?.[x];c.fillStyle=(w.essenceTrialHub?(hubSupported(x+.5,y+.5)?"#9a91ad":"#302744"):w.airSanctuary&&airRiftAt(x+.5,y+.5)?"#3e6879":w.essenceMine?(essenceSupported(x+.5,y+.5)?"#63869a":"#1c2030"):null)??sharedMapColor(w,x,y)??w.rockByTile?.[tile]?.color??(w.treeByTile?.[tile]?"#426e4b":(w.hedgeMaze&&tile==="#"?"#285c35":COLORS[tile])??(tile?"#8bb678":"#263d48"));c.fillRect(x*size,y*size,size+.15,size+.15);
  }
  for(const b of w.buildings??[]){if(Math.abs(b.x-px)>radius+(b.width??1)||Math.abs(b.y-py)>radius+(b.height??1))continue;c.fillStyle=b.id==="player-house"?"#d39b87":"#a57775";c.fillRect(b.x*size,b.y*size,b.width*size,b.height*size);}
  for(const portal of w.portals??[]){if(portal.hideMapPin)continue;if(portal.target==="slime-dungeon"&&!p.slimeBurrowDiscovered&&!p.devEditing)continue;const x=(portal.x+.5)*size,y=(portal.y+.5)*size;if(Math.abs(portal.x-px)>radius||Math.abs(portal.y-py)>radius)continue;c.fillStyle=entranceKind(portal)?"#e3aa68":/down|enter/i.test(portal.label)?"#86ceff":/up/i.test(portal.label)?"#ffd47c":"#a1f0a6";c.fillRect(x-3,y-3,6,6);c.strokeStyle="#20343c";c.strokeRect(x-3,y-3,6,6);}
  for(const a of w.railway?.values()??[]){if(Math.abs(a.x-px)>radius||Math.abs(a.y-py)>radius)continue;c.strokeStyle="#455363";c.lineWidth=2;for(const d of railPorts(a)){const [dx,dy]=[[0,-1],[1,0],[0,1],[-1,0]][d];c.beginPath();c.moveTo((a.x+.5)*size,(a.y+.5)*size);c.lineTo((a.x+.5+dx*.5)*size,(a.y+.5+dy*.5)*size);c.stroke();}if(a.id==="rail-station"){c.fillStyle="#ffd36b";c.fillRect(a.x*size,a.y*size,size,size);}}
  for(const a of liveTrains(w)){c.fillStyle="#ff7358";c.strokeStyle="#fff";c.lineWidth=1;c.beginPath();c.arc(a.x*size,a.z*size,4,0,Math.PI*2);c.fill();c.stroke();}
  c.restore();
  for(const portal of w.portals??[]){if(portal.target!=="hedge-maze")continue;const dx=(portal.x+.5-px)*size,dy=(portal.y+.5-py)*size,co=Math.cos(yaw),si=Math.sin(yaw),xx=center+dx*co+dy*si,yy=center-dx*si+dy*co;if(xx>7&&xx<137&&yy>7&&yy<137)drawMoleMarker(c,xx,yy,6);}
  // Draw quest icons in screen space so their exclamation marks remain upright.
  for(const marker of minimapQuestMarkers(g,w,px,py,yaw,size,center))drawQuestIcon(c,marker,7);
  // Pink arrow is player heading; yellow arrow is home bearing.
  drawPlayerArrow(c,center,center,playerMapDirection(p,g.renderer,yaw),7);
  if(marker){if(marker.tiles<.7){c.fillStyle="#ffdf72";c.strokeStyle="#26362a";c.lineWidth=1.5;c.beginPath();c.arc(center,center,8,0,Math.PI*2);c.stroke();}else drawHomeArrow(c,v,center,center,Math.max(13,marker.radius));}
  const runeTarget=arcaneLocatorWaypoint(g.world,p);
  if(runeTarget?.mapId===p.mapId){
   const vector=rotateMapVector({dx:runeTarget.x-p.x,dy:runeTarget.y-p.y},yaw),len=Math.hypot(vector.dx,vector.dy);
   const pathRadius=Math.min(59,Math.max(9,len/t*size));
   drawMoleMarker(c,len>.01?center+vector.dx/len*pathRadius:center,len>.01?center+vector.dy/len*pathRadius:center-7,5);
  }
  const al=document.getElementById("rpg-arcane-locator");
  if(al){const status=arcaneLocatorStatus(g);if(al.textContent!==status)al.textContent=status;al.hidden=!status;}
  const north=rotateMapVector({dx:0,dy:-1},yaw);c.fillStyle="#18382e";c.font="bold 10px system-ui";c.textAlign="center";c.textBaseline="middle";c.fillText("N",center+north.dx*63,center+north.dy*63);
  const status=document.getElementById("rpg-home-distance");if(status){const label=marker?(marker.tiles<.7?"At home":home.label+" · "+Math.max(1,Math.round(marker.tiles))+" tiles"):"Home unavailable";if(status.textContent!==label)status.textContent=label;status.hidden=!marker;}
 }

 draw(){
  this.area.setAttribute("aria-pressed",String(this.mode==="area"));this.world.setAttribute("aria-pressed",String(this.mode==="world"));this.nearby.setAttribute("aria-pressed",String(this.mode==="nearby"));
  this.travel.hidden=true;this.back.hidden=true;this.landButton.hidden=true;this.selection.textContent="";
  this.detail.controls.hidden=this.mode!=="world";this.canvas.classList.toggle("detailed-atlas",this.mode==="world");this.canvas.tabIndex=this.mode==="world"?0:-1;
  if(this.mode==="world"){this.detail.draw();return;}
  if(this.mode!=="area"){this.drawAtlas();return;}
  const g=this.game,b=this.currentBounds(),w=b.world,overview=this.mode==="world";
  const ctx=this.canvas.getContext("2d"),size=overview?Math.min(7,Math.max(3,Math.floor(400/b.height))):Math.min(24,Math.max(6,Math.floor(660/Math.max(b.width,b.height))));
  const width=b.width*size,height=b.height*size;
  this.canvas.width=width;this.canvas.height=height;
  this.area.setAttribute("aria-pressed",String(!overview));this.world.setAttribute("aria-pressed",String(overview));
  this.title.textContent=overview?"World map":w===g.world?(w.regions.find(r=>r.startY===b.y&&(r.startX??0)===b.x)?.name??w.name):w.name;
  this.canvas.setAttribute("aria-label",this.title.textContent+" showing terrain, boundaries and player position");
  for(let y=0;y<b.height;y++)for(let x=0;x<b.width;x++){
   const tile=onFishingDock(w,b.x+x+.5,b.y+y+.5)?"B":w.visualTile?.(b.x+x,b.y+y)??w.tiles[b.y+y]?.[b.x+x];ctx.fillStyle=(w.airSanctuary&&airRiftAt(b.x+x+.5,b.y+y+.5)?"#3e6879":null)??sharedMapColor(w,b.x+x,b.y+y)??w.rockByTile?.[tile]?.color??(w.treeByTile?.[tile]?"#426e4b":(w.hedgeMaze&&tile==="#"?"#285c35":COLORS[tile])??"#8bb678");ctx.fillRect(x*size,y*size,size,size);
   if(!overview){ctx.strokeStyle="#273c3430";ctx.lineWidth=.5;ctx.strokeRect(x*size+.25,y*size+.25,size-.5,size-.5);}
  }
  const label=(name,x,y)=>{
   ctx.font="bold "+(overview?10:Math.max(10,Math.min(14,size*.8)))+"px system-ui";
   ctx.textAlign="center";ctx.textBaseline="middle";
   const tw=ctx.measureText(name).width+8;ctx.fillStyle="#102b30e8";ctx.fillRect(x-tw/2,y-8,tw,16);ctx.fillStyle="#fff2d0";ctx.fillText(name,x,y);
  };
  for(const building of w.buildings??[]){
   if(building.y>=b.y+b.height||building.y+building.height<=b.y||building.x>=b.x+b.width||building.x+building.width<=b.x)continue;
   ctx.fillStyle=({shop:"#d3a05e",blacksmith:"#6c8792",forge:"#ae6650",bank:"#8da587",sawmill:"#b88650"})[building.type]??"#b97278";
   ctx.fillRect((building.x-b.x)*size,(building.y-b.y)*size,building.width*size,building.height*size);
   if(!overview)label(building.label,(building.x+building.width/2-b.x)*size,(building.y+building.height/2-b.y)*size);
  }
  if(!overview)for(const o of w.objects??[]){
   if(o.collected||isMapSign(o)||o.y<b.y||o.y>=b.y+b.height||o.x<b.x||o.x>=b.x+b.width)continue;
   ctx.fillStyle=o.type==="lodestone"?"#d8b5ff":o.type==="npc"?"#f4d393":"#f7eee0";
   ctx.beginPath();ctx.arc((o.x+.5-b.x)*size,(o.y+.5-b.y)*size,Math.max(2,size*.14),0,Math.PI*2);ctx.fill();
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
  const tracked=arcaneLocatorWaypoint(g.world,g.player,b.world.id);
  if(tracked&&b.world.id===tracked.mapId&&tracked.tileX>=b.x&&tracked.tileY>=b.y&&tracked.tileX<b.x+b.width&&tracked.tileY<b.y+b.height){
   drawMoleMarker(ctx,(tracked.tileX+.5-b.x)*size,(tracked.tileY+.5-b.y)*size,Math.max(5,size*.35));
  }
  const markers=questMarkers(g,b);
  for(const q of markers)drawQuestIcon(ctx,{...q,x:q.x*size,y:q.y*size},Math.max(8,Math.min(13,size*.43)));
  drawHomeMapKey(ctx,homeVector(g),width);
  this.canvas.setAttribute("aria-label",this.title.textContent+" showing terrain, player position"+(markers.length?", quests: "+markers.map(q=>q.name+" ("+q.status+")").join(", "):""));
  if(this.questFocus)this.title.textContent=this.questFocus.label+" · Quest objective";
  this.legend.textContent=overview?"All outdoor regions • pale lines mark borders • pink dot: "+(pos?"current building entrance":"you"):"Current area • pink arrow: your facing direction · gold arrow: home · green: trees · blue: water · tan: path · gold dots: NPCs";
  this.legend.textContent+=" · "+tileCoordinateLabel(tileCoordinates(Math.floor(g.player.x/w.tileSize),Math.floor(g.player.y/w.tileSize),g.scene===g.world?"outside":g.scene.id))+" · Click any tile for its building coordinates";
  if((w.portals??[]).some(p=>p.target==="hedge-maze"&&p.x>=b.x&&p.x<b.x+b.width&&p.y>=b.y&&p.y<b.y+b.height))this.legend.textContent+=" · Purple diamond: Mole’s Hedge Maze";
  if(markers.length)this.legend.textContent+=" · ! Quest (blue: available, yellow: active)";
 }
}
