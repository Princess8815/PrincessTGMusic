import {arcaneAltarCatalogue,arcaneAltarAssetAt,arcaneAltarPlacementCheck,applyArcaneAltarEdit} from "./arcane-altars.js";
import {isArcadeDividerWall,arcadePrizeCounter} from "./arcade-divider-layout.js";
import {railCatalogue,railAt,applyRailEdit} from "./railway.js";
import {hallObjects} from "./bowling-hall.js";
import {roomCatalogue,roomAssetAt,applyRoomTemplate,applyRoomEntrance,linkRoomEntrance,validateRoom} from "./dev-rooms.js";
import {roomStampPlan,applyRoomStamp} from "./custom-mines.js";
import {spawnSettings} from "./enemy-placement.js";
import {objectFootprint} from "./world-object-collision.js";
import {MINE_PROPS,MINE_RAILS,isMineProp} from "./mine-props.js";
import {terrainCatalogue,validBrush,applyTerrainBrush,caveBrushCell,grassPaintAvailable} from "./terrain-brush.js";
import {mineCatalogue,isSurfaceMine,surfaceMineAt,pitPoints,dimensions,applySurfaceMine,undergroundAssetAt,undergroundCheck,applyUndergroundEdit} from "./custom-mines.js";
import {LANDSCAPE_CATALOGUE,landscapeDef,landscapeAt,landscapeAllowed,applyLandscape,family,opening,signText} from "./landscape-assets.js";
import {WILLOWFIN_SHAFT_ID,WILLOWFIN_MINE_TARGET,isMineShaft,shaftLanding} from "./mine-shaft.js";
import {estateArea} from "./farm-land.js";
import {quarterTurn,rotatedSize,rotateTile,rotateFacing,rotateAsset} from "./asset-rotation.js";
import {exteriorDoor} from "./building-access-3d.js";
// Shared outdoor asset layout, independent of elevation and water generation.
// An append-only edit log preserves the original map and stable service links.
import {groundHeight,slopeAt} from "./landscape-3d.js";
import {undergroundMine} from "./mine-sites.js";
import {initializeRocks} from "./rock-system.js";
import {applySafeAreaEdit} from "./safe-area-edits.js";
export const MAX_WORLD_EDITS=4000;
const key=(x,y)=>x+","+y;
const finite=(x)=>Number.isSafeInteger(x)&&Math.abs(x)<2400;
const clone=o=>structuredClone(o);
const footprint=b=>({x:b.x,y:b.y,w:b.width??1,h:b.height??1});
const inside=(x,y,b)=>x>=b.x&&y>=b.y&&x<b.x+b.w&&y<b.y+b.h;
const intersect=(a,b,p=0)=>a.x<b.x+b.w+p&&a.x+a.w+p>b.x&&a.y<b.y+b.h+p&&a.y+a.h+p>b.y;
const protectedObject=o=>o.collected||o.monsterLoot||o.streamedLodestone||["pickup","fire","reward-chest","lodestone","quest-marker"].includes(o.type);
const buildingId=b=>b.assetId??"building:"+ (b.id??[b.type,b.x,b.y].join(":"));
const objectId=o=>o.assetId??"object:"+ (o.id??[o.type,o.x,o.y].join(":"));
const portalId=p=>p.assetId??"portal:"+p.target+":"+p.x+":"+p.y;
export const BUILDING_PRESETS=[
 {id:"archery-range",name:"Starlight Village Arcade",width:8,height:6,type:"archery-range"},
 {id:"cottage",name:"Cottage",width:3,height:3,type:"cottage"},
 {id:"small-house",name:"Small house",width:3,height:2,type:"farmhouse"},
 {id:"barn",name:"Barn",width:5,height:4,type:"barn"},
 {id:"hall",name:"Town hall",width:5,height:4,type:"townhall"},
 {id:"store",name:"Store exterior",width:4,height:3,type:"shop"},
 {id:"forge",name:"Forge exterior",width:4,height:3,type:"forge"},
 {id:"large-house",name:"Large farmhouse",width:6,height:3,type:"farmhouse"},
 {id:"legacy-cottage",name:"Tiny cottage",width:1,height:1,type:"legacy-cottage"},
 {id:"blacksmith",name:"Blacksmith exterior",width:6,height:3,type:"blacksmith"},
 {id:"bank",name:"Bank exterior",width:6,height:3,type:"bank"},
 {id:"sawmill",name:"Sawmill exterior",width:5,height:4,type:"sawmill"},
 {id:"furniture-store",name:"AxKEA exterior",width:6,height:4,type:"ikea"},
 {id:"coop",name:"Chicken coop",width:3,height:2,type:"coop"},
 {id:"stable",name:"Stable",width:4,height:3,type:"stable"},
 {id:"seedmaker",name:"Seed workshop",width:3,height:3,type:"seedmaker"},
 {id:"academy",name:"Training academy",width:5,height:4,type:"academy"},
 {id:"merchant-hall",name:"Merchant Hall",width:5,height:4,type:"merchant"},
 {id:"archives",name:"City Archives",width:5,height:4,type:"archives"},
 {id:"inn",name:"Silverfin Inn",width:5,height:4,type:"inn"},
 {id:"guild-hall",name:"Guild Hall",width:5,height:4,type:"guild"}
];
export const PATH_PRESETS=[{id:"dirt",name:"Dirt trail",color:0xa28054},{id:"gravel",name:"Gravel path",color:0xaaa69b},{id:"cobble",name:"Cobblestone",color:0x777e80},{id:"brick",name:"Brick walkway",color:0xa66b50},{id:"sand",name:"Sandstone path",color:0xd5b78a},{id:"wood",name:"Wooden plank path",color:0x98734d},...MINE_RAILS];
export const pathAt=(w,x,y)=>w.assetPaths?.get(key(x,y))??null;
// Ground paths are independent of the foreground asset at the same coordinate.
export function pathAssetAt(w,x,y){const p=pathAt(w,x,y);return p?{kind:"path",source:key(x,y),id:p.id,name:PATH_PRESETS.find(d=>d.id===p.id)?.name??p.id,x,y,w:1,h:1,rotation:p.rotation??0,entries:[]}:null;}
export const resourceRotation=(w,x,y)=>w.assetResources?.get(key(x,y))?.rotation??0;
const MINE_PRESETS=[
 {id:WILLOWFIN_SHAFT_ID,name:"Willowfin Mine Shaft",shaft:true},
 {id:"copper",name:"Tin & copper mine",ores:["tin","copper"]},
 {id:"silver",name:"Silver & gold mine",ores:["silver","gold"]},
 {id:"rare",name:"Titanium & axolotlite mine",ores:["titanium","axolotlite"]}
];
export function prepareWorldAssets(w){
 if(w.assetReady)return;
 w.assetReady=true;w.sharedLandscape=new Map();w.assetResources=new Map();w.assetPaths=new Map();w.assetGround=new Set();w.assetRevision=0;
 // Preserve individual legacy cottages at their exact original tiles.
 for(let y=0;y<w.tiles.length;y++)for(let x=0;x<w.tiles[y].length;x++){
  if(w.tiles[y][x]!=="H")continue;
  if(!w.buildings.some(b=>inside(x,y,footprint(b))))w.buildings.push({id:"legacy-cottage-"+x+"-"+y,type:"legacy-cottage",x,y,width:1,height:1});
 }
 // Seed a permanent range near the village spawn, before replaying developer edits.
 if(!w.buildings.some(b=>b.type==="archery-range")){
  const base=w.spawn??{x:35,y:35};let placed=false;
  for(let d=3;d<=30&&!placed;d++)for(let dy=-d;dy<=d&&!placed;dy++)for(let dx=-d;dx<=d&&!placed;dx++){
   if(Math.max(Math.abs(dx),Math.abs(dy))!==d)continue;
   const x=Math.floor(base.x)+dx,y=Math.floor(base.y)+dy;
   const preset={kind:"building",id:"archery-range",w:8,h:6,rotation:0};
   if(placementCheck(w,preset,x,y))continue;
   placed=applyLocalAsset(w,{kind:"building",id:"archery-range",action:"place",uid:"village-range",x,y,rotation:0});
  }
 }
 w.assetTerrainBuildings=w.buildings.map(b=>({x:b.x,y:b.y,width:b.width??1,height:b.height??1}));
 for(const b of w.buildings){
  b.assetId=buildingId(b);const f=footprint(b);
  for(let y=f.y;y<f.y+f.h;y++)for(let x=f.x;x<f.x+f.w;x++)w.assetGround.add(key(x,y));
 }
}
export function assetGroundTile(w,x,y,t){
 if(w.assetGround?.has(key(x,y))&&["F","H"].includes(t))return "G";
 return w.treeByTile?.[t]||w.rockByTile?.[t]?"G":t;
}
export function assetBuildingAt(w,x,y){
 for(const b of w.buildings??[])if(x>=b.x&&y>=b.y&&x<b.x+(b.width??1)&&y<b.y+(b.height??1))return b;
 return null;
}
export function assetResourceTile(w,x,y,kind){
 const v=w.assetResources?.get(key(x,y));if(v===undefined)return undefined;
 return v?.kind===kind?(kind==="tree"?w.treeTypes[v.id]?.tile:w.rockTypes[v.id]?.tile)??null:null;
}
function clearResource(w,x,y){
 const k=key(x,y);w.assetResources.set(k,null);
 for(const type of ["trees","rocks"]){w[type]?.delete(k);w.resourceOriginal?.[type]?.delete(k);}
 w.streamTreeDamage?.delete(k);w.streamRockDamage?.delete(k);
}
function links(w,b){
 const f=footprint(b);
 const id=buildingId(b),front=exteriorDoor(w,b);
 return w.portals.filter(p=>!p.estatePortal&&(p.devBuilding?p.devBuilding===id:p===front||p.x>=f.x-.25&&p.x<=f.x+f.w&&p.y>=f.y-.25&&p.y<=f.y+f.h+.25));
}
const buildingEntry=(b,p)=>({x:Math.floor(p.x),y:Math.floor(p.y)});
function buildingEntries(w,b){
 const doors=links(w,b),front=exteriorDoor(w,b);
 if(front&&doors.includes(front)){doors.splice(doors.indexOf(front),1);doors.unshift(front);}
 if(doors.length)return doors.map(p=>buildingEntry(b,p));
 const size=rotatedSize(b.width??1,b.height??1,b.rotation),q=rotateTile(Math.floor(size.w/2),size.h,size.w,size.h,b.rotation);return [{x:b.x+q.x,y:b.y+q.y}];
}
const portalTile=(p,x,y)=>Math.floor(p.x)===x&&Math.floor(p.y)===y;
const portalMouthTile=(p,x,y)=>p.devWall&&Math.floor(p.x+.5+p.devWall.dx*p.devWall.d)===x&&Math.floor(p.y+.5+p.devWall.dz*p.devWall.d)===y;
const movablePortal=p=>!p.estatePortal&&/mine|dungeon|hedge-maze|slime-burrow/i.test(p.target);
function mineLayout(w,p){return w.mineSites?.find(m=>m.ids?.includes(p.target));}
function shiftReturns(w,targets,dx,dy){
 // Some return points alias other world records. Move each object once.
 const seen=new Set();
 for(const target of targets){const r=w.returnPoints?.[target];if(r&&!seen.has(r)){seen.add(r);r.x+=dx;r.y+=dy;}}
}
// Some legacy buildings (notably the knight academy) are stored as
// interactable objects, with their coordinates at the model's center tile.
export function objectEditorAsset(o){
 const b=objectFootprint(o),wide=!!b&&(b.w>1||b.d>1),academy=o.type==="knight-academy";
 const w=wide?2*Math.ceil((b.w-1)/2)+1:1,h=wide?2*Math.ceil((b.d-1)/2)+1:1;
 const x=Math.floor(o.x)-(w-1)/2,y=Math.floor(o.y)-(h-1)/2;
 return {kind:"object",source:objectId(o),name:o.name??o.label??o.type,npcName:o.type==="npc"?o.name:undefined,id:o.type,text:o.type==="sign"?o.text:undefined,x,y,w,h,rotation:quarterTurn(o.rotation),centeredObject:wide,outline:wide,modelW:wide?b.w:undefined,modelH:wide?b.d:undefined,outlineHeight:academy?2.9:1.45,entries:academy?[{x:Math.floor(o.x)+[0,-Math.ceil(b.w/2),0,Math.ceil(b.w/2)][quarterTurn(o.rotation)],y:Math.floor(o.y)+[Math.ceil(b.d/2),0,-Math.ceil(b.d/2),0][quarterTurn(o.rotation)]}]:[]};
}
export function assetAt(w,x,y){
 const rail=railAt(w,x,y);if(rail)return rail;
 const altar=arcaneAltarAssetAt(w,x,y);if(altar)return altar;
 const customRoom=roomAssetAt(w,x,y);if(customRoom)return customRoom;
 if(w.customMineFloor){const special=undergroundAssetAt(w,x,y,false);if(special)return special;const tree=w.originalMineTrees?.get(key(x,y));if(tree)return {kind:"tree",id:tree.type,name:tree.name,source:key(x,y),x,y,w:1,h:1,rotation:resourceRotation(w,x,y),entries:[]};}const mine=surfaceMineAt(w,x,y);if(mine)return mine;
 const decor=landscapeAt(w,x,y);if(decor)return {...landscapeDef(decor.id),x,y,source:decor.key,rotation:decor.rotation,memberOnly:decor.memberOnly};
 const b=assetBuildingAt(w,x,y);
 if(b&&b.id!=="player-house")return {kind:"building",source:buildingId(b),name:b.label??b.type,...footprint(b),rotation:quarterTurn(b.rotation),entries:buildingEntries(w,b)};
 const portal=w.portals.find(p=>movablePortal(p)&&(portalTile(p,x,y)||portalMouthTile(p,x,y)));
 if(portal){const a=Math.floor(portal.x),b=Math.floor(portal.y);return {kind:"portal",source:portalId(portal),id:portal.target,name:portal.label,x:a,y:b,w:1,h:1,rotation:portal.devRotation??null,shaft:isMineShaft(portal),entries:[isMineShaft(portal)?shaftLanding(a,b,portal.devRotation):{x:a,y:b}]};}
 const o=w.objects.find(o=>!protectedObject(o)&&!["mine-entrance"].includes(o.type)&&inside(x,y,objectEditorAsset(o)));
 if(o)return objectEditorAsset(o);
 const enemy=w.enemySpawns?.find(o=>Math.floor(o.x)===x&&Math.floor(o.y)===y);
 if(enemy)return {kind:"enemy",source:"enemy:"+(enemy.id??[enemy.monster,x,y].join(":")),id:enemy.monster,settings:enemy.settings??{},boss:enemy.boss===true,name:enemy.settings?.name??w.monsters?.[enemy.monster]?.name??enemy.monster,x,y,w:1,h:1,rotation:quarterTurn(enemy.rotation),entries:[]};
 const k=key(x,y),override=w.assetResources?.get(k);
 // Character-specific depletion must not make shared world assets disappear from the editor.
 const raw=w.resourceOriginal?.tiles?.[y]?.[x]??w.tiles?.[y]?.[x],visual=w.visualTile?.(x,y);
 const t=w.assetResources?.has(k)?(override?.kind==="tree"?w.treeTypes[override.id]?.tile:override?.kind==="rock"?w.rockTypes[override.id]?.tile:null):
  (w.treeByTile?.[raw]||w.rockByTile?.[raw]?raw:w.treeByTile?.[visual]||w.rockByTile?.[visual]?visual:w.streamTreeDamage?.get(k)===0?w.streamTreeTile?.(x,y):w.streamRockDamage?.get(k)===0?w.streamRockTile?.(x,y):null);
 const tree=w.treeByTile?.[t],rock=w.rockByTile?.[t];
 if(tree||rock)return {kind:tree?"tree":"rock",source:key(x,y),id:(tree??rock).id,name:(tree??rock).name,x,y,w:1,h:1,rotation:resourceRotation(w,x,y),entries:[]};
 return pathAssetAt(w,x,y)??(w.customMineFloor?undergroundAssetAt(w,x,y):null);
}
export function assetCatalogue(w,root=w){
 const entries=(o,kind)=>Object.entries(o??{}).map(([id,d])=>({kind,id,name:d.name??id,w:1,h:1,rotation:0,entries:[]}));
 const shared=[
  {name:"Buildings",items:BUILDING_PRESETS.map(b=>({kind:"building",id:b.id,name:b.name,w:b.width,h:b.height,x:0,y:0,entries:[{x:Math.floor(b.width/2),y:b.height}]}))},
  {name:"Rocks & ores",items:entries(w.rockTypes,"rock")},
  {name:"Trees",items:entries(w.treeTypes,"tree")},
  {name:"Paths",items:PATH_PRESETS.map(p=>({kind:"path",id:p.id,name:p.name,w:1,h:1,rotation:0,entries:[]}))},
  ...(w.id==="outside"?[railCatalogue()]:[]),
  ...LANDSCAPE_CATALOGUE,
  ...(w.customMineFloor?[]:[{name:"Signs",items:[{kind:"object",id:"sign",name:"Wooden sign",text:"Welcome",w:1,h:1,entries:[]}]}]),
  {name:"Objects",items:[{kind:"object",id:"npc",name:"Village NPC",npcName:"Villager",w:1,h:1,entries:[]},{kind:"object",id:"willowfin_axolotl_statue",name:"Willowfin Axolotl Statue",w:1,h:1,rotation:0,entries:[]},...MINE_PROPS.map(([id,name])=>({kind:"object",id,name,w:1,h:1,rotation:0,entries:[]}))]},
  {name:"Enemies",items:entries(w.monsters??root.monsters,"enemy")},
  ...(w.id==="outside"?[arcaneAltarCatalogue()]:[]),
  roomCatalogue(root,w),
  terrainCatalogue()
 ];
 return w.customMineFloor?[...mineCatalogue(w).filter(c=>c.name!=="Rocks & ores"),...shared]:[...shared,{name:"Mines",items:mineCatalogue(w)}];
}
// Find a hillside behind an open approach without editing the terrain.
// The doorway is vertical; yaw selects the side with solid rising earth.
export function mineWall(w,x,y,rotation=null){
 const h=(a,b)=>groundHeight(w,a,b),cx=x+.5,cy=y+.5,base=h(cx,cy);
 if(slopeAt(h,cx,cy).grade>.68)return null;
 let best=null;
 const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
 for(const [dx,dz] of rotation==null?dirs:[dirs[quarterTurn(rotation)]]){
  for(let d=.65;d<=3.2;d+=.15){
   const a=cx+dx*d,b=cy+dz*d,g=h(a,b),back=h(a+dx*1.6,b+dz*1.6);
   if(g-base>1.15)break;
   if(back-g<1.25)continue;
   const score=back-g-d*.25;
   if(!best||score>best.score)best={dx,dz,d,score};
  }
 }
 return best;
}
export function mountainRecess(w,x,y,rotation=null){
 const h=(a,b)=>groundHeight(w,a,b,true),cx=x+.5,cz=y+.5,base=h(cx,cz),directions=[[0,-1],[1,0],[0,1],[-1,0]];
 if(slopeAt(h,cx,cz).grade>.62)return null;
 for(const [dx,dz] of rotation==null?directions:[directions[quarterTurn(rotation)]]){
  for(let len=2;len<=6;len++){
   const d=len-.5,fx=cx+dx*d,fz=cz+dz*d,sx=-dz,sz=dx;
   if([-.38,0,.38].some(v=>h(fx+sx*v,fz+sz*v)<base+1.8))continue;
   const cut={x:x+Math.min(0,dx*(len-1)),y:y+Math.min(0,dz*(len-1)),w:dx?len:1,h:dz?len:1,bottom:base,openSide:dx===1?3:dx===-1?1:dz===1?0:2};
   cut.front=Array.from({length:5},(_,i)=>h(dx===1?cut.x:dx===-1?cut.x+cut.w:cut.x+i/4,dz===1?cut.y:dz===-1?cut.y+cut.h:cut.y+i/4));
   return {dx,dz,d,cut};
  }
 }
 return null;
}
const caveOpen=(w,x,y)=>w.originalMineTiles?.[y]?.[x]!==undefined&&w.originalMineTiles[y][x]!=="#";
function cavePlacement(w,a,x,y,origin){
 if(!a||!finite(x)||!finite(y))return "Outside the mine";
 if(a.kind==="terrain")return validBrush(a)&&(a.id==="grass"?grassPaintAvailable(w,x,y,a.radius):caveBrushCell(w,x,y))?"":"Aim at open floor away from arrivals and buildings";
 if(a.kind==="mine-piece"||a.kind==="rock")return undergroundCheck(w,a,x,y);
 if(!["building","object","enemy","tree","path","landscape"].includes(a.kind))return "Invalid mine asset";
 if(a.kind==="landscape"&&!landscapeAllowed(w,a.id,x,y,a.source))return opening(a.id)?"Place on its matching fence or wall":"Asset already here";
 const f={x,y,w:a.w??1,h:a.h??1},src=a.source;
 const check=(i,j,landing=false)=>{
  if(!caveOpen(w,i,j)||w.waterModel?.sample(i+.5,j+.5)?.edge>=0)return "Place on dry open cave floor";
  if(a.kind==="path")return "";
  if(Math.hypot(i-w.spawn.x,j-w.spawn.y)<1.1||w.portals.some(p=>Math.hypot(p.x-i,p.y-j)<1.1))return "Keep entrances and arrivals clear";
  const other=assetAt(w,i,j);
  if(other&&other.kind!=="mine-piece"&&other.kind!=="path"&&!(other.source===src&&other.kind===a.kind)&&!(a.kind==="landscape"&&other.kind==="landscape"&&opening(a.id)&&landscapeAllowed(w,a.id,i,j,src)))return "Asset already here";
  if(!family(a.id)&&slopeAt((u,v)=>groundHeight(w,u,v),i+.5,j+.5).grade>(a.kind==="building"?.28:.62))return "Ground too steep";
  return "";
 };
 if(origin&&a.kind!=="path"&&intersect(f,{x:origin.x-.5,y:origin.y-.5,w:1,h:1}))return "Keep your return position clear";
 for(let j=y;j<y+f.h;j++)for(let i=x;i<x+f.w;i++){const reason=check(i,j);if(reason)return reason;}
 if(a.kind==="building"){const s=rotatedSize(f.w,f.h,a.rotation),q=rotateTile(Math.floor(s.w/2),s.h,s.w,s.h,a.rotation),reason=check(x+q.x,y+q.y,true);if(reason)return "Front landing: "+reason;}
 return "";
}
export function placementCheck(w,asset,x,y,origin=null){
 if(asset?.kind==="arcane-altar")return arcaneAltarPlacementCheck(w,asset,x,y,placementCheck,origin);
 if(asset?.kind==="railway")return w.id==="outside"&&finite(x)&&finite(y)&&w.areaAt?.(x,y)?"":"Railways require a valid outdoor tile";
 if(asset?.kind==="room-stamp")return w.customMineFloor?roomStampPlan(w,asset,x,y).reason??"":"Stamp rooms inside a custom mine";
 if(asset?.kind==="room-entry"){if(w.devRoom)return "Design room interiors in the grid editor";if(asset.source){const old=w.portals.find(p=>p.assetId===asset.source&&p.devRoomEntry);if(old&&old.x===x+(asset.dungeon?0:1)&&old.y===y+(asset.dungeon?0:3))return "";}return placementCheck(w,{...asset,kind:asset.dungeon?"object":"building",x:asset.x??0,y:asset.y??0,w:asset.dungeon?1:3,h:asset.dungeon?1:3,entries:[],rotation:0},x,y,origin);}
 if(w.customMineFloor)return cavePlacement(w,asset,x,y,origin);
 if(!asset||!finite(x)||!finite(y)||!w.areaAt?.(x,y))return "Outside the world";
 if(asset.kind==="terrain"){
  if(!validBrush(asset))return "Invalid brush settings";
  if(asset.id==="grass")return grassPaintAvailable(w,x,y,asset.radius)?"":"No editable dry ground in brush area";
  const r=asset.radius;
  for(let j=y-r;j<=y+r;j++)for(let i=x-r;i<=x+r;i++){if(Math.hypot(i-x,j-y)>r+.5)continue;const a=w.areaAt(i,j),t=w.streamGroundTile?.(i,j);if(!a||estateArea(a.x,a.y)||w.farmTerrain?.has(key(i,j))||w.combatTerrain?.has(key(i,j))||["B","|","!","?"].includes(t)||surfaceMineAt(w,i,j)||w.buildings.some(b=>inside(i,j,footprint(b)))||w.portals.some(p=>Math.hypot(p.x-i,p.y-j)<1.5))return "Brush overlaps protected terrain, bridge, building or entrance";}
  return "";
 }
 const f={x,y,w:asset.w??1,h:asset.h??1},src=asset.source,excavation=asset.id==="custom-excavation",barrier=asset.kind==="landscape"&&!!family(asset.id);
 if(excavation&&!dimensions(f.w,f.h))return "Choose dimensions from 3 to 12 tiles";
 if(asset.kind==="landscape"&&!landscapeAllowed(w,asset.id,x,y,src))return opening(asset.id)?(asset.id.endsWith("-gate")?"Place on an existing fence":"Place on an existing wall"):"Asset already here";
 // Developer paths are an independent decorative layer on any valid world tile.
 if(asset.kind==="path")return "";

 const ownBuilding=asset.kind==="building"&&src?w.buildings.find(b=>buildingId(b)===src):null;
 const ownPortal=asset.kind==="portal"&&src?w.portals.find(p=>portalId(p)===src):null;
 const ownedDoors=new Set(ownBuilding?links(w,ownBuilding):ownPortal?[ownPortal]:[]);
 const blocked=(i,j,entrance=false,carve=false)=>{
  const a=w.areaAt?.(i,j),t=w.streamGroundTile?.(i,j);
  if(!a||estateArea(a.x,a.y)||a.memberOnly!==area.memberOnly||["W","B","|","!","?","#"].includes(t)||w.farmTerrain?.has(key(i,j))||w.combatTerrain?.has(key(i,j))||w.waterModel?.sample(i+.5,j+.5)?.edge>=0)return "Protected or wet ground";
  if(!carve&&!barrier&&(!excavation||entrance)&&slopeAt((a,b)=>groundHeight(w,a,b),i+.5,j+.5).grade>(entrance ? .62 : asset.kind==="building" ? .28 : .62))return "Ground too steep";
  if(w.portals.some(p=>(!src||p.customMine!==src)&&!ownedDoors.has(p)&&(portalTile(p,i,j)||portalMouthTile(p,i,j))))return "Existing entrance";
  if(w.objects.some(o=>!o.collected&&protectedObject(o)&&Math.floor(o.x)===i&&Math.floor(o.y)===j&&!o.id?.startsWith("tree-drop-")&&!o.id?.startsWith("rock-drop-")&&!o.monsterLoot))return "Protected object";
  const other=assetAt(w,i,j);if(other&&other.kind!=="path"&&other.source!==src&&!(asset.kind==="landscape"&&opening(asset.id)&&other.kind==="landscape"&&landscapeAllowed(w,asset.id,i,j,src)))return "Asset already here";
  return "";
 };
 if(!barrier&&origin&&intersect(f,{x:origin.x-.5,y:origin.y-.5,w:1,h:1}))return "Keep your return position clear";
 const area=w.areaAt(x,y);
 if(estateArea(area.x,area.y)||w.farmTerrain?.has(key(x,y)))return "Personal farm is not a shared asset";
 for(let j=y;j<y+f.h;j++)for(let i=x;i<x+f.w;i++){
  const reason=blocked(i,j);if(reason)return reason;
 }
 if(asset.centeredObject){for(const p of asset.entries??[]){const reason=blocked(x+p.x-asset.x,y+p.y-asset.y,true);if(reason)return "Entrance blocked: "+reason;}}
 if(asset.kind==="building"){
  if(w.buildings.some(b=>buildingId(b)!==src&&intersect(f,footprint(b),1)))return "Leave at least one tile between buildings";
  for(const p of asset.entries??[]){const i=x+p.x-asset.x,j=y+p.y-asset.y,reason=blocked(i,j,true);if(reason)return "Entrance blocked: "+reason;}
  // Reserve the front landing as well as the doorway itself.
  const size=rotatedSize(f.w,f.h,asset.rotation),front=rotateTile(Math.floor(size.w/2),size.h,size.w,size.h,asset.rotation),fx=x+front.x,fy=y+front.y;
  const reason=blocked(fx,fy,true);if(reason)return "Front landing blocked: "+reason;
 }
 if(excavation){
  if(!dimensions(f.w,f.h))return "Choose dimensions from 3 to 12 tiles";
  const q=pitPoints({...asset,x,y});const reason=blocked(q.rim.x,q.rim.y,true);if(reason)return "Ladder landing: "+reason;
  for(let j=y;j<y+f.h;j++)for(let i=x;i<x+f.w;i++)for(const dx of [.1,.9])for(const dz of [.1,.9])if(w.waterModel?.sample(i+dx,j+dz)?.edge>=0)return "Excavation must be on dry ground";
 }else if(asset.id==="custom-hillside"){
  const wall=mountainRecess(w,x,y,asset.rotation);if(!wall)return "Aim at the foot of a high mountainside";const cut=wall.cut;
  for(let j=cut.y;j<cut.y+cut.h;j++)for(let i=cut.x;i<cut.x+cut.w;i++){const reason=blocked(i,j,false,true);if(reason)return "Mine recess: "+reason;}
  const reason=blocked(x-wall.dx,y-wall.dz,true);if(reason)return "Mine approach: "+reason;
 }else if(asset.shaft||asset.id===WILLOWFIN_SHAFT_ID||isMineShaft(ownPortal)){
  if(asset.kind==="mine"&&w.portals.some(p=>p.target===WILLOWFIN_MINE_TARGET))return "Willowfin shaft already placed; pick it up to move it";
  const landing=shaftLanding(x,y,asset.rotation),reason=blocked(landing.x,landing.y,true);
  if(reason)return "Ladder landing blocked: "+reason;
  if(origin&&Math.hypot(origin.x-landing.x-.5,origin.y-landing.y-.5)<.7)return "Keep your return position clear";
  if(slopeAt((a,b)=>groundHeight(w,a,b),x+.5,y+.5).grade>.45)return "Shaft needs reasonably level ground";
  for(const dx of [.12,.5,.88])for(const dz of [.12,.5,.88])if(w.waterModel?.sample(x+dx,y+dz)?.edge>=0)return "Shaft must be on dry ground";
 }else if(asset.kind==="mine"||asset.kind==="portal"&&ownPortal?.target!=="slime-dungeon"){
  const wall=mineWall(w,x,y,asset.rotation);if(!wall)return "Place against the foot of a hillside";
  const rx=x-wall.dx,ry=y-wall.dz,reason=blocked(rx,ry,true);
  if(reason)return "Mine approach blocked: "+reason;
  const mx=Math.floor(x+.5+wall.dx*wall.d),my=Math.floor(y+.5+wall.dz*wall.d);
  const other=assetAt(w,mx,my);if(other&&other.kind!=="path"&&other.source!==src)return "Mine mouth blocked";
 }
 return "";
}
function findSource(w,kind,source){
 if(kind==="building")return w.buildings.find(b=>buildingId(b)===source&&b.id!=="player-house");
 if(kind==="object")return w.objects.find(o=>objectId(o)===source&&!protectedObject(o));
 if(kind==="portal")return w.portals.find(p=>portalId(p)===source&&movablePortal(p));
 if(kind==="enemy")return w.enemySpawns?.find(o=>"enemy:"+(o.id??[o.monster,o.x,o.y].join(":"))===source);
 return null;
}
function applyCaveAsset(root,e){
 const f=root.interiors?.[e.mapId];if(!f?.customMineFloor||typeof e.uid!=="string"||e.uid.length>100||!["place","move","remove"].includes(e.action))return false;
 if(e.kind==="mine-piece"||e.kind==="rock")return applyUndergroundEdit(root,e);
 if(e.kind==="terrain")return !placementCheck(f,e,e.x,e.y)&&applyTerrainBrush(f,e,(x,z)=>groundHeight(f,x,z,true));
 const moving=e.action==="move",removing=e.action==="remove";
 let a={...e,w:1,h:1};
 if(e.kind==="building"){
  const b=moving||removing?findSource(f,"building",e.source):BUILDING_PRESETS.find(b=>b.id===e.id);if(!b)return false;
  const size=rotatedSize(b.width,b.height,moving?quarterTurn(e.rotation-(b.rotation??0)):e.rotation);a={...a,...size};
 }
 if(e.kind==="object"&&moving){const o=findSource(f,"object",e.source);if(o)a={...objectEditorAsset({...o,rotation:e.rotation??o.rotation}),...e};}
 const px=a.centeredObject?e.x-(a.w-1)/2:e.x,py=a.centeredObject?e.y-(a.h-1)/2:e.y;
 if(!removing&&placementCheck(f,a,px,py))return false;
 if(e.kind==="tree"){
  const def=f.treeTypes?.[e.id],old=f.originalMineTrees.get(e.source);if(!def||(moving||removing)&&(!old||old.type!==e.id))return false;
  const set=(x,y,t)=>{for(const rows of [f.tiles,f.originalMineTiles])rows[y]=rows[y].slice(0,x)+t+rows[y].slice(x+1);};
  if(old){f.originalMineTrees.delete(e.source);f.trees.delete(e.source);f.assetResources.delete(e.source);set(old.x,old.y,":");f.objects=f.objects.filter(o=>o.id!=="tree-drop-"+old.x+"-"+old.y);}
  if(!removing){const k=key(e.x,e.y),t={x:e.x,y:e.y,type:e.id,name:def.name,remaining:def.hardness,maxHardness:def.hardness,dropItem:def.dropItem,xp:def.woodcuttingXp,requiredLevel:def.requiredLevel??1,paidRequired:f.paidRequired||def.paidRequired,protected:false};f.trees.set(k,t);f.originalMineTrees.set(k,{...t});f.assetResources.set(k,{kind:"tree",id:e.id,rotation:quarterTurn(e.rotation)});set(e.x,e.y,def.tile);}
  f.assetRevision++;return true;
 }
 if(!["building","object","enemy","path","landscape"].includes(e.kind))return false;
 return applyLocalAsset(f,e);
}
export function applyAssetEdit(w,e){
 if(e?.kind==="object"&&e.id==="sign"&&w.interiors?.[e.mapId]?.customMineFloor)return true; // Preserve ignored legacy cave signs.
 if(e?.kind==="arcane-altar")return applyArcaneAltarEdit(w,e,placementCheck);
 if(e?.kind==="safe-area")return applySafeAreaEdit(w,e);
 if(e?.kind==="railway")return applyRailEdit(w,e);
 if(e?.kind==="room-template"&&e.action==="place")return applyRoomTemplate(w,e);
 if(e?.kind==="room-entry"||e?.kind==="room-link"||e?.kind==="room-stamp"){if(typeof e.uid!=="string"||e.uid.length>100)return false;const scene=e.mapId&&e.mapId!=="outside"?w.interiors[e.mapId]:w;if(!scene)return false;if(e.kind==="room-entry")return applyRoomEntrance(w,scene,e,placementCheck);if(e.kind==="room-link")return linkRoomEntrance(w,scene,e);const room=w.roomTemplates?.get(e.id);return !!room&&!validateRoom(room,w.monsters)&&e.action==="place"&&scene.customMineFloor&&applyRoomStamp(w,scene,e,room);}

 if(e?.mapId&&e.mapId!=="outside")return applyCaveAsset(w,e);
 if(e?.kind==="terrain"){if(typeof e.uid!=="string"||e.uid.length>100||placementCheck(w,e,e.x,e.y))return false;return applyTerrainBrush(w,e,(x,z)=>groundHeight(w,x,z,true));}
 if(e?.kind==="mine"&&isSurfaceMine(e)){
  if(typeof e.uid!=="string"||e.uid.length>100||!["place","move","remove"].includes(e.action))return false;
  if(e.action!=="remove"&&(!finite(e.x)||!finite(e.y)||!w.areaAt?.(e.x,e.y)))return false;
  const a={...e,shaft:e.id==="custom-excavation",w:e.w??5,h:e.h??5};if(e.id==="custom-hillside"){a.w=1;a.h=1;}
  if(e.action!=="remove"&&placementCheck(w,a,e.x,e.y))return false;
  let bottom=null,wall=null;if(e.action!=="remove"){if(a.shaft){let low=Infinity;for(let j=0;j<=a.h;j++)for(let i=0;i<=a.w;i++){const x=e.x+i,y=e.y+j;const h=groundHeight(w,x,y,true);low=Math.min(low,h);}bottom=low-3;}else wall=mountainRecess(w,e.x,e.y,e.rotation);}
  const ok=applySurfaceMine(w,e,wall,bottom);if(ok)w.assetRevision=(w.assetRevision??0)+1;return ok;
 }
 // Legacy generated mine edits no longer recreate removed mines.
 if(e?.kind==="mine")return false;
 return applyLocalAsset(w,e);
}
function applyLocalAsset(w,e){
 if(!e||!["building","object","portal","enemy","tree","rock","mine","path","landscape"].includes(e.kind)||!["place","move","remove"].includes(e.action)||typeof e.uid!=="string"||e.uid.length>100)return false;
 const {kind,action,source,id,x,y}=e,remove=action==="remove",move=action==="move",rotation=quarterTurn(e.rotation);
 if(!remove&&(!finite(x)||!finite(y)||(!w.customMineFloor&&!w.areaAt?.(x,y))))return false;
 if(kind==="landscape"){if(!applyLandscape(w,e))return false;}
 else if(kind==="path"){
  if(!PATH_PRESETS.some(p=>p.id===id))return false;
  w.assetPaths??=new Map();if(move||remove){if(!w.assetPaths.has(source))return false;w.assetPaths.delete(source);}
  if(!remove)w.assetPaths.set(key(x,y),{id,rotation});w.pathRevision=(w.pathRevision??0)+1;
 }else if(kind==="tree"||kind==="rock"){
  const def=(kind==="tree"?w.treeTypes:w.rockTypes)?.[id];if(!def)return false;
  if(move||remove){const [a,b]=String(source).split(",").map(Number);if(!finite(a)||!finite(b))return false;clearResource(w,a,b);}
  if(!remove){clearResource(w,x,y);w.assetResources.set(key(x,y),{kind,id,rotation});}
 }else if(move||remove){
  const o=findSource(w,kind,source);if(!o)return false;
  if(kind==="building"){
   const doors=links(w,o),dx=x-o.x,dy=y-o.y;
   if(remove){w.buildings=w.buildings.filter(b=>b!==o);w.portals=w.portals.filter(p=>!doors.includes(p));}
   else {
    const oldX=o.x,oldY=o.y,ow=o.width??1,oh=o.height??1,next=e.rotation==null?quarterTurn(o.rotation):rotation,turn=quarterTurn(next-(o.rotation??0)),size=rotatedSize(ow,oh,turn),seen=new Set();
    const point=p=>{const q=rotateTile(p.x-oldX,p.y-oldY,ow,oh,turn);p.x=x+q.x;p.y=y+q.y;};
    for(const p of doors){p.devBuilding=buildingId(o);point(p);const r=w.returnPoints?.[p.target];if(r&&!seen.has(r)){seen.add(r);point(r);}}
    o.x=x;o.y=y;o.width=size.w;o.height=size.h;o.rotation=next;
   }
  }else if(kind==="portal"){
   const oldX=o.x,oldY=o.y,dx=x-oldX,dy=y-oldY;
   const burrow=o.target==="slime-dungeon",entrance=w.objects.find(a=>(burrow?a.id==="slime-burrow-dirt":a.type==="mine-entrance")&&a.x===oldX&&a.y===oldY);
   const layout=mineLayout(w,o),targets=layout?.ids??[o.target],shaft=isMineShaft(o);
   if(remove){w.portals=w.portals.filter(p=>p!==o);if(entrance)w.objects=w.objects.filter(a=>a!==entrance);if(layout)w.mineSites=w.mineSites.filter(m=>m!==layout);if(shaft)for(const target of targets)delete w.returnPoints[target];}
   else {
    const wall=burrow||shaft?null:e.wall??mineWall(w,x,y,e.rotation);if(!burrow&&!shaft&&!wall)return false;
    o.assetId=source;o.x=x;o.y=y;o.devWall=wall;o.devRotation=e.rotation??null;if(entrance){entrance.x=x;entrance.y=y;}
    if(layout){layout.x=x;layout.y=y;}
    if(shaft){for(const target of targets)w.returnPoints[target]=shaftLanding(x,y,rotation);}else if(burrow){shiftReturns(w,targets,dx,dy);}else for(const target of targets)w.returnPoints[target]={x:x-wall.dx,y:y-wall.dz};
   }
  }else if(kind==="object"){
   if(remove)w.objects=w.objects.filter(a=>a!==o);else {o.assetId=source;o.x=x;o.y=y;o.facing=rotateFacing(o.facing,(e.rotation==null?o.rotation??0:rotation)-(o.rotation??0));o.rotation=e.rotation==null?o.rotation??0:rotation;if(o.type==="sign"&&typeof e.text==="string")o.text=signText(e.text);if(o.type==="npc"){if(typeof e.name==="string")o.name=signText(e.name).trim().slice(0,40)||"Villager";o.homeX=x;o.homeY=y;delete o.npcTarget;delete o.npcRoute;delete o.npcWait;delete o.wander;}}
  }else if(kind==="enemy"){
   if(remove)w.enemySpawns=w.enemySpawns.filter(a=>a!==o);else {if(e.settings&&!spawnSettings(w.monsters?.[o.monster],e.settings))return false;o.id??=source.slice(6);o.x=x;o.y=y;o.rotation=e.rotation==null?o.rotation??0:rotation;if(e.settings)o.settings=e.settings;if(typeof e.boss==="boolean")o.boss=e.boss;}
  }
 }else if(kind==="building"){
  const b=BUILDING_PRESETS.find(b=>b.id===id);if(!b)return false;
  const size=rotatedSize(b.width,b.height,rotation);w.buildings.push({assetId:"building:"+e.uid,id:"asset-"+e.uid,type:b.type,label:b.name,x,y,width:size.w,height:size.h,rotation});
  if(id==="archery-range"){
   const target="archery-range-"+e.uid,door=rotateTile(Math.floor(b.width/2),b.height,b.width,b.height,rotation),px=x+door.x,py=y+door.y;
   const width=34,height=54,tiles=Array.from({length:height},(_,j)=>Array.from({length:width},(_,i)=>(j===0&&i===29||i===width-1&&j===24)?"D":i===0||i===width-1||j===0||j===height-1||i===10&&j<10||isArcadeDividerWall(i,j)?"#":".").join(""));
   // Moonlight faces into the room from the north wall; its roof begins at z=1.
   const stations=[["skee","Skee Ball",13,3],["hoops","Basketball",16,3],["pacolotl","Pacolotl",19,2],["lights","Light Chase",22,2],["wheel","Ticket Wheel",13,9],["pusher","Coin Pusher",16,9],["breakout","Coral Breaker",19,6],["whack","Clam Pop",22,6],["moonlight-claw","Moonlight Claw Machine",26,1.05],["hockey","Air Hockey",13,13],["foos","Foosball",25,15]];
   w.interiors[target]={id:target,name:"Starlight Village Arcade",arcade:true,width,height,tileSize:w.tileSize,items:w.items,tiles,spawn:{x:29,y:2},portals:[{x:29,y:0,target:"outside",label:"Leave Arcade"},{x:33,y:24,target:target+"-bar",label:"Enter Starlight Lounge"}],objects:[{id:"range-master",type:"npc",name:"Range Master",x:5,y:10,homeX:5,homeY:10,skin:"#8fc8bf",gills:"#e4a870",facing:"down"},{id:"range-deposit",type:"range-deposit",label:"Bank Deposit Chest",x:1,y:18},arcadePrizeCounter(),...stations.map(([game,label,x,y])=>({id:"arcade-"+game,type:"arcade-station",game,label,x,y})),...hallObjects(),{id:"light-chase-visitor",type:"npc",npcMotion:"scripted",name:"Twinkle",x:25,y:5,homeX:25,homeY:5,skin:"#f6d18a",gills:"#82d5e7",facing:"left"},{id:"pusher-visitor",type:"npc",npcMotion:"scripted",name:"Minty",x:17.6,y:8.6,homeX:17.6,homeY:8.6,skin:"#b4e2d2",gills:"#ec91b6",facing:"left"},{id:"pusher-visitor-2",type:"npc",npcMotion:"scripted",name:"Sunny",x:15.0,y:9.7,homeX:15.0,homeY:9.7,skin:"#f4d38c",gills:"#ed986e",facing:"up"},{id:"pusher-visitor-3",type:"npc",npcMotion:"scripted",name:"Berri",x:19.0,y:9.7,homeX:19.0,homeY:9.7,skin:"#e9a7d2",gills:"#af7cc9",facing:"up"}],buildings:[],trees:new Map(),treeByTile:{},rocks:new Map(),rockByTile:{},regions:[{name:"Starlight Village Arcade",startY:0,endY:height}]};
   const barId=target+"-bar",bw=20,bh=15;
   w.interiors[barId]={id:barId,name:"Starlight Lounge",arcadeBar:true,width:bw,height:bh,tileSize:w.tileSize,items:w.items,tiles:Array.from({length:bh},(_,j)=>Array.from({length:bw},(_,i)=>i===0&&j===7?"D":i===0||i===bw-1||j===0||j===bh-1?"#":".").join("")),spawn:{x:1,y:7},portals:[{x:0,y:7,target,label:"Return to Bowling Lobby"}],objects:[{id:"lounge-bar",type:"bowling-bar",x:9,y:3,label:"Lounge Bar"},{id:"lounge-bartender",type:"npc",name:"Fizz",x:9,y:1.8,homeX:9,homeY:1.8,skin:"#a2d8c9",gills:"#6499ba",facing:"down"},{id:"lounge-pool",type:"arcade-station",game:"pool",label:"Pool",x:13,y:9},{id:"lounge-darts",type:"arcade-station",game:"darts",label:"Darts",x:17,y:3},...[[4,4],[4,10],[9,11]].map(([x,y],i)=>({id:"lounge-table-"+i,type:"bowling-seat",x,y,label:"Lounge Table"}))],buildings:[],trees:new Map(),treeByTile:{},rocks:new Map(),rockByTile:{},regions:[{name:"Starlight Lounge",startY:0,endY:bh}]};
   w.portals.push({x:px,y:py,target,label:"Enter Starlight Village Arcade",devBuilding:"building:"+e.uid});w.returnPoints[target]={x:px,y:py};
  }
 }else if(kind==="mine"){
  const m=MINE_PRESETS.find(m=>m.id===id);if(!m)return false;
  if(m.shaft){
   const layout=w.willowfinMine;if(!layout||!w.interiors?.[WILLOWFIN_MINE_TARGET]||w.portals.some(p=>p.target===WILLOWFIN_MINE_TARGET))return false;
   const p={...w.willowfinMinePortal,target:WILLOWFIN_MINE_TARGET,label:"Enter Willowfin Mines",assetId:"portal:"+e.uid,x,y,devShaft:true,devWall:null,devRotation:rotation};
   w.portals.push(p);layout.x=x;layout.y=y;w.mineSites.push(layout);
   for(const target of layout.ids)w.returnPoints[target]=shaftLanding(x,y,rotation);
  }else{
  const wall=e.wall??mineWall(w,x,y,e.rotation);if(!wall)return false;
  const layout=undergroundMine(w,{...m,id:e.uid,paidRequired:w.areaAt(x,y)?.memberOnly===true},x,y);
  const p=w.portals.find(p=>p.target===layout.ids[0]);if(p){p.devWall=wall;p.devRotation=e.rotation??null;}
  for(const target of layout.ids)w.returnPoints[target]={x:x-wall.dx,y:y-wall.dz};
  for(const mid of layout.ids)initializeRocks(w.interiors[mid],w.rockTypes);
  w.mineSites.push(layout);
  }
 }else if(kind==="object"){
  if(id!=="npc"&&id!=="sign"&&id!=="willowfin_axolotl_statue"&&!isMineProp(id))return false;
  w.objects.push({id:"asset-"+e.uid,assetId:"object:"+e.uid,type:id,x,y,name:id==="npc"?(typeof e.name==="string"?signText(e.name).trim().slice(0,40)||"Villager":"Villager"):id==="sign"?"Sign":id==="willowfin_axolotl_statue"?"Willowfin Axolotl Statue":MINE_PROPS.find(([p])=>p===id)?.[1],...(id==="npc"?{homeX:x,homeY:y}:{}),text:id==="sign"?signText(e.text):"Welcome",skin:"#d8b98c",gills:"#b97554",facing:rotateFacing("down",rotation),rotation,collected:false});
 }else if(kind==="enemy"){
  if(!spawnSettings(w.monsters?.[id],e.settings))return false;w.enemySpawns.push({id:e.uid,monster:id,x,y,rotation,settings:e.settings??{},boss:e.boss===true});
 }else return false;
 w.assetRevision=(w.assetRevision??0)+1;return true;
}
// Install the usual playable buildings only when the shared layout did not
// provide them. Never add a second arcade or overwrite authored mine assets.
export function ensureWillowfinTutorialSites(w){
 const arcade=()=>w.portals.find(p=>!p.paidRequired&&w.interiors[p.target]?.arcade&&w.interiors[p.target].objects.some(o=>o.id==="range-master"));
 const village=w.regions?.find(r=>r.id==="village"),center=village?{x:Math.floor((village.startX+village.endX)/2),y:Math.floor((village.startY+village.endY)/2)}:w.spawn;
 const parcel=(origin,asset)=>{
  for(let d=2;d<=112;d+=2)for(let dy=-d;dy<=d;dy+=2)for(let dx=-d;dx<=d;dx+=2){
   if(Math.max(Math.abs(dx),Math.abs(dy))!==d)continue;
   const x=Math.floor(origin.x)+dx,y=Math.floor(origin.y)+dy;
   const a=w.areaAt?.(x,y);if(!a||a.memberOnly||placementCheck(w,asset,x,y))continue;
   return {x,y};
  }
  return null;
 };
 if(!arcade()){
  const fit=parcel(center,{kind:"building",id:"archery-range",w:8,h:6,rotation:0});
  if(fit)applyLocalAsset(w,{kind:"building",id:"archery-range",action:"place",uid:"willowfin-community-arcade",...fit,rotation:0});
 }
 const ores=new Map(),seam=r=>r&&["copper_ore","tin_ore"].includes(r.dropItem)&&!r.paidRequired&&r.requiredLevel<=1;
 const record=(r,room)=>{if(seam(r)&&!ores.has(r.dropItem))ores.set(r.dropItem,{scene:room,x:r.x,y:r.y,label:r.name});};
 const seen=new Set(["outside"]),q=[w];
 for(let i=0;i<q.length;i++)for(const p of q[i].portals??[]){
  const room=w.interiors[p.target];
  if(!room||seen.has(room.id)||room.paidRequired||p.paidRequired||q[i]===w&&w.areaAt?.(p.x,p.y)?.memberOnly)continue;
  seen.add(room.id);q.push(room);
 }
 for(const room of q)for(const r of room.rocks?.values()??[])record(r,room.id);
 for(const [k,a] of w.assetResources??[]){if(a?.kind!=="rock")continue;const [x,y]=k.split(",").map(Number);if(!w.areaAt?.(x,y)?.memberOnly)record({...w.rockTypes[a.id],x,y},"outside");}
 if(ores.size<2){
  const fit=parcel({x:center.x-10,y:center.y},{kind:"object",id:"mine-entrance",w:1,h:1,rotation:0});
  if(fit){
   const mine=undergroundMine(w,{id:"willowfin-starter",name:"Willowfin Starter Mine",ores:["copper","tin"]},fit.x,fit.y);
   for(const id of mine.ids){const f=w.interiors[id];initializeRocks(f,w.rockTypes);for(const r of f.rocks.values())record(r,id);}
  }
 }
 w.tutorialOreSites=ores;
 return Boolean(arcade()&&ores.size===2);
}
export async function readWorldLayout(s){
 try{const snap=await s.sdk.getDocFromServer(s.sdk.doc(s.db,"rpgWorldLayouts","outside"));const d=snap.data();return {revision:d?.revision??0,edits:Array.isArray(d?.edits)?d.edits.slice(0,MAX_WORLD_EDITS):[],available:true};}
 catch(e){console.warn("World layout unavailable; using original assets",e);return {revision:0,edits:[],available:false};}
}
export function canReconnectWorldLayout(local,remote){return remote?.available===true&&JSON.stringify(local?.edits??[])===JSON.stringify(remote.edits??[]);}
export async function publishWorldLayout(s,layout,edits){
 if(!layout.available)throw Error("World layout unavailable. Deploy Firestore rules and retry the layout connection before publishing.");
 if(edits.length>MAX_WORLD_EDITS)throw Error("World layout edit limit reached.");
 const ref=s.sdk.doc(s.db,"rpgWorldLayouts","outside");
 return s.sdk.runTransaction(s.db,async tx=>{
  const snap=await tx.get(ref),revision=snap.data()?.revision??0;
  if(revision!==layout.revision)throw Error("Another admin changed the world. Reload before publishing.");
  tx.set(ref,{revision:revision+1,edits,updatedAt:s.sdk.serverTimestamp(),updatedBy:s.uid});
  return revision+1;
 });
}

export function drawPlacedMine(add,p,height){
 const {dx,dz,d}=p.devWall,px=p.x+.5,pz=p.y+.5,x=px+dx*d,z=pz+dz*d,y=height(x-dx*.18,z-dz*.18)+.03,sideX=-dz,sideZ=dx,wood=0x65472f;
 const at=(type,color,depth,side,h,width,tall,length)=>add(type,color,x+dx*depth+sideX*side,y+h,z+dz*depth+sideZ*side,dx?length:width,tall,dx?width:length);
 at("box",0x151c1a,.08,0,.72,1.05,1.44,.10);
 for(const s of [-1,1]){
  at("box",wood,0,s*.64,.72,.22,1.44,.25);
  at("box",0x8c897d,0,s*.64,.075,.28,.15,.31);
  for(let depth=.25;depth<=2.8;depth+=.27){
   const a=x+dx*depth+sideX*s*.72,b=z+dz*depth+sideZ*s*.72,g=height(a,b),top=y+1.72;
   if(g>=top-.07)continue;
   const h=top-g;at("rock",0x797b70,depth,s*.72,g-y+h*.48,.65,h*1.1,.58);
  }
  const lx=x-dx*.43+sideX*s*.87,lz=z-dz*.43+sideZ*s*.87,ly=height(lx,lz);
  add("cylinder",wood,lx,ly+.32,lz,.065,.64,.065);add("glow-ball",0xffbd56,lx,ly+.69,lz,.12,.18,.12);
 }
 at("box",wood,0,0,1.5,1.55,.24,.28);
 for(let depth=.25;depth<=2.8;depth+=.29){
  const g=height(x+dx*depth,z+dz*depth),top=y+1.72;if(g>=top-.08)continue;
  at("rock",0x85867b,depth,0,1.57,1.6,.44,.62);
 }
}
