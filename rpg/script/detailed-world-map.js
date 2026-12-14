import {REGIONAL_ROUTES} from "./regional-cities.js";
import {liveTrains} from "./railway-service.js";
import {stations,railPorts} from "./railway.js";
import {playerMapDirection,drawPlayerArrow,drawHomeMapKey} from "./player-map-arrow.js";
import {homeVector} from "./combat-grounds.js";
import {tileCoordinates,tileCoordinateLabel} from "./tile-coordinates.js";
import {landState,landColor,describeLand,selectLand} from "./farm-land.js";
import {areaInfo,areaCoordinateLabel,areaColors,access,SIZE,CHUNK,LODESTONES} from "./world-atlas.js";
import {toAtlasAxis,fromAtlasAxis,HOME_X,HOME_Y,globalLodestone} from "./expedition.js";
import {questLocations,QUEST_COLORS} from "./quest-log.js";
const categories=[["train","Trains","T","#ff7358"],["station","Train stations","S","#ffd36b"],["exchange","Grand Exchange","⇄","#e8c96b"],["mine","Mines","⛏","#b9c4cb"],["dungeon","Dungeons","◆","#ca91f7"],["quest","Quests","!","#ffdb74"],["anvil","Anvils","⚒","#b8d7ed"],["smeltery","Smelteries","♨","#ffad77"],["shop","Shops","$","#ffe29c"],["farm","Farm","✿","#b5e58e"],["bank","Banks","B","#92dfca"],["lodestone","Lodestones","◇","#d8c6ff"],["town","Town Hall","H","#f1b0a7"],["city","Cities and roads","◇","#ecd3a0"],["player","You","●","#ff8eb8"]];
const palette={"♠":"#c2b08a","♣":"#d68a48","♥":"#c55d49","♦":"#d9a041",":":"#797164","=":"#a18a6c",G:"#8bb678",L:"#68985c",W:"#528ba8",P:"#dbbe88",B:"#ae8c59","@":"#e8c993","~":"#dceaf0","%":"#718953","^":"#777f87","|":"#987f6b","!":"#d6a644","?":"#d6a644",F:"#c68f83",H:"#ad7977"};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ax=x=>toAtlasAxis(x,HOME_X)/CHUNK,ay=y=>toAtlasAxis(y,HOME_Y)/CHUNK;
export function worldPins(g){
 const w=g.world,pins=[],add=(type,name,x,y,detail="",color=null)=>{if(Number.isFinite(x)&&Number.isFinite(y))pins.push({type,name,x:ax(x+.5),y:ay(y+.5),detail,color});};
 for(const p of w.portals??[]){const id=p.target;
  if(["slime-dungeon","rat-cellar","mining-dungeon"].includes(id))add("dungeon",id==="mining-dungeon"?"Abyssal Mines":id==="slime-dungeon"?"Slime Burrow":"Mayor's Cellar",p.x,p.y,id==="mining-dungeon"?"Members only · underground":id==="slime-dungeon"?"Fishermen's Lost Rod · underground":"Inside Town Hall · underground");
  if(id==="hedge-maze"||id==="knight-arena")add("dungeon",id==="hedge-maze"?"Mole’s Hedge Maze":"Willowfin Training Academy",p.x,p.y,id==="hedge-maze"?"Giant Mole · Mountains 47,50 · Tile 7,7 · follow the mountain road":"Bronze, iron and steel knights");
  const type={blacksmith:"anvil",forge:"smeltery",shop:"shop",sawmill:"shop",bank:"bank",townhall:"town",house:"farm"}[id];if(id==="clover-farmhouse")add("farm","Clover Farmhouse",p.x,p.y,"Private crops");if(id==="clover-barn")add("farm","Cow Barn",p.x,p.y,"Cows · milk and beef");if(id==="clover-coop")add("farm","Chicken Coop",p.x,p.y,"Chickens · meat and feathers");if(id==="ikea")add("shop","AxKEA",p.x,p.y,"Daily furniture catalog");else if(id==="sawmill")add("shop","Sawmill",p.x,p.y,"Log conversion, iron nails and construction bench");else if(type)add(type,{anvil:"Blacksmith's anvil",smeltery:"Smeltery",shop:"General store",bank:"Bank",town:"Town Hall",farm:"Farmhouse"}[type],p.x,p.y);
 }
 for(const o of w.objects??[]){if(o.type==="exchange-counter")add("exchange","Grand Exchange",o.x,o.y,"Silverfin City");if(o.type==="city-bank")add("bank","Silverfin Bank",o.x,o.y,"Shared bank storage");}
 for(const m of w.mineSites??[])add("mine",m.site.name,m.x,m.y,m.site.ores.join(", "));
 const wm=w.mineSites?.find(m=>m.site.name==="Willowfin Mines");if(wm)add("dungeon","Abyssal Mines",wm.x,wm.y,"Members only · inside Willowfin Mines");
 const hall=w.portals?.find(p=>p.target==="townhall");if(hall)add("dungeon","Mayor's Cellar",hall.x,hall.y,"Enter Town Hall, then the cellar stairs.");
 const farm=w.regions.find(r=>r.id==="farm");if(farm)add("farm","Willowfin Farm",(farm.startX+farm.endX)/2,(farm.startY+farm.endY)/2,"Farming plots");
 for(const o of w.objects??[]){if(o.id==="carpenter")add("shop","Cedar the Carpenter",o.x,o.y,"Log to plank conversion");if(o.id==="chicken-farm-sign")add("farm","Clover Farm",o.x,o.y,"Chicken farm");}
 for(const o of w.objects??[])if(o.type==="collectible-shop")add("shop",o.name??"Collectible shop",o.x,o.y,"Members only");
 for(const q of questLocations(g,w))add("quest",q.name,q.x-.5,q.y-.5,q.status+" · "+q.label,QUEST_COLORS[q.status]);
 for(const l of LODESTONES){const p=globalLodestone(l);add("lodestone",l.name,p.x,p.y,(g.player.lodestones?.includes(l.id)?"Activated":"Not activated")+(access(areaInfo(l.x,l.y),g.player)?" · "+access(areaInfo(l.x,l.y),g.player):""));}
 for(const a of stations(w))add("station",a.stationName,a.x,a.y,a.fare+" Village Coins");
 for(const city of w.regionalCities??[])add("city",city.name,city.x,city.y,city.memberOnly?"Members only · Road-connected city":"Public · Road-connected city",city.memberOnly?"#f2d583":null);
 if(w.regionalCities?.length)add("city","Silverfin City",42,-36,"Road network hub");
 for(const a of liveTrains(w))add("train",a.name,a.x-.5,a.z-.5,a.waiting?"At "+a.station.stationName+" · departs in "+Math.ceil(a.remaining)+"s":"En route to "+a.leg.to.stationName);
 const p=g.player,at=g.railRide&&g.scene.railPosition?{x:g.scene.railPosition.x-.5,y:g.scene.railPosition.z-.5}:p.mapId==="outside"?{x:p.x/w.tileSize-.5,y:p.y/w.tileSize-.5}:w.returnPoints[p.mapId];if(at)add("player","Your location",at.x,at.y,p.mapId==="outside"?"Outside":"Current entrance");
 return pins;
}
export class DetailedWorldMap{
 constructor(hud){this.hud=hud;this.canvas=hud.canvas;this.stage=this.canvas.parentElement;this.controls=document.getElementById("world-map-controls");this.filters=document.getElementById("world-map-filters");this.enabled=new Set(categories.map(c=>c[0]));this.zoom=1;this.cx=48;this.cy=48;this.pointers=new Map();this.hits=[];
 for(const [id,name,symbol,color] of categories){const l=document.createElement("label"),input=document.createElement("input");input.type="checkbox";input.checked=true;input.onchange=()=>{if(input.checked)this.enabled.add(id);else this.enabled.delete(id);this.draw();};const s=document.createElement("span");s.textContent=symbol+" "+name;s.style.color=color;l.append(input,s);this.filters.append(l);}
 document.getElementById("world-map-plus").onclick=()=>this.scale(1.5);document.getElementById("world-map-minus").onclick=()=>this.scale(1/1.5);document.getElementById("world-map-reset").onclick=()=>{this.zoom=1;this.cx=this.cy=48;this.draw();};document.getElementById("world-map-center").onclick=()=>{const p=worldPins(hud.game).find(p=>p.type==="player");if(p){this.cx=p.x;this.cy=p.y;this.zoom=Math.max(this.zoom,12);this.draw();}};
 document.getElementById("world-map-all").onclick=()=>{const on=this.enabled.size!==categories.length;this.enabled=new Set(on?categories.map(c=>c[0]):[]);for(const i of this.filters.querySelectorAll("input"))i.checked=on;this.draw();};
 this.canvas.addEventListener("wheel",e=>{if(hud.mode!=="world")return;e.preventDefault();const p=this.point(e);this.scale(Math.exp(-e.deltaY*.0015),p);},{passive:false});
 this.canvas.addEventListener("pointerdown",e=>{if(hud.mode!=="world")return;this.canvas.setPointerCapture(e.pointerId);this.pointers.set(e.pointerId,this.point(e));this.moved=false;});
 this.canvas.addEventListener("pointermove",e=>{if(hud.mode!=="world"||!this.pointers.has(e.pointerId))return;const old=this.pointers.get(e.pointerId),p=this.point(e);this.pointers.set(e.pointerId,p);if(this.pointers.size===2){const other=[...this.pointers.entries()].find(([id])=>id!==e.pointerId)[1],before=Math.hypot(old.x-other.x,old.y-other.y),after=Math.hypot(p.x-other.x,p.y-other.y);if(before>2)this.scale(after/before,{x:(p.x+other.x)/2,y:(p.y+other.y)/2});this.moved=true;return;}if(Math.hypot(p.x-old.x,p.y-old.y)>1)this.moved=true;this.cx-=(p.x-old.x)/this.s;this.cy-=(p.y-old.y)/this.s;this.draw();});
 this.canvas.addEventListener("pointerup",e=>{if(hud.mode!=="world")return;this.pointers.delete(e.pointerId);if(!this.moved&&!this.pointers.size)this.select(this.point(e));});this.canvas.addEventListener("pointercancel",e=>this.pointers.delete(e.pointerId));
 this.canvas.addEventListener("keydown",e=>{if(hud.mode!=="world")return;const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(d){e.preventDefault();this.cx+=d[0]*4/this.zoom;this.cy+=d[1]*4/this.zoom;this.draw();}else if(e.key==="+"||e.key==="="||e.key==="-"){e.preventDefault();this.scale(e.key==="-"?1/1.5:1.5);}});
 }
 point(e){const r=this.canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*this.canvas.width/r.width,y:(e.clientY-r.top)*this.canvas.height/r.height};}
 scale(f,p={x:this.canvas.width/2,y:this.canvas.height/2}){const old=this.s||1,zoom=clamp(this.zoom*f,1,96),ratio=zoom/this.zoom;this.cx+=(p.x-this.canvas.width/2)/old*(1-1/ratio);this.cy+=(p.y-this.canvas.height/2)/old*(1-1/ratio);this.zoom=zoom;this.draw();}
 select(p){this.hud.landButton.hidden=true;const lx=Math.floor(this.cx+(p.x-this.canvas.width/2)/this.s),lz=Math.floor(this.cy+(p.y-this.canvas.height/2)/this.s);if(selectLand(this.hud,lx,lz))return;const near=this.hits.filter(h=>Math.hypot(h.px-p.x,h.py-p.y)<13).sort((a,b)=>Math.hypot(a.px-p.x,a.py-p.y)-Math.hypot(b.px-p.x,b.py-p.y))[0];if(near){this.hud.selection.textContent=near.name+" · "+areaCoordinateLabel({x:Math.floor(near.x),y:Math.floor(near.y)})+(near.detail?" · "+near.detail:"");return;}const x=Math.floor(this.cx+(p.x-this.canvas.width/2)/this.s),y=Math.floor(this.cy+(p.y-this.canvas.height/2)/this.s),a=areaInfo(x,y);if(a){const gx=Math.floor(fromAtlasAxis((this.cx+(p.x-this.canvas.width/2)/this.s)*CHUNK,HOME_X)),gz=Math.floor(fromAtlasAxis((this.cy+(p.y-this.canvas.height/2)/this.s)*CHUNK,HOME_Y));this.hud.selection.textContent=a.name+" · "+areaCoordinateLabel(a)+" · "+tileCoordinateLabel(tileCoordinates(gx,gz))+" · "+(access(a,this.hud.game.player)||"Open");}}
 draw(){
 const g=this.hud.game,w=g.world,c=this.canvas,ctx=c.getContext("2d");const W=Math.max(280,Math.floor(this.stage.clientWidth-4)),H=Math.max(220,Math.min(650,Math.floor(window.innerHeight*.61)));c.width=W;c.height=H;this.s=Math.min(W,H)/SIZE*this.zoom;const s=this.s;
 this.cx=clamp(this.cx,Math.min(48,W/2/s),Math.max(48,96-W/2/s));this.cy=clamp(this.cy,Math.min(48,H/2/s),Math.max(48,96-H/2/s));const left=this.cx-W/2/s,top=this.cy-H/2/s,X=x=>(x-left)*s,Y=y=>(y-top)*s;
 ctx.fillStyle="#18333d";ctx.fillRect(0,0,W,H);
 for(let y=Math.max(0,Math.floor(top));y<Math.min(96,Math.ceil(top+H/s));y++)for(let x=Math.max(0,Math.floor(left));x<Math.min(96,Math.ceil(left+W/s));x++){const a=areaInfo(x,y);ctx.fillStyle=areaColors(a);ctx.fillRect(X(x),Y(y),s+.5,s+.5);if(a.reserved){ctx.fillStyle="#13252e40";ctx.fillRect(X(x),Y(y),s,s);}if(a.memberOnly){ctx.strokeStyle="#e7ba6080";ctx.lineWidth=1;ctx.strokeRect(X(x),Y(y),s,s);}if(s>20){ctx.strokeStyle="#263e3844";ctx.strokeRect(X(x),Y(y),s,s);}}
 // Use actual world tiles at close zoom, including procedural terrain and harvested resources.
 if(s>=45){const x0=Math.floor(fromAtlasAxis(Math.max(0,left)*CHUNK,HOME_X)),x1=Math.ceil(fromAtlasAxis(Math.min(96,left+W/s)*CHUNK,HOME_X));const y0=Math.floor(fromAtlasAxis(Math.max(0,top)*CHUNK,HOME_Y)),y1=Math.ceil(fromAtlasAxis(Math.min(96,top+H/s)*CHUNK,HOME_Y));for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const tile=w.visualTile?.(x,y)??w.tiles[y]?.[x];ctx.fillStyle=w.rockByTile?.[tile]?.color??(w.treeByTile?.[tile]?"#3e7351":palette[tile]??"#8bb678");ctx.fillRect(X(ax(x)),Y(ay(y)),(ax(x+1)-ax(x))*s+.5,(ay(y+1)-ay(y))*s+.5);}}
 for(let z=51;z<=58;z++)for(let x=47;x<=51;x++){if(X(x+1)<0||X(x)>W||Y(z+1)<0||Y(z)>H)continue;const state=landState(w,x,z);ctx.fillStyle=landColor(state);ctx.globalAlpha=s>=45?.28:.8;ctx.fillRect(X(x),Y(z),s,s);ctx.globalAlpha=1;ctx.strokeStyle=landColor(state);ctx.lineWidth=2;ctx.strokeRect(X(x)+1,Y(z)+1,s-2,s-2);if(s>=28){ctx.fillStyle="#17332b";ctx.font="bold "+Math.min(13,s*.3)+"px system-ui";ctx.textAlign="center";ctx.fillText(state==="owned"?"Owned":state==="available"?"For sale":"Locked",X(x+.5),Y(z+.5),s-4);}}
 for(const b of w.buildings??[]){if(s<45)break;ctx.fillStyle="#a87969";ctx.fillRect(X(ax(b.x)),Y(ay(b.y)),(ax(b.x+b.width)-ax(b.x))*s,(ay(b.y+b.height)-ay(b.y))*s);}
 if(w.regionalCities?.length&&this.enabled.has("city")){
  const width=Math.max(1.05,Math.min(3.7,s/24));
  const traceRoads=member=>{ctx.beginPath();for(const route of REGIONAL_ROUTES){if(Boolean(route.memberOnly)!==member)continue;route.waypoints.forEach(([x,y],i)=>{const px=X(ax(x+.5)),py=Y(ay(y+.5));if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py);});}ctx.stroke();};
  ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
  ctx.strokeStyle="#493b2bb0";ctx.lineWidth=width+1.8;traceRoads(false);traceRoads(true);
  ctx.strokeStyle="#dbc091d4";ctx.lineWidth=width;traceRoads(false);
  ctx.strokeStyle="#f8d573";ctx.setLineDash([Math.max(2,width*2.3),Math.max(2,width*1.8)]);traceRoads(true);ctx.restore();
 }
 if(this.enabled.has("train")||this.enabled.has("station")){ctx.strokeStyle="#647586";ctx.lineWidth=Math.max(1,Math.min(3,s/25));for(const a of w.railway?.values()??[]){const x=X(ax(a.x+.5)),y=Y(ay(a.y+.5));if(x<-10||y<-10||x>W+10||y>H+10)continue;for(const d of railPorts(a)){const [dx,dy]=[[0,-1],[1,0],[0,1],[-1,0]][d];ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X(ax(a.x+.5+dx*.5)),Y(ay(a.y+.5+dy*.5)));ctx.stroke();}}}
 this.hits=[];const occupied=[];for(const p of worldPins(g).filter(p=>this.enabled.has(p.type))){let px=X(p.x),py=Y(p.y);if(px<0||py<0||px>W||py>H)continue;const info=categories.find(c=>c[0]===p.type);if(!info)continue;
 // Separate clustered symbols in screen space while keeping their actual coordinates.
 let n=0;while(occupied.some(o=>Math.hypot(o.x-px,o.y-py)<19)&&n<12){n++;const a=n*2.4;px=X(p.x)+Math.cos(a)*Math.ceil(n/3)*17;py=Y(p.y)+Math.sin(a)*Math.ceil(n/3)*17;}if(n){ctx.strokeStyle="#f4e6bb88";ctx.beginPath();ctx.moveTo(X(p.x),Y(p.y));ctx.lineTo(px,py);ctx.stroke();}occupied.push({x:px,y:py});this.hits.push({...p,px,py});
 if(p.type==="player"){drawPlayerArrow(ctx,px,py,playerMapDirection(g.player,g.renderer),10);}else{ctx.fillStyle="#17333a";ctx.beginPath();ctx.arc(px,py,9,0,Math.PI*2);ctx.fill();ctx.strokeStyle=p.color??info[3];ctx.lineWidth=1.6;ctx.stroke();ctx.fillStyle=p.color??info[3];ctx.font="bold 12px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(info[2],px,py);}
 if(s>=70){ctx.font="11px system-ui";ctx.textAlign="left";ctx.fillStyle="#142e35e8";ctx.fillRect(px+11,py-8,ctx.measureText(p.name).width+6,16);ctx.fillStyle="#fff1cf";ctx.fillText(p.name,px+14,py);}
 }
 drawHomeMapKey(ctx,homeVector(g),W);
 document.getElementById("world-map-zoom").textContent=Math.round(this.zoom*100)+"%";this.hud.title.textContent="World map";this.hud.legend.textContent="Pink arrow: facing · Gold arrow: home · Drag to pan · Scroll or pinch to zoom · Click farm parcels to buy · Green: owned · Yellow: for sale · Brown: adjoining purchase required · Dashed gold roads: members only";
 }
}
