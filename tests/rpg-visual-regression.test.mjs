import test from "node:test";
import assert from "node:assert/strict";
import {PLANS,normalizeConstruction,initConstruction,balconyGroups,retireLegacyExpansions} from "../rpg/script/construction.js";
import {undergroundMine} from "../rpg/script/mine-sites.js";
import {moveThroughPortal} from "../rpg/script/house.js";
import {WorldRenderer} from "../rpg/script/renderer.js";
const record=(kind,id,extra={})=>({kind,id,x:3,y:6,used:{...PLANS[kind].materials},...extra});
test("mine shaft preserves portal and return coordinates on multiple floors",()=>{
 const w={id:"outside",tileSize:48,items:{},rockByTile:{},rockTypes:{stone:{tile:"R"}},interiors:{},returnPoints:{},portals:[],objects:[]};
 const m=undergroundMine(w,{name:"Test mine",floors:[["stone"],["stone"]]},10,20);
 assert.equal(w.objects[0].type,"mine-entrance");assert.equal(w.portals[0].target,m.ids[0]);
 const p={mapId:"outside"};moveThroughPortal(w,p,w.portals[0]);assert.equal(p.mapId,m.ids[0]);moveThroughPortal(w,p,w.interiors[m.ids[0]].portals[1]);assert.equal(p.mapId,m.ids[1]);moveThroughPortal(w,p,w.interiors[m.ids[1]].portals[0]);moveThroughPortal(w,p,w.interiors[m.ids[0]].portals[0]);assert.equal(p.mapId,"outside");assert.equal(p.y,21.5*48);
});
test("new room reservations and legacy retirement flags survive normalization",()=>{
 const fresh=record("room","new",{used:{},roomScene:"estate-new",modularV2:true,parent:"house"}),old=record("room","old",{used:{},retiredLegacy:true,roomScene:"estate-old"});
 const c=normalizeConstruction({xp:99,buildings:[fresh,old]});assert.equal(c.xp,99);assert.equal(c.buildings[0].modularV2,true);assert.equal(c.buildings[1].retiredLegacy,true);
});
test("adjacent balconies group only on same parent and floor",()=>{
 const b=(id,doorX,floor=2,parent="estate-upper")=>record("balcony",id,{doorX,floor,parent});
 assert.deepEqual(balconyGroups([b("a",1),b("b",3),b("c",6),b("d",1,3),b("e",1,2,"estate-other")]).map(g=>g.sections.length).sort(),[1,1,1,2]);
});
test("mine shaft renderer accepts a canvas context and balances state",()=>{
 let depth=0,paths=0;const gradient={addColorStop(){}};const ctx=new Proxy({save(){depth++},restore(){depth--},beginPath(){paths++},createLinearGradient(){return gradient},createRadialGradient(){return gradient}},{get(o,k){return k in o?o[k]:(()=>{})}});
 WorldRenderer.prototype.drawMineShaft(ctx,100,100,48,1);assert.equal(depth,0);assert.ok(paths>10);
});
