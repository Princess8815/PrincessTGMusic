import {REGIONAL_ROUTES} from "./regional-cities.js";
import {aimMapDestination} from "./quest-tracking.js?v=coralie-catch-scene";
import {WorldMapRaster} from "./world-map-raster.js?v=map-perf-1";
import {paintSafeZones} from "./weapon-zones.js?v=map-safe-1";
import {liveTrains} from "./railway-service.js";
import {stations,railPorts} from "./railway.js";
import {playerMapDirection,drawPlayerArrow,drawHomeMapKey} from "./player-map-arrow.js";
import {homeVector} from "./combat-grounds.js";
import {tileCoordinates,tileCoordinateLabel} from "./tile-coordinates.js";
import {landState,landColor,describeLand,selectLand} from "./farm-land.js";
import {areaInfo,areaCoordinateLabel,areaColors,access,SIZE,CHUNK,LODESTONES} from "./world-atlas.js";
import {toAtlasAxis,fromAtlasAxis,HOME_X,HOME_Y,globalLodestone} from "./expedition.js";
import {questLocations,QUEST_COLORS} from "./quest-log.js";
import {ATLAS_OCEAN,MAP_STATES,mapArea,isOpenOcean,stateAt,paintAtlasEdges,mapTowns} from "./world-map-geography.js";
const categories=[["settlement","Towns","\u25c6","#ffe7ac"],["state","State borders","\u2504","#f7e7ab"],["safe","Safe zones","S","#68ead8"],["monster","Monsters","+","#ff9a5a"],["building","Buildings / villagers","D","#f6d6af"],["train","Trains","T","#ff7358"],["station","Train stations","S","#ffd36b"],["exchange","Grand Exchange","⇄","#e8c96b"],["mine","Mines","⛏","#b9c4cb"],["dungeon","Dungeons","◆","#ca91f7"],["quest","Quests","!","#ffdb74"],["anvil","Anvils","⚒","#b8d7ed"],["smeltery","Smelteries","♨","#ffad77"],["shop","Shops","$","#ffe29c"],["farm","Farm","✿","#b5e58e"],["bank","Banks","B","#92dfca"],["lodestone","Lodestones","◇","#d8c6ff"],["town","Town Hall","H","#f1b0a7"],["city","Cities and roads","◆","#ecd3a0"],["player","You","●","#ff8eb8"]];
const palette={"♠":"#c2b08a","♣":"#d68a48","♥":"#c55d49","♦":"#d9a041",":":"#797164","=":"#a18a6c",G:"#8bb678",L:"#68985c",W:"#528ba8",P:"#dbbe88",B:"#ae8c59","@":"#e8c993","~":"#dceaf0","%":"#718953","^":"#777f87","|":"#987f6b","!":"#d6a644","?":"#d6a644",F:"#c68f83",H:"#ad7977"};
export const WORLD_MAP_MAX_ZOOM=768;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ax=x=>toAtlasAxis(x,HOME_X)/CHUNK,ay=y=>toAtlasAxis(y,HOME_Y)/CHUNK;
export const WORLD_MAP_OPEN_ZOOM=55;
export function worldMapPlayer(g){
 const w=g.world,p=g.player,mapId=p.mapId??g.scene?.id;
 if(g.railRide&&g.scene?.railPosition)return {x:g.scene.railPosition.x,y:g.scene.railPosition.z,detail:"On train"};
 if(mapId==="outside"||g.scene===w)return {x:p.x/w.tileSize,y:p.y/w.tileSize,detail:"Outside"};
 const door=aimMapDestination({world:w,scene:w,player:p},{scene:mapId,label:g.scene?.name??"Current entrance"});
 const fallback=w.houseReturn??w.spawn;
 return door?{...door,detail:"Entrance to "+(g.scene?.name??"your current area")}:fallback?{x:fallback.x+.5,y:fallback.y+.5,detail:"Nearest known outdoor location"}:null;
}
export function outdoorMonsterTiles(w,b){
 const tiles=new Map(),size=w.tileSize;
 for(const e of w.enemies??[]){
  if(!(e.hp>0)||e.dummy||e.burrow||["cow","chicken","horse","range_target","range_axolotl"].includes(e.def?.appearance))continue;
  const x=Math.floor(e.x/size),y=Math.floor(e.y/size);
  if(!Number.isFinite(x)||!Number.isFinite(y)||x+1<=b.x||y+1<=b.y||x>=b.x+b.width||y>=b.y+b.height)continue;
  const id=x+","+y,entry=tiles.get(id)??{x,y,monsters:[]};
  entry.monsters.push((e.def?.name??"Monster")+(e.level?" (Lv "+e.level+")":""));tiles.set(id,entry);
 }
 return [...tiles.values()];
}
export function paintMonsterTiles(ctx,w,b,project){
 const hits=[];
 ctx.save();
 for(const e of outdoorMonsterTiles(w,b)){
  const [left,top]=project(e.x,e.y),[right,bottom]=project(e.x+1,e.y+1);
  const px=(left+right)/2,py=(top+bottom)/2,tw=right-left,th=bottom-top;
  ctx.fillStyle="#f18c41a8";ctx.strokeStyle="#753b24";ctx.lineWidth=1;
  ctx.fillRect(left,top,Math.max(2,tw),Math.max(2,th));ctx.strokeRect(left,top,Math.max(2,tw),Math.max(2,th));
  const names=[...new Set(e.monsters)];
  hits.push({type:"monster",name:names.length===1?names[0]:"Monsters",detail:e.monsters.length>1?e.monsters.length+" monsters here: "+names.join(", "):"Live monster",px,py,bounds:[left,top,right,bottom],tileX:e.x,tileY:e.y,scene:"outside",waypoint:{x:e.x+.5,y:e.y+.5,scene:"outside"}});
 }
 ctx.restore();return hits;
}
export function worldPins(g){
 const w=g.world,pins=[],add=(type,name,x,y,detail="",color=null)=>{if(Number.isFinite(x)&&Number.isFinite(y))pins.push({type,name,x:ax(x+.5),y:ay(y+.5),detail,color});};
 for(const p of w.portals??[]){const id=p.target;
  if(["slime-dungeon","rat-cellar","mining-dungeon"].includes(id))add("dungeon",id==="mining-dungeon"?"Abyssal Mines":id==="slime-dungeon"?"Slime Burrow":"Mayor's Cellar",p.x,p.y,id==="mining-dungeon"?"Members only · underground":id==="slime-dungeon"?"Fishermen's Lost Rod · underground":"Inside Town Hall · underground");
  if(id==="hedge-maze"||id==="knight-arena")add("dungeon",id==="hedge-maze"?"Mole’s Hedge Maze":"Willowfin Training Academy",p.x,p.y,id==="hedge-maze"?"Giant Mole · Mountains 47,50 · Tile 7,7 · follow the mountain road":"Bronze, iron and steel knights");
  const type={blacksmith:"anvil",forge:"smeltery",shop:"shop",sawmill:"shop",bank:"bank",townhall:"town",house:"farm"}[id];if(id==="clover-farmhouse")add("farm","Clover Farmhouse",p.x,p.y,"Private crops");if(id==="clover-barn")add("farm","Cow Barn",p.x,p.y,"Cows · milk and beef");if(id==="clover-coop")add("farm","Chicken Coop",p.x,p.y,"Chickens · meat and feathers");if(id==="ikea")add("shop","AxKEA",p.x,p.y,"Daily furniture catalog");else if(id==="sawmill")add("shop","Sawmill",p.x,p.y,"Log conversion, iron nails and construction bench");else if(type)add(type,{anvil:"Blacksmith's anvil",smeltery:"Smeltery",shop:"General store",bank:"Bank",town:"Town Hall",farm:"Farmhouse"}[type],p.x,p.y);else if(!["outside","slime-dungeon","rat-cellar","mining-dungeon","hedge-maze","knight-arena","clover-farmhouse","clover-barn","clover-coop"].includes(id)&&p.label?.startsWith("Enter "))add("building",p.label.slice(6),p.x,p.y,"Entrance");
 }
 for(const o of w.objects??[]){if(o.type==="exchange-counter")add("exchange","Grand Exchange",o.x,o.y,"Silverfin City");if(o.type==="city-bank")add("bank","Silverfin Bank",o.x,o.y,"Shared bank storage");}
 for(const m of w.mineSites??[])add("mine",m.site.name,m.x,m.y,m.site.ores.join(", "));
 const wm=w.mineSites?.find(m=>m.site.name==="Willowfin Mines");if(wm)add("dungeon","Abyssal Mines",wm.x,wm.y,"Members only · inside Willowfin Mines");
 const hall=w.portals?.find(p=>p.target==="townhall");if(hall)add("dungeon","Mayor's Cellar",hall.x,hall.y,"Enter Town Hall, then the cellar stairs.");
 const farm=w.regions?.find(r=>r.id==="farm");if(farm)add("farm","Willowfin Farm",(farm.startX+farm.endX)/2,(farm.startY+farm.endY)/2,"Farming plots");
 for(const o of w.objects??[]){if(o.id==="carpenter")add("shop","Cedar the Carpenter",o.x,o.y,"Log to plank conversion");}
 const clover=w.cloverFarm;if(clover)add("farm","Clover Farm",clover.x+10,clover.y+10,"Public livestock");
 for(const o of w.objects??[])if(o.type==="collectible-shop")add("shop",o.name??"Collectible shop",o.x,o.y,"Members only");
 for(const q of questLocations(g,w))add("quest",q.name,q.x-.5,q.y-.5,q.status+" · "+q.label,QUEST_COLORS[q.status]);
 for(const l of LODESTONES){const p=globalLodestone(l);add("lodestone",l.name,p.x,p.y,(g.player.lodestones?.includes(l.id)?"Activated":"Not activated")+(access(areaInfo(l.x,l.y),g.player)?" · "+access(areaInfo(l.x,l.y),g.player):""));}
 for(const a of stations(w))add("station",a.stationName,a.x,a.y,a.fare+" Village Coins");
 for(const city of w.regionalCities??[])add("city",city.name,city.x,city.y,city.memberOnly?"Members only · Road-connected city":"Public · Road-connected city",city.memberOnly?"#f2d583":null);
 if(w.regionalCities?.length)add("city","Silverfin City",42,-36,"Road network hub");
 for(const a of liveTrains(w))add("train",a.name,a.x-.5,a.z-.5,a.waiting?"At "+a.station.stationName+" · departs in "+Math.ceil(a.remaining)+"s":"En route to "+a.leg.to.stationName);
 for(const town of mapTowns(w))pins.push({type:"settlement",name:town.name,x:town.atlasX,y:town.atlasY,detail:townDetail(town,g.player)});
 const at=worldMapPlayer(g);if(at)add("player","Your location",at.x-.5,at.y-.5,at.detail);
 return pins;
}
function townDetail(town,player){
 return [town.state&&town.state.name+" State",access(town.area,player)||"Open"].filter(Boolean).join(" | ");
}
const pinPriority=p=>p.type==="player"?0:p.type==="settlement"||p.type==="city"?1:2;
export class DetailedWorldMap{
 constructor(hud){this.hud=hud;this.canvas=hud.canvas;this.stage=this.canvas.parentElement;this.controls=document.getElementById("world-map-controls");this.filters=document.getElementById("world-map-filters");this.enabled=new Set(categories.map(c=>c[0]));this.zoom=1;this.cx=48;this.cy=48;this.pointers=new Map();this.hits=[];
 this.terrain=new WorldMapRaster((w,x,y)=>{const tile=w.visualTile?.(x,y)??w.tiles?.[y]?.[x];return w.rockByTile?.[tile]?.color??(w.treeByTile?.[tile]?"#3e7351":palette[tile]??"#8bb678");});
 this.zoomOutput=document.getElementById("world-map-zoom");
 this.townToggle=document.getElementById("world-map-towns");this.townList=document.getElementById("world-map-town-list");
 if(this.townToggle&&this.townList)this.townToggle.onclick=()=>this.toggleTownList();
 for(const [id,name,symbol,color] of categories){const l=document.createElement("label"),input=document.createElement("input");input.type="checkbox";input.checked=true;input.onchange=()=>{if(input.checked)this.enabled.add(id);else this.enabled.delete(id);this.hud.refreshMarkerVisibility();};const s=document.createElement("span");s.textContent=symbol+" "+name;s.style.color=color;l.append(input,s);this.filters.append(l);}
 document.getElementById("world-map-all").onclick=()=>{const on=this.enabled.size!==categories.length;this.enabled=new Set(on?categories.map(c=>c[0]):[]);for(const i of this.filters.querySelectorAll("input"))i.checked=on;this.hud.refreshMarkerVisibility();};
 this.canvas.addEventListener("wheel",e=>{if(hud.mode!=="world")return;e.preventDefault();const p=this.point(e),unit=e.deltaMode===1?16:e.deltaMode===2?this.canvas.height:1;if(e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)){this.pan(-(e.deltaX||e.deltaY)*unit,e.shiftKey?0:-e.deltaY*unit);return;}this.scale(Math.exp(-clamp(e.deltaY*unit,-350,350)*.0024),p,true);},{passive:false});
 this.canvas.addEventListener("pointerdown",e=>{if(hud.mode!=="world"||e.button!==0)return;this.canvas.setPointerCapture(e.pointerId);this.canvas.focus({preventScroll:true});this.pointers.set(e.pointerId,this.point(e));if(this.pointers.size===1){this.moved=false;this.dragOrigin=this.point(e);}});
 this.canvas.addEventListener("pointermove",e=>{if(hud.mode!=="world"||!this.pointers.has(e.pointerId))return;const old=this.pointers.get(e.pointerId),p=this.point(e);this.pointers.set(e.pointerId,p);if(this.pointers.size===2){const other=[...this.pointers.entries()].find(([id])=>id!==e.pointerId)[1],before=Math.hypot(old.x-other.x,old.y-other.y),after=Math.hypot(p.x-other.x,p.y-other.y);if(before>2)this.scale(after/before,{x:(p.x+other.x)/2,y:(p.y+other.y)/2},true);this.moved=true;return;}if(this.dragOrigin&&Math.hypot(p.x-this.dragOrigin.x,p.y-this.dragOrigin.y)>3)this.moved=true;if(this.moved)this.pan(p.x-old.x,p.y-old.y);});
 this.canvas.addEventListener("pointerup",e=>{if(hud.mode!=="world")return;this.pointers.delete(e.pointerId);if(!this.moved&&!this.pointers.size)this.select(this.point(e));});this.canvas.addEventListener("pointercancel",e=>this.pointers.delete(e.pointerId));
 this.canvas.addEventListener("keydown",e=>{if(hud.mode!=="world")return;const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(d){e.preventDefault();this.cx+=d[0]*4/this.zoom;this.cy+=d[1]*4/this.zoom;this.draw();}else if(e.key==="+"||e.key==="="||e.key==="-"){e.preventDefault();this.scale(e.key==="-"?1/1.5:1.5);}});
 }
 toggleTownList(){
  const list=this.townList,open=list.hidden;
  if(open){
   const g=this.hud.game,towns=mapTowns(g.world);
   list.replaceChildren();
   for(const state of MAP_STATES){
    const local=towns.filter(t=>t.state?.id===state.id);if(!local.length)continue;
    const section=document.createElement("section"),heading=document.createElement("h3");
    heading.textContent=state.name+" State";heading.style.color=state.color;section.append(heading);
    for(const town of local){
     const button=document.createElement("button");button.type="button";button.textContent=town.name;
     button.title=townDetail(town,g.player);button.onclick=()=>this.findTown(town);
     section.append(button);
    }
    list.append(section);
   }
  }
  list.hidden=!open;this.townToggle.setAttribute("aria-expanded",String(open));
 }
 findTown(town){
  this.cx=town.atlasX;this.cy=town.atlasY;this.zoom=WORLD_MAP_OPEN_ZOOM;
  this.hud.setMarkerSettings(false);
  if(this.hud.controllerAim)this.hud.controllerAim={x:.5,y:.5};
  this.hud.landButton.hidden=true;
  this.hud.selection.textContent=[town.name,townDetail(town,this.hud.game.player),areaCoordinateLabel(town.area)].join(" | ");
  this.canvas.focus({preventScroll:true});this.draw();
 }
 centerOnWorld(x,y){this.cx=ax(x);this.cy=ay(y);this.zoom=WORLD_MAP_OPEN_ZOOM;}
 centerOnPlayer(){
  const p=worldMapPlayer(this.hud.game);if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return;
  this.cx=ax(p.x);this.cy=ay(p.y);this.zoom=WORLD_MAP_OPEN_ZOOM;
 }
 point(e){const r=this.canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*this.canvas.width/r.width,y:(e.clientY-r.top)*this.canvas.height/r.height};}
 requestDraw(){if(this.frame==null)this.frame=requestAnimationFrame(()=>{
  this.frame=null;if(!this.hud.dialog.open||this.hud.mode!=="world")return;
  this.draw();
 });}
 refineTerrain(){
  if(this.refineFrame!=null||!this.terrain.jobs.length)return;
  this.refineFrame=requestAnimationFrame(()=>{
   this.refineFrame=null;
   if(!this.hud.dialog.open||this.hud.mode!=="world")return;
   if(this.terrain.work()&&this.frame==null)this.draw();else this.refineTerrain();
  });
 }
 pan(dx,dy){if(!this.s||(!dx&&!dy))return;this.cx-=dx/this.s;this.cy-=dy/this.s;this.requestDraw();}
 scale(f,p={x:this.canvas.width/2,y:this.canvas.height/2},defer=false){
  const old=this.s||1,zoom=clamp(this.zoom*f,1,WORLD_MAP_MAX_ZOOM),ratio=zoom/this.zoom;
  if(ratio===1)return;
  this.cx+=(p.x-this.canvas.width/2)/old*(1-1/ratio);this.cy+=(p.y-this.canvas.height/2)/old*(1-1/ratio);this.zoom=zoom;
  if(defer){this.s=old*ratio;this.requestDraw();}else this.draw();
 }
 fitsViewport(){return this.s>0&&this.s*SIZE<=Math.min(this.canvas.width,this.canvas.height)+.5;}
 atlasPoint(p){return this.s>0?{x:this.cx+(p.x-this.canvas.width/2)/this.s,y:this.cy+(p.y-this.canvas.height/2)/this.s}:null;}
 select(p){
  if(this.hud.placingWaypoint){this.hud.placeOnMap(p);return;}
  if(this.hud.adminTileMode){this.hud.pickAdminTile(p);return;}
  this.hud.landButton.hidden=true;
  const near=this.hud.mapHit(p),at=this.atlasPoint(p);
  if(!at)return;
  if(near){this.hud.inspectHit(near);return;}
  const x=Math.floor(at.x),y=Math.floor(at.y),a=areaInfo(x,y);
  if(selectLand(this.hud,x,y)||!a)return;
  const gx=Math.floor(fromAtlasAxis(at.x*CHUNK,HOME_X)),gz=Math.floor(fromAtlasAxis(at.y*CHUNK,HOME_Y));
  this.hud.selection.textContent=[a.name,this.enabled.has("state")&&stateAt(x,y)?stateAt(x,y).name+" State":null,areaCoordinateLabel(a),tileCoordinateLabel(tileCoordinates(gx,gz)),access(a,this.hud.game.player)||"Open"].filter(Boolean).join(" · ");
 }
 tileScreenBounds(tile){
  const x=Math.floor(tile.x),y=Math.floor(tile.y),s=this.s??1,c=this.canvas;
  return [(ax(x)-this.cx)*s+c.width/2,(ay(y)-this.cy)*s+c.height/2,(ax(x+1)-this.cx)*s+c.width/2,(ay(y+1)-this.cy)*s+c.height/2];
 }
 draw(){
 const g=this.hud.game,w=g.world,c=this.canvas,ctx=c.getContext("2d");const W=Math.max(1,Math.floor(this.stage.clientWidth-2)),H=Math.max(220,Math.floor(window.innerHeight*(window.innerWidth<=525?.43:.60)));if(c.width!==W)c.width=W;if(c.height!==H)c.height=H;this.s=.94*Math.min(W,H)/SIZE*this.zoom;const s=this.s,overview=s<10;
 this.cx=clamp(this.cx,Math.min(48,W/2/s),Math.max(48,96-W/2/s));this.cy=clamp(this.cy,Math.min(48,H/2/s),Math.max(48,96-H/2/s));const left=this.cx-W/2/s,top=this.cy-H/2/s,X=x=>(x-left)*s,Y=y=>(y-top)*s;
 const box={left,top,right:left+W/s,bottom:top+H/s};
 ctx.fillStyle=ATLAS_OCEAN;ctx.fillRect(0,0,W,H);
 for(let y=Math.max(0,Math.floor(top));y<Math.min(96,Math.ceil(top+H/s));y++)for(let x=Math.max(0,Math.floor(left));x<Math.min(96,Math.ceil(left+W/s));x++){if(s<60&&isOpenOcean(x,y))continue;const a=mapArea(x,y);ctx.fillStyle=areaColors(a);ctx.fillRect(X(x),Y(y),s+.5,s+.5);if(a.reserved){ctx.fillStyle="#13252e40";ctx.fillRect(X(x),Y(y),s,s);}if(a.memberOnly){if(overview){ctx.fillStyle="#e7ba6023";ctx.fillRect(X(x),Y(y),s+.5,s+.5);}else{ctx.strokeStyle="#e7ba6080";ctx.lineWidth=1;ctx.strokeRect(X(x),Y(y),s,s);}}if(s>20){ctx.strokeStyle="#263e3844";ctx.strokeRect(X(x),Y(y),s,s);}}
 this.terrain.sync(w,g.player);this.terrain.paint(ctx,box,X,Y,s);this.refineTerrain();
 paintAtlasEdges(ctx,box,X,Y,s,this.enabled.has("state"));
 for(let z=51;z<=58;z++)for(let x=47;x<=51;x++){if(X(x+1)<0||X(x)>W||Y(z+1)<0||Y(z)>H)continue;const state=landState(w,x,z);ctx.fillStyle=landColor(state);ctx.globalAlpha=s>=45?.28:.8;ctx.fillRect(X(x),Y(z),s,s);ctx.globalAlpha=1;ctx.strokeStyle=landColor(state);ctx.lineWidth=2;ctx.strokeRect(X(x)+1,Y(z)+1,s-2,s-2);if(s>=28){ctx.fillStyle="#17332b";ctx.font="bold "+Math.min(13,s*.3)+"px system-ui";ctx.textAlign="center";ctx.fillText(state==="owned"?"Owned":state==="available"?"For sale":"Locked",X(x+.5),Y(z+.5),s-4);}}
 const x0=fromAtlasAxis(left*CHUNK,HOME_X),y0=fromAtlasAxis(top*CHUNK,HOME_Y),x1=fromAtlasAxis((left+W/s)*CHUNK,HOME_X),y1=fromAtlasAxis((top+H/s)*CHUNK,HOME_Y);
 const bounds={x:x0,y:y0,width:x1-x0,height:y1-y0},project=(x,y)=>[X(ax(x)),Y(ay(y))],safeHits=[];
 if(this.enabled.has("safe")||this.hud.adminTileMode)paintSafeZones(ctx,w,bounds,project,2,(r,l,t,rr,b)=>{
  safeHits.push({type:"safe",name:r.name??"Safe zone",detail:"Safe zone. Your weapon automatically sheathes here.",bounds:[l,t,rr,b],tileX:Math.floor(r.x),tileY:Math.floor(r.y),scene:"outside"});
 },this.hud.safeDraft?.rects);

 for(const b of w.buildings??[]){if(s<60)break;ctx.fillStyle="#a87969";ctx.fillRect(X(ax(b.x)),Y(ay(b.y)),(ax(b.x+b.width)-ax(b.x))*s,(ay(b.y+b.height)-ay(b.y))*s);}
 if(w.regionalCities?.length&&this.enabled.has("city")){
  const width=Math.max(1.05,Math.min(3.7,s/24));
  const traceRoads=member=>{ctx.beginPath();for(const route of REGIONAL_ROUTES){if(Boolean(route.memberOnly)!==member)continue;route.waypoints.forEach(([x,y],i)=>{const px=X(ax(x+.5)),py=Y(ay(y+.5));if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py);});}ctx.stroke();};
  ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
  ctx.strokeStyle="#493b2bb0";ctx.lineWidth=width+1.8;traceRoads(false);traceRoads(true);
  ctx.strokeStyle="#dbc091d4";ctx.lineWidth=width;traceRoads(false);
  ctx.strokeStyle="#f8d573";ctx.setLineDash([Math.max(2,width*2.3),Math.max(2,width*1.8)]);traceRoads(true);ctx.restore();
 }
 if(this.enabled.has("train")||this.enabled.has("station")){ctx.strokeStyle="#647586";ctx.lineWidth=Math.max(1,Math.min(3,s/25));for(const a of w.railway?.values()??[]){const x=X(ax(a.x+.5)),y=Y(ay(a.y+.5));if(x<-10||y<-10||x>W+10||y>H+10)continue;for(const d of railPorts(a)){const [dx,dy]=[[0,-1],[1,0],[0,1],[-1,0]][d];ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X(ax(a.x+.5+dx*.5)),Y(ay(a.y+.5+dy*.5)));ctx.stroke();}}}
 const monsterHits=s>=50&&this.enabled.has("monster")?paintMonsterTiles(ctx,w,bounds,project):[];
 this.hits=[];const occupied=[];for(const p of worldPins(g).filter(p=>this.enabled.has(p.type)&&(!overview||["player","settlement","city"].includes(p.type))&&(p.type!=="building"||s>=16)).sort((a,b)=>pinPriority(a)-pinPriority(b))){let px=X(p.x),py=Y(p.y);if(px<0||py<0||px>W||py>H)continue;const info=categories.find(c=>c[0]===p.type);if(!info)continue;
 // Separate clustered symbols in screen space while keeping their actual coordinates.
 let n=0;while(occupied.some(o=>Math.hypot(o.x-px,o.y-py)<19)&&n<12){n++;const a=n*2.4;px=X(p.x)+Math.cos(a)*Math.ceil(n/3)*17;py=Y(p.y)+Math.sin(a)*Math.ceil(n/3)*17;}if(n){ctx.strokeStyle="#f4e6bb88";ctx.beginPath();ctx.moveTo(X(p.x),Y(p.y));ctx.lineTo(px,py);ctx.stroke();}occupied.push({x:px,y:py});this.hits.push({...p,px,py,mapPoint:{x:X(p.x),y:Y(p.y)}});
 if(p.type==="player"){drawPlayerArrow(ctx,px,py,playerMapDirection(g.player,g.renderer),10);}else{ctx.fillStyle="#17333a";ctx.beginPath();ctx.arc(px,py,9,0,Math.PI*2);ctx.fill();ctx.strokeStyle=p.color??info[3];ctx.lineWidth=1.6;ctx.stroke();ctx.fillStyle=p.color??info[3];ctx.font="bold 12px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(info[2],px,py);}
 }
 // Give settlements first claim on the labels; preserve other markers for inspection.
 const labels=[];
 const drawLabel=(name,x,y,align,color,size)=>{
  ctx.font="bold "+size+"px system-ui";const width=ctx.measureText(name).width+8,h=size+6;
  const left=align==="center"?x-width/2:align==="right"?x-width:x,top=y-h/2;
  if(left<3||left+width>W-3||top<3||top+h>H-3||
    labels.some(b=>left<b.x+b.w+3&&b.x<left+width+3&&top<b.y+b.h+3&&b.y<top+h+3)||
    occupied.some(p=>p.x>left-10&&p.x<left+width+10&&p.y>top-10&&p.y<top+h+10))return false;
  labels.push({x:left,y:top,w:width,h});ctx.textAlign="left";ctx.textBaseline="middle";
  ctx.fillStyle="#102b35ed";ctx.fillRect(left,top,width,h);
  ctx.fillStyle=color;ctx.fillText(name,left+4,y);return true;
 };
 for(const p of this.hits.filter(p=>p.type==="settlement"||p.type==="city")){
  const font=W<460?10:12;
  drawLabel(p.name,p.px+12,p.py,"left","#ffe7ac",font)||
   drawLabel(p.name,p.px-12,p.py,"right","#ffe7ac",font)||
   drawLabel(p.name,p.px,p.py+21,"center","#ffe7ac",font)||
   drawLabel(p.name,p.px,p.py-21,"center","#ffe7ac",font)||
   [[-15,18,"right"],[-15,-18,"right"],[15,18,"left"],[15,-18,"left"],[0,35,"center"],[0,-35,"center"]]
    .some(([dx,dy,align])=>drawLabel(p.name,p.px+dx,p.py+dy,align,"#ffe7ac",font));
 }
 if(this.enabled.has("state")&&s<40){
  for(const state of MAP_STATES){
   const [x,y]=state.label;
   [[0,0],[0,4],[0,-4],[4,4],[-4,4],[4,-4],[-4,-4],[0,7],[-7,0],[7,0],[0,-7]].some(([dx,dy])=>
    stateAt(x+dx,y+dy)===state&&drawLabel(state.name+" State",X(x+dx),Y(y+dy),"center",state.color,W<460?9:11));
  }
 }
 if(s>=70&&this.hits.length<=32){
  for(const p of this.hits)if(p.type!=="settlement"&&p.type!=="city")
   drawLabel(p.name,p.px+12,p.py,"left","#fff1cf",11)||drawLabel(p.name,p.px-12,p.py,"right","#fff1cf",11);
 }
 this.hud.drawNavigation(ctx,w,q=>({x:X(ax(q.x)),y:Y(ay(q.y))}),W,H,this.hits);
 this.hits.push(...monsterHits,...safeHits);
 if(this.hud.adminTileMode&&this.hud.adminTile){const a=this.tileScreenBounds(this.hud.adminTile),b=this.tileScreenBounds(this.hud.adminEnd??this.hud.adminTile);const l=Math.min(a[0],b[0]),t=Math.min(a[1],b[1]),r=Math.max(a[2],b[2]),bottom=Math.max(a[3],b[3]);ctx.save();ctx.strokeStyle="#ffe599";ctx.fillStyle="#ffe59919";ctx.lineWidth=3;ctx.fillRect(l,t,r-l,bottom-t);ctx.strokeRect(l,t,r-l,bottom-t);ctx.restore();}
 if(this.enabled.has("player"))drawHomeMapKey(ctx,homeVector(g),W);
 this.hud.refreshMapAim();
 const label=Number(this.zoom.toFixed(1))+"\u00d7";if(this.zoomOutput.textContent!==label)this.zoomOutput.textContent=label;
 if(!this.described){this.described=true;this.hud.title.textContent="World map";this.canvas.setAttribute("aria-label","World map. Drag or use arrow keys to pan; scroll, pinch, or use plus and minus to zoom.");this.hud.legend.textContent="Drag to pan. Scroll or pinch to zoom. Right-click to set a waypoint. Gold diamonds: towns. Dashed lines: state borders. Zoom in for local markers. Cyan tint: safe zone. Orange tiles: monsters. Blue arrow: tracked quest. Red arrow: waypoint.";}
 }
}
