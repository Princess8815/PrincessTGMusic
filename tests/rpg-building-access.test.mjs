import test from "node:test";import assert from "node:assert/strict";import {exteriorLayout,entranceSurface,drawExteriorFoundation,doorBuilding,stairGrade} from "../rpg/script/building-access-3d.js";import {portalNear} from "../rpg/script/house.js";
const b={x:2,y:12,width:6,height:3,id:"forge"},door={x:4.5,y:15,target:"forge"},w={id:"outside",tileSize:48,buildings:[b],portals:[door],visualTile:()=> "P"};
const ground=(x,z)=>Math.max(0,2-(z-13.5)*.45);
test("Smeltery entrance matches authored portal, foundations meet terrain, and porch stair grade is walkable",()=>{const q=exteriorLayout(w,b,ground);assert.equal(q.door,door);assert.equal(doorBuilding(w,door),b);assert.ok(q.supports.length>=3);assert.ok(q.supports.every(s=>s.bottom<q.base&&s.top>q.base));assert.ok(q.porch.stairs);const p=q.porch;assert.ok(p.end-p.landingEnd<=.901);assert.ok(p.steps<=6);assert.ok(stairGrade(w,p.x,(p.end+p.landingEnd)/2,ground)>0);assert.equal(entranceSurface(w,5,15.5,ground),q.base);assert.ok(Math.abs(entranceSurface(w,5,p.end,ground)-ground(5,p.end))<1e-9);for(let z=p.landingEnd;z<p.end-.05;z+=.05)assert.ok(entranceSurface(w,5,z+.05,ground)<=entranceSurface(w,5,z,ground)+1e-9);assert.equal(entranceSurface(w,7,15.5,ground),ground(7,15.5));const parts=[];drawExteriorFoundation((...args)=>parts.push(args),q,ground);assert.ok(parts.length>15);assert.ok(parts.every(a=>a.slice(2,8).every(Number.isFinite)));});
test("E at front door works; rear or side cannot trigger; other portals remain unchanged",()=>{assert.equal(portalNear(w,{x:5*48,y:15.55*48,facing:"up"}),door);assert.equal(portalNear(w,{x:5*48,y:14.5*48,facing:"down"}),null);assert.equal(portalNear(w,{x:6.4*48,y:15.5*48,facing:"left"}),null);const cave={x:10,y:10,target:"hedge-maze"};assert.equal(portalNear({...w,portals:[door,cave]},{x:10.5*48,y:10.5*48,facing:"up"}),cave);});
test("flat building does not acquire unnecessary raised stair geometry",()=>{const flat=exteriorLayout(w,b,()=>1);assert.equal(flat.porch,null);assert.equal(flat.supports.length,0);});

test("steep raised porch retains a staircase even when ordinary grade is impossible",()=>{
 const building={...b},world={...w,buildings:[building],visualTile:(x,z)=>z>=18?"W":"P"};
 const ground=(x,z)=>z<15?4:0;
 const q=exteriorLayout(world,building,ground),p=q.porch;
 assert.ok(p.stairs);assert.ok(p.end-p.landingEnd<=.901);assert.ok(p.steps<=6);assert.ok(p.end<18);assert.equal(p.endHeight,0);
 assert.ok(stairGrade(world,p.x,(p.end+p.landingEnd)/2,ground)>.58);
 assert.equal(stairGrade(world,p.x+1,(p.end+p.landingEnd)/2,ground),null);
 assert.equal(entranceSurface(world,p.x,p.end,ground),ground(p.x,p.end));
 const parts=[];drawExteriorFoundation((...a)=>parts.push(a),q,ground);
 const treads=parts.filter(a=>a[0]==="box"&&a[1]===0xa88056&&a[4]>p.landingEnd);
 assert.equal(treads.length,p.steps);
 const last=treads.at(-1);assert.ok(Math.abs(last[3]+last[6]/2-p.endHeight)<1e-9);
});
test("porch does not chase a drop beyond the immediate hillside",()=>{
 const ground=(x,z)=>z<15?2:z<15.4?0.5:z<16.3?2:0;
 const q=exteriorLayout({...w},b,ground);assert.ok(q.porch);assert.equal(q.porch.stairs,false);
});
test("local stairs do not extend onto farm plots",()=>{
 const world={...w,farmPlots:{"5,17":{tilled:true}}};
 const q=exteriorLayout(world,b,ground);
 assert.ok(q.porch.stairs);assert.ok(q.porch.end<17);
});
