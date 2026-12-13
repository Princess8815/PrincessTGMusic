import {GROVE_MINE_MOUTH,groveMineRecess,drawGroveMineEntrance,isGroveMineEntrance} from "../rpg/script/grove-mine-entrance.js";
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {installGroveMine,groveMineClearance} from "../rpg/script/mine-sites.js";
import {initializeRocks,rockRestriction} from "../rpg/script/rock-system.js";
import {portalMembershipAllowed,moveThroughPortal} from "../rpg/script/house.js";
import {ejectFromPaidArea} from "../rpg/script/expansion-areas.js";
import {ESCAPE_LADDERS,ladderNear,ladderDescending,ladderDestination,escapeLadderProfile,drawEscapeLadder} from "../rpg/script/escape-ladders.js";
const types=JSON.parse(readFileSync(new URL("../rpg/json/rock-types.json",import.meta.url),"utf8"));
const fixture=()=>{
 const w={id:"outside",tileSize:48,tiles:Array.from({length:68},()=>"G".repeat(84)),interiors:{},returnPoints:{},portals:[],objects:[],rockTypes:types,rockByTile:{},spawn:{x:35,y:30},visualTile:()=>"G",regions:[]};
 const m=installGroveMine(w);for(const id of m.ids)initializeRocks(w.interiors[id],types);
 return {w,m};
};
test("Grove Mine contains exactly the six requested ore types, six rocks each, and retains mining levels",()=>{
 const {w,m}=fixture(),counts={};
 assert.equal(m.ids.length,2);
 for(const id of m.ids){
  const d=w.interiors[id];assert.equal(d.paidRequired,true);assert.equal(d.rocks.size,18);
  for(const r of d.rocks.values()){
   counts[r.type]=(counts[r.type]??0)+1;
   assert.equal(r.paidRequired,true);assert.equal(r.requiredLevel,types[r.type].requiredLevel);
   assert.equal(rockRestriction({paidMembership:false,skills:{mining:{level:99}}},r),"Paid membership required to mine this rock.");
   assert.equal(rockRestriction({paidMembership:true,skills:{mining:{level:99}}},r),"");
  }
 }
 assert.deepEqual(counts,{tin:6,copper:6,silver:6,gold:6,titanium:6,axolotlite:6});
});
test("membership is enforced on portal transfer and both floors including an expired membership inside",()=>{
 const {w,m}=fixture(),entry=w.portals[0],p={mapId:"outside",paidMembership:false,x:86.5*48,y:1.5*48};
 assert.equal(portalMembershipAllowed(w,p,entry),false);assert.equal(moveThroughPortal(w,p,entry),w);assert.equal(p.mapId,"outside");
 p.paidMembership=true;assert.equal(moveThroughPortal(w,p,entry).id,m.ids[0]);
 const stairs=w.interiors[m.ids[0]].portals.find(q=>q.target===m.ids[1]);assert.equal(moveThroughPortal(w,p,stairs).id,m.ids[1]);
 p.paidMembership=false;assert.equal(portalMembershipAllowed(w,p,w.interiors[m.ids[1]].portals[0]),false);
 assert.equal(ejectFromPaidArea(w,p),true);assert.equal(p.mapId,"outside");assert.equal(p.x,35.5*48);
 p.paidMembership=true;moveThroughPortal(w,p,entry);assert.equal(moveThroughPortal(w,p,w.interiors[m.ids[0]].portals[0]),w);assert.equal(p.x,(GROVE_MINE_MOUTH.returnX+.5)*48);assert.equal(p.y,(GROVE_MINE_MOUTH.returnY+.5)*48);
});
test("mine clearance removes only resources from the approach without altering road or water tiles",()=>{
 const {w}=fixture();w.tiles[1]=w.tiles[1].slice(0,72)+"TGPW"+w.tiles[1].slice(76);
 w.treeByTile={T:{}};w.trees=new Map([["72,1",{}]]);w.resourceOriginal={tiles:[...w.tiles],trees:new Map(w.trees)};
 // Fresh installation against the authored approach.
 installGroveMine(w);assert.equal(w.tiles[1].slice(72,76),"GGPW");assert.equal(w.trees.size,0);assert.equal(w.resourceOriginal.trees.size,0);assert.equal(groveMineClearance(72,1),true);assert.equal(groveMineClearance(71,1),false);
});
test("Grove ladder reaches both safe landings and refuses restricted or obstructed destinations",()=>{
 const {w}=fixture(),l=ESCAPE_LADDERS.find(l=>l.id==="gilded-grove-mine-ladder"),p=(x,z)=>({x:x*48,y:z*48}),yes=()=>true;
 const samples=[9.3,9.3,9.2,8.4,7,5.2,3.4,2.1,1.8,1.8,1.8],height=(x,z)=>{const u=Math.min(samples.length-1,Math.max(0,x-72.5)),i=Math.floor(u);return samples[i]+((samples[i+1]??samples[i])-samples[i])*(u-i);},grade=(x,z)=>Math.abs(height(x+.05,z)-height(x-.05,z))/.1;
 const upper=p(l.topX-.35,l.topZ),lower=p(l.x+.35,l.z);
 assert.equal(ladderNear(w,p(l.landingX,l.landingZ)),null);
 assert.equal(ladderNear(w,p(l.bottomX,l.bottomZ)),null);
 assert.equal(ladderNear(w,p(l.topX,l.topZ+.85)),null);
 assert.equal(ladderNear(w,upper),l);assert.equal(ladderDescending(w,upper,l),true);
 assert.equal(ladderNear(w,lower),l);assert.equal(ladderDescending(w,lower,l),false);
 assert.deepEqual(ladderDestination(w,upper,l,yes,yes,height,grade),p(l.bottomX,l.bottomZ));assert.deepEqual(ladderDestination(w,lower,l,yes,yes,height,grade),p(l.landingX,l.landingZ));
 assert.equal(ladderDestination(w,upper,l,()=>false,yes,height,grade),null);assert.equal(ladderNear(w,upper,()=>false),null);
 assert.equal(ladderNear(w,p(82.5,2.5)),null);
 const q=escapeLadderProfile(l,height),rows=[];drawEscapeLadder((...a)=>rows.push(a),l,height);
 assert.ok(rows.length>30&&rows.every(r=>r.slice(2).every(Number.isFinite)));
 for(let i=0;i<=40;i++){const p=q.point(i/40);assert.ok(p.y>=height(p.x,p.z)+.10-1e-8);}
});

test("mine ladder terminates at ground height without an oversized staircase or raised deck",()=>{
 const l=ESCAPE_LADDERS.find(l=>l.id==="gilded-grove-mine-ladder");
 const samples=[9.3,9.3,9.2,8.4,7,5.2,3.4,2.1,1.8,1.8,1.8];
 const h=(x,z)=>{const u=Math.min(samples.length-1,Math.max(0,x-72.5)),i=Math.floor(u);return samples[i]+((samples[i+1]??samples[i])-samples[i])*(u-i);};
 const q=escapeLadderProfile(l,h),rows=[];drawEscapeLadder((...args)=>rows.push(args),l,h);
 assert.ok(Math.abs(q.top-h(l.topX,l.topZ)-.16)<1e-8);
 for(let i=0;i<=240;i++){const p=q.point(i/240);assert.ok(p.y>=h(p.x,p.z)+.10);}
 // Rungs are thin boards, never solid blocks extending down to the terrain.
 assert.ok(rows.filter(r=>r[1]===0xa98655).every(r=>r[6]<=.085&&r[7]<=.13));
 assert.ok(rows.every(r=>r[2]>=l.topX-.01&&r[2]<=l.x+.01));
 assert.ok(rows.every(r=>r[3]+r[6]/2<=q.top+.33||r[1]===0x755337));
});

test("mine entrance conforms to the existing cliff without any terrain deformation",()=>{
 const {w,m}=fixture(),p=w.portals[0],mouth=GROVE_MINE_MOUTH;
 assert.equal(p.x,86);assert.equal(p.y,1);assert.equal(isGroveMineEntrance(p),true);
 assert.deepEqual(w.returnPoints[m.ids[0]],{x:mouth.returnX,y:mouth.returnY});
 const h=(x,z)=>1.8+Math.max(0,x-86)*1.4+.15*Math.abs(z-mouth.z);
 for(let x=80;x<92;x+=.125)for(let z=-1;z<4;z+=.25)
  assert.equal(groveMineRecess(w,x,z,h(x,z),h),h(x,z));
 const rows=[];drawGroveMineEntrance((...a)=>rows.push(a),h);
 assert.ok(rows.every(r=>r.slice(2).every(Number.isFinite)));
 const panels=rows.filter(r=>r[1]===0x17201d);
 assert.equal(panels.length,1);assert.ok(panels[0][5]<.1&&panels[0][6]>1.2);
 const posts=rows.filter(r=>r[1]===0x60442f&&r[6]>1.2);assert.equal(posts.length,2);assert.ok(posts.every(r=>Math.abs(r[2]-mouth.faceX)<.001));
 assert.ok(rows.every(r=>r[2]<=mouth.backX));
});
