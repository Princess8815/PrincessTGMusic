import test from "node:test";
import assert from "node:assert/strict";
import * as T from "../rpg/vendor/three/three.module.min.js";
import {ambientTVProjection,tvQuadTransform,worldTVSets} from "../rpg/script/tv-world-screen.js";
import {tvEmbedUrl} from "../rpg/script/tv-youtube.js";
const tv={id:"tv",kind:"bargain_tv",x:0,y:0},w={id:"outside",estateObjects:[{furniture:tv}]};
const camera=new T.PerspectiveCamera(65,1200/850,.025,160);
const select=(sets=worldTVSets(w,{"owned:tv":{on:true,channel:1}}),blocked=()=>false)=>ambientTVProjection(w,sets,camera,new T.Vector3(),1200,850,()=>0,blocked);
function aim(z){camera.position.set(.43,.79,z);camera.lookAt(.43,.79,.875);camera.updateMatrixWorld(true);}
test("a projected screen follows all four corners including perspective skew",()=>{
 const q=[{x:154,y:37},{x:643,y:78},{x:601,y:375},{x:157,y:510}];
 const matrix=tvQuadTransform(q,480,270).slice(9,-1).split(",").map(Number);
 for(const [i,[x,y]] of [[0,0],[480,0],[480,270],[0,270]].entries()){
  const d=matrix[3]*x+matrix[7]*y+matrix[15],px=(matrix[0]*x+matrix[4]*y+matrix[12])/d,py=(matrix[1]*x+matrix[5]*y+matrix[13])/d;
  assert(Math.hypot(px-q[i].x,py-q[i].y)<.001);
 }
});
test("only lit TVs face the camera, and distant glass cannot autoplay a tiny YouTube player",()=>{
 assert.deepEqual(worldTVSets(w,{"owned:tv":{on:false,channel:1}}),[]);
 aim(2.65);assert.equal(select().full,false);
 aim(2.05);assert.equal(select().full,true);
 assert.equal(select(undefined,()=>true),null);
 const far={...tv,id:"further",y:-1};assert.equal(select([far,tv]).set.id,"tv");
 camera.position.set(.43,.79,-.7);camera.lookAt(.43,.79,.875);camera.updateMatrixWorld(true);assert.equal(select(),null);
});
test("room videos use the original official embed and native controls with muted autoplay",()=>{
 const url=new URL(tvEmbedUrl("abcdefghijk",20,"https://example.com",{muted:true}));
 assert.equal(url.hostname,"www.youtube-nocookie.com");assert.equal(url.searchParams.get("mute"),"1");
 assert.equal(url.searchParams.get("start"),"20");assert.equal(url.searchParams.get("controls"),null);
 assert.equal(new URL(tvEmbedUrl("abcdefghijk",21,"https://example.com")).searchParams.get("mute"),null);
});
