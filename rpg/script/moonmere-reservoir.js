// Authored reservoir in the low valley east of South Willowfin.
// Global tiles correspond to area 49,50 and 50,50; not the Mole mountain.
export const RESERVOIR_LEVEL=3.25;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const key=(x,z)=>x+","+z,dirs=[[1,0],[-1,0],[0,1],[0,-1]];
const bounds={x0:41,x1:69,z0:37,z1:59};
const inBounds=(x,z,pad=0)=>x>=bounds.x0-pad&&x<=bounds.x1+pad&&z>=bounds.z0-pad&&z<=bounds.z1+pad;
const inlet=[[44,43],[46,45],[49,47],[53,48],[57,49]];
function segmentDistance(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);}
function inletDistance(x,z){return Math.min(...inlet.slice(1).map((p,i)=>segmentDistance(x,z,inlet[i],p)));}
export function createMoonmereReservoir(w,rawTile,centerHeight,nativeWater=null){
 const wet=new Set(),dam=new Set(),protectedTiles=new Set();
 const protect=(x,z)=>protectedTiles.add(key(x,z));
 // Keep existing services, roads, house entrances, structures and quest NPCs dry.
 for(const b of w.buildings??[])for(let z=Math.floor(b.y)-1;z<Math.ceil(b.y+(b.height??1))+1;z++)for(let x=Math.floor(b.x)-1;x<Math.ceil(b.x+(b.width??1))+1;x++)if(inBounds(x,z,1))protect(x,z);
 for(const o of [...(w.portals??[]),...(w.objects??[]).filter(o=>["npc","sign","service","chest","reward-chest","lodestone","quest-marker"].includes(o.type)),...(w.enemySpawns??[])])if(inBounds(o.x,o.y,2))for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)protect(Math.floor(o.x)+dx,Math.floor(o.y)+dz);
 for(let z=bounds.z0;z<=bounds.z1;z++)for(let x=bounds.x0;x<=bounds.x1;x++){
  const t=rawTile(x,z);if(!["G","L","T","O","S","R","@","%","W"].includes(t)||w.farmTerrain?.has(key(x,z))||w.combatTerrain?.has(key(x,z)))protect(x,z);
 }
 // A broad curved lake in the photographed valley, with a narrow feeder
 // connecting to the existing village river at its southern end.
 for(let z=41;z<=58;z++)for(let x=42;x<=67;x++){
  const lake=((x-59.0)/8.1)**2+((z-51.8)/5.4)**2;
  const neck=((x-52.0)/5.6)**2+((z-48.5)/2.7)**2;
  const channel=inletDistance(x,z)<=1.22;
  if(!protectedTiles.has(key(x,z))&&(lake<1||neck<1||channel)&&x<66)wet.add(key(x,z));
 }
 // Include the existing river just upstream of the falls so there is no
 // artificial dry ridge or disconnected water surface at the junction.
 for(let z=37;z<=44;z++)for(let x=43;x<=45;x++)if(rawTile(x,z)==="W"&&!protectedTiles.has(key(x,z)))wet.add(key(x,z));
 // Keep only the connected body, so protected roads cannot create isolated puddles.
 const seed=[59,52],queue=[seed],seen=new Set([key(...seed)]);
 if(!wet.has(key(...seed)))return null;
 for(let i=0;i<queue.length;i++){const [x,z]=queue[i];for(const [dx,dz] of dirs){const k=key(x+dx,z+dz);if(wet.has(k)&&!seen.has(k)){seen.add(k);queue.push([x+dx,z+dz]);}}}
 for(const k of wet)if(!seen.has(k))wet.delete(k);
 for(let z=47;z<=57;z++)if(!protectedTiles.has(key(66,z))&&[z-1,z,z+1].some(zz=>wet.has(key(65,zz))))dam.add(key(66,z));
 const isWet=(x,z)=>wet.has(key(x,z)),isDam=(x,z)=>dam.has(key(x,z));
 const tile=(x,z)=>isDam(x,z)?"|":isWet(x,z)?"W":null;
 // Match the upstream river level at the inlet and let it drop toward the
 // flat reservoir surface. The lake itself never follows a sloped mesh.
 let inletLevel;const upstream=()=>inletLevel??=Math.max(RESERVOIR_LEVEL+.65,nativeWater?.sample(44.5,40.5)?.height??Math.min(centerHeight(42,43),centerHeight(46,43))-.25);
 // A broad approach, a short steep cascade, then a gently descending runout.
 const waterLevel=(x,z)=>{
  const drop=upstream()-RESERVOIR_LEVEL;
  const upper=1-.76*smooth((z-42.1)/1.25);
  return RESERVOIR_LEVEL+drop*upper*(1-smooth((x-45)/8));
 };
 const inJoin=(x,z)=>x>=41&&x<=48&&z>=36&&z<=46;
 const inletBankWeight=(x,z)=>(1-smooth((z-44)/3))*(1-smooth((Math.abs(x-44.5)-2.1)/2));
 const sample=(x,z)=>{
  if(!inBounds(x,z,1))return null;
  if(z<=37.75&&inJoin(x,z))return nativeWater?.sample(x,z)??null;
  const i=Math.floor(x-.5),j=Math.floor(z-.5),u=x-.5-i,v=z-.5-j;
  const cells=[[i,j,(1-u)*(1-v)],[i+1,j,u*(1-v)],[i,j+1,(1-u)*v],[i+1,j+1,u*v]];
  let density=0;for(const [a,b,q] of cells)if(isWet(a,b))density+=q;
  const native=inJoin(x,z)?nativeWater?.sample(x,z):null;
  if(!cells.some(([a,b])=>isWet(a,b))&&!native)return null;
  let edge=density-.5,height=waterLevel(x-.5,z-.5);
  // One union contour at the inlet. Blend height to the actual upstream
  // river, rather than drawing separate water sheets through one another.
  if(native){
   edge=Math.max(edge,native.edge);
   const blend=smooth((z-38)/3);
   height=mix(native.height,height,blend);
   if(z<=38)return {...native,edge,reservoir:true};
  }
  const falling=x<47&&z>42.35&&z<44.3&&upstream()-RESERVOIR_LEVEL>.45;
  const turn=smooth((z-44)/2);
  return {edge,height,depth:.32+Math.max(0,edge)*1.5,flowX:x<53?turn*.85:0,flowZ:x<53?1-turn*.48:1,speed:falling?2.35:x<53?.72:.10,ocean:false,reservoir:true};
 };
 // Cache the actual shore, including the southern edge facing the dry valley.
 // A one-tile lip cannot support a lake above the surrounding valley.
 const edges=[];
 for(const k of wet){const [x,z]=k.split(",").map(Number);for(const [dx,dz] of dirs){
  if(isWet(x+dx,z+dz))continue;
  const cx=x+.5+dx*.5,cz=z+.5+dz*.5;
  edges.push({a:[cx-dz*.5,cz-dx*.5],b:[cx+dz*.5,cz+dx*.5],cx,cz,dx,dz});
 }}
 const shoreCache=new Map();
 const shore=(x,z)=>{
  if(!inBounds(x,z,7))return null;
  const k=key(x,z);if(shoreCache.has(k))return shoreCache.get(k);
  let distance=Infinity,edge=null;
  for(const e of edges){if(Math.abs(x-e.cx)>7||Math.abs(z-e.cz)>7)continue;const d=segmentDistance(x,z,e.a,e.b);if(d<distance){distance=d;edge=e;}}
  const result=edge?{distance,edge}:null;if(shoreCache.size>=50000)shoreCache.clear();shoreCache.set(k,result);return result;
 };
 const protection=(x,z)=>{
  // Feather out near authored roads and structures, without modifying them.
  const tx=Math.floor(x),tz=Math.floor(z);if(protectedTiles.has(key(tx,tz)))return 0;
  let d=2;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)if(protectedTiles.has(key(tx+i,tz+j)))d=Math.min(d,Math.hypot(x-(tx+i+.5),z-(tz+j+.5)));
  return smooth((d-.48)/.85);
 };
 // Grade the west-facing hillside immediately north of AxKEA.
 // South Willowfin (18,0) = global (42,46). Do not redirect players south.
 // Raise only the low part of the existing slope toward its western crest.
 let westCrest;
 const westSlopeWeight=(x,z)=>{
  if(x<=34.1||x>=44.7||z<=42.8||z>=49.3)return 0;
  const tx=Math.floor(x),tz=Math.floor(z),t=rawTile(tx,tz);
  if(!["G","L","T","O","S","R","@","%"].includes(t)||isWet(tx,tz)||isDam(tx,tz)||sample(x,z)?.edge>=0)return 0;
  if(w.farmTerrain?.has(key(tx,tz))||w.combatTerrain?.has(key(tx,tz)))return 0;
  let foundation=1;
  for(const b of w.buildings??[]){
   const dx=Math.max(b.x-x,x-b.x-(b.width??1),0),dz=Math.max(b.y-z,z-b.y-(b.height??1),0);
   foundation=Math.min(foundation,smooth(Math.hypot(dx,dz)/.65));
   if(!foundation)return 0;
  }
  const west=smooth((x-34.1)/1.4),east=1-smooth((x-43.0)/1.7);
  const north=smooth((z-42.8)/2.4),south=1-smooth((z-47.25)/2.05);
  return west*east*north*south*foundation;
 };
 const affectsTerrain=(x,z)=>{if(westSlopeWeight(x,z)>0)return true;const q=shore(x,z);return !!q&&q.distance<6.5&&protection(x,z)>0;};
 const cliffWeight=(x,z)=>{
  if(isDam(Math.floor(x),Math.floor(z)))return 0;
  const q=shore(x,z);if(!q||q.distance>3.2||sample(x,z)?.edge>=0)return 0;
  return (1-smooth((q.distance-1.25)/1.95))*protection(x,z)*(1-inletBankWeight(x,z));
 };
 const originalGround=(x,z,h)=>{
  if(!inBounds(x,z,7))return h;
  const tx=Math.floor(x),tz=Math.floor(z),s=sample(x,z),q=shore(x,z);
  if(isDam(tx,tz))return Math.max(h,RESERVOIR_LEVEL+.40);
  if(inJoin(x,z)&&z<=38)return nativeWater?.bed(x,z,h)??h;
  if(s?.edge>=0){
   // Submerged shelf slopes up continuously toward the actual waterline.
   const bottom=Math.min(h,s.height-s.depth),rim=s.height-.035;
   const bed=mix(rim,bottom,smooth(s.edge/.40));
   return inJoin(x,z)&&nativeWater?mix(nativeWater.bed(x,z,h),bed,smooth((z-38)/3)):bed;
  }
  if(!q||q.distance>6.5)return h;
  const protect=protection(x,z);if(!protect)return h;
  const level=waterLevel(q.edge.cx-.5,q.edge.cz-.5),d=q.distance;
  // Rounded crest followed by a steep, solid escarpment and a broad talus
  // skirt. Extend the base into the existing hillside rather than creating
  // a vertical floating shelf. Natural higher ground is left intact.
  const ridge=level+.48+.08*Math.sin(q.edge.cx*1.8+q.edge.cz*1.2);
  const crest=mix(level+.025,ridge,smooth(d/.48));
  const fall=1-smooth((d-.52)/2.68);
  // Keep the retaining ridge on low ground. On high banks, blend a broad
  // shoreline slope instead of dropping straight from plateau to water.
  const retained=Math.max(h,mix(h,crest,fall));
  const grade=level+.04+.58*d;
  const bankFade=1-smooth((d-4.5)/2);
  const rock=h>grade?mix(retained,grade,bankFade):retained;
  let notch=mix(level+.035,h,smooth(d/1.45));
  // A narrow dry shoulder above the upper river allows players to walk
  // back along either bank instead of sliding into an inescapable trench.
  const shelfWeight=(1-smooth((z-41.8)/1.3))*smooth((z-37.7)/1.1)*(1-smooth((d-1.0)/2.15));
  const localWater=sample(q.edge.cx,q.edge.cz)?.height??level;
  const shoulder=Math.max(localWater+.06,Math.min(h,localWater+.15+d*.38));
  notch=mix(notch,shoulder,shelfWeight);
  const bank=mix(rock,notch,inletBankWeight(x,z));
  // West-bank trail beside village tiles 18,18 through 18,20.
  // Keep its longitudinal grade independent of the rapidly falling water:
  // a player must be able to retreat north along the bank above the falls.
  const trail=smooth((x-39.5)/1.4)*(1-smooth((x-42.55)/.55))*smooth((z-37.5)/1.1)*(1-smooth((z-44.2)/1.8));
  const trailHeight=Math.max(upstream()+.10,Math.min(h,upstream()+.26+Math.max(0,42.5-x)*.20));
  return mix(h,mix(bank,trailHeight,trail),protect);
 };
 const ground=(x,z,h)=>{
  const base=originalGround(x,z,h),weight=westSlopeWeight(x,z);
  if(!weight)return base;
  westCrest??=centerHeight(35,46);
  const target=westCrest-.18*(x-35.5);
  return mix(base,Math.max(base,target),weight);
 };
 return {tile,sample,ground,cliffWeight,affectsTerrain,westSlopeWeight,wet,dam,isWet,isDam,protectedTiles};
}
export function reservoirDamTile(add,x,z,y){
 // Broad stone-faced retaining wall, a continuous coping cap and buttresses.
 add("box",0x81796a,x,y+.36,z,.94,.72,1.015);
 for(let i=0;i<3;i++)add("box",0x9e9583,x,y+.12+i*.22,z,.98,.045,1.02);
 add("box",0xb8aa91,x,y+.78,z,1.08,.15,1.04);
 if(Math.floor(z)%2===0)for(const s of [-1,1])add("box",0x6d665d,x+s*.52,y+.27,z,.25,.54,.43);
}

// Save-load migration only. A previous save may now be in the new lake;
// never use this routine for normal movement or combat recovery.
export function reservoirShore(w,x,y,allowed){
 const t=w.tileSize,lake=w.reservoir;
 if(!lake||!Number.isFinite(x)||!Number.isFinite(y)||!lake.tile(Math.floor(x/t),Math.floor(y/t)))return null;
 const cx=Math.floor(x/t),cz=Math.floor(y/t),choices=[];
 for(let z=cz-12;z<=cz+12;z++)for(let a=cx-12;a<=cx+12;a++){
  if(lake.tile(a,z))continue;
  const px=(a+.5)*t,py=(z+.5)*t,d=Math.hypot(px-x,py-y);
  if(d<=12*t)choices.push({x:px,y:py,d});
 }
 choices.sort((a,b)=>a.d-b.d||a.y-b.y||a.x-b.x);
 const p=choices.find(q=>allowed(q.x,q.y));return p?{x:p.x,y:p.y}:null;
}
