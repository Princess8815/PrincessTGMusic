import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createCampfire,fireRemaining,fireStrength,burnOutCampfires,drawAshPile} from "../rpg/script/campfire.js";
const read=name=>JSON.parse(readFileSync(new URL("../rpg/json/"+name+".json",import.meta.url),"utf8"));
const {fire}=read("life-skills"),trees=read("tree-types"),items=read("items");
test("all fifteen logs have configured durations increasing with tier",()=>{
 assert.equal(Object.keys(fire).length,15);
 const tiers=Object.values(trees).sort((a,b)=>a.hardness-b.hardness);
 let last=0,hardness=0;
 for(const tree of tiers){const def=Object.values(fire).find(d=>d.wood===tree.dropItem);assert.ok(def);assert.ok(items[def.wood]);assert.ok(def.seconds>=10&&def.seconds<=600);assert.ok(tree.hardness===hardness?def.seconds>=last:def.seconds>last);last=def.seconds;hardness=tree.hardness;}
 assert.equal(fire.wood.seconds,60);assert.equal(fire.ancient.seconds,600);assert.equal(items.ash.name,"Ash");
});
test("fires expire independently and produce exactly one ash pile each",()=>{
 const a=createCampfire("fire-a",2,3,fire.wood,1000),b=createCampfire("fire-b",6,7,fire.oak,1000),npc={id:"npc",type:"npc"},scene={objects:[a,b,npc]};
 assert.equal(fireRemaining(a,1000),60000);assert.equal(burnOutCampfires(scene,60999),false);
 assert.equal(burnOutCampfires(scene,61000),true);assert.deepEqual(scene.objects[0],{id:"fire-a-ash",type:"pickup",item:"ash",quantity:1,x:2,y:3,collected:false,campfireAsh:true});
 assert.equal(scene.objects[1],b);assert.equal(burnOutCampfires(scene,61001),false);
 assert.equal(burnOutCampfires(scene,91000),true);assert.equal(scene.objects.filter(o=>o.campfireAsh).length,2);assert.equal(scene.objects.at(-1),npc);
 scene.objects[0].collected=true;burnOutCampfires(scene,92000);assert.equal(scene.objects.filter(o=>o.campfireAsh).length,1);
});
test("flames grow, flicker at full strength and fade near burnout",()=>{
 const f=createCampfire("fire-a",0,0,fire.wood,1000);
 assert.ok(fireStrength(f,1000)<1);assert.equal(fireStrength(f,3000),1);assert.equal(fireStrength(f,30000),1);assert.ok(fireStrength(f,60000)<.4);assert.equal(fireStrength(f,61000),0);
 const geometry=[];drawAshPile((...a)=>geometry.push(a),0,4,0);assert.equal(geometry.length,10);assert.ok(geometry.every(a=>a.slice(2).every(Number.isFinite)));
});
