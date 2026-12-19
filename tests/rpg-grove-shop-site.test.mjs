import test from "node:test";
import assert from "node:assert/strict";
import {groveShopSite,groveShopBlocked,clearGroveShopSite,groveShopFoundation,groveShopMembershipAllowed} from "../rpg/script/grove-shop-site.js";
import {openGroveShop} from "../rpg/script/grove-shop.js";
const merchant={id:"gilded-grove-merchant",type:"collectible-shop",x:72,y:12,paidRequired:true};
test("store is solid while roadside access and the front interaction tile remain clear",()=>{
 const w={id:"outside",objects:[merchant]};
 const s=groveShopSite(merchant);
 assert.equal(groveShopBlocked(w,s.x,s.z,.2),true);
 assert.equal(groveShopBlocked(w,72.5,12.5,.2),false);
 assert.equal(groveShopBlocked(w,71.5,10.5,.2),false);
 assert.equal(groveShopBlocked({...w,id:"house"},s.x,s.z,.2),false);
 const ground=(x,z)=>9.1-.04*(x-72)-.06*(z-10);
 const f=groveShopFoundation(merchant,ground);
 assert.ok(f.corners.every(c=>f.base>=c.y&&f.base-c.y<.25));
});
test("shop footprint clearing preserves roads and water and removes natural collision and respawn entries",()=>{
 const rows=Array.from({length:16},()=>"G".repeat(84));
 rows[10]=rows[10].slice(0,70)+"PPTOW"+rows[10].slice(75);
 const trees=new Map([["72,10",{x:72,y:10}],["73,10",{x:73,y:10}]]);
 const w={objects:[merchant],tiles:rows,trees,treeByTile:{T:{},O:{}},resourceOriginal:{tiles:[...rows],trees:new Map(trees)}};
 clearGroveShopSite(w);
 assert.equal(w.tiles[10].slice(70,75),"PPGGW");
 assert.equal(w.resourceOriginal.tiles[10].slice(70,75),"PPGGW");
 assert.equal(w.trees.size,0);assert.equal(w.resourceOriginal.trees.size,0);
});
test("nonmembers cannot open shop even when calling its entry point directly",()=>{
 for(const paidMembership of [false,undefined,1,"true"]){
  const messages=[];let opened=false;
  const g={active:true,player:{paidMembership,mapId:"outside"},notify:m=>messages.push(m),servicesHUD:{open:()=>{opened=true;return false;}}};
  assert.equal(groveShopMembershipAllowed(g.player),false);openGroveShop(g);
  assert.equal(opened,false);assert.ok(messages[0].includes("Paid membership required"));
 }
 assert.equal(groveShopMembershipAllowed({paidMembership:true}),true);
 let opened=false;
 const g={active:true,player:{paidMembership:true,mapId:"outside",x:72.5*48,y:12.5*48},world:{tileSize:48,regions:[{id:"gilded-grove",startX:60,endX:84,startY:0,endY:22}]},servicesHUD:{open:()=>{opened=true;return false;}}};
 openGroveShop(g);assert.equal(opened,true);
});

test("Gilded Grove lodestone pedestal and arrival clear the merchant and doorway",async()=>{
 const {LODESTONES}=await import("../rpg/script/world-atlas.js");
 const {globalLodestone}=await import("../rpg/script/expedition.js");
 const {groveShopBlocked}=await import("../rpg/script/grove-shop-site.js");
 const merchant={id:"gilded-grove-merchant",x:72,y:12},w={id:"outside",objects:[merchant]};
 const stone=LODESTONES.find(l=>l.id==="gilded-grove"),{x,y}=globalLodestone(stone);
 assert.equal(groveShopBlocked(w,72.5,11.5,.55),true);
 assert.equal(groveShopBlocked(w,x+.5,y+.5,.55),false);
 assert.equal(groveShopBlocked(w,x+.5,y+1.5,.4),false);
 assert.deepEqual([stone.x,stone.y],[50,48]);
});
