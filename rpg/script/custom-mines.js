import {roomWall,roomWet,roomDry,installRoomTerrain,waterEscapes} from "./room-terrain.js";
// Staff-authored mines. All geometry and resources are reconstructed from the shared edit log.
import {quarterTurn,rotateOffset} from "./asset-rotation.js";
import {initializeRocks} from "./rock-system.js";
import {editedGrassTile,editedWaterTile,installTerrainWater} from "./terrain-brush.js";
export const MINE_SIZE=75,MODULE=5,START=35,MAX_FLOORS=20;
export const SURFACE_IDS=["custom-excavation","custom-hillside"];
export const isSurfaceMine=a=>a?.kind==="mine"&&SURFACE_IDS.includes(a.id);
export const mineKey=(x,y)=>x+","+y;
export const dimensions=(w,h)=>Number.isInteger(w)&&Number.isInteger(h)&&w>=3&&w<=12&&h>=3&&h<=12;
export const moduleAnchor=(x,y)=>({x:Math.floor(x/MODULE)*MODULE,y:Math.floor(y/MODULE)*MODULE});
export const floorId=(uid,n)=>"ore-mine-custom-"+uid+"-"+n;
const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
const names={straight:"Straight tunnel",corner:"L-shaped tunnel",tee:"T-junction",cross:"Cross junction",room:"Room",ladder:"Ladder down",boss:"Abyssal dungeon entrance"};
const ports={straight:[0,2],corner:[0,1],tee:[0,1,2],cross:[0,1,2,3],room:[0,1,2,3]};
const sidePorts=(id,r)=>ports[id]?.map(d=>quarterTurn(d+r))??[];
export function mineCatalogue(w){
 if(w.customMineFloor)return [
  {name:"Tunnels & rooms",items:[...Object.keys(ports).map(id=>({kind:"mine-piece",id:"free-"+id,name:names[id],w:MODULE,h:MODULE,rotation:0,entries:[]})),{kind:"mine-piece",id:"fill",name:"Fill cave (1 tile)",w:1,h:1,rotation:0,entries:[]}]},
  {name:"Ladders & entrances",items:["ladder","boss"].map(id=>({kind:"mine-piece",id,name:names[id],w:1,h:1,rotation:0,entries:[]}))},
  {name:"Rocks & ores",items:Object.entries(w.rockTypes??{}).map(([id,r])=>({kind:"rock",id,name:r.name??id,w:1,h:1,rotation:0,entries:[]}))}
 ];
 return [{kind:"mine",id:"custom-excavation",name:"Ground excavation (5 × 5)",w:5,h:5,rotation:0,shaft:true,entries:[]},{kind:"mine",id:"custom-hillside",name:"Mountain mine entrance",w:1,h:1,rotation:null,shaft:false,entries:[]}];
}
export function pitPoints(m){
 const {x,y,w,h}=m,r=quarterTurn(m.rotation),mx=x+Math.floor(w/2),my=y+Math.floor(h/2);
 // Door opposite the ladder, both on actual floor tiles at the edge.
 if(r===0)return {rim:{x:mx,y:y+h},ladder:{x:mx,y:y+h-1},door:{x:mx,y},dir:[0,-1]};
 if(r===1)return {rim:{x:x-1,y:my},ladder:{x,y:my},door:{x:x+w-1,y:my},dir:[1,0]};
 if(r===2)return {rim:{x:mx,y:y-1},ladder:{x:mx,y},door:{x:mx,y:y+h-1},dir:[0,1]};
 return {rim:{x:x+w,y:my},ladder:{x:x+w-1,y:my},door:{x,y:my},dir:[-1,0]};
}
// Shared by the visible woodwork and the character that climbs it.
export function pitLadderGeometry(m){
 const q=pitPoints(m),[dx,dz]=q.dir;
 const x=q.ladder.x+.5-dx*.40,z=q.ladder.y+.5-dz*.40;
 return {x,z,dx,dz,bodyX:x+dx*.36,bodyZ:z+dz*.36,rim:q.rim,foot:q.ladder,bottom:m.bottom};
}
// Same deterministic rounded, uneven boundary for rendering and collision.
export function pitRimPoint(m,x,z){
 if(m.id!=="custom-excavation")return [x,z];
 const a=x-m.x,b=z-m.y,W=m.w,H=m.h,eps=1e-6;
 const q=pitPoints(m),door=q.door,lad=q.ladder;
 const shape=(t,n,seed)=>.10+.15*(.5+.5*Math.sin(t*1.77+seed))+.10*Math.max(0,1-Math.min(t,n-t)/.8);
 const keep=(px,pz)=>Math.min(1,Math.max(0,(Math.min(Math.hypot(px-door.x-.5,pz-door.y-.5),Math.hypot(px-lad.x-.5,pz-lad.y-.5))-.74)/.65));
 const weight=keep(x,z);
 return [x+(Math.abs(a)<eps?shape(b,H,m.x):Math.abs(a-W)<eps?-shape(b,H,m.y+3):0)*weight,z+(Math.abs(b)<eps?shape(a,W,m.y):Math.abs(b-H)<eps?-shape(a,W,m.x+5):0)*weight];
}
const rimCache=new WeakMap();
export function pitPolygon(m){
 let ring=rimCache.get(m);if(ring)return ring;ring=[];
 for(let k=0;k<m.w*4;k++)ring.push(pitRimPoint(m,m.x+k/4,m.y));
 for(let k=0;k<m.h*4;k++)ring.push(pitRimPoint(m,m.x+m.w,m.y+k/4));
 for(let k=0;k<m.w*4;k++)ring.push(pitRimPoint(m,m.x+m.w-k/4,m.y+m.h));
 for(let k=0;k<m.h*4;k++)ring.push(pitRimPoint(m,m.x,m.y+m.h-k/4));
 rimCache.set(m,ring);return ring;
}
export function pitContains(m,x,z){
 if(x<=m.x||z<=m.y||x>=m.x+m.w||z>=m.y+m.h)return false;
 if(x>m.x+.36&&z>m.y+.36&&x<m.x+m.w-.36&&z<m.y+m.h-.36)return true;
 let inside=false;const ring=pitPolygon(m);
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[c,d]=ring[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;}return inside;
}
export function pitAt(w,x,z){
 if(w.id!=="outside")return null;
 for(const m of w.customMines?.values()??[])if(m.id==="custom-excavation"&&pitContains(m,x,z))return m;
 return null;
}
export function mineCut(m){return m.id==="custom-excavation"?m:m.wall?.cut?{...m.wall.cut,uid:m.uid,id:m.id}:null;}
export function mineCutAt(w,x,z){if(w.id!=="outside")return null;for(const m of w.customMines?.values()??[]){const c=mineCut(m);if(c&&(c.id==="custom-excavation"?pitContains(c,x,z):x>c.x&&z>c.y&&x<c.x+c.w&&z<c.y+c.h))return c;}return null;}
export function surfaceMineAt(w,x,y){
 for(const m of w.customMines?.values()??[]){
  if(m.id==="custom-excavation"&&x>=m.x&&y>=m.y&&x<m.x+m.w&&y<m.y+m.h||m.id==="custom-hillside"&&(m.wall?.cut?x>=m.wall.cut.x&&y>=m.wall.cut.y&&x<m.wall.cut.x+m.wall.cut.w&&y<m.wall.cut.y+m.wall.cut.h:x===m.x&&y===m.y)){
   return {...m,kind:"mine",source:m.uid,shaft:m.id==="custom-excavation",name:m.name,entries:m.id==="custom-excavation"?[pitPoints(m).door,pitPoints(m).ladder]:[{x:m.x,y:m.y}]};
  }
 }
 return null;
}
export function pitCollision(w,x,z,r,fx,fz,allowDrop=false){
 if(w.id!=="outside"||!w.customMines?.size)return false;
 const m=pitAt(w,x,z),from=Number.isFinite(fx)&&Number.isFinite(fz)?pitAt(w,fx,fz):m;
 // A deliberate jump may cross inward, never through the wall from below.
 if(from!==m&&(!allowDrop||from))return true;
 for(const dx of [-r,r])for(const dz of [-r,r]){const corner=pitAt(w,x+dx,z+dz);if(corner!==m&&(!allowDrop||corner&&m||!m&&from))return true;}
 // A mountainside recess has only one open end. Block its other three faces.
 for(const mine of w.customMines.values()){if(mine.id!=="custom-hillside"||!mine.wall?.cut)continue;const c=mine.wall.cut;
  const walls=[[c.x,c.y,c.x+c.w,c.y],[c.x+c.w,c.y,c.x+c.w,c.y+c.h],[c.x,c.y+c.h,c.x+c.w,c.y+c.h],[c.x,c.y,c.x,c.y+c.h]];
  for(let i=0;i<4;i++){if(i===c.openSide)continue;const [a,b,d,e]=walls[i];if(x+r>a&&x-r<d&&z+r>b&&z-r<e)return true;}
 }
 return false;
}
export function cutFloor(c,x,z){if(!c.front)return c.bottom;const side=c.openSide,along=side===0?z-c.y:side===1?c.x+c.w-x:side===2?c.y+c.h-z:x-c.x,cross=side%2?z-c.y:x-c.x,u=Math.max(0,Math.min(4,cross*4)),i=Math.min(3,Math.floor(u)),edge=c.front[i]+(c.front[i+1]-c.front[i])*(u-i);return edge+(c.bottom-edge)*Math.max(0,Math.min(1,along));}
export function floorHeight(w,x,z){const c=mineCutAt(w,x,z);return c?cutFloor(c,x,z):null;}
export function minePortalAllowed(scene,p,portal){
 if(portal.devMountainMine)return mineCutAt(scene,p.x/scene.tileSize,p.y/scene.tileSize)?.uid===portal.customMine;
 if(!portal.customPitSide)return true;
 const pit=pitAt(scene,p.x/scene.tileSize,p.y/scene.tileSize);
 return portal.customPitSide==="surface"?!pit:pit?.uid===portal.customMine;
}
function floorScene(root,m,n,uid){
 const id=floorId(m.uid,uid),floor={id,name:m.name+" · Floor "+n,mine:true,customMineFloor:true,mineUid:m.uid,floorNumber:n,paidRequired:m.paidRequired,elevation:-n,width:MINE_SIZE,height:MINE_SIZE,tileSize:root.tileSize,tiles:Array.from({length:MINE_SIZE},()=>"#".repeat(MINE_SIZE)),items:root.items,spawn:{x:START+2,y:START+2},objects:[],portals:[],regions:[{id:"mines",name:m.name,startX:0,endX:MINE_SIZE,startY:0,endY:MINE_SIZE}],trees:new Map(),treeTypes:root.treeTypes??{},treeByTile:root.treeByTile??Object.fromEntries(Object.entries(root.treeTypes??{}).map(([id,t])=>[t.tile,{...t,id}])),monsters:root.monsters??{},originalMineTrees:new Map(),assetPaths:new Map(),sharedLandscape:new Map(),assetResources:new Map(),buildings:[],furniture:[],enemySpawns:[],enemies:[],pieces:new Map(),assetRevision:0};
 floor.pieces.set(mineKey(START,START),{id:"room",x:START,y:START,rotation:0,source:"start",locked:true});
 installTerrainWater(floor);floor.visualTile=(x,y)=>{const t=floor.tiles[y]?.[x];return t===undefined?t:roomWet(floor.roomTerrain?.get(mineKey(x,y)))?"W":editedGrassTile(floor,x,y,editedWaterTile(floor,x,y,t));};
 rebuildFloor(floor,root.rockTypes);root.interiors[id]=floor;return floor;
}
export function moduleOpen(piece,i,j){
 const p=sidePorts(piece.id,piece.rotation),core=i>=1&&i<=3&&j>=1&&j<=3;
 if(core)return true;
 if(piece.id==="room")return true;
 return j===0&&i>=1&&i<=3&&p.includes(0)||i===4&&j>=1&&j<=3&&p.includes(1)||j===4&&i>=1&&i<=3&&p.includes(2)||i===0&&j>=1&&j<=3&&p.includes(3);
}
function connected(pieces){
 const start=mineKey(START,START);if(!pieces.has(start))return false;
 const visited=new Set([start]),queue=[pieces.get(start)];
 while(queue.length){const p=queue.shift();for(const d of sidePorts(p.id,p.rotation)){const [dx,dy]=dirs[d],k=mineKey(p.x+dx*MODULE,p.y+dy*MODULE),n=pieces.get(k);if(n&&!visited.has(k)&&sidePorts(n.id,n.rotation).includes((d+2)%4)){visited.add(k);queue.push(n);}}}
 return visited.size===pieces.size;
}
function gridFor(pieces,overrides){
 const rows=Array.from({length:MINE_SIZE},()=>Array(MINE_SIZE).fill("#"));
 for(const p of pieces.values())for(let j=0;j<MODULE;j++)for(let i=0;i<MODULE;i++)if(moduleOpen(p,i,j))rows[p.y+j][p.x+i]=":";
 for(const [k,t] of overrides??[]){const [x,y]=k.split(",").map(Number);rows[y][x]=t;}
 return rows;
}
export function alignCaveExit(f){
 const p=f.portals.find(p=>p.target==="outside"&&!p.customPiece);if(!p)return;
 const options=[];
 for(let y=1;y<f.height-1;y++)for(let x=1;x<f.width-1;x++){
  if(f.originalMineTiles?.[y]?.[x]!==":"||f.portals.some(q=>q!==p&&q.x===x&&q.y===y)||f.buildings.some(b=>x>=b.x&&x<b.x+b.width&&y>=b.y&&y<b.y+b.height)||f.objects.some(o=>o.assetId&&Math.floor(o.x)===x&&Math.floor(o.y)===y)||f.sharedLandscape?.has(mineKey(x,y)))continue;
  for(const [dx,dz] of dirs)if(f.tiles[y+dz]?.[x+dx]==="#")options.push({x,y,dx,dz,d:Math.hypot(x-p.x,y-p.y)+(dz===1?0:.05)});
 }
 options.sort((a,b)=>a.d-b.d);
 if(options.length){const {x,y,dx,dz}=options[0];Object.assign(p,{x,y,caveExit:{dx,dz}});}
 else delete p.caveExit;
}
function rebuildFloor(floor,types){
 const rows=gridFor(floor.pieces,floor.caveOverrides),previous=floor.originalMineRocks??new Map(),old=floor.rocks??new Map();
 for(const r of previous.values())if(rows[r.y]?.[r.x]===":")rows[r.y][r.x]=types[r.type].tile;
 floor.tiles=rows.map(r=>r.join(""));initializeRocks(floor,types);
 for(const [k,r] of floor.originalMineTrees??[]){if(floor.originalMineTiles[r.y]?.[r.x]!==":")continue;const t=floor.treeTypes[r.type]?.tile;if(t){setOriginal(floor,r.x,r.y,t);if(floor.trees.has(k))setTile(floor,r.x,r.y,t);}}
 // Preserve character-local depletion and partial damage during live staff edits.
 for(const [k,r] of previous){if(!floor.originalMineRocks.has(k))continue;const live=old.get(k);if(live)floor.rocks.get(k).remaining=live.remaining;else{floor.rocks.delete(k);setTile(floor,r.x,r.y,":");}}
 alignCaveExit(floor);floor.assetRevision++;
}
function setTile(f,x,y,t){const row=f.tiles[y];f.tiles[y]=row.slice(0,x)+t+row.slice(x+1);}
function setOriginal(f,x,y,t){const row=f.originalMineTiles[y];f.originalMineTiles[y]=row.slice(0,x)+t+row.slice(x+1);}
function openTile(f,x,y){return f.originalMineTiles?.[y]?.[x]===":";}
function occupied(f,x,y){return f.portals.some(p=>p.x===x&&p.y===y)||f.originalMineRocks?.has(mineKey(x,y));}
export function undergroundAssetAt(f,x,y,includeModule=true){
 const portal=f.portals.find(p=>p.x===x&&p.y===y&&p.customPiece);
 if(portal)return {kind:"mine-piece",id:portal.customPiece,name:names[portal.customPiece],source:portal.assetId,x,y,w:1,h:1,rotation:0,entries:[]};
 const rock=f.originalMineRocks?.get(mineKey(x,y));if(rock)return {kind:"rock",id:rock.type,name:rock.name,source:mineKey(x,y),x,y,w:1,h:1,rotation:0,entries:[]};
 if(!includeModule)return null;
 const a=moduleAnchor(x,y),piece=f.pieces.get(mineKey(a.x,a.y));return piece&&!piece.locked?{kind:"mine-piece",id:piece.id,name:names[piece.id],source:piece.source,x:piece.x,y:piece.y,w:MODULE,h:MODULE,rotation:piece.rotation,entries:[]}:null;
}
function piecePlan(f,a,x,y,remove=false){
 const pieces=new Map(f.pieces),old=[...pieces.values()].find(p=>p.source===a.source);
 if(a.source&&(!old||old.locked))return {reason:"Entrance room cannot be removed"};
 if(old)pieces.delete(mineKey(old.x,old.y));
 if(!remove){
  if(x<5||y<5||x+MODULE>MINE_SIZE-5||y+MODULE>MINE_SIZE-5||x%MODULE||y%MODULE)return {reason:"Outside the mine grid"};
  if(pieces.has(mineKey(x,y)))return {reason:"Tunnel section already exists"};
  pieces.set(mineKey(x,y),{id:a.id,x,y,rotation:quarterTurn(a.rotation),source:a.source||a.uid});
 }
 const rows=gridFor(pieces,f.caveOverrides);
 const reason=validateCaveRows(f,rows);if(reason)return {reason};
 return {pieces};
}
function validateCaveRows(f,rows){
 const start=f.spawn;if(rows[start.y]?.[start.x]!==":")return "Keep the arrival clear";
 const visited=new Set([mineKey(start.x,start.y)]),queue=[start];for(let i=0;i<queue.length;i++){const p=queue[i];for(const [dx,dy] of dirs){const x=p.x+dx,y=p.y+dy,k=mineKey(x,y);if(rows[y]?.[x]===":"&&!visited.has(k)){visited.add(k);queue.push({x,y});}}}
 if(rows.reduce((n,row)=>n+row.filter(t=>t===":").length,0)!==visited.size)return "Keep all cave sections connected to the entrance";
 for(const p of f.portals)if(rows[p.y]?.[p.x]!==":")return "Move ladders and entrances first";
 if(f.portals.some(p=>p.target==="outside"&&!p.customPiece)&&!rows.some((row,y)=>row.some((t,x)=>rows[y]?.[x]===":"&&!f.originalMineRocks.has(mineKey(x,y))&&!f.portals.some(p=>p.customPiece&&p.x===x&&p.y===y)&&dirs.some(([dx,dz])=>rows[y+dz]?.[x+dx]==="#"))))return "Keep a rock wall for the mine exit";
 for(const r of [...f.originalMineRocks.values(),...(f.originalMineTrees?.values()??[])])if(rows[r.y]?.[r.x]!==":")return "Move resources first";
 for(const o of [...f.buildings,...f.objects.filter(o=>o.assetId),...f.enemySpawns,...(f.sharedLandscape?.values()??[])])for(let j=o.y;j<o.y+(o.height??1);j++)for(let i=o.x;i<o.x+(o.width??1);i++)if(rows[j]?.[i]!==":")return "Move placed assets first";
 for(const k of f.assetPaths?.keys()??[]){const [x,y]=k.split(",").map(Number);if(rows[y]?.[x]!==":")return "Remove paths first";}
 return "";
}
export const freeCavePiece=id=>typeof id==="string"&&id.startsWith("free-")&&!!ports[id.slice(5)];
export function roomStampPlan(f,a,x,y){
 const r=a.room;if(!r||!Number.isInteger(x)||!Number.isInteger(y)||x<1||y<1||x+r.width>=f.width||y+r.height>=f.height)return {reason:"Room must fit inside mine boundaries"};
 if(r.stairs?.length)return {reason:"Place this linked-grid template as an entrance instead"};
 const overrides=new Map(f.caveOverrides??[]),terrain=new Map(f.roomTerrain??[]),old=gridFor(f.pieces,overrides);
 for(let j=0;j<r.height;j++)for(let i=0;i<r.width;i++){const t=r.tiles[j][i],a=x+i,b=y+j,k=mineKey(a,b);if(roomWet(t)&&old[b][a]!==":"&&old[b][a]!=="#")return {reason:"Water overlaps a resource"};if(roomWet(t)&&old[b][a]===":")return {reason:"Water cannot flood an existing dry mine route"};if(roomWall(t)&&old[b][a]===":")continue;terrain.set(k,t);if(!roomWall(t))overrides.set(k,":");}
 for(const p of [...r.enemies,...r.props])if(occupied(f,x+p.x,y+p.y)||f.enemySpawns.some(o=>o.x===x+p.x&&o.y===y+p.y)||f.objects.some(o=>o.x===x+p.x&&o.y===y+p.y)||f.buildings.some(b=>x+p.x>=b.x&&x+p.x<b.x+b.width&&y+p.y>=b.y&&y+p.y<b.y+b.height)||Math.hypot(x+p.x-f.spawn.x,y+p.y-f.spawn.y)<1.1)return {reason:"Room content overlaps existing asset"};
 const rows=gridFor(f.pieces,overrides),reason=validateCaveRows(f,rows);if(reason)return {reason};const get=(a,b)=>terrain.get(mineKey(a,b))??(rows[b]?.[a]===":"?".":undefined);if(waterEscapes(get,f.width,f.height).missing)return {reason:"Keep a dry bank for each water level"};const seen=new Set([mineKey(f.spawn.x,f.spawn.y)]),q=[f.spawn];for(let j=0;j<q.length;j++)for(const [dx,dy] of dirs){const a=q[j].x+dx,b=q[j].y+dy,k=mineKey(a,b);if(roomDry(get(a,b))&&!seen.has(k)){seen.add(k);q.push({x:a,y:b});}}if(seen.size!==rows.reduce((n,row,b)=>n+row.filter((_,a)=>roomDry(get(a,b))).length,0))return {reason:"Water would isolate dry mine floor"};return {overrides,terrain};
}
export function applyRoomStamp(root,f,e,r){
 const plan=roomStampPlan(f,{room:r},e.x,e.y);if(!plan.overrides)return false;
 f.caveOverrides=plan.overrides;f.roomTerrain=plan.terrain;rebuildFloor(f,root.rockTypes);installRoomTerrain(f);
 for(const [i,p] of r.enemies.entries())f.enemySpawns.push({...structuredClone(p),id:e.uid+"-enemy-"+i,x:e.x+p.x,y:e.y+p.y});
 for(const [i,p] of r.props.entries())f.objects.push({...p,id:e.uid+"-prop-"+i,assetId:"object:"+e.uid+"-prop-"+i,x:e.x+p.x,y:e.y+p.y,collected:false,text:p.text??r.name,name:p.type,skin:"#d8b98c",gills:"#b97554"});
 f.assetRevision++;return true;
}
export function caveSculptPlan(f,a,x,y){
 const old=f.caveOverrides??new Map(),overrides=new Map(old),rows=gridFor(f.pieces,old);
 if(a.id==="undo"){if(!f.caveHistory?.length)return {reason:"No cave sculpting to undo"};const prev=new Map(old);for(const [k,value] of f.caveHistory.at(-1)){if(value===undefined)prev.delete(k);else prev.set(k,value);}const reason=validateCaveRows(f,gridFor(f.pieces,prev));return reason?{reason}:{overrides:prev};}
 if(a.id==="fill"){if(rows[y]?.[x]!==":")return {reason:"Aim at cave floor to fill it"};overrides.set(mineKey(x,y),"#");}
 else if(freeCavePiece(a.id)){
  if(x<1||y<1||x+MODULE>=f.width||y+MODULE>=f.height)return {reason:"Outside the cave editing area"};
  for(let j=0;j<MODULE;j++)for(let i=0;i<MODULE;i++)if(moduleOpen({id:a.id.slice(5),rotation:a.rotation},i,j))overrides.set(mineKey(x+i,y+j),":");
 }else return {reason:"Invalid cave tool"};
 const next=gridFor(f.pieces,overrides);if(next.every((row,j)=>row.every((t,i)=>t===rows[j][i])))return {reason:"No terrain change"};
 const reason=validateCaveRows(f,next);return reason?{reason}:{overrides};
}
export function undergroundCheck(f,a,x,y){
 if(!a||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=f.width||y>=f.height)return "Outside the mine";
 if(a.kind==="mine-piece"&&(freeCavePiece(a.id)||a.id==="fill"||a.id==="undo"))return caveSculptPlan(f,a,x,y).reason??"";
 if(a.kind==="mine-piece"&&ports[a.id])return piecePlan(f,a,x,y).reason??"";
 if(a.kind==="mine-piece"&&["ladder","boss"].includes(a.id)||a.kind==="rock"){
  if(a.kind==="mine-piece"&&a.id==="ladder"&&f.floorNumber>=MAX_FLOORS&&!a.source)return "Maximum 20 floors";
  if(!openTile(f,x,y)&&!(a.kind==="rock"&&a.source===mineKey(x,y)))return "Place on open mine floor";
  if((f.originalMineTrees?.has(mineKey(x,y))||f.buildings.some(b=>x>=b.x&&x<b.x+b.width&&y>=b.y&&y<b.y+b.height)||f.objects.some(o=>o.assetId&&o.x===x&&o.y===y)||f.enemySpawns.some(o=>o.x===x&&o.y===y)||f.sharedLandscape?.has(mineKey(x,y))||f.waterModel?.sample(x+.5,y+.5)?.edge>=0))return "Tile occupied or wet";
  if(occupied(f,x,y)&&!(a.source&&f.portals.some(p=>p.assetId===a.source&&p.x===x&&p.y===y))&&!(a.kind==="rock"&&a.source===mineKey(x,y)))return "Tile occupied";
  if(Math.hypot(x-f.spawn.x,y-f.spawn.y)<1)return "Keep the arrival clear";
  return "";
 }
 return "Only mine assets and ores can be placed underground";
}
function linkSurface(root,m){
 const first=root.interiors[m.first],paidRequired=m.paidRequired;
 root.portals=root.portals.filter(p=>p.customMine!==m.uid);
 const push=p=>root.portals.push({...p,customMine:m.uid,paidRequired:p.label==="Climb ladder out"?false:paidRequired});
 if(m.id==="custom-excavation"){
  const q=pitPoints(m);push({...q.rim,target:"outside",label:"Climb down ladder",arrival:q.ladder,customPitSide:"surface",devPitLadder:true});
  push({...q.ladder,target:"outside",label:"Climb ladder out",arrival:q.rim,customPitSide:"bottom",devPitLadder:true});
  push({...q.door,target:first.id,label:"Enter "+m.name,customPitSide:"bottom",devPitDoor:true});
  first.portals[0]={...first.portals[0],target:"outside",arrival:q.door,label:"Exit mine",paidRequired:false};
 }else{
  push({x:m.x,y:m.y,target:first.id,label:"Enter "+m.name,devWall:m.wall,devRotation:m.rotation,devMountainMine:true});
  first.portals[0]={...first.portals[0],target:"outside",arrival:{x:Math.floor(m.x+.5+m.wall.dx*(m.wall.d-.6)),y:Math.floor(m.y+.5+m.wall.dz*(m.wall.d-.6))},label:"Exit mine"};
 }
 alignCaveExit(first);root.returnPoints[first.id]=first.portals[0].arrival;
}
function removeMine(root,m){
 const ids=Object.values(root.interiors).filter(f=>f.customMineFloor&&f.mineUid===m.uid).map(f=>f.id);
 // Retain authored boss dungeon but detach its custom entrance and safely exit to home if needed.
 if(ids.includes(root.interiors["mining-dungeon"]?.portals?.[0]?.target)){root.interiors["mining-dungeon"].portals[0]={x:9,y:47,target:"outside",label:"Leave Abyssal Mines"};delete root.returnPoints["mining-dungeon"];}
 for(const id of ids){delete root.interiors[id];delete root.returnPoints[id];}
 root.portals=root.portals.filter(p=>p.customMine!==m.uid);root.customMines.delete(m.uid);
}
export function applySurfaceMine(root,e,wall=null,bottom=null){
 root.customMines??=new Map();
 const old=root.customMines.get(e.source);
 if(e.action==="remove"){if(!old)return false;removeMine(root,old);return true;}
 const pit=e.id==="custom-excavation",w=pit?e.w??5:1,h=pit?e.h??5:1;
 if(pit&&!dimensions(w,h)||!pit&&!wall||pit&&!Number.isFinite(bottom))return false;
 if(e.action==="move"&&!old)return false;
 const uid=old?.uid??e.uid;if(!old&&root.customMines.has(uid))return false;
 const m={...old,uid,id:e.id,x:e.x,y:e.y,w,h,rotation:pit?quarterTurn(e.rotation):dirs.findIndex(([dx,dz])=>dx===wall.dx&&dz===wall.dz),bottom,wall,name:old?.name??(typeof e.name==="string"&&e.name.trim()?e.name.trim().slice(0,60):"Mine"),paidRequired:root.areaAt(e.x,e.y)?.memberOnly===true};
 if(!old){if(Object.values(root.interiors).filter(d=>d.customMineFloor).length>=180)return false;const f=floorScene(root,m,1,"1");m.first=f.id;f.portals.push({x:START+2,y:START+3,target:"outside",label:"Exit mine"});}
 for(const f of Object.values(root.interiors))if(f.customMineFloor&&f.mineUid===uid){f.paidRequired=m.paidRequired;for(const r of f.rocks.values())r.paidRequired=m.paidRequired||root.rockTypes[r.type]?.paidRequired;for(const r of f.originalMineRocks.values())r.paidRequired=m.paidRequired||root.rockTypes[r.type]?.paidRequired;for(const r of [...f.trees.values(),...f.originalMineTrees.values()])r.paidRequired=m.paidRequired||f.treeTypes[r.type]?.paidRequired;}
 root.customMines.set(uid,m);linkSurface(root,m);return true;
}
export function applyUndergroundEdit(root,e){
 const f=root.interiors[e.mapId];if(!f?.customMineFloor||typeof e.uid!=="string"||e.uid.length>100||!["place","move","remove"].includes(e.action))return false;
 const {x,y,id,action,source}=e,remove=action==="remove",move=action==="move";
 if(!remove&&undergroundCheck(f,e,x,y))return false;
 if(e.kind==="mine-piece"&&(freeCavePiece(id)||id==="fill"||id==="undo")){if(action!=="place")return false;const plan=caveSculptPlan(f,e,x,y);if(!plan.overrides)return false;f.caveHistory??=[];if(id==="undo")f.caveHistory.pop();else {const old=f.caveOverrides??new Map(),delta=[];for(const [k,value] of plan.overrides)if(old.get(k)!==value)delta.push([k,old.get(k)]);f.caveHistory.push(delta);}f.caveOverrides=plan.overrides;rebuildFloor(f,root.rockTypes);return true;}
 if(e.kind==="mine-piece"&&ports[id]){
  const plan=piecePlan(f,e,x,y,remove);if(!plan.pieces)return false;f.pieces=plan.pieces;rebuildFloor(f,root.rockTypes);return true;
 }
 if(e.kind==="rock"){
  const def=root.rockTypes[id],old=f.originalMineRocks.get(source);if(!def||(remove||move)&&(!old||old.type!==id))return false;
  if(old){const k=mineKey(old.x,old.y);f.rocks.delete(k);f.originalMineRocks.delete(k);setTile(f,old.x,old.y,":");setOriginal(f,old.x,old.y,":");f.objects=f.objects.filter(o=>o.id!=="rock-drop-"+old.x+"-"+old.y);}
  if(!remove){const r={x,y,type:id,name:def.name,remaining:def.hardness,maxHardness:def.hardness,xp:def.miningXp,requiredLevel:def.requiredLevel,paidRequired:f.paidRequired||def.paidRequired,dropItem:def.dropItem},k=mineKey(x,y);f.rocks.set(k,r);f.originalMineRocks.set(k,{...r});setTile(f,x,y,def.tile);setOriginal(f,x,y,def.tile);}
  f.assetRevision++;return true;
 }
 if(e.kind!=="mine-piece"||!["ladder","boss"].includes(id))return false;
 const old=f.portals.find(p=>p.assetId===source&&p.customPiece===id);
 if((remove||move)&&!old)return false;
 if(id==="ladder"){
  if(remove){const child=root.interiors[old.target];if(!child||child.pieces.size>1||child.caveOverrides?.size||child.originalMineRocks.size||child.originalMineTrees?.size||child.assetPaths?.size||child.sharedLandscape?.size||child.buildings.length||child.enemySpawns.length||child.objects.some(o=>o.assetId)||child.terrainRevision||child.portals.some(p=>p.customPiece))return false;delete root.interiors[child.id];f.portals=f.portals.filter(p=>p!==old);}
  else if(move){old.x=x;old.y=y;root.interiors[old.target].portals[0].arrival={x,y};}
  else{if(Object.values(root.interiors).filter(d=>d.customMineFloor).length>=180)return false;const m=root.customMines.get(f.mineUid),child=floorScene(root,m,f.floorNumber+1,e.uid);child.portals.push({x:START+2,y:START+3,target:f.id,label:"Climb ladder up",arrival:{x,y},devShaftExit:true});f.portals.push({x,y,target:child.id,label:"Climb ladder down",assetId:e.uid,customPiece:id,devShaftExit:true});}
 }else{
  const boss=root.interiors["mining-dungeon"];if(!boss)return false;
  if(!old&&Object.values(root.interiors).some(d=>d.customMineFloor&&d.portals.some(p=>p.customPiece==="boss")))return false;
  if(remove){f.portals=f.portals.filter(p=>p!==old);boss.portals[0]={x:9,y:47,target:"outside",label:"Leave Abyssal Mines"};delete root.returnPoints[boss.id];}
  else{if(old){old.x=x;old.y=y;}else f.portals.push({x,y,target:boss.id,label:"Enter Abyssal Mines (10 stamina)",paidRequired:true,assetId:e.uid,customPiece:id});boss.portals[0]={x:9,y:47,target:f.id,label:"Leave Abyssal Mines",arrival:{x,y}};root.returnPoints[boss.id]={x,y};}
 }
 f.assetRevision++;return true;
}
