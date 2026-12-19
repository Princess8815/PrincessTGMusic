import {outdoorParkContains,PARK_LEVEL} from "./theme-park-world.js?v=whole-park-1-normal-grade-1";
import {deepStairSurface} from "./deep-mine-scenery.js";
import {centralDeckAt,centralGroundGrade,regionalPlatformGround,regionalPlatformDeckAt,terminalTrackGround} from "./terminal-public-layout.js?v=station-sweep-1-full-size-1-level-boarding-1-station-approach-1-east-loop-1-forecourt-1-vestibule-scale-1-extra-trains-1-boardwalk-access-1-boardwalk-guards-1";
import {roomBed} from "./room-terrain.js";
import {terrainDelta} from "./terrain-brush.js";
import {floorHeight} from "./custom-mines.js";
import {isSlimeBurrow,slimeHoleOffset} from "./dungeon-approach.js";
import {fishingDockSurface} from "./fishing-dock.js";
import {entranceSurface} from "./building-access-3d.js";
import {bridgeSurface,headwaterBridgeApproach} from "./bridge-3d.js";
// Render-only seamless terrain and animated surfaces.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
export function smoothHeight(raw,x,z){const i=Math.floor(x-.5),j=Math.floor(z-.5),u=x-.5-i,v=z-.5-j;return mix(mix(raw(i,j),raw(i+1,j),u),mix(raw(i,j+1),raw(i+1,j+1),u),v);}
export function blendWeights(x,z){const i=Math.floor(x-.5),j=Math.floor(z-.5),u=smooth(clamp((x-.5-i-.25)/.5,0,1)),v=smooth(clamp((z-.5-j-.25)/.5,0,1));return [[i,j,(1-u)*(1-v)],[i+1,j,u*(1-v)],[i,j+1,(1-u)*v],[i+1,j+1,u*v]];}
function hash(x,z){let n=Math.imul(x,374761393)^Math.imul(z,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;}
export function landscapeNoise(x,z){const i=Math.floor(x),j=Math.floor(z),u=smooth(x-i),v=smooth(z-j);return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);}
export function terrainData(x0,z0,x1,z1,tile,height,shade,sub=3,water=false,waterMask=null){
 const positions=[],colors=[],uv=[],indices=[],vertices=new Map();
 const point=(ix,iz)=>{const key=ix+","+iz;if(vertices.has(key))return vertices.get(key);const x=ix/sub,z=iz/sub,i=positions.length/3;positions.push(x,height(x,z)+(water?.045:0),z);colors.push(...shade(x,z));uv.push(x*.72,z*.72);vertices.set(key,i);return i;};
 for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const t=tile(x,z);if(t==null||(water&&!waterMask&&t!=="W"&&t!=="B"))continue;for(let j=0;j<sub;j++)for(let i=0;i<sub;i++){if(water&&waterMask&&!waterMask(x+(i+.5)/sub,z+(j+.5)/sub,t))continue;const a=point(x*sub+i,z*sub+j),b=point(x*sub+i+1,z*sub+j),c=point(x*sub+i,z*sub+j+1),d=point(x*sub+i+1,z*sub+j+1);indices.push(a,c,b,b,c,d);}}
 return {positions,colors,uv,indices};
}
export function createSurfaceGeometry(T,data){const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(data.positions,3));g.setAttribute("color",new T.Float32BufferAttribute(data.colors,3));g.setAttribute("uv",new T.Float32BufferAttribute(data.uv,2));g.setIndex(data.indices);if(data.flow)g.setAttribute("waterFlow",new T.Float32BufferAttribute(data.flow,4));g.computeVertexNormals();g.computeBoundingSphere();return g;}
export function surfaceMaterials(T){
 const clock={value:0},wind={value:.35},skyTint={value:new T.Color(0xaac9db)},player={value:new T.Vector3(1e6,1e6,1e6)},size=128,bytes=new Uint8Array(size*size*4);
 for(let z=0;z<size;z++)for(let x=0;x<size;x++){const i=(z*size+x)*4,v=Math.round(180+landscapeNoise(x/5,z/5)*30+hash(x,z)*29+hash(x*13,z*11)*10);bytes[i]=bytes[i+1]=bytes[i+2]=v;bytes[i+3]=255;}
 const detail=new T.DataTexture(bytes,size,size,T.RGBAFormat);detail.wrapS=detail.wrapT=T.RepeatWrapping;detail.magFilter=T.LinearFilter;detail.minFilter=T.LinearMipmapLinearFilter;detail.generateMipmaps=true;detail.needsUpdate=true;
 const ground=new T.MeshStandardMaterial({vertexColors:true,map:detail,roughness:1});
 // A sky-tinted Fresnel sheen substitutes for a second render pass. The
 // continuous mesh keeps its existing water field; only ripple shading moves.
 const makeWater=(cascade,cave=false)=>{
  const mat=new T.MeshPhongMaterial({vertexColors:true,color:0xffffff,shininess:cascade?28:78,specular:cave?0x365866:0x66838d,emissive:cave?0x123b48:0x000000,emissiveIntensity:cave?.65:0,side:T.DoubleSide,transparent:false});
  mat.onBeforeCompile=s=>{
   s.uniforms.rpgTime=clock;s.uniforms.rpgWind=wind;s.uniforms.rpgSky=skyTint;
   s.vertexShader="uniform float rpgTime; uniform float rpgWind; attribute vec4 waterFlow; varying vec3 rpgWaterPos; varying vec4 rpgFlow;\n"+s.vertexShader;
   s.vertexShader=s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
    rpgWaterPos=position;
    rpgFlow=waterFlow;
    float ripple=sin(dot(position.xz,vec2(2.15,1.29))-rpgTime*1.32)
      +0.48*sin(dot(position.xz,vec2(-0.96,3.66))-rpgTime*1.71);
    transformed.y+=ripple*mix(0.007,0.020,clamp(rpgWind,0.0,1.0))*smoothstep(0.0,0.45,rpgFlow.w);
   `);
   s.fragmentShader="uniform float rpgTime; uniform float rpgWind; uniform vec3 rpgSky; varying vec3 rpgWaterPos; varying vec4 rpgFlow;\n"+s.fragmentShader;
   s.fragmentShader=s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
    vec2 waterDir=normalize(rpgFlow.xy+vec2(0.0001));
    vec2 waterSide=vec2(-waterDir.y,waterDir.x);
    float travel=dot(rpgWaterPos.xz,waterDir)-rpgTime*rpgFlow.z*1.36;
    float lane=dot(rpgWaterPos.xz,waterSide);
    float waveA=dot(rpgWaterPos.xz,vec2(2.15,1.29))-rpgTime*1.32;
    float waveB=dot(rpgWaterPos.xz,vec2(-0.96,3.66))-rpgTime*1.71;
    float waveC=3.5*travel+0.65*sin(lane*1.8);
    float textureWave=sin(waveA)+0.44*sin(waveB)+0.28*sin(waveC);
    float bank=1.0-smoothstep(0.02,0.68,rpgFlow.w);
    float shallowBands=1.0-abs(sin(waveB*1.68+0.95*sin(waveC)));
    float paleLace=smoothstep(0.81,0.97,shallowBands)*bank;
    float fast=smoothstep(0.75,1.7,rpgFlow.z);
    float whitewater=smoothstep(0.73,0.98,sin(lane*14.0+sin(travel*2.7))*sin(travel*6.8+rpgWaterPos.y*2.5));
    diffuseColor.rgb*=0.98+textureWave*0.041;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.61,0.81,0.77),paleLace*0.059+whitewater*fast*0.43);
    `+(cascade?`
    float fallTravel=dot(rpgWaterPos.xz,waterDir)-rpgWaterPos.y*1.15-rpgTime*3.7;
    float ribbons=0.5+0.5*sin(lane*24.0+sin(fallTravel*1.7)*0.8);
    float rush=0.5+0.5*sin(fallTravel*8.2+lane*3.4);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.72,0.88,0.91),0.13+pow(ribbons,3.0)*(0.18+0.40*rush)+whitewater*0.15);
    `:""));
   s.fragmentShader=s.fragmentShader.replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
    vec2 slope=vec2(2.15,1.29)*cos(waveA)+vec2(-0.96,3.66)*cos(waveB)*0.48
      +waterDir*cos(waveC)*0.94;
    float waveStrength=mix(0.019,0.033,clamp(rpgWind,0.0,1.0));
    normal=normalize(normal+mat3(viewMatrix)*vec3(-slope.x,0.0,-slope.y)*waveStrength);
    float nDotEye=clamp(dot(normal,normalize(vViewPosition)),0.0,1.0);
    float fresnelEdge=1.0-nDotEye;
    float fresnel=fresnelEdge*fresnelEdge*fresnelEdge;
    vec3 reflectedSky=mix(vec3(0.045,0.105,0.15),rpgSky,0.66);
    float sheen=${cascade?"0.055":cave?"0.035":"0.075+0.34*fresnel"};
    diffuseColor.rgb=mix(diffuseColor.rgb,reflectedSky,sheen);
   `);
  };
  mat.customProgramCacheKey=()=>cascade?"rpg-cascade-v4":cave?"rpg-cave-water-v2":"rpg-water-v3";
  return mat;
 };
 const water=makeWater(false),caveWater=makeWater(false,true),cascade=makeWater(true);
 const foliage=new T.MeshStandardMaterial({color:0xffffff,roughness:.94,side:T.DoubleSide});
 foliage.onBeforeCompile=s=>{s.uniforms.rpgTime=clock;s.uniforms.rpgWind=wind;s.uniforms.rpgPlayer=player;s.vertexShader="uniform float rpgTime; uniform float rpgWind; uniform vec3 rpgPlayer;\n"+s.vertexShader;s.vertexShader=s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat phase=instanceMatrix[3].x*0.8+instanceMatrix[3].z*0.65; float bend=sin(rpgTime*1.6+phase)*0.09*rpgWind; transformed.x+=bend*(position.y+0.5); transformed.z+=bend*0.5*(position.y+0.5); vec3 center=instanceMatrix[3].xyz; vec2 away=center.xz-rpgPlayer.xz; float distance=length(away); float push=(1.0-smoothstep(0.12,1.1,distance))*(1.0-smoothstep(0.25,1.6,abs(center.y-rpgPlayer.y))); vec3 delta=vec3(away.x,0.0,away.y)/max(distance,0.08)*push*0.52; vec3 bx=instanceMatrix[0].xyz,by=instanceMatrix[1].xyz,bz=instanceMatrix[2].xyz; transformed+=vec3(dot(delta,bx)/max(dot(bx,bx),0.001),dot(delta,by)/max(dot(by,by),0.001),dot(delta,bz)/max(dot(bz,bz),0.001)); transformed.y-=push*(position.y+0.5)*0.25;\n#endif");};foliage.customProgramCacheKey=()=>"rpg-foliage-v1";
 // Grounded grass has a separate shader from foliage: gusts and nearby
 // movement bend only the blade tips, so the roots never lift or slide.
 const grass=new T.MeshStandardMaterial({color:0xffffff,roughness:1,side:T.DoubleSide,vertexColors:true});
 grass.onBeforeCompile=s=>{
  s.uniforms.rpgTime=clock;s.uniforms.rpgWind=wind;s.uniforms.rpgPlayer=player;
  s.vertexShader="uniform float rpgTime; uniform float rpgWind; uniform vec3 rpgPlayer;\n"+s.vertexShader;
  s.vertexShader=s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
   #ifdef USE_INSTANCING
   vec3 root=instanceMatrix[3].xyz;
   float tip=clamp(position.y*2.55,0.0,1.0);
   float gust=sin(rpgTime*1.68+root.x*0.88+root.z*0.52);
   vec2 away=root.xz-rpgPlayer.xz;
   float actorDistance=length(away);
   float press=(1.0-smoothstep(0.12,0.74,actorDistance))*(1.0-smoothstep(0.75,1.45,abs(root.y-rpgPlayer.y)));
   vec2 windPush=vec2(gust,0.53*gust)*rpgWind*0.125;
   vec2 actorPush=away/max(actorDistance,0.06)*press*0.17;
   vec3 motion=vec3(windPush.x+actorPush.x,-press*0.070,windPush.y+actorPush.y);
   vec3 bx=instanceMatrix[0].xyz,by=instanceMatrix[1].xyz,bz=instanceMatrix[2].xyz;
   transformed+=tip*tip*vec3(dot(motion,bx)/max(dot(bx,bx),0.001),dot(motion,by)/max(dot(by,by),0.001),dot(motion,bz)/max(dot(bz,bz),0.001));
   #endif`);
 };
 grass.customProgramCacheKey=()=>"rpg-rooted-grass-v1";
 // Every primitive of a plant shares one root; world-space deformation
 // keeps adjoining stems, leaves and fruit together while brushing past.
 const plant=new T.MeshStandardMaterial({color:0xffffff,roughness:.92,side:T.DoubleSide});
 plant.onBeforeCompile=s=>{
  s.uniforms.rpgTime=clock;s.uniforms.rpgWind=wind;s.uniforms.rpgPlayer=player;
  s.vertexShader="uniform float rpgTime; uniform float rpgWind; uniform vec3 rpgPlayer; attribute vec3 plantRoot;\n"+s.vertexShader;
  s.vertexShader=s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec3 worldPart=(instanceMatrix*vec4(position,1.0)).xyz; float height=max(0.0,worldPart.y-plantRoot.y); vec2 away=plantRoot.xz-rpgPlayer.xz; float dist=length(away); float push=(1.0-smoothstep(0.12,0.95,dist))*(1.0-smoothstep(0.9,1.9,abs(plantRoot.y-rpgPlayer.y))); vec2 direction=away/max(dist,0.08); float phase=plantRoot.x*0.8+plantRoot.z*0.65; vec2 breeze=vec2(sin(rpgTime*1.6+phase),cos(rpgTime*1.2+phase))*0.045*rpgWind; vec2 shift=(breeze+direction*push*0.28)*min(height,1.5); vec3 delta=vec3(shift.x,-height*push*0.055,shift.y); vec3 bx=instanceMatrix[0].xyz,by=instanceMatrix[1].xyz,bz=instanceMatrix[2].xyz; transformed+=vec3(dot(delta,bx)/max(dot(bx,bx),0.0000001),dot(delta,by)/max(dot(by,by),0.0000001),dot(delta,bz)/max(dot(bz,bz),0.0000001));\n#endif");
 };plant.customProgramCacheKey=()=>"rpg-rooted-plant-v1";
 return {ground,water,caveWater,cascade,foliage,grass,plant,detail,clock,wind,skyTint,player};
}
export function grassGeometry(T){
 const p=[],idx=[],colors=[];
 for(let i=0;i<7;i++){
  const a=i*2.399+hash(i,2)*.27,rx=Math.cos(a),rz=Math.sin(a),r=.025+hash(i,11)*.15;
  const x=rx*r,z=rz*r,h=.105+hash(i,7)*.275,width=.012+hash(i,5)*.016,lean=h*(.14+hash(i,13)*.52),k=p.length/3;
  const dx=-rz*width,dz=rx*width,mx=x+rx*lean*.28,mz=z+rz*lean*.28;
  p.push(x-dx,0,z-dz,x+dx,0,z+dz,mx-dx*.59,h*.57,mz-dz*.59,mx+dx*.59,h*.57,mz+dz*.59,x+rx*lean,h,z+rz*lean);
  idx.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4);
  const tint=.84+hash(i,41)*.15;
  colors.push(tint*.45,tint*.57,tint*.43,tint*.48,tint*.61,tint*.48,tint*.80,tint*.86,tint*.69,tint*.83,tint*.89,tint*.72,tint,tint*.98,tint*.79);
 }
 const g=new T.BufferGeometry();
 g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("color",new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();return g;
}

// Shared continuous ground surface for camera, terrain, and movement.
export function baseGroundHeight(world,x,z){return visualElevation(smoothHeight((a,b)=>world.elevationAt?.(a,b)??world.elevation??0,x,z),world.id==="outside")+terrainDelta(world,x,z);}
// Shoreline samples are cached per water field. All banks, including sea,
// river and reservoir shores, use the same continuous grade. Only actual
// wetted points influence the surface, never the edge of a biome/chunk.
const shorelineCache=new WeakMap();
function shoreline(w,x,z){
 const field=w.waterModel;if(!field)return null;
 let cache=shorelineCache.get(w);
 if(!cache||cache.field!==field||cache.revision!==w.terrainRevision){cache={field,revision:w.terrainRevision,edges:new Map(),near:new Map()};shorelineCache.set(w,cache);}
 const sample=(a,b)=>field.sample(a,b),wet=s=>s?.edge>=0;
 const edgePoints=(i,j)=>{
  const key=i+","+j;if(cache.edges.has(key))return cache.edges.get(key);
  const x=i+.5,z=j+.5,center=sample(x,z),out=[];
  if(wet(center))for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   if(wet(sample(x+dx,z+dz)))continue;
   let lo=0,hi=1,level=center.height;
   for(let k=0;k<7;k++){const t=(lo+hi)/2,s=sample(x+dx*t,z+dz*t);if(wet(s)){lo=t;level=s.height;}else hi=t;}
   out.push({x:x+dx*(lo+hi)/2,z:z+dz*(lo+hi)/2,height:level});
  }
  if(cache.edges.size>=60000)cache.edges.clear();cache.edges.set(key,out);return out;
 };
 const i=Math.floor(x),j=Math.floor(z),key=i+","+j;
 let points=cache.near.get(key);
 if(!points){
  points=[];for(let dz=-8;dz<=8;dz++)for(let dx=-8;dx<=8;dx++)if(dx*dx+dz*dz<=72)points.push(...edgePoints(i+dx,j+dz));
  if(cache.near.size>=14000)cache.near.clear();cache.near.set(key,points);
 }
 let d=Infinity;for(const p of points)d=Math.min(d,Math.hypot(x-p.x,z-p.z));
 if(d>7.5)return null;
 let level=0,total=0;
 for(const p of points){const distance=Math.hypot(x-p.x,z-p.z),q=Math.max(0,1-(distance-d)/2.4);if(q){level+=p.height*q*q;total+=q*q;}}
 return total?{distance:d,height:level/total}:null;
}
function naturalGroundHeight(world,x,z){
 const h=naturalBankHeight(world,x,z);
 if(world.id!=="outside"||world.customMineFloor)return h;
 const water=world.waterModel?.sample(x,z);
 if(water?.edge>=0||water?.forcedChannel)return h;
 // Local repairs for documented dry terrain traps. The shoreline is still
 // authoritative at water edges; explicit height edits remain authoritative.
 const delta=terrainDelta(world,x,z),base=(a,b)=>baseGroundHeight(world,a,b)-terrainDelta(world,a,b);
 let y=h-delta;
 for(const fill of [fillVillageCrevice,fillNorthFieldsCrevice,fillWestVillageValley,fillWestCottagePocket,fillEastFieldsValley])y=fill(world,x,z,y,base);
 return y+delta;
}
function naturalBankHeight(world,x,z){
 const raw=smoothHeight((a,b)=>world.elevationAt?.(a,b)??world.elevation??0,x,z);
 const base=visualElevation(raw,world.id==="outside")+terrainDelta(world,x,z);if(world.roomTerrain)return roomBed(world,x,z,base);
 if(!world.waterModel){
  if(world.id==="outside"&&world.riverBedRaw){const bed=world.riverBedRaw(x-.5,z-.5,raw);if(Number.isFinite(bed))return visualElevation(Math.min(raw,bed),true)+terrainDelta(world,x,z);}
  return base;
 }
 // Deep Mine lakes share the same excavated bed as authored mine pools. Without this, the water surface is below solid ground and every water triangle is clipped away.
 if(world.customMineFloor||world.deepMineFloor)return world.waterModel.bed?.(x,z,base)??base;
 if(world.id!=="outside")return base;
 const s=world.waterModel.sample(x,z);
 const building=(world.assetTerrainBuildings??world.buildings)?.some(b=>x>=b.x&&x<=b.x+(b.width??1)&&z>=b.y&&z<=b.y+(b.height??1));
 if(s?.headwater&&building)return base;
 // Use the exact water contour and keep the entire wet area submerged.
 if(s?.edge>=0){
  const rim=s.height-.045,bottom=s.height-Math.max(.12,s.depth);
  if(s.forcedChannel&&s.bridgeCrossing)return Math.min(base,bottom);
  return Math.min(base,mix(rim,bottom,smooth(clamp(s.edge/(s.headwater?.55:.40),0,1))));
 }
 const q=shoreline(world,x,z);
 if(!q)return base;
 // The dry slope rises from the actual shoreline, not from tile edges.
 // A .48 grade is below the movement limit, and blends to the rolling
 // landscape with no cliff-like seam. Keep a dry lip around low basins.
 let d=q.distance,level=q.height;
 if(s&&s.edge<0&&s.edge>-.16){
  const t=smooth(clamp((-s.edge)/.16,0,1));level=mix(s.height,level,t);d=mix(Math.min(d,-s.edge),d,t);
 }
 const rim=level+.035,run=.48*d;
 const graded=clamp(base,rim-run,rim+run);
 // Mountain cascades are authored features; ordinary land follows the bank.
 const fade=smooth(clamp((d-6.5)/1,0,1));
 let h=mix(graded,base,fade);
 if(world.reservoir?.isDam(Math.floor(x),Math.floor(z)))h=Math.max(h,world.reservoir.sample(x,z)?.height??3.25);
 return h;
}
// Fill the narrow dry depression immediately north of the village cottages.
// Local village tile (12,0) is global (36,22); the ditch is at global z=24.
export function fillVillageCrevice(world,x,z,ground,base=(a,b)=>baseGroundHeight(world,a,b)){
 if(world.id!=="outside"||x<=35.75||x>=43||z<=23.5||z>=25.5)return ground;
 const tx=Math.floor(x),tz=Math.floor(z),tile=world.streamPhysicalGroundTile?.(tx,tz)??world.streamGroundTile?.(tx,tz)??world.visualTile?.(tx,tz)??world.tiles?.[tz]?.[tx];
 if(!tile||["W","B","P","F","|","!","?","#","J","b"].includes(tile))return ground;
 if(world.farmTerrain?.has(tx+","+tz)||world.combatTerrain?.has(tx+","+tz))return ground;
 if((world.assetTerrainBuildings??world.buildings)?.some(b=>x>=b.x&&x<=b.x+(b.width??1)&&z>=b.y&&z<=b.y+(b.height??1)))return ground;
 const water=world.waterModel?.sample(x,z);
 if(water?.forcedChannel||water?.edge>=0)return ground;
 const feather=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
 const side=feather((x-35.75)/1.25)*feather((43-x)/.75);
 const shore=water?feather(-water.edge/.35):1;
 // Anchor to the intact north/south shoulders, rather than the bottom of the
 // ditch. The north half of a cottage tile may receive fill beneath its
 // foundation, but its center at z=25.5 (model elevation) is unchanged.
 const target=mix(base(x,23.5),base(x,25.5),(z-23.5)/2);
 return mix(ground,Math.max(ground,target),side*shore);
}
// North Willowfin Fields (23,15) = global (47,15).
// Fill only the dry two-row trench west of the new river bend.
export function fillNorthFieldsCrevice(world,x,z,ground,base=(a,b)=>baseGroundHeight(world,a,b)){
 if(world.id!=="outside"||x<=36.5||x>=49.5||z<=12.5||z>=19.5)return ground;
 const tx=Math.floor(x),tz=Math.floor(z),tile=world.streamPhysicalGroundTile?.(tx,tz)??world.streamGroundTile?.(tx,tz)??world.visualTile?.(tx,tz)??world.tiles?.[tz]?.[tx];
 if(!tile||["W","B","P","H","F","|","!","?","#","J","b"].includes(tile))return ground;
 if(world.farmTerrain?.has(tx+","+tz)||world.combatTerrain?.has(tx+","+tz))return ground;
 if((world.assetTerrainBuildings??world.buildings)?.some(b=>x>=b.x&&x<=b.x+(b.width??1)&&z>=b.y&&z<=b.y+(b.height??1)))return ground;
 const water=world.waterModel?.sample(x,z);
 if(water?.forcedChannel||water?.edge>=0)return ground;
 const side=smooth(clamp((x-36.5)/2,0,1))*smooth(clamp((49.5-x)/.8,0,1));
 const shore=water?smooth(clamp(-water.edge/.65,0,1)):1;
 // Interpolate the undisturbed shoulders. Never lower the terrain or
 // raise the river bed. Preserve the exact heights at both ends.
 const target=mix(base(x,14.5),base(x,17.5),clamp((z-14.5)/3,0,1));
 const ends=smooth(clamp((z-12.5)/2,0,1))*smooth(clamp((19.5-z)/2,0,1));
 return mix(ground,Math.max(ground,target),side*shore*ends);
}
// Remove the dry seam valley between the mines/Fernwood and Willowfin.
// Village local (0,2) = global (24,24). The depression extends north;
// feather over the length of the corridor instead of making a new cliff.
export function fillWestVillageValley(world,x,z,ground,base=(a,b)=>baseGroundHeight(world,a,b)){
 if(world.id!=="outside"||x<=13.5||x>=30.5||z<=2.5||z>=31.5)return ground;
 const tx=Math.floor(x),tz=Math.floor(z),tile=world.streamPhysicalGroundTile?.(tx,tz)??world.streamGroundTile?.(tx,tz)??world.visualTile?.(tx,tz)??world.tiles?.[tz]?.[tx];
 if(!tile||["W","B","P","H","F","|","!","?","#","J","b"].includes(tile))return ground;
 if(world.farmTerrain?.has(tx+","+tz)||world.combatTerrain?.has(tx+","+tz))return ground;
 if((world.assetTerrainBuildings??world.buildings)?.some(b=>x>=b.x&&x<=b.x+(b.width??1)&&z>=b.y&&z<=b.y+(b.height??1)))return ground;
 const water=world.waterModel?.sample(x,z);
 if(water?.forcedChannel||water?.edge>=0)return ground;
 const q=t=>smooth(clamp(t,0,1));
 // The eastern shoulder narrows beside the existing cottage row. Anchor
 // to its untouched western foundation edge instead of filling under it.
 const cottage=q((z-23.5)/2.5)*q((29.5-z)/1.5);
 const west=13.5,east=mix(30.5,28,cottage);
 if(x>=east)return ground;
 const ends=q((z-2.5)/17.5)*q((31.5-z)/1.5);
 const shore=water?q(-water.edge/.65):1;
 // Matching the actual shoulder heights at both edges makes the fill
 // continuous without a secondary steep lip from a lateral fade.
 // Keep the middle of the former valley at the main plateau grade.
 // The lower cottage shoulder only influences the short eastern apron.
 const westHeight=base(west,z),crest=base(30.5,z),mid=24.5;
 const middle=mix(westHeight,crest,(mid-west)/(30.5-west));
 const target=x<=mid?mix(westHeight,middle,(x-west)/(mid-west)):mix(middle,base(east,z),(x-mid)/(east-mid));
 return mix(ground,Math.max(ground,target),ends*shore);
}
// Close the remaining foundation pocket on the eastern side of the filled
// valley (Willowfin local 0,5 = global 24,27). Unlike the first pass, allow
// soil under cottages: their supports and entrances follow the shared ground.
export function fillWestCottagePocket(world,x,z,ground,base=(a,b)=>baseGroundHeight(world,a,b)){
 if(world.id!=="outside"||x<=23.5||x>=32.5||z<=23.5||z>=31.5)return ground;
 const tx=Math.floor(x),tz=Math.floor(z),tile=world.streamPhysicalGroundTile?.(tx,tz)??world.streamGroundTile?.(tx,tz)??world.visualTile?.(tx,tz)??world.tiles?.[tz]?.[tx];
 if(!tile||["W","B","P","|","!","?","#","J","b"].includes(tile))return ground;
 if(world.farmTerrain?.has(tx+","+tz)||world.combatTerrain?.has(tx+","+tz))return ground;
 const water=world.waterModel?.sample(x,z);
 if(water?.forcedChannel||water?.edge>=0)return ground;
 const q=t=>smooth(clamp(t,0,1));
 const weight=q((x-23.5)/1.25)*q((32.5-x)/1.5)*q((z-23.5)/1.5)*q((31.5-z)/2);
 const shore=water?q(-water.edge/.65):1;
 // Span the old depression using the intact western plateau and village
 // road, not the depressed cottage edge that was previously an anchor.
 const target=mix(base(13.5,z),base(32.5,z),(x-13.5)/19);
 return mix(ground,Math.max(ground,target),weight*shore);
}
// North Willowfin local (34,13) = global (58,13).
// The gap between the eastern field road and Grove road is an accidental
// dry seam in the elevation field. Join the shoulders across the gap.
export function fillEastFieldsValley(world,x,z,ground,base=(a,b)=>baseGroundHeight(world,a,b)){
 if(world.id!=="outside"||x<=54.5||x>=69.5||z<=.5||z>=34.5)return ground;
 const tx=Math.floor(x),tz=Math.floor(z),tile=world.streamPhysicalGroundTile?.(tx,tz)??world.streamGroundTile?.(tx,tz)??world.visualTile?.(tx,tz)??world.tiles?.[tz]?.[tx];
 if(!tile||["W","B","P","H","F","#","J","b"].includes(tile))return ground;
 if(world.farmTerrain?.has(tx+","+tz)||world.combatTerrain?.has(tx+","+tz))return ground;
 if((world.assetTerrainBuildings??world.buildings)?.some(b=>x>=b.x&&x<=b.x+(b.width??1)&&z>=b.y&&z<=b.y+(b.height??1)))return ground;
 const water=world.waterModel?.sample(x,z);
 if(water?.forcedChannel||water?.edge>=0)return ground;
 const q=t=>smooth(clamp(t,0,1));
 const ends=q((z-.5)/9)*q((34.5-z)/12);
 const shore=water?q(-water.edge/.8):1;
 const target=mix(base(54.5,z),base(69.5,z),(x-54.5)/15);
 return mix(ground,Math.max(ground,target),ends*shore);
}
// Render and physics share exactly the same triangle interpolation. A
// camera/player can no longer occupy a different height than the mesh.
export const GROUND_SUBDIVISIONS=4;
const groundCache=new WeakMap();
// Raised tiled lobby, two shallow steps down to the bowling approach. Arcade floor stays at zero.
export function arcadeLobbyHeight(world,x,z){if(world.arcadeBar)return .36;if(!world.arcade||z<20||z>=28)return 0;return z<21?.12:z<22?.24:z<26?.36:z<27?.24:.12;}
export function groundHeight(world,x,z,ignoreExcavation=false){
 // The Boardwalk is one level building pad. Rail cut/fill, seasonal land
 // relief and generated banks remain outside; they cannot tilt a game pad.
 if(world.id==="outside"&&outdoorParkContains(world,x,z))return PARK_LEVEL;
 if(world.parkourSurfaceAt)return world.parkourSurfaceAt(x,z)??0;
 const deep=deepStairSurface(world,x,z);if(deep!==null)return deep;
 if(world.arcade||world.arcadeBar)return arcadeLobbyHeight(world,x,z);
 const excavation=ignoreExcavation?null:floorHeight(world,x,z);if(excavation!==null)return excavation;
 let q=groundCache.get(world);
 if(!q||q.elevation!==world.elevationAt||q.water!==world.waterModel||q.tiles!==world.tiles||q.revision!==world.terrainRevision||q.assetRevision!==world.assetRevision){
  q={elevation:world.elevationAt,water:world.waterModel,tiles:world.tiles,revision:world.terrainRevision,assetRevision:world.assetRevision,points:new Map()};groundCache.set(world,q);
 }
 const n=GROUND_SUBDIVISIONS,i=Math.floor(x*n),j=Math.floor(z*n),u=x*n-i,v=z*n-j;
 const at=(a,b)=>{const key=a+","+b;if(q.points.has(key))return q.points.get(key);const y=naturalGroundHeight(world,a/n,b/n);if(q.points.size>=160000)q.points.clear();q.points.set(key,y);return y;};
 if(q.portals!==world.portals||q.assetRevision!==world.assetRevision||!q.portalReady){q.portals=world.portals;q.assetRevision=world.assetRevision;q.burrow=world.id==="outside"?world.portals?.find(isSlimeBurrow):null;q.portalReady=true;}
 const portal=q.burrow,near=portal&&Math.abs(x-portal.x-.5)<.84&&Math.abs(z-portal.y-.5)<.84;
 const sample=near?(a,b)=>at(a,b)+slimeHoleOffset(portal,a/n,b/n):at;
 const a=sample(i,j),b=sample(i+1,j),c=sample(i,j+1),d=sample(i+1,j+1);
 const base=u+v<=1?a*(1-u-v)+b*u+c*v:b*(1-v)+c*(1-u)+d*(u+v-1);return terminalTrackGround(world,x,z,regionalPlatformGround(world,x,z,centralGroundGrade(world,x,z,base)));
}
export function walkHeight(world,x,z){const station=centralDeckAt(world,x,z)??regionalPlatformDeckAt(world,x,z);if(station!==null)return station;if(world.parkourSurfaceAt)return world.parkourSurfaceAt(x,z)??0;const excavation=floorHeight(world,x,z);if(excavation!==null)return excavation;const ground=(a,b)=>groundHeight(world,a,b);const dock=fishingDockSurface(world,x,z,ground);if(dock!==null)return dock;const raw=(a,b)=>baseGroundHeight(world,a,b);const approach=headwaterBridgeApproach(world,x,z,ground,raw);if(approach!==null)return approach;const t=world.streamGroundTile?.(Math.floor(x),Math.floor(z))??world.visualTile?.(Math.floor(x),Math.floor(z))??world.tiles?.[Math.floor(z)]?.[Math.floor(x)];return t==="B"&&world.id==="outside"?bridgeSurface(world,x,z,ground,raw):entranceSurface(world,x,z,ground);}
export function slopeAt(height,x,z,d=.20){const dx=(height(x+d,z)-height(x-d,z))/(2*d),dz=(height(x,z+d)-height(x,z-d))/(2*d);return {dx,dz,grade:Math.hypot(dx,dz)};}
// Stronger visual relief, preserving flat interiors and the authored elevation field.
export const ELEVATION_SCALE=.44;
export function visualElevation(raw,outdoor){return clamp(raw*(outdoor?ELEVATION_SCALE:.16),-5,outdoor?40:12);}
export function reliefShade(height,x,z){const dx=(height(x+.45,z)-height(x-.45,z))/.9,dz=(height(x,z+.45)-height(x,z-.45))/.9;return clamp(1+(-dx*.15+dz*.12),.72,1.22);}
