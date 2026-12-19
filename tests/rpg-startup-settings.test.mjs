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

   // No saved tutorial, previously claimed reward, or spawned NPC fixture.
   const {WillowfinTutorial,TUTORIAL_ID,openingStep}=await import("../rpg/script/willowfin-tutorial.js");
   const {moveThroughPortal}=await import("../rpg/script/house.js");
   const {ExpeditionWindow}=await import("../rpg/script/expedition.js");
   const {prepareWorldAssets,ensureWillowfinTutorialSites}=await import("../rpg/script/world-assets.js");
   const player={radius:11,character:{name:"Fresh Willowfin QA"},mapId:"outside"};
   prepareWorldAssets(world);
   const expedition=new ExpeditionWindow(world);expedition.attach(player,{deferLadders:true});
   ensureWillowfinTutorialSites(world);
   const g={world,player,featureState:{},combat:{stop(){},hostile:()=>false},renderer:{},renderQuest(){}};
   let conversation,finish,granted=0;
   g.inventory={capacityFor:()=>4,add(id,n){assert.equal(id,"cabbage_seed");granted+=n;return true;}};
   const tutorial=g.tutorial=Object.assign(Object.create(WillowfinTutorial.prototype),{game:g,
     show(lines,done){assert.equal(conversation,undefined,"the greeting opens once");conversation=lines;finish=done;return true;},
     updateHint(){}});
   tutorial.setup();
   assert.equal(tutorial.stage,"intro");
   assert.equal(openingStep(tutorial.state,true),"intro");
   assert.equal(player.mapId,"house");
   tutorial.state.openingSeen=true;
   assert.equal(openingStep(tutorial.state,true),"controls");
   tutorial.setStage("marina"); // Continue from the controls card.
   const exit=world.interiors.house.portals.find(portal=>portal.target==="outside");
   assert.ok(exit,"the authored farmhouse has its outside door");
   g.scene=moveThroughPortal(world,player,exit);
   assert.equal(player.mapId,"outside");
   const coralie=tutorial.npcs.find(npc=>npc.id==="tutorial-marina");
   assert.ok(coralie&&!coralie.collected,JSON.stringify({farm:world.farmOrigin,house:world.houseReturn,player:[player.x,player.y],npcs:tutorial.npcs.map(n=>n.id)}));
   const x=coralie.x,y=coralie.y;
   for(let i=0;i<140&&!conversation;i++)tutorial.firstGreeting(0.05);
   assert.ok(Math.hypot(coralie.x-x,coralie.y-y)>0.5,"Coralie walked toward the player from her authored starting spot");
   assert.match(conversation?.[0]?.[1]??"",/I'm Coralie/);
   finish();
   assert.equal(granted,4);
   assert.ok(tutorial.state.coralieBriefed);
   const saved=JSON.parse(JSON.stringify(tutorial.state));
   g.featureState[TUTORIAL_ID]=saved;
   assert.equal(tutorial.firstGreeting(0.05),false,"the welcome does not duplicate after reloading a fresh character's progress");

 } finally {
   clearTimeout(timeout);release();
   if(pending)await pending.catch(()=>{});
   delete globalThis.__rpgStartupTestRead;
   globalThis.fetch=originalFetch;
   hook.deregister();
 }
});
