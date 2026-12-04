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
export function createSurfaceGeometry(T,data){const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(data.positions,3));g.setAttribute("color",new T.Float32BufferAttribute(data.colors,3));g.setAttribute("uv",new T.Float32BufferAttribute(data.uv,2));g.setIndex(data.indices);g.computeVertexNormals();g.computeBoundingSphere();return g;}
export function surfaceMaterials(T){
 const clock={value:0},wind={value:.35},size=128,bytes=new Uint8Array(size*size*4);
 for(let z=0;z<size;z++)for(let x=0;x<size;x++){const i=(z*size+x)*4,v=Math.round(215+hash(x,z)*32+hash(x*13,z*11)*8);bytes[i]=bytes[i+1]=bytes[i+2]=v;bytes[i+3]=255;}
 const detail=new T.DataTexture(bytes,size,size,T.RGBAFormat);detail.wrapS=detail.wrapT=T.RepeatWrapping;detail.magFilter=T.LinearFilter;detail.minFilter=T.LinearMipmapLinearFilter;detail.generateMipmaps=true;detail.needsUpdate=true;
 const ground=new T.MeshStandardMaterial({vertexColors:true,map:detail,roughness:1});
 const water=new T.MeshPhongMaterial({vertexColors:true,color:0xffffff,shininess:85,specular:0x9bd8ee,side:T.DoubleSide});
 water.onBeforeCompile=s=>{s.uniforms.rpgTime=clock;s.uniforms.rpgWind=wind;s.vertexShader="uniform float rpgTime; uniform float rpgWind; varying vec3 rpgWaterPos;\n"+s.vertexShader;s.vertexShader=s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nrpgWaterPos=position; transformed.y += (sin(position.x*5.3+position.z*2.1+rpgTime*1.9)+0.5*sin(position.z*8.0-position.x*1.3-rpgTime*2.4))*0.018*(0.5+rpgWind);");s.fragmentShader="uniform float rpgTime; varying vec3 rpgWaterPos;\n"+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\nfloat ripple=sin(rpgWaterPos.x*5.3+rpgWaterPos.z*2.1+rpgTime*1.9)*0.5+sin(rpgWaterPos.z*8.0-rpgWaterPos.x*1.3-rpgTime*2.4)*0.25; diffuseColor.rgb *= 0.92+ripple*0.13; vec3 waterNormal=normalize(cross(dFdx(rpgWaterPos),dFdy(rpgWaterPos))); float cascade=smoothstep(0.22,0.72,1.0-abs(waterNormal.y)); float streak=pow(max(0.0,sin(rpgWaterPos.x*36.0+sin(rpgWaterPos.y*1.7)*1.4)),3.0); float flow=0.5+0.5*sin(rpgWaterPos.y*8.0+rpgTime*19.0+rpgWaterPos.x*5.0); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.55,0.82,0.94),cascade*(0.28+streak*flow*0.48)); diffuseColor.rgb += vec3(0.10,0.16,0.19)*pow(max(0.0,sin(rpgWaterPos.x*12.0+rpgWaterPos.z*7.0+rpgTime*2.2)),12.0)*0.23;");s.fragmentShader=s.fragmentShader.replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\nnormal=normalize(normal+vec3(cos(rpgWaterPos.x*5.3+rpgWaterPos.z*2.1+rpgTime*1.9)*0.10,cos(rpgWaterPos.z*8.0-rpgWaterPos.x*1.3-rpgTime*2.4)*0.08,0.0));");};water.customProgramCacheKey=()=>"rpg-water-v1";
 const foliage=new T.MeshStandardMaterial({color:0xffffff,roughness:.94,side:T.DoubleSide});
 foliage.onBeforeCompile=s=>{s.uniforms.rpgTime=clock;s.uniforms.rpgWind=wind;s.vertexShader="uniform float rpgTime; uniform float rpgWind;\n"+s.vertexShader;s.vertexShader=s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat phase=instanceMatrix[3].x*0.8+instanceMatrix[3].z*0.65; float bend=sin(rpgTime*1.6+phase)*0.09*rpgWind; transformed.x+=bend*(position.y+0.5); transformed.z+=bend*0.5*(position.y+0.5);\n#endif");};foliage.customProgramCacheKey=()=>"rpg-foliage-v1";
 return {ground,water,foliage,detail,clock,wind};
}
export function grassGeometry(T){const p=[],idx=[];for(let i=0;i<5;i++){const a=i*2.4,x=Math.cos(a)*.12,z=Math.sin(a)*.12,h=.15+hash(i,7)*.19,k=p.length/3;const dx=Math.cos(a)*.035,dz=Math.sin(a)*.035;p.push(x-dx,0,z-dz,x+dx,0,z+dz,x+dx*.5,h*.54,z+dz*.5,x+Math.sin(a)*.10,h,z+Math.cos(a)*.10);idx.push(k,k+1,k+2,k,k+2,k+3);}const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return g;}

// Shared continuous ground surface for camera, terrain, and movement.
export function groundHeight(world,x,z){const raw=smoothHeight((a,b)=>world.elevationAt?.(a,b)??world.elevation??0,x,z);return visualElevation(world.riverBedRaw?.(x-.5,z-.5,raw)??raw,world.id==="outside");}
export function slopeAt(height,x,z,d=.20){const dx=(height(x+d,z)-height(x-d,z))/(2*d),dz=(height(x,z+d)-height(x,z-d))/(2*d);return {dx,dz,grade:Math.hypot(dx,dz)};}
// Stronger visual relief, preserving flat interiors and the authored elevation field.
export const ELEVATION_SCALE=.44;
export function visualElevation(raw,outdoor){return clamp(raw*(outdoor?ELEVATION_SCALE:.16),-5,outdoor?40:12);}
export function reliefShade(height,x,z){const dx=(height(x+.45,z)-height(x-.45,z))/.9,dz=(height(x,z+.45)-height(x,z-.45))/.9;return clamp(1+(-dx*.15+dz*.12),.72,1.22);}
