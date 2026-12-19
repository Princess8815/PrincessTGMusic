import assert from "node:assert/strict";
import test from "node:test";
import {spellVisualFrame,spellVisualProfile,renderSpell3D,drawSpell2D} from "../rpg/script/spell-visuals.js";
const scene={},a={magic:true,scene,start:10,fromX:32,fromY:40,x:200,y:100},tile=32;
const frame=(s,q,ground)=>spellVisualFrame(s,s.start+spellVisualProfile(s).duration*q,tile,ground);
test("spells have distinct 3D silhouettes, bounded short lifetimes and a readable scale progression",()=>{
 const style={air:"ring",water:"ball",earth:"rock",fire:"cone"};
 for(const [element,shape] of Object.entries(style)){
  const s={...a,kind:"damage",element,rank:1},strong={...s,rank:7};
  assert.ok(frame(s,.31).some(n=>n.kind===shape));
  assert.ok(frame(strong,.31).length>frame(s,.31).length);
  assert.ok(frame(strong,.31).sort((x,y)=>y.w-x.w)[0].w>frame(s,.31).sort((x,y)=>y.w-x.w)[0].w);
  assert.ok(frame(strong,.73).every(n=>[n.x,n.y,n.z,n.w,n.h,n.d].every(Number.isFinite)));
  assert.deepEqual(frame(strong,1.01),[]);
 }
 assert.deepEqual(spellVisualFrame({...a,x:NaN},10.05,tile),[]);
});
test("utility visuals stay at the caster and Bind spikes appear at the target",()=>{
 for(const kind of ["ward","restore","teleport"]){
  const s={...a,kind},p=frame(s,.4,(x,z)=>x+z);
  assert.ok(p.every(n=>Math.abs(n.x-a.fromX/tile)<1.3));
  assert.ok(p.every(n=>n.y>=a.fromX/tile+a.fromY/tile));
 }
 assert.ok(frame({...a,kind:"bind",element:"earth"},.75).some(n=>n.kind==="cone"&&n.x>5));
 const groundRing=frame({...a,kind:"ward"},.55).find(n=>n.kind==="ring");
 assert.ok(groundRing.rx<0,"ring should face the camera above the ground");
});
test("3D rendering reuses layered meshes without shadow calls and ignores effects from other scenes",()=>{
 const parts=[],g={userData:{}},v={entity:()=>g,material:c=>c,geo:{ball:1,cone:2,ring:3,leaf:4},piece(){
  const v=()=>({set(...xyz){this.xyz=xyz;}});
  const p={position:v(),rotation:v(),scale:v()};parts.push(p);return p;
 }};
 const s={...a,element:"fire",rank:7},duration=spellVisualProfile(s).duration;
 renderSpell3D(v,{},s,s.start+duration*.7,tile,()=>0);assert.equal(parts.length,0);
 renderSpell3D(v,scene,s,s.start+duration*.7,tile,()=>2);
 assert.ok(parts.length>6&&parts.length<20);
 const size=parts.length;assert.ok(parts.every(m=>m.position.xyz[1]>=2&&!m.castShadow&&!m.receiveShadow));
 renderSpell3D(v,scene,s,s.start+duration*.31,tile,()=>0);
 assert.equal(parts.length,size);assert.ok(parts.some(m=>!m.visible));
});
test("2D fallback draws magic instead of a melee slash",()=>{
 const commands=[],canvas=new Proxy({},{
  get(o,k){if(k in o)return o[k];return (...v)=>commands.push([k,...v]);}
 });
 drawSpell2D(canvas,scene,{...a,element:"water",kind:"damage"},10.38,tile);
 assert.ok(commands.some(([k])=>k==="stroke"));assert.ok(commands.some(([k])=>k==="ellipse"));
});

test("strongest elemental spells have different silhouettes and a bounded visual budget",()=>{
 const elements=["air","water","earth","fire"];
 const signatures=elements.map(element=>{
  const attack={magic:true,element,rank:7,kind:"damage",start:0,fromX:128,fromY:128,x:256,y:128};
  for(let time=0;time<1;time+=.02)assert.ok(spellVisualFrame(attack,time,32).length<20);
  return spellVisualFrame(attack,.615,32).map(piece=>piece.kind).join(",");
 });
 assert.equal(new Set(signatures).size,4);
});

test("the fired air ball has a crossed wind ribbon and two animated motes without a large mesh count",()=>{
 const s={...a,element:"air",kind:"damage",rank:1},p=frame(s,.31),later=frame(s,.33);
 assert.equal(p.filter(n=>n.kind==="ball").length,3);
 assert.ok(p.filter(n=>n.kind==="ring").length>=2);
 assert.ok(p.length<=9);
 assert.notEqual(p.at(-1).y,later.at(-1).y);
 assert.deepEqual(frame(s,1.01),[]);
});
