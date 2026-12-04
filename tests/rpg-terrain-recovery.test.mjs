import test from "node:test";import assert from "node:assert/strict";import {recoverySearch,recoveryTick} from "../rpg/script/terrain-recovery.js";import {beginFall,advanceJump} from "../rpg/script/player-motion.js";
const base={tileSize:48,occupy:()=>true,grade:()=>0,height:()=>0,barrier:()=>false};
test("ordinary walkable ground cannot be used to teleport",()=>{assert.equal(recoverySearch({x:0,y:0},base).status,"walkable");});
test("trapped invalid position is rescued nearby without an uphill shortcut",()=>{const config={...base,occupy:(x,y)=>Math.hypot(x,y)>20,height:(x,y)=>x>0?10:0};const r=recoverySearch({x:0,y:0},config);assert.equal(r.status,"recovered");assert.ok(r.point.x<=0);assert.ok(Math.hypot(r.point.x,r.point.y)<48);});
test("cannot cross protected barriers or rescue across a wall",()=>{const r=recoverySearch({x:0,y:0},{...base,occupy:(x,y)=>x>=48,barrier:(x,y)=>x>=12&&x<=36});assert.equal(r.status,"none");});
test("valid previous position can be restored, but not when blocked by a gate",()=>{const prior={x:48,y:0},config={...base,occupy:(x,y)=>x>=24,prior,height:(x,y)=>x>=24?2:0};assert.equal(recoverySearch({x:0,y:0},config).point.x,48);assert.equal(recoverySearch({x:0,y:0},{...config,barrier:(x,y)=>x>=12&&x<=24}).status,"none");});
test("automatic recovery requires sustained obstruction and ignores airborne players",()=>{const p={};for(let i=0;i<24;i++)assert.equal(recoveryTick(p,.05,true,false,false),false);assert.ok(recoveryTick(p,.05,true,false,false));assert.equal(recoveryTick(p,.05,true,false,true),false);p.jumpActive=true;assert.equal(recoveryTick(p,2,true,true,false),false);});
test("falling is free and has gravity",()=>{const p={x:0,y:0,stats:{stamina:8}};beginFall(p,{tileSize:48},3);assert.equal(p.stats.stamina,8);assert.equal(advanceJump(p,.05,0),false);assert.ok(p.jumpHeight>2);});

test("long steep connected paths are not falsely treated as traps",()=>{const config={...base,occupy:(x,y)=>Math.abs(y)<7&&x>=0,grade:()=>.8,height:(x,y)=>-x/48*.8};assert.equal(recoverySearch({x:0,y:0},config).status,"walkable");});

test("recovery supplies walking waypoints",()=>{const r=recoverySearch({x:0,y:0},base);assert.equal(r.status,"walkable");assert.ok(r.route.length>0);assert.ok(Math.hypot(r.route[0].x,r.route[0].y)<=17);});
test("steep slopes cannot be escaped by imaginary uphill walking",()=>{const config={...base,occupy:(x,y)=>x>=0,grade:(x,y)=>x<24?1.5:0,height:(x,y)=>x<24?x/48*1.5:.75,gradient:(x,y)=>({dx:x<24?1.5:0,dz:0,grade:x<24?1.5:0})};assert.equal(recoverySearch({x:0,y:0},config).status,"none");});
test("trapped reservoir bank can recover uphill on the same dry bank",()=>{
 const config={...base,bankRescue:true,occupy:(x,y)=>x>=0,barrier:(x,y)=>x<0,grade:(x,y)=>x<36?1.5:0,height:(x,y)=>Math.min(x,36)/48*1.5,gradient:(x,y)=>({dx:x<36?1.5:0,dz:0,grade:x<36?1.5:0})};
 const r=recoverySearch({x:0,y:0},config);
 assert.equal(r.status,"recovered");assert.ok(r.point.x>=36&&r.point.x<=240);
 assert.equal(recoverySearch({x:0,y:0},{...config,bankRescue:false}).status,"none");
 assert.equal(recoverySearch({x:0,y:0},{...config,barrier:(x,y)=>x<0||(x>=12&&x<=24)}).status,"none");
});
test("same-bank rescue can leave only its initial overlapping water edge",()=>{
 const config={...base,bankRescue:true,occupy:(x,y)=>x>=12,barrier:(x,y)=>x<12,leaveBarrier:(x,y)=>x<0,grade:(x,y)=>x<36?1.5:0,height:(x,y)=>Math.min(x,36)/48*1.5,gradient:(x,y)=>({dx:x<36?1.5:0,dz:0,grade:x<36?1.5:0})};
 const r=recoverySearch({x:0,y:0},config);assert.equal(r.status,"recovered");assert.ok(r.point.x>=36);
 assert.equal(recoverySearch({x:0,y:0},{...config,barrier:(x,y)=>x<36,occupy:(x,y)=>x>=36,leaveBarrier:(x,y)=>x<0||x>=12&&x<36}).status,"none");
 assert.equal(recoverySearch({x:48,y:0},config).status,"walkable");
});

test("flat isolated foothold is not a safe place and same-bank recovery can escape",()=>{
 const config={...base,bankRescue:true,occupy:(x,y)=>x>=-8,barrier:(x,y)=>x< -8,grade:(x,y)=>x>=12&&x<48?1.6:0,height:(x,y)=>Math.max(0,Math.min(x-12,36))/48*1.6,gradient:(x,y)=>({dx:x>=12&&x<48?1.6:0,dz:0,grade:x>=12&&x<48?1.6:0}),stable:(x,y)=>x>=60};
 const r=recoverySearch({x:0,y:0},config);assert.equal(r.status,"recovered");assert.ok(r.point.x>=60);
 const blocked=recoverySearch({x:0,y:0},{...config,barrier:(x,y)=>x< -8||x>=24&&x<=36});assert.equal(blocked.status,"none");
});
test("recovery does not plan walking along a steep sliding surface as if it were ordinary ground",()=>{
 const config={...base,bankRescue:true,occupy:(x,y)=>x>=0,barrier:(x,y)=>x<0,grade:(x,y)=>x<24?1.2:0,height:(x,y)=>Math.max(0,24-x)/48*1.2,gradient:(x,y)=>({dx:x<24?-1.2:0,dz:0,grade:x<24?1.2:0})};
 const r=recoverySearch({x:0,y:0},config);assert.equal(r.status,"recovered");assert.ok(r.point.x>=24);
});
