import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {ESCAPE_LADDERS,ladderNear,ladderDestination,drawEscapeLadder,escapeLadderProfile,fitCliffLadder} from "../rpg/script/escape-ladders.js";
const map=JSON.parse(readFileSync(new URL("../rpg/json/maps/willowfin.json",import.meta.url),"utf8"));
const tile=(x,z)=>map.tiles[z-22]?.[x-24]??"G";
const w={id:"outside",tileSize:48,visualTile:tile};
const player=(x,z)=>({x:x*48,y:z*48});
// Terrain profile sampled at the actual village cliff, not a broad artificial ramp.
const profile=[[39.5,8.09],[39.75,8.08],[40,7.09],[40.25,6.18],[40.5,5.29],[40.75,4.66],[41,4.50],[42.5,4.20]];
const height=(x,z)=>{if(x<=profile[0][0])return 8.09;if(x>=42.5)return 4.2;const i=profile.findIndex(a=>a[0]>=x),a=profile[i-1],b=profile[i];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);};
const yes=()=>true,grade=()=>.2,l=ESCAPE_LADDERS[0],p=player(42.5,40.5);
test("both reported trap tiles can use the ladder from the same bank",()=>{
 for(const q of [player(41.5,38.5),p,player(42.85,40.85),player(42.15,40.15)]){
  assert.equal(ladderNear(w,q),l);
  const dest=ladderDestination(w,q,l,yes,yes,height,grade);
  assert.deepEqual(dest,player(38.5,40.5));assert.equal(tile(38,40),"P");
  assert.equal(ladderNear(w,dest),null);
 }
});
test("ladder remains usable during involuntary falling but not deliberate jumps or riding",()=>{
 assert.equal(ladderNear(w,{...p,jumpActive:true,terrainHazard:true,jumpVelocity:-1}),l);
 assert.equal(ladderNear(w,{...p,jumpActive:true,jumpVelocity:2}),null);
 assert.equal(ladderNear(w,{...p,mount:true}),null);
});
test("ladder cannot cross water or restricted terrain, be used remotely or land on an obstacle",()=>{
 assert.equal(ladderNear(w,player(44.5,40.5)),null);
 assert.equal(ladderNear(w,player(10,10)),null);
 assert.equal(ladderDestination(w,p,l,()=>false,yes,height,grade),null);
 assert.equal(ladderDestination(w,p,l,yes,(x,y)=>x>40*48,height,grade),null);
 assert.equal(ladderDestination({...w,visualTile:(x,z)=>x===40?"W":tile(x,z)},p,l,yes,yes,height,grade),null);
 assert.equal(ladderDestination(w,p,l,yes,yes,height,()=>1),null);
});
test("small visual shoreline overlap can be left but cannot enter actual water",()=>{
 const q=player(42.8,40.5),wet={...w,waterModel:{sample:(x,z)=>({edge:x-42.65})}};
 assert.equal(ladderNear(wet,q),l);
 assert.equal(ladderNear(wet,player(43.2,40.5)),null);
});
test("straight supported flight clears the real cliff profile and connects to the road",()=>{
 const rows=[];drawEscapeLadder((...a)=>rows.push(a),l,height);
 assert.ok(rows.length>30);assert.ok(rows.every(r=>r.slice(2).every(Number.isFinite)));
 
 assert.ok(rows.filter(r=>r[1]===0x755337).length>=2);
 const q=escapeLadderProfile(l,height);
 for(let i=0;i<=40;i++){const a=q.point(i/40);assert.ok(a.y>=height(a.x,a.z)+.10-1e-8);}
 assert.ok(q.top-height(l.topX,l.topZ)<.6);
 assert.ok(rows.some(r=>r[1]===0x535752));
});

test("South Willowfin coastal ladder climbs east from the dry beach slope to safe grass",()=>{
 const south=JSON.parse(readFileSync(new URL("../rpg/json/maps/south-willowfin.json",import.meta.url),"utf8"));
 const coastal={...w,visualTile:(x,z)=>south.tiles[z-46]?.[x-24]??"W"};
 const ladder=ESCAPE_LADDERS.find(q=>q.id==="south-willowfin-coast");
 const heights=[2.3,3.6,5.3,6.8,7.8,7.9,7.9];
 const h=(x,z)=>{const a=Math.max(0,Math.min(5.999,x-25.5)),i=Math.floor(a);return heights[i]+(heights[i+1]-heights[i])*(a-i);};
 const bottom=player(25.5,47.5),landing=player(30.5,47.5);
 assert.equal(ladderNear(coastal,bottom),ladder);
 assert.deepEqual(ladderDestination(coastal,bottom,ladder,yes,yes,h,()=>.15),landing);
 assert.equal(ladderNear(coastal,landing),null);
 assert.equal(ladderNear(coastal,player(23.5,47.5)),null);
 assert.equal(ladderDestination(coastal,bottom,ladder,yes,(x,y)=>x<29*48,h,()=>.15),null);
 const rows=[];drawEscapeLadder((...args)=>rows.push(args),ladder,h);
 assert.ok(rows.length>30);assert.ok(rows.every(r=>r.slice(2).every(Number.isFinite)));
 const q=escapeLadderProfile(ladder,h);
 assert.ok(q.rise>3);
 for(let i=0;i<=40;i++){const a=q.point(i/40);assert.ok(a.y>=h(a.x,a.z)+.10-1e-8);}
});

test("rails follow concave terrain instead of bridging over it",()=>{const l={x:0,z:0,topX:4,topZ:0},h=(x,z)=>x<2?0:(x-2)*2;const q=escapeLadderProfile(l,h);for(let i=0;i<=120;i++){const p=q.point(i/120);assert.ok(p.y>=h(p.x,p.z)+.10);assert.ok(p.y<=h(p.x,p.z)+.26);}const rows=[];drawEscapeLadder((...args)=>rows.push(args),l,h);assert.ok(rows.some(a=>a[1]===0xa98655&&Math.abs(a[10]??0)>.3));});

test("South Willowfin ladder follows a cliff beyond the obsolete endpoint, not the flat grass",()=>{
 const l=ESCAPE_LADDERS.find(x=>x.id==="south-willowfin-coast");
 const h=(x,z)=>x<=29?2:x>=30.5?7:2+(x-29)*5/1.5,grade=(x,z)=>Math.abs(h(x+.15,z)-h(x-.15,z))/.3;
 const f=fitCliffLadder(l,h,()=>true,grade);
 assert.ok(f);assert.ok(f.x>=28.7);assert.ok(f.topX>=30.5);assert.ok(f.landingX>=31);assert.ok(f.topX-f.x<=2);
 assert.equal(fitCliffLadder(l,()=>2,()=>true,()=>0),null);
 assert.equal(fitCliffLadder(l,h,x=>x<30.8,grade),null);
 const world={id:"outside",tileSize:48,visualTile:()=>"G",escapeLadders:[f]};
 const p={x:f.x*48,y:f.z*48};
 assert.equal(ladderNear(world,p),f);
 assert.deepEqual(ladderDestination(world,p,f,()=>true,()=>true,h,grade),{x:f.landingX*48,y:f.landingZ*48});
});
