import test from "node:test";import assert from "node:assert/strict";import {smoothHeight,blendWeights,landscapeNoise,terrainData,grassGeometry,surfaceMaterials} from "../rpg/script/landscape-3d.js";
test("terrain shares vertices between tiles and has continuous heights",()=>{const data=terrainData(0,0,1,0,()=>"G",(x,z)=>x*.2+z*.1,()=>[.5,.6,.3],3);assert.equal(data.positions.length/3,28);assert.equal(data.indices.length,108);assert.equal(smoothHeight((x,z)=>x+z,1,1),1);assert.ok(Math.abs(smoothHeight((x,z)=>x+z,1.0001,1)-smoothHeight((x,z)=>x+z,.9999,1))<.001);});
test("terrain colors mix at edges and water is restricted to water and bridges",()=>{const w=blendWeights(1,.5);assert.equal(w.reduce((a,b)=>a+b[2],0),1);assert.ok(w.filter(v=>v[2]>.1).length===2);const d=terrainData(0,0,2,0,x=>["G","W","B"][x],()=>0,()=>[.3,.5,.7],4,true);assert.equal(d.positions.length/3,45);assert.equal(d.indices.length,192);assert.ok(d.positions.every(Number.isFinite));assert.equal(landscapeNoise(2.3,4.7),landscapeNoise(2.3,4.7));});

import * as T from "../rpg/vendor/three/three.module.min.js";
test("tapered grass has grounded roots and a compact, tinted blade mesh",()=>{
 const g=grassGeometry(T),p=g.getAttribute("position"),c=g.getAttribute("color");
 assert.equal(p.count,35);assert.equal(g.index.count,63);
 assert.equal(c.count,p.count);
 for(let i=0;i<p.count;i+=5){
  assert.equal(p.getY(i),0);assert.equal(p.getY(i+1),0);
  assert.ok(p.getY(i+4)>p.getY(i+2));
  assert.ok(c.getY(i+4)>c.getY(i));
 }
 g.dispose();
});
test("water variants share scene light and wind but keep separate material programs",()=>{
 const m=surfaceMaterials(T);
 const keys=["water","cascade","caveWater"].map(id=>{
  const surface=m[id],shader={uniforms:{},vertexShader:"#include <begin_vertex>",fragmentShader:"#include <color_fragment>\n#include <normal_fragment_maps>"};
  surface.onBeforeCompile(shader);
  assert.equal(shader.uniforms.rpgSky,m.skyTint);assert.equal(shader.uniforms.rpgWind,m.wind);
  assert.match(shader.fragmentShader,/fresnel/);assert.match(shader.fragmentShader,/mat3\(viewMatrix\)/);
  return surface.customProgramCacheKey();
 });
 assert.equal(new Set(keys).size,3);
 for(const id of ["ground","water","cascade","caveWater","foliage","grass","plant","detail"])m[id].dispose();
});
