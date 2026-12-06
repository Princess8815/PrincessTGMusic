// Sparse, deterministic shared terrain strokes. Never modify the procedural seed.
import {estateArea} from "./farm-land.js";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),key=(x,z)=>x+","+z;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export const TERRAIN_BRUSHES=["mountain","lower","water","dry","smooth","flatten","roughen","reset-height","terrace","grass"];
export function terrainCatalogue(){return {name:"Terrain",items:TERRAIN_BRUSHES.map((id,i)=>({kind:"terrain",id,name:["Mountain brush","Lower terrain","Water brush","Erase water","Smooth terrain","Flatten to height","Roughen terrain","Restore original height","Terrace / steps","Grass brush"][i],radius:3,strength:1,w:1,h:1,entries:[]}))};}
export function validBrush(a){return TERRAIN_BRUSHES.includes(a?.id)&&Number.isInteger(a.radius)&&a.radius>=1&&a.radius<=8&&Number.isFinite(a.strength)&&a.strength>=.1&&a.strength<=4;}
export function terrainDelta(w,x,z){const m=w.terrainHeightEdits;if(!m?.size)return 0;const i=Math.floor(x-.5),j=Math.floor(z-.5),u=x-.5-i,v=z-.5-j,at=(a,b)=>m.get(key(a,b))??0;return at(i,j)*(1-u)*(1-v)+at(i+1,j)*u*(1-v)+at(i,j+1)*(1-u)*v+at(i+1,j+1)*u*v;}
export function caveBrushCell(w,x,z){return w.customMineFloor&&w.originalMineTiles?.[z]?.[x]!==undefined&&w.originalMineTiles[z][x]!=="#"&&Math.hypot(x-w.spawn.x,z-w.spawn.y)>=1.1&&!w.portals.some(p=>Math.hypot(x-p.x,z-p.y)<1.1)&&!w.buildings.some(b=>x>=b.x-1&&x<b.x+(b.width??1)+1&&z>=b.y-1&&z<b.y+(b.height??1)+1);}
// Surface material edits are independent of elevations and resource placement.
export function grassBrushCell(w,x,z){
 const k=key(x,z);
 if(w.customMineFloor){if(!caveBrushCell(w,x,z))return false;}
 else{
  const area=w.areaAt?.(x,z),estate=area&&estateArea(area.x,area.y),farmTile=w.farmTerrain?.get(k);
  // Staff can change shared ground colour on the estate, never the personal
  // crop state, parcel ownership, farmhouse or pond.
  if(w.id!=="outside"||!area||w.farmPlots?.[k]||w.combatTerrain?.has(k)||farmTile!==undefined&&(!estate||!["G","P","D","L","@"].includes(farmTile)))return false;
  if((w.buildings??[]).some(b=>x>=b.x&&x<b.x+(b.width??1)&&z>=b.y&&z<b.y+(b.height??1)))return false;
  if((w.portals??[]).some(p=>Math.floor(p.x)===x&&Math.floor(p.y)===z))return false;
  if([...w.customMines?.values()??[]].some(m=>{const c=m.wall?.cut??m;return x>=c.x&&x<c.x+c.w&&z>=c.y&&z<c.y+c.h;}))return false;
 }
 const tile=w.streamGroundTile?.(x,z)??w.originalMineTiles?.[z]?.[x]??w.tiles?.[z]?.[x];
 return !["W","B","|","!","?","#","F","H","J","b"].includes(tile)&&!(w.waterModel?.sample(x+.5,z+.5)?.edge>=0)&&!w.assetPaths?.get(k)?.id?.startsWith("rail-");
}
export function editedGrassTile(w,x,z,t){
 if(!w.terrainGrassEdits?.has(key(x,z))||["W","B","|","!","?","#","F","H","J","b"].includes(t)||w.treeByTile?.[t]||w.rockByTile?.[t])return t;
 return "G";
}
export function grassPaintAvailable(w,x,z,r){
 for(let j=z-r;j<=z+r;j++)for(let i=x-r;i<=x+r;i++)if(Math.hypot(i-x,j-z)<=r-.5&&grassBrushCell(w,i,j))return true;
 return false;
}
function waterStrokes(w,x,z){return w.terrainWaterBuckets?.get(key(Math.floor(x/8),Math.floor(z/8)))??[];}
export function brushWater(w,x,z,native=null,layer="all"){
 if(w.customMineFloor&&!caveBrushCell(w,Math.floor(x),Math.floor(z)))return null;
 let s=native;
 for(const e of waterStrokes(w,x,z)){
  const d=Math.hypot(x-e.x-.5,z-e.y-.5),edge=e.radius-d+.08*Math.sin(x*3.4+z*1.9)*Math.sin(z*2.7-x*1.4);
  if(edge<-.7)continue;
  if(e.id==="dry"||layer==="channel"){
   if(s)s={...s,edge:Math.min(s.edge,-edge)};
  }else{
   const painted={edge,height:e.level,depth:.25+Math.max(0,Math.min(2,edge*.45)),flowX:0,flowZ:0,speed:.10,ocean:false,manual:true};
   if(!s||edge>=0||s.edge<edge)s=painted;
  }
 }
 return s;
}
export function editedWaterTile(w,x,z,nativeTile){
 if(!waterStrokes(w,x+.5,z+.5).some(e=>Math.hypot(x-e.x,z-e.y)<=e.radius+.65))return nativeTile;
 if(["B","|","!","?","#","F","H"].includes(nativeTile))return nativeTile;
 const a=brushWater(w,x+.5,z+.5,w.nativeTerrainWater?.sample(x+.5,z+.5));
 return a?.edge>=0?"W":nativeTile==="W"?"G":nativeTile;
}
export function installTerrainWater(w){
 if(w.nativeTerrainWater)return;
 if(!w.waterModel){if(!w.customMineFloor)return;w.waterModel={sample:()=>null,ordinary:()=>null,channel:()=>null,bed:(x,z,g)=>g};}
 const base=w.nativeTerrainWater=w.waterModel;
 w.waterModel={sample:(x,z)=>brushWater(w,x,z,base.sample(x,z)),ordinary:(x,z)=>brushWater(w,x,z,base.ordinary(x,z),"ordinary"),channel:(x,z)=>brushWater(w,x,z,base.channel(x,z),"channel"),bed:(x,z,g)=>{if(!waterStrokes(w,x,z).some(e=>Math.hypot(x-e.x-.5,z-e.y-.5)<=e.radius+.7))return base.bed?.(x,z,g)??g;const s=brushWater(w,x,z,base.sample(x,z));return s?.edge>=0?Math.min(g,s.height-s.depth):g;}};
}
export function applyTerrainBrush(w,e,heightAt=null){
 if(!validBrush(e)||!Number.isSafeInteger(e.x)||!Number.isSafeInteger(e.y)||e.action!=="place"||(e.id==="grass"?!grassPaintAvailable(w,e.x,e.y,e.radius):w.customMineFloor?!caveBrushCell(w,e.x,e.y):w.id!=="outside"||!w.areaAt?.(e.x,e.y)))return false;
 const {x,y:z,radius:r,id,strength}=e;
 if(id==="grass"){
  w.terrainGrassEdits??=new Set();let changed=false,paths=false;
  for(let j=z-r;j<=z+r;j++)for(let i=x-r;i<=x+r;i++){
   if(Math.hypot(i-x,j-z)>r-.5||!grassBrushCell(w,i,j))continue;
   const k=key(i,j);if(!w.terrainGrassEdits.has(k)){w.terrainGrassEdits.add(k);changed=true;}
   if(w.assetPaths?.delete(k)){paths=true;changed=true;}
  }
  if(!changed)return false;
  if(paths)w.pathRevision=(w.pathRevision??0)+1;
 }else if(id==="water"||id==="dry"){
  if(id==="water"&&(!Number.isFinite(e.level)||Math.abs(e.level)>150))return false;
  installTerrainWater(w);w.terrainWaterBuckets??=new Map();
  const stroke={x,y:z,radius:r,id,level:e.level??0};
  for(let j=Math.floor((z-r-1)/8);j<=Math.floor((z+r+2)/8);j++)for(let i=Math.floor((x-r-1)/8);i<=Math.floor((x+r+2)/8);i++){const k=key(i,j),a=w.terrainWaterBuckets.get(k)??[];a.push(stroke);w.terrainWaterBuckets.set(k,a);}
 }else{
  w.terrainHeightEdits??=new Map();const m=w.terrainHeightEdits,original=new Map(m),samples=new Map(),changes=[];
  const at=(i,j)=>{const k=key(i,j);if(!samples.has(k))samples.set(k,heightAt?heightAt(i+.5,j+.5):original.get(k)??0);return samples.get(k);};
  const target=Number.isFinite(e.level)?e.level:at(x,z);
  for(let j=z-r;j<=z+r;j++)for(let i=x-r;i<=x+r;i++){
   const d=Math.hypot(i-x,j-z);if(d>=r||w.customMineFloor&&!caveBrushCell(w,i,j))continue;
   const k=key(i,j),old=original.get(k)??0,weight=smooth(1-d/r),blend=Math.min(1,strength)*weight,h=at(i,j);let next=old;
   if(id==="mountain"||id==="lower")next+= (id==="mountain"?1:-1)*strength*weight;
   else if(id==="smooth"){const near=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>!w.customMineFloor||w.originalMineTiles?.[j+b]?.[i+a]!=="#");const mean=(h+near.reduce((s,[a,b])=>s+at(i+a,j+b),0))/(near.length+1);next+=(mean-h)*blend;}
   else if(id==="flatten")next+=(target-h)*blend;
   else if(id==="roughen")next+=Math.sin(i*5.21+j*3.79)*Math.cos(j*1.73-i*2.16)*strength*weight;
   else if(id==="reset-height")next=old*(1-blend);
   else if(id==="terrace"){const step=Math.max(.25,strength);next+=(Math.round(h/step)*step-h)*weight;}
   changes.push([k,clamp(next,w.customMineFloor?-12:-35,w.customMineFloor?12:90)]);
  }
  for(const [k,v] of changes){if(Math.abs(v)<1e-6)m.delete(k);else m.set(k,v);}
 }
 w.terrainRevision=(w.terrainRevision??0)+1;w.assetRevision=(w.assetRevision??0)+1;
 w.terrainDirtyChunks??=new Map();for(let j=Math.floor((z-r-9)/8);j<=Math.floor((z+r+9)/8);j++)for(let i=Math.floor((x-r-9)/8);i<=Math.floor((x+r+9)/8);i++)w.terrainDirtyChunks.set(key(i,j),w.terrainRevision);
 return true;
}
