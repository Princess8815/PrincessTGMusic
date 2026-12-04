// One continuous water field for mesh, banks and player terrain. Tile gameplay is unchanged.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const directions=[[1,0],[-1,0],[0,1],[0,-1]];
export const WATER_SUBDIVISIONS=4;
export const SEA_LEVEL=.035;
export function createWaterField({tile,centerHeight,river=null,authored=null,openWater=null,outdoor=true}){
 const tileCache=new Map(),levels=new Map(),fieldCache=new Map(),ordinaryCache=new Map(),channelCache=new Map();const cached=(cache,fn)=>(x,z)=>{const key=x+","+z;if(cache.has(key))return cache.get(key);if(cache.size>=100000)cache.clear();const value=fn(x,z);cache.set(key,value);return value;};
 const memo=(x,z)=>{const key=x+","+z;if(tileCache.has(key))return tileCache.get(key);if(tileCache.size>90000)tileCache.clear();const t=tile(x,z),wet=(t==="W"||t==="B")&&(!authored?.(x,z)||openWater?.(x,z));tileCache.set(key,wet);return wet;};
 const level=(x,z)=>{
  const key=x+","+z;if(levels.has(key))return levels.get(key);
  const queue=[[x,z]],seen=new Set([key]);let low=Infinity,large=false,known=null;
  // Finite local ponds get a fixed basin level; large bodies use the shared sea datum.
  for(let i=0;i<queue.length;i++){const [a,b]=queue[i],k=a+","+b;if(levels.has(k)){known=levels.get(k);break;}if(openWater?.(a,b)){large=true;break;}low=Math.min(low,centerHeight(a,b));if(queue.length>=768){large=true;break;}for(const [dx,dz] of directions){const nx=a+dx,nz=b+dz,nk=nx+","+nz;if(!seen.has(nk)&&memo(nx,nz)){seen.add(nk);queue.push([nx,nz]);}}}
  const h=known??(large?SEA_LEVEL:Math.max(-3,Number.isFinite(low)?low-.08:0)+SEA_LEVEL);
  if(levels.size>90000)levels.clear();for(const k of seen)levels.set(k,h);return h;
 };
 const ordinary=cached(ordinaryCache,(x,z)=>{
  const i=Math.floor(x-.5),j=Math.floor(z-.5),u=x-.5-i,v=z-.5-j,rows=[[i,j,(1-u)*(1-v)],[i+1,j,u*(1-v)],[i,j+1,(1-u)*v],[i+1,j+1,u*v]];
  let density=0,closest=null,best=Infinity;
  for(const [a,b,q] of rows)if(memo(a,b)){density+=q;const d=Math.hypot(x-a-.5,z-b-.5);if(d<best){best=d;closest=[a,b];}}
  if(!closest)return null;
  // Rounded contour, not the tile boundary. The low amplitude keeps dry tile centers dry.
  const edge=density-.5+.025*Math.sin(x*5.1+z*2.7)*Math.sin(z*4.3-x*1.9);
  const h=level(...closest);return {edge,height:h,flowX:0,flowZ:1,speed:.12,depth:.18+Math.max(0,edge)*.72,ocean:Math.abs(h-SEA_LEVEL)<1e-8};
 });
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
 return {sample,ordinary,channel:riverSurface,bed(x,z,ground){const s=sample(x,z);if(!s)return ground;const t=tile(Math.floor(x),Math.floor(z));if(t==="B")return ground;const bottom=s.height-s.depth;
  if(s.edge>=0)return Math.min(ground,bottom);
  // The dry bank rises smoothly outside the water instead of following a vertical tile edge.
  const blend=1-smooth(-s.edge/.30);return Math.min(ground,mix(ground,s.height-.06,blend));}};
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
  const cascade=layer!=="ordinary"&&poly.reduce((n,p)=>n+p.speed,0)/poly.length>1.1;
  const out=cascade?falls:indices,first=vertex(poly[0]);for(let i=1;i<poly.length-1;i++){const b=vertex(poly[i]),c=vertex(poly[i+1]);if(first!==b&&b!==c&&first!==c)out.push(first,b,c);}
 };
 for(let j=z0*sub;j<(z1+1)*sub;j++)for(let i=x0*sub;i<(x1+1)*sub;i++){if(horizon&&i/sub>=horizon.x0&&i/sub<horizon.x1+1&&j/sub>=horizon.z0&&j/sub<horizon.z1+1)continue;const a=point(i,j),b=point(i+1,j),c=point(i,j+1),d=point(i+1,j+1);triangle([a,c,b]);triangle([b,c,d]);}
 return {positions,colors,uv,flow,indices,falls};
}
