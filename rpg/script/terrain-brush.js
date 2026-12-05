// Sparse, deterministic shared terrain strokes. Never modify the procedural seed.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),key=(x,z)=>x+","+z;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export const TERRAIN_BRUSHES=["mountain","lower","water","dry"];
export function terrainCatalogue(){return {name:"Terrain",items:TERRAIN_BRUSHES.map((id,i)=>({kind:"terrain",id,name:["Mountain brush","Lower terrain","Water brush","Erase water"][i],radius:3,strength:1,w:1,h:1,entries:[]}))};}
export function validBrush(a){return TERRAIN_BRUSHES.includes(a?.id)&&Number.isInteger(a.radius)&&a.radius>=1&&a.radius<=8&&Number.isFinite(a.strength)&&a.strength>=.1&&a.strength<=4;}
export function terrainDelta(w,x,z){const m=w.terrainHeightEdits;if(!m?.size)return 0;const i=Math.floor(x-.5),j=Math.floor(z-.5),u=x-.5-i,v=z-.5-j,at=(a,b)=>m.get(key(a,b))??0;return at(i,j)*(1-u)*(1-v)+at(i+1,j)*u*(1-v)+at(i,j+1)*(1-u)*v+at(i+1,j+1)*u*v;}
export function caveBrushCell(w,x,z){return w.customMineFloor&&w.originalMineTiles?.[z]?.[x]!==undefined&&w.originalMineTiles[z][x]!=="#"&&Math.hypot(x-w.spawn.x,z-w.spawn.y)>=1.1&&!w.portals.some(p=>Math.hypot(x-p.x,z-p.y)<1.1)&&!w.buildings.some(b=>x>=b.x-1&&x<b.x+(b.width??1)+1&&z>=b.y-1&&z<b.y+(b.height??1)+1);}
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
export function applyTerrainBrush(w,e){
 if(!validBrush(e)||!Number.isSafeInteger(e.x)||!Number.isSafeInteger(e.y)||e.action!=="place"||(w.customMineFloor?!caveBrushCell(w,e.x,e.y):w.id!=="outside"||!w.areaAt?.(e.x,e.y)))return false;
 const {x,y:z,radius:r,id,strength}=e;
 if(id==="water"||id==="dry"){
  if(id==="water"&&(!Number.isFinite(e.level)||Math.abs(e.level)>150))return false;
  installTerrainWater(w);w.terrainWaterBuckets??=new Map();
  const stroke={x,y:z,radius:r,id,level:e.level??0};
  for(let j=Math.floor((z-r-1)/8);j<=Math.floor((z+r+2)/8);j++)for(let i=Math.floor((x-r-1)/8);i<=Math.floor((x+r+2)/8);i++){const k=key(i,j),a=w.terrainWaterBuckets.get(k)??[];a.push(stroke);w.terrainWaterBuckets.set(k,a);}
 }else{
  w.terrainHeightEdits??=new Map();const m=w.terrainHeightEdits;
  for(let j=z-r;j<=z+r;j++)for(let i=x-r;i<=x+r;i++){const d=Math.hypot(i-x,j-z);if(d>=r||w.customMineFloor&&!caveBrushCell(w,i,j))continue;const k=key(i,j),v=clamp((m.get(k)??0)+(id==="mountain"?1:-1)*strength*smooth(1-d/r),w.customMineFloor?-12:-35,w.customMineFloor?12:90);if(Math.abs(v)<1e-6)m.delete(k);else m.set(k,v);}
 }
 w.terrainRevision=(w.terrainRevision??0)+1;w.assetRevision=(w.assetRevision??0)+1;
 w.terrainDirtyChunks??=new Map();for(let j=Math.floor((z-r-9)/8);j<=Math.floor((z+r+9)/8);j++)for(let i=Math.floor((x-r-9)/8);i<=Math.floor((x+r+9)/8);i++)w.terrainDirtyChunks.set(key(i,j),w.terrainRevision);
 return true;
}
