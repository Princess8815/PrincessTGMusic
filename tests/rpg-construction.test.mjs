import test from "node:test";
import assert from "node:assert/strict";
import {PLANS,FURNITURE,stage,percent,dailyFurniture,normalizeConstruction,effectiveLevel,tickConstruction} from "../rpg/script/construction.js";
const plan=()=>({id:"test",kind:"coop",x:1,y:1,used:{plank:0,iron_nails:0,stone:0}});
test("four construction stages and daily ten distinct furniture items",()=>{
 const b=plan();assert.equal(stage(b),0);b.used.plank=10;assert.equal(stage(b),1);b.used.iron_nails=10;assert.equal(stage(b),2);b.used={...PLANS.coop.materials};assert.equal(percent(b),100);assert.equal(stage(b),3);
 const daily=dailyFurniture(1760000000000);assert.equal(new Set(daily).size,10);assert.deepEqual(daily,dailyFurniture(1760000000000));assert.ok(daily.every(id=>FURNITURE[id]));
});
test("membership lapse preserves XP but restricts effective level",()=>{
 const g={featureState:{construction:normalizeConstruction({xp:500})},player:{paidMembership:false}};
 assert.equal(effectiveLevel(g),1);assert.equal(g.featureState.construction.xp,500);g.player.paidMembership=true;assert.ok(effectiveLevel(g)>1);
});
test("one material every three seconds; free completion gains no XP",()=>{
 const b=plan();b.used={plank:12,iron_nails:12,stone:3};
 const c=normalizeConstruction({xp:80,buildings:[b]}),house={tiles:Array(10).fill("##########")},w={tileSize:48,house,areaAt:()=>({x:49,y:51})};
 let consumed=0;const g={featureState:{construction:c},world:w,scene:{id:"outside"},player:{mapId:"outside",x:48,y:48,paidMembership:false},estateEditButton:{},constructionTask:{id:b.id,next:3000},inventory:{count:()=>1,exchange:()=>{consumed++;return true;}},paused:()=>false,combat:{hostile:()=>false},notify:()=>{}};
 tickConstruction(g,2999);assert.equal(consumed,0);tickConstruction(g,3000);assert.equal(consumed,1);assert.equal(c.xp,80);assert.equal(percent(c.buildings[0]),100);assert.equal(g.constructionTask,null);
});

test("construction consumes nails across expanded inventory pages without selecting hotbar slots",async()=>{
 const {Inventory}=await import("../rpg/script/inventory.js");
 const inventory=Object.create(Inventory.prototype);
 Object.assign(inventory,{slots:Array(100).fill(null),unlockedSlots:40,selected:0,coins:0,render:()=>{}});
 inventory.slots[12]={id:"iron_nails",quantity:2};
 inventory.slots[35]={id:"iron_nails",quantity:5};
 inventory.slots[39]={id:"plank",quantity:1};
 const b=plan(),c=normalizeConstruction({buildings:[b]});
 c.buildings[0].used.plank=12;
 const g={featureState:{construction:c},world:{tileSize:48,areaAt:()=>({x:49,y:51})},scene:{id:"outside"},player:{mapId:"outside",x:48,y:48,paidMembership:false},estateEditButton:{},constructionTask:{id:b.id,next:3000},inventory,paused:()=>false,combat:{hostile:()=>false},notify:()=>{}};
 tickConstruction(g,3000);
 assert.equal(c.buildings[0].used.iron_nails,5);
 assert.equal(inventory.slots[12],null);
 assert.equal(inventory.slots[35].quantity,2);
 assert.equal(inventory.selected,0);
 assert.equal(inventory.slots[39].quantity,1);
 tickConstruction(g,6000);
 assert.equal(c.buildings[0].used.iron_nails,7);
 assert.equal(inventory.slots[35],null);
});
