// One continuous water field for mesh, banks and player terrain. Tile gameplay is unchanged.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const directions=[[1,0],[-1,0],[0,1],[0,-1]];
export const WATER_SUBDIVISIONS=4;
export const SEA_LEVEL=.035;
export function createWaterField({tile,centerHeight,river=null,authored=null,reservoir=null,baseOrdinary=null,crossing=null,openWater=null,outdoor=true}){
 const tileCache=new Map(),levels=new Map(),fieldCache=new Map(),ordinaryCache=new Map(),channelCache=new Map();const cached=(cache,fn)=>(x,z)=>{const key=x+","+z;if(cache.has(key))return cache.get(key);if(cache.size>=100000)cache.clear();const value=fn(x,z);cache.set(key,value);return value;};
 const memo=(x,z)=>{const key=x+","+z;if(tileCache.has(key))return tileCache.get(key);if(tileCache.size>90000)tileCache.clear();const t=tile(x,z),wet=(t==="W"||t==="B")&&(!authored?.(x,z)||openWater?.(x,z));tileCache.set(key,wet);return wet;};
 const basin=(x,z)=>{
  const key=x+","+z;if(levels.has(key))return levels.get(key);
  const queue=[[x,z]],seen=new Set([key]);let low=Infinity,large=false,known=null,minX=x,maxX=x,minZ=z,maxZ=z;
  for(let i=0;i<queue.length;i++){
   const [a,b]=queue[i],k=a+","+b;if(levels.has(k)){known=levels.get(k);break;}
   if(openWater?.(a,b)){large=true;break;}
   low=Math.min(low,centerHeight(a,b));minX=Math.min(minX,a);maxX=Math.max(maxX,a);minZ=Math.min(minZ,b);maxZ=Math.max(maxZ,b);
   if(queue.length>=768){large=true;break;}
   for(const [dx,dz] of directions){const nx=a+dx,nz=b+dz,nk=nx+","+nz;if(!seen.has(nk)&&memo(nx,nz)){seen.add(nk);queue.push([nx,nz]);}}
  }
  const sx=maxX-minX+1,sz=maxZ-minZ+1,stream=!large&&Math.max(sx,sz)>=7&&Math.min(sx,sz)<=8&&Math.max(sx,sz)>=Math.min(sx,sz)*2.3;
  const h=known??{height:large?SEA_LEVEL:Math.max(-3,Number.isFinite(low)?low-.08:0)+SEA_LEVEL,ocean:large,stream,axis:sz>=sx?1:0};
  if(levels.size>90000)levels.clear();for(const k of seen)levels.set(k,h);return h;
 };
 // Narrow inland streams follow their local banks instead of taking the
 // lowest elevation of the entire river (which excavates enormous ravines).
 const streamLevels=new Map();
 const streamLevel=(x,z,b)=>{
  const key=x+","+z;if(streamLevels.has(key))return streamLevels.get(key);
  let sum=0,n=0;
  for(let offset=-2;offset<=2;offset++){
   const a=x+(b.axis?0:offset),c=z+(b.axis?offset:0);
   if(!memo(a,c))continue;
   const banks=[];
   for(const side of [-1,1])for(let d=1;d<=10;d++){
    const tx=a+(b.axis?side*d:0),tz=c+(b.axis?0:side*d);
    if(memo(tx,tz))continue;
    const h=centerHeight(tx,tz);if(Number.isFinite(h))banks.push(h);break;
   }
   if(banks.length){const q=3-Math.abs(offset);sum+=(Math.min(...banks)-.34)*q;n+=q;}
  }
  const h=n?sum/n:b.height;
  if(streamLevels.size>90000)streamLevels.clear();streamLevels.set(key,h);return h;
 };
 const ordinaryBase=(x,z)=>{
  const lake=reservoir?.(x,z);if(baseOrdinary)return lake??baseOrdinary(x,z);if(lake?.edge>=0)return lake;
  const i=Math.floor(x-.5),j=Math.floor(z-.5),u=x-.5-i,v=z-.5-j,rows=[[i,j,(1-u)*(1-v)],[i+1,j,u*(1-v)],[i,j+1,(1-u)*v],[i+1,j+1,u*v]];
  let density=0,closest=null,best=Infinity;const wetRows=[];
  for(const [a,b,q] of rows)if(memo(a,b)){density+=q;wetRows.push([a,b,q]);const d=Math.hypot(x-a-.5,z-b-.5);if(d<best){best=d;closest=[a,b];}}
  if(!closest)return lake??null;
  // Rounded contour, not the tile boundary. The low amplitude keeps dry tile centers dry.
  const edge=density-.5+.055*Math.sin(x*2.3+z*1.7)*Math.sin(z*2.1-x*1.3);
  if(lake&&edge<0)return lake;
  const basinInfo=basin(...closest),stream=basinInfo.stream;
  let h=basinInfo.height;
  if(stream&&density>0)h=wetRows.reduce((sum,[a,b,q])=>sum+streamLevel(a,b,basinInfo)*q,0)/density;
  let direction=1,speed=.12;
  if(stream){const [a,b]=closest,dx=basinInfo.axis?0:1,dz=basinInfo.axis?1:0;
   const before=memo(a-dx,b-dz)?streamLevel(a-dx,b-dz,basinInfo):streamLevel(a,b,basinInfo);
   const after=memo(a+dx,b+dz)?streamLevel(a+dx,b+dz,basinInfo):streamLevel(a,b,basinInfo);
   direction=after>before?-1:1;speed=.30+Math.min(.65,Math.abs(after-before)*.45);
  }
  return {edge,height:h,flowX:stream&&!basinInfo.axis?direction:0,flowZ:stream&&!basinInfo.axis?0:direction,speed,depth:.18+Math.max(0,edge)*.72,ocean:basinInfo.ocean,stream};
 };
 const ordinary=cached(ordinaryCache,(x,z)=>{const s=ordinaryBase(x,z);return crossing?crossing(x,z,s):s;});
 const channel=(x,z)=>{const r=river?.(x-.5,z-.5);if(!r)return null;return {edge:r.width-r.distance,height:r.height*.44+SEA_LEVEL,flowX:r.flowX??0,flowZ:r.flowZ??1,speed:r.speed??.5,depth:.18+Math.max(0,r.width-r.distance)*.16,ocean:false};};
 // Ocean is an independent, level body. Never blend its elevation with a river.
 const riverSurface=cached(channelCache,(x,z)=>{
  const r=channel(x,z);if(!r)return null;const o=ordinary(x,z);
  if(!o?.ocean)return r;
  // Fade the outlet to the sea BEFORE it intersects the ocean contour.
  const rise=1-smooth((o.edge+.45)/.45);
  return {...r,height:mix(SEA_LEVEL,r.height,rise),edge:Math.min(r.edge,-o.edge),speed:mix(.12,r.speed,rise)};
 });
 const evaluate=(x,z)=>{
  const a=ordinary(x,z),b=riverSurface(x,z);
  if(a?.edge>=0)return a;
  if(!b||b.edge<-.3)return a;
  return b;
 };
 const sample=(x,z)=>{const key=x+","+z;if(fieldCache.has(key))return fieldCache.get(key);if(fieldCache.size>=100000)fieldCache.clear();const value=evaluate(x,z);fieldCache.set(key,value);return value;};
 return {sample,ordinary,channel:riverSurface,bed(x,z,ground){const s=sample(x,z);if(!s)return ground;const bottom=s.height-s.depth;
  if(s.forcedChannel)return Math.min(ground,bottom);
  const crossing=s.bridgeCrossing??0;
  if(s.edge>=0){
   const bed=Math.min(ground,bottom);
   // A submerged shelf meets the dry bank continuously rather than
   // exposing a vertical strip of soil immediately beside the bridge.
   const shelf=mix(s.height-.055,bed,smooth(s.edge/.40));
   return mix(bed,shelf,crossing);
  }
  // The dry bank rises smoothly outside the water instead of following a vertical tile edge.
  const blend=1-smooth(-s.edge/(s.stream?.65:.45)),normal=Math.min(ground,mix(ground,s.height-.06,blend));
  const shoulder=mix(s.height-.055,ground,smooth(-s.edge/.50));
  return mix(normal,shoulder,crossing);}};
}
// Clip the same grid triangles as the ground mesh. Share edge vertices, so
// there are no disconnected slabs or T-junctions at curved shorelines.
export function waterMeshData(x0,z0,x1,z1,field,ground,sub=WATER_SUBDIVISIONS,{layer="all",horizon=null}={}){
 const positions=[],colors=[],uv=[],flow=[],indices=[],falls=[],points=new Map(),samples=new Map();
 const sampleLayer=(x,z)=>layer==="ordinary"?field.ordinary(x,z):layer==="channel"?field.channel(x,z):field.sample(x,z);
 const point=(i,j)=>{const k=i+","+j;if(samples.has(k))return samples.get(k);const x=i/sub,z=j/sub,s=sampleLayer(x,z),h=s?ground(x,z):0,p={x,z,y:s?.height??SEA_LEVEL,edge:s?(horizon&&!s.ocean?-1:s.edge):-1,depth:s?Math.max(0,s.height-h):0,fx:s?.flowX??0,fz:s?.flowZ??1,speed:s?.speed??.12,bed:h,valid:s?1:0};samples.set(k,p);return p;};
 const cross=(a,b,measure)=>{const va=measure(a),vb=measure(b),t=clamp(va/(va-vb));const p=Object.fromEntries(Object.keys(a).map(k=>[k,mix(a[k],b[k],t)]));if(!a.valid&&b.valid||a.valid&&!b.valid){const q=a.valid?a:b;for(const k of ["y","fx","fz","speed"])p[k]=q[k];p.valid=1;p.depth=Math.max(0,p.y-p.bed);}return p;};
 const clip=(poly,measure)=>{const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],inside=measure(a)>=0,next=measure(b)>=0;if(inside)out.push(a);if(inside!==next)out.push(cross(a,b,measure));}return out;};
 const vertex=p=>{const key=p.x.toFixed(6)+","+p.z.toFixed(6);if(points.has(key))return points.get(key);const i=positions.length/3,deep=clamp(p.depth/.75),shore=clamp(p.edge*5);positions.push(p.x,p.y,p.z);colors.push(mix(.22,.045,deep),mix(.56,.26,deep),mix(.51,.37,deep));uv.push(p.x,p.z);flow.push(p.fx,p.fz,p.speed,shore);points.set(key,i);return i;};
 const triangle=tri=>{
  if(tri.every(p=>p.edge<0))return;for(const p of tri)if(!p.valid)p.bed=ground(p.x,p.z);const clipped=clip(tri,p=>p.edge),poly=horizon?clipped:clip(clipped,p=>p.y-p.bed-.018);if(poly.length<3)return;
  // Water may meet an exposed bank; don't lift a whole surface to the ground.
  const cascade=!horizon&&poly.reduce((n,p)=>n+p.speed,0)/poly.length>1.1;
  const out=cascade?falls:indices,first=vertex(poly[0]);for(let i=1;i<poly.length-1;i++){const b=vertex(poly[i]),c=vertex(poly[i+1]);if(first!==b&&b!==c&&first!==c)out.push(first,b,c);}
 };
 for(let j=z0*sub;j<(z1+1)*sub;j++)for(let i=x0*sub;i<(x1+1)*sub;i++){if(horizon&&i/sub>=horizon.x0&&i/sub<horizon.x1+1&&j/sub>=horizon.z0&&j/sub<horizon.z1+1)continue;const a=point(i,j),b=point(i+1,j),c=point(i,j+1),d=point(i+1,j+1);triangle([a,c,b]);triangle([b,c,d]);}
 return {positions,colors,uv,flow,indices,falls};
}
