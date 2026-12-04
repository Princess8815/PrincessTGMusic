import {estateArea} from "./farm-land.js";
// Shared outdoor asset layout, independent of elevation and water generation.
// An append-only edit log preserves the original map and stable service links.
import {groundHeight,slopeAt} from "./landscape-3d.js";
import {undergroundMine} from "./mine-sites.js";
import {initializeRocks} from "./rock-system.js";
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
 {id:"cottage",name:"Cottage",width:3,height:3,type:"cottage"},
 {id:"small-house",name:"Small house",width:3,height:2,type:"farmhouse"},
 {id:"barn",name:"Barn",width:5,height:4,type:"barn"},
 {id:"hall",name:"Town hall",width:5,height:4,type:"townhall"},
 {id:"store",name:"Store exterior",width:4,height:3,type:"shop"},
 {id:"forge",name:"Forge exterior",width:4,height:3,type:"forge"}
];
const MINE_PRESETS=[
 {id:"copper",name:"Tin & copper mine",ores:["tin","copper"]},
 {id:"silver",name:"Silver & gold mine",ores:["silver","gold"]},
 {id:"rare",name:"Titanium & axolotlite mine",ores:["titanium","axolotlite"]}
];
export function prepareWorldAssets(w){
 if(w.assetReady)return;
 w.assetReady=true;w.assetResources=new Map();w.assetGround=new Set();w.assetRevision=0;
 // Preserve individual legacy cottages at their exact original tiles.
 for(let y=0;y<w.tiles.length;y++)for(let x=0;x<w.tiles[y].length;x++){
  if(w.tiles[y][x]!=="H")continue;
  if(!w.buildings.some(b=>inside(x,y,footprint(b))))w.buildings.push({id:"legacy-cottage-"+x+"-"+y,type:"legacy-cottage",x,y,width:1,height:1});
 }
 for(const b of w.buildings){
  b.assetId=buildingId(b);const f=footprint(b);
  for(let y=f.y;y<f.y+f.h;y++)for(let x=f.x;x<f.x+f.w;x++)w.assetGround.add(key(x,y));
 }
}
export function assetGroundTile(w,x,y,t){
 if(w.assetGround?.has(key(x,y))&&["F","H"].includes(t))return "G";
 return w.treeByTile?.[t]||w.rockByTile?.[t]?"G":t;
}
export function assetBuildingAt(w,x,y){return w.buildings?.find(b=>inside(x,y,footprint(b)))??null;}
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
 return w.portals.filter(p=>!p.estatePortal&&p.x>=f.x-.25&&p.x<=f.x+f.w&&p.y>=f.y-.25&&p.y<=f.y+f.h+.25);
}
const buildingEntry=(b,p)=>({x:Math.floor(p.x),y:Math.floor(p.y)});
export function assetAt(w,x,y){
 const b=assetBuildingAt(w,x,y);
 if(b&&b.id!=="player-house")return {kind:"building",source:buildingId(b),name:b.label??b.type,...footprint(b),entries:links(w,b).length?links(w,b).map(p=>buildingEntry(b,p)):[{x:Math.floor(b.x+(b.width??1)/2),y:b.y+(b.height??1)}]};
 const portal=w.portals.find(p=>!p.estatePortal&&/mine|dungeon|hedge-maze/i.test(p.target)&&Math.floor(p.x)===x&&Math.floor(p.y)===y);
 if(portal)return {kind:"portal",source:portalId(portal),name:portal.label,x,y,w:1,h:1,entries:[{x,y}]};
 const o=w.objects.find(o=>!protectedObject(o)&&Math.floor(o.x)===x&&Math.floor(o.y)===y&&!["mine-entrance"].includes(o.type));
 if(o)return {kind:"object",source:objectId(o),name:o.name??o.label??o.type,x,y,w:1,h:1,entries:[]};
 const enemy=w.enemySpawns?.find(o=>Math.floor(o.x)===x&&Math.floor(o.y)===y);
 if(enemy)return {kind:"enemy",source:"enemy:"+(enemy.id??[enemy.monster,x,y].join(":")),name:w.monsters?.[enemy.monster]?.name??enemy.monster,x,y,w:1,h:1,entries:[]};
 const t=w.visualTile?.(x,y),tree=w.treeByTile?.[t],rock=w.rockByTile?.[t];
 if(tree||rock)return {kind:tree?"tree":"rock",source:key(x,y),id:(tree??rock).id,name:(tree??rock).name,x,y,w:1,h:1,entries:[]};
 return null;
}
export function assetCatalogue(w){
 const entries=(o,kind)=>Object.entries(o??{}).map(([id,d])=>({kind,id,name:d.name??id,w:1,h:1,entries:[]}));
 return [
  {name:"Buildings",items:BUILDING_PRESETS.map(b=>({kind:"building",id:b.id,name:b.name,w:b.width,h:b.height,x:0,y:0,entries:[{x:Math.floor(b.width/2),y:b.height}]}))},
  {name:"Trees",items:entries(w.treeTypes,"tree")},
  {name:"Rocks & ores",items:entries(w.rockTypes,"rock")},
  {name:"Objects",items:[{kind:"object",id:"sign",name:"Sign",w:1,h:1,entries:[]},{kind:"object",id:"npc",name:"Village NPC",w:1,h:1,entries:[]}]},
  {name:"Enemies",items:entries(w.monsters,"enemy")},
  {name:"Mines",items:MINE_PRESETS.map(m=>({kind:"mine",id:m.id,name:m.name,w:1,h:1,entries:[]}))}
 ].filter(c=>c.items.length);
}
// Find a hillside behind an open approach without editing the terrain.
// The doorway is vertical; yaw selects the side with solid rising earth.
export function mineWall(w,x,y){
 const h=(a,b)=>groundHeight(w,a,b),cx=x+.5,cy=y+.5,base=h(cx,cy);
 if(slopeAt(h,cx,cy).grade>.68)return null;
 let best=null;
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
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
export function placementCheck(w,asset,x,y,origin=null){
 if(!asset||!finite(x)||!finite(y)||!w.areaAt?.(x,y))return "Outside the world";
 const f={x,y,w:asset.w??1,h:asset.h??1},src=asset.source;
 if(origin&&intersect(f,{x:origin.x-.5,y:origin.y-.5,w:1,h:1}))return "Keep your return position clear";
 const area=w.areaAt(x,y);
 if(estateArea(area.x,area.y)||w.farmTerrain?.has(key(x,y)))return "Personal farm is not a shared asset";
 for(let j=y;j<y+f.h;j++)for(let i=x;i<x+f.w;i++){
  const a=w.areaAt?.(i,j),t=w.streamGroundTile?.(i,j);
  if(!a||estateArea(a.x,a.y)||a.memberOnly!==area.memberOnly||["W","B","|","!","?","#"].includes(t)||w.farmTerrain?.has(key(i,j))||w.combatTerrain?.has(key(i,j))||w.waterModel?.sample(i+.5,j+.5)?.edge>=0)return "Protected or wet ground";
  if(slopeAt((a,b)=>groundHeight(w,a,b),i+.5,j+.5).grade>(asset.kind==="building"?.28:.62))return "Ground too steep";
  const other=assetAt(w,i,j);if(other&&other.source!==src)return "Asset already here";
 }
 if(asset.kind==="building"){
  if(w.buildings.some(b=>buildingId(b)!==src&&intersect(f,footprint(b),1)))return "Leave at least one tile between buildings";
  for(const p of asset.entries??[]){const i=x+p.x-asset.x,j=y+p.y-asset.y;if(w.waterModel?.sample(i+.5,j+.5)?.edge>=0||assetAt(w,i,j)?.source&&assetAt(w,i,j)?.source!==src)return "Entrance blocked";}
 }
 if((asset.kind==="mine"||asset.kind==="portal")&&!mineWall(w,x,y))return "Place against the foot of a hillside";
 return "";
}
function findSource(w,kind,source){
 if(kind==="building")return w.buildings.find(b=>buildingId(b)===source&&b.id!=="player-house");
 if(kind==="object")return w.objects.find(o=>objectId(o)===source&&!protectedObject(o));
 if(kind==="portal")return w.portals.find(p=>portalId(p)===source&&!p.estatePortal&&/mine|dungeon|hedge-maze/i.test(p.target));
 if(kind==="enemy")return w.enemySpawns?.find(o=>"enemy:"+(o.id??[o.monster,o.x,o.y].join(":"))===source);
 return null;
}
export function applyAssetEdit(w,e){
 if(!e||!["building","object","portal","enemy","tree","rock","mine"].includes(e.kind)||!["place","move","remove"].includes(e.action)||typeof e.uid!=="string"||e.uid.length>100)return false;
 const {kind,action,source,id,x,y}=e,remove=action==="remove",move=action==="move";
 if(!remove&&(!finite(x)||!finite(y)||!w.areaAt?.(x,y)))return false;
 if(kind==="tree"||kind==="rock"){
  const def=(kind==="tree"?w.treeTypes:w.rockTypes)?.[id];if(!def)return false;
  if(move||remove){const [a,b]=String(source).split(",").map(Number);if(!finite(a)||!finite(b))return false;clearResource(w,a,b);}
  if(!remove){clearResource(w,x,y);w.assetResources.set(key(x,y),{kind,id});}
 }else if(move||remove){
  const o=findSource(w,kind,source);if(!o)return false;
  if(kind==="building"){
   const doors=links(w,o),dx=x-o.x,dy=y-o.y;
   if(remove){w.buildings=w.buildings.filter(b=>b!==o);w.portals=w.portals.filter(p=>!doors.includes(p));}
   else {o.x=x;o.y=y;for(const p of doors){p.x+=dx;p.y+=dy;const r=w.returnPoints?.[p.target];if(r){r.x+=dx;r.y+=dy;}}}
  }else if(kind==="portal"){
   const oldX=o.x,oldY=o.y,dx=x-oldX,dy=y-oldY;
   const entrance=w.objects.find(a=>a.type==="mine-entrance"&&a.x===oldX&&a.y===oldY);
   if(remove){w.portals=w.portals.filter(p=>p!==o);if(entrance)w.objects=w.objects.filter(a=>a!==entrance);}
   else {o.assetId=source;o.x=x;o.y=y;o.devWall=e.wall??mineWall(w,x,y);if(entrance){entrance.x=x;entrance.y=y;}const r=w.returnPoints?.[o.target];if(r){r.x+=dx;r.y+=dy;}}
  }else if(kind==="object"){
   if(remove)w.objects=w.objects.filter(a=>a!==o);else {o.assetId=source;o.x=x;o.y=y;delete o.wander;}
  }else if(kind==="enemy"){
   if(remove)w.enemySpawns=w.enemySpawns.filter(a=>a!==o);else {o.id??=source.slice(6);o.x=x;o.y=y;}
  }
 }else if(kind==="building"){
  const b=BUILDING_PRESETS.find(b=>b.id===id);if(!b)return false;
  w.buildings.push({assetId:"building:"+e.uid,id:"asset-"+e.uid,type:b.type,label:b.name,x,y,width:b.width,height:b.height});
 }else if(kind==="mine"){
  const m=MINE_PRESETS.find(m=>m.id===id);if(!m)return false;
  const layout=undergroundMine(w,{...m,name:m.name+" "+e.uid,paidRequired:true},x,y);
  const p=w.portals.find(p=>p.target===layout.ids[0]);if(p)p.devWall=e.wall??mineWall(w,x,y);
  for(const mid of layout.ids)initializeRocks(w.interiors[mid],w.rockTypes);
  w.mineSites.push(layout);
 }else if(kind==="object"){
  if(id!=="npc"&&id!=="sign")return false;
  w.objects.push({id:"asset-"+e.uid,assetId:"object:"+e.uid,type:id,x,y,name:id==="npc"?"Villager":"Sign",text:"Welcome",skin:"#d8b98c",gills:"#b97554",facing:"down",collected:false});
 }else if(kind==="enemy"){
  if(!w.monsters?.[id])return false;w.enemySpawns.push({id:e.uid,monster:id,x,y});
 }else return false;
 w.assetRevision=(w.assetRevision??0)+1;return true;
}
export async function readWorldLayout(s){
 try{const snap=await s.sdk.getDocFromServer(s.sdk.doc(s.db,"rpgWorldLayouts","outside"));const d=snap.data();return {revision:d?.revision??0,edits:Array.isArray(d?.edits)?d.edits.slice(0,MAX_WORLD_EDITS):[],available:true};}
 catch(e){console.warn("World layout unavailable; using original assets",e);return {revision:0,edits:[],available:false};}
}
export async function publishWorldLayout(s,layout,edits){
 if(!layout.available)throw Error("World layout unavailable. Deploy Firestore rules and reload before publishing.");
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
