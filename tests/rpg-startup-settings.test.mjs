import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";

test("cold world load reads each settings collection once and dispatches the second wave concurrently", async () => {
 const primary=new Set(["rpgTreeTypes","rpgSkillSettings","rpgRockTypes"]);
 const secondary=new Set(["rpgRecipes","rpgItemStats","rpgItemStacking","rpgMonsters","rpgAreaPlacements","rpgLootTables","rpgLifeSkills","rpgGeography"]);
 const queried=[];
 let release,markAllDispatched,timeout;
 const hold=new Promise(resolve=>{release=resolve;});
 const allDispatched=new Promise(resolve=>{markAllDispatched=resolve;});
 const sdk="data:text/javascript,"+encodeURIComponent(
   'export const collection=(_,name)=>name; export const getDocsFromServer=name=>globalThis.__rpgStartupTestRead(name);'
 );
 const config="data:text/javascript,"+encodeURIComponent('export const db={},auth={currentUser:null};');
 const originalFetch=globalThis.fetch;
 const hook=registerHooks({resolve(spec,ctx,next) {
   if(spec==="https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js")return {url:sdk,shortCircuit:true};
   if(spec.endsWith("../script/firebase.js"))return {url:config,shortCircuit:true};
   return next(spec,ctx);
 }});
 globalThis.fetch=async input=>{
   const url=new URL(input);
   assert.equal(url.protocol,"file:","startup fixture must never use the network");
   return new Response(await readFile(url));
 };
 globalThis.__rpgStartupTestRead=async name=>{
   queried.push(name);
   assert.ok(primary.has(name)||secondary.has(name),"unexpected settings read: "+name);
   if(secondary.has(name)){
     if([...secondary].every(n=>queried.includes(n)))markAllDispatched();
     await hold;
   }
   return {docs:name==="rpgItemStacking"?[{id:"stick",data:()=>({limit:123})}]:[]};
 };
 let pending;
 try {
   const {loadWorld}=await import("../rpg/script/world.js");
   pending=loadWorld();
   await Promise.race([allDispatched,pending.then(()=>assert.fail("world opened before all settings reads")),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error("settings reads waited for an earlier response")),1900);})]);
   release();
   const world=await pending;
   assert.equal(queried.length,primary.size+secondary.size);
   assert.equal(new Set(queried).size,queried.length,"do not repeat collection reads at merge time");
   assert.equal(world.items.stick.stackLimit,123,"prefetched override is applied to the final item catalogue");
   assert.ok(world.monsters&&world.life&&world.geography&&world.lootTables);
 } finally {
   clearTimeout(timeout);release();
   if(pending)await pending.catch(()=>{});
   delete globalThis.__rpgStartupTestRead;
   globalThis.fetch=originalFetch;
   hook.deregister();
 }
});
