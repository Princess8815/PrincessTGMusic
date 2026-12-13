import test from "node:test";
import assert from "node:assert/strict";
import {LANDSCAPE_CATALOGUE,landscapeAt,applyLandscape,opening,family,barrierBlocked,toggleOpening,strokeTiles,drawLandscape,signText} from "../rpg/script/landscape-assets.js";

const world=()=>({id:"outside",tileSize:32,sharedLandscape:new Map()});
const place=(w,id,x,y,extra={})=>applyLandscape(w,{action:"place",id,x,y,rotation:0,...extra});
test("gate and door require corresponding fence and wall",()=>{
 const w=world();assert.equal(place(w,"wood-gate",1,1),false);assert.equal(place(w,"wood-door",1,1),false);
 assert.ok(place(w,"wood-fence",1,1));assert.equal(place(w,"wood-door",1,1),false);
 assert.ok(place(w,"wood-gate",1,1));assert.equal(landscapeAt(w,1,1).host.id,"wood-fence");
 assert.ok(place(w,"stone-wall",2,2));assert.ok(place(w,"iron-door",2,2));
});
test("removing or moving an opening restores the previous host",()=>{
 const w=world();place(w,"wood-fence",5,5);place(w,"iron-fence",8,8);place(w,"wood-gate",5,5,{memberOnly:true});
 assert.ok(place(w,"wood-gate",8,8,{action:"move",source:"5,5",memberOnly:true}));
 assert.equal(landscapeAt(w,5,5).id,"wood-fence");assert.equal(landscapeAt(w,8,8).host.id,"iron-fence");
 assert.ok(applyLandscape(w,{action:"remove",id:"wood-gate",source:"8,8"}));assert.equal(landscapeAt(w,8,8).id,"iron-fence");
});
test("locked opening remains blocked for free players even after membership expires",()=>{
 const w=world();place(w,"wood-fence",5,5);place(w,"wood-gate",5,5,{memberOnly:true});
 const gate=landscapeAt(w,5,5),free={x:176,y:144,paidMembership:false},paid={...free,paidMembership:true};
 assert.equal(toggleOpening(w,gate,free),"Members only");assert.ok(barrierBlocked(w,5.5,5.5,.2,free));
 assert.equal(toggleOpening(w,gate,paid),"Opened");assert.equal(barrierBlocked(w,5.5,5.5,.2,paid),false);
 assert.ok(barrierBlocked(w,5.5,5.5,.2,free));
});
test("runs auto-connect and openings inherit direction; corners are not openings",()=>{
 const w=world();for(const y of [4,5,6])place(w,"wood-fence",5,y);
 assert.ok(place(w,"wood-gate",5,5));assert.equal(landscapeAt(w,5,5).rotation%2,1);
 for(const [x,y] of [[10,10],[9,10],[10,11]])place(w,"stone-wall",x,y);
 assert.equal(place(w,"iron-door",10,10),false);
});
test("drag strokes fill every crossed tile and keep barrier lines connected",()=>{
 const a=strokeTiles({x:0,y:0},{x:4,y:4},true);assert.equal(a.length,9);
 for(let i=1;i<a.length;i++)assert.equal(Math.abs(a[i].x-a[i-1].x)+Math.abs(a[i].y-a[i-1].y),1);
 assert.equal(strokeTiles({x:0,y:0},{x:6,y:0}).length,7);
});
test("every preset emits finite geometry, including plant sway pivots",()=>{
 let plantPivots=0;
 for(const c of LANDSCAPE_CATALOGUE)for(const o of c.items){
  const w=world();if(opening(o.id))place(w,family(o.id)==="wall"?"stone-wall":"wood-fence",5,5);
  assert.ok(place(w,o.id,5,5));let count=0;
  drawLandscape((type,color,...args)=>{
   // Animated plants supply one optional XYZ pivot after the numeric geometry.
   if(Array.isArray(args.at(-1))){const pivot=args.pop();
    assert.equal(args.length,10,o.id);
    assert.equal(pivot.length,3,o.id);
    assert.ok(pivot.every(Number.isFinite),o.id);
    plantPivots++;
   }
   assert.ok(args.every(Number.isFinite),o.id);count++;
  },w,landscapeAt(w,5,5),()=>0,{paidMembership:true});
  assert.ok(count>0,o.id);
 }
 assert.ok(plantPivots>0,"the test exercised animated plant geometry");
});
test("sign text stays plain and length-bounded",()=>{assert.equal(signText("Welcome to Silverfin"),"Welcome to Silverfin");assert.equal(signText("x".repeat(300)).length,160);});
