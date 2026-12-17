import {readFileSync} from "node:fs";
import {test,after,before} from "node:test";
import {randomUUID} from "node:crypto";
import {initializeTestEnvironment,assertSucceeds,assertFails} from "@firebase/rules-unit-testing";
import {doc,serverTimestamp,setDoc,getDoc,runTransaction} from "firebase/firestore";
let env;
const uid="farm-regression-player",path="users/"+uid+"/rpgSaves/character";
const character={name:"Farm adventurer",pronouns:"she/her",skin:"#e991b4",belly:"#ffe0e4",gills:"#c8588a",eyeColor:"#263344",accessoryColor:"#16c6e9",eyes:"Sparkle",gillStyle:"Long",tail:"Fan",pattern:"Stripes",head:"Bow",face:"None",neck:"None",blush:true};
const state={position:{x:1858.97,y:594.58,facing:"left",mapId:"outside",gameMinutes:16365,layoutVersion:2,dungeonRewards:{},dungeonBestTimes:{},dungeonTutorialSeen:false,farmTiles:[],farmLastDay:11,waterSupply:{},villageJob:null,combatStyle:"attack",quickFood:"cooked_shrimp",completedQuests:[]},character,bank:{capacity:100,stacks:{coin:21,wood:2}},fisherQuest:{stage:3,kills:5},pickupRemaining:{wood2:3},messages:Array.from({length:100},(_,i)=>({kind:"system",text:"Resource collected",minute:12128+i,read:false})),shopPurchases:{},stats:{health:10,stamina:50},skills:Object.fromEntries(["attack","strength","defense","health","woodcutting","mining","smithing","crafting","fletching","fishing","cooking","firemaking","farming"].map(k=>[k,0])),inventory:{slots:Array(30).fill(null),unlockedSlots:10,selected:0},equipment:Object.fromEntries(["head","chest","legs","boots","gloves","offhand","ammo","sword","hatchet","pickaxe","hoe","watering_can","fishing_rod"].map(k=>[k,null])),activeTool:"hoe",trees:[],felled:[],rocks:[],mined:[],collected:[]};
const envelope=s=>({version:1,revision:randomUUID(),state:s,updatedAt:serverTimestamp()});
before(async()=>{env=await initializeTestEnvironment({projectId:"demo-axolotl-rpg",firestore:{rules:readFileSync("security/firestore.rules","utf8")}});});
after(async()=>{await env?.cleanup();});
test("owner can save a newly tilled plot using the normal transaction; protected fields remain protected",async()=>{
 await env.clearFirestore();
 await env.withSecurityRulesDisabled(async ctx=>{await setDoc(doc(ctx.firestore(),path),envelope(state));});
 const db=env.authenticatedContext(uid).firestore(),ref=doc(db,path);
 const tilled=structuredClone(state);tilled.position.farmTiles=[{x:37,y:12,crop:null,growth:0,watered:11,dead:false}];
 await assertSucceeds(runTransaction(db,async tx=>{await tx.get(ref);tx.set(ref,envelope(tilled));}));
 const stored=await getDoc(ref);if(stored.data().state.position.farmTiles.length!==1)throw Error("Plot not saved");
 const planted=structuredClone(tilled);planted.position.farmTiles[0].crop="turnip";
 await assertSucceeds(setDoc(ref,envelope(planted)));
 const rename=structuredClone(planted);rename.character.name="Different";await assertFails(setDoc(ref,envelope(rename)));
 const expand=structuredClone(planted);expand.inventory.unlockedSlots=20;await assertFails(setDoc(ref,envelope(expand)));
 const bank=structuredClone(planted);bank.bank.capacity=125;await assertFails(setDoc(ref,envelope(bank)));
 await assertFails(setDoc(doc(env.authenticatedContext("another-player").firestore(),path),envelope(planted)));
});

test("farm estate migration and sawmill purchases save with existing protections",async()=>{
 await env.clearFirestore();
 await env.withSecurityRulesDisabled(async ctx=>{await setDoc(doc(ctx.firestore(),path),envelope(state));});
 const db=env.authenticatedContext(uid).firestore(),ref=doc(db,path),next=structuredClone(state);
 Object.assign(next.position,{farmEstateVersion:1,farmLand:["49,52"],farmTiles:Array.from({length:1100},(_,i)=>({x:24+i%36,y:68+Math.floor(i/36),crop:null,growth:0,watered:18,dead:false})),staminaShards:{upgrades:1,progress:0},lodestones:["willowfin","northwind"]});
 next.inventory.coins=63;next.shopPurchases={day:20,iron_nails:10};
 await assertSucceeds(runTransaction(db,async tx=>{await tx.get(ref);tx.set(ref,envelope(next));}));
 const invalid=structuredClone(next);invalid.position.farmLand=Array(40).fill("49,52");await assertFails(setDoc(ref,envelope(invalid)));
});

test("new private gameplay features need no per-feature rules and cannot alter protected capacities",async()=>{
 await env.clearFirestore();
 await env.withSecurityRulesDisabled(async ctx=>{await setDoc(doc(ctx.firestore(),path),envelope(state));});
 const db=env.authenticatedContext(uid).firestore(),ref=doc(db,path),next=structuredClone(state);
 next.features={construction:{level:2,blueprints:["shed"]},newQuest:{stage:1},futureSkill:{xp:12}};
 await assertSucceeds(setDoc(ref,envelope(next)));
 const bad=structuredClone(next);bad.inventory.unlockedSlots=20;await assertFails(setDoc(ref,envelope(bad)));
 const bank=structuredClone(next);bank.bank.capacity=125;await assertFails(setDoc(ref,envelope(bank)));
 const invalid=structuredClone(next);invalid.features=[];await assertFails(setDoc(ref,envelope(invalid)));
 const oversized=structuredClone(next);oversized.features=Object.fromEntries(Array.from({length:129},(_,i)=>["feature"+i,{}]));await assertFails(setDoc(ref,envelope(oversized)));
 await assertFails(setDoc(doc(env.authenticatedContext("another-player").firestore(),path),envelope(next)));
});

test("old clients cannot erase purchased farm land, tilled plots or construction",async()=>{
 await env.clearFirestore();const saved=structuredClone(state);Object.assign(saved.position,{farmEstateVersion:1,farmLand:["49,52"],farmTiles:[{x:25,y:68,crop:null,growth:0,watered:11,dead:false}]});saved.features={construction:{xp:80,buildings:[{id:"barn",kind:"barn",used:{plank:30}}]},livestock:{animals:[]}};
 await env.withSecurityRulesDisabled(async ctx=>{await setDoc(doc(ctx.firestore(),path),envelope(saved));});const ref=doc(env.authenticatedContext(uid).firestore(),path);
 for(const change of [v=>{delete v.features;},v=>{delete v.position.farmLand;},v=>{delete v.position.farmEstateVersion;},v=>{v.position.farmTiles=[];},v=>{v.features.construction.buildings=[];},v=>{delete v.features.livestock;}]){const next=structuredClone(saved);change(next);await assertFails(setDoc(ref,envelope(next)));}
 const next=structuredClone(saved);next.position.farmTiles[0].crop="turnip";next.features.construction.buildings[0].used.iron_nails=5;await assertSucceeds(setDoc(ref,envelope(next)));await assertSucceeds(setDoc(ref,envelope(null)));
});

test("combined mining harvest construction and inventory autosave stays within expression budget",async()=>{
 await env.clearFirestore();const prior=structuredClone(state);Object.assign(prior.position,{farmEstateVersion:1,farmLand:[],farmTiles:Array.from({length:32},(_,i)=>({x:25+i%16,y:68+Math.floor(i/16),crop:"barley",growth:5,watered:38,dead:false})),staminaShards:{upgrades:2,progress:0},lodestones:["willowfin","northwind"],mineResources:Object.fromEntries(Array.from({length:10},(_,i)=>["mine"+i,{rocks:[],mined:[]}]))});prior.features={construction:{xp:0,buildings:[],furniture:[],stock:{}},livestock:{animals:[],mounted:null,lastDay:39},seedMakers:{}};prior.inventory.unlockedSlots=30;prior.inventory.coins=185;prior.shopPurchases={day:34,barley_seed:30};
 await env.withSecurityRulesDisabled(async ctx=>{await setDoc(doc(ctx.firestore(),path),envelope(prior));});const next=structuredClone(prior);Object.assign(next.position,{x:612.66,y:220.39,mapId:"ore-mine-willowfin-mines-1",elevation:-1,gameMinutes:56760,staminaShards:{upgrades:2,progress:1}});next.position.farmTiles.forEach(p=>Object.assign(p,{crop:null,growth:0,watered:-1}));next.position.mineResources.mine0.mined=Array.from({length:9},(_,i)=>({x:i,y:4,collected:true}));next.features.construction.buildings.push({id:"room",kind:"room",x:9,y:4,used:{plank:0,iron_nails:0,stone:0}});next.features.construction.stock.f16=1;next.inventory.coins=523;next.inventory.slots[0]={id:"barley_seed",quantity:30};next.skills.mining=500;next.stats.stamina=15;next.activeTool="pickaxe";next.shopPurchases.day=39;next.messages[0].text="Mined copper";const ref=doc(env.authenticatedContext(uid).firestore(),path);await assertSucceeds(setDoc(ref,envelope(next)));
});

test("world layout is publicly readable but only active staff can publish sequential revisions",async()=>{
 await env.clearFirestore();const path="rpgWorldLayouts/outside";
 await env.withSecurityRulesDisabled(async ctx=>{for(const [id,role,status] of [["layout-owner","owner","active"],["layout-admin","admin","active"],["layout-user","user","active"],["layout-banned","admin","banned"]])await setDoc(doc(ctx.firestore(),"users/"+id),{role,status});});
 const db=id=>env.authenticatedContext(id).firestore(),layout=(id,revision)=>({revision,edits:[],updatedAt:serverTimestamp(),updatedBy:id});
 await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(),path)));
 await assertFails(setDoc(doc(db("layout-user"),path),layout("layout-user",1)));
 await assertFails(setDoc(doc(db("layout-banned"),path),layout("layout-banned",1)));
 await assertSucceeds(setDoc(doc(db("layout-owner"),path),layout("layout-owner",1)));
 await assertFails(setDoc(doc(db("layout-admin"),path),layout("layout-admin",3)));
 await assertFails(setDoc(doc(db("layout-admin"),path),layout("layout-owner",2)));
 await assertSucceeds(setDoc(doc(db("layout-admin"),path),layout("layout-admin",2)));
 await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(),path)));
});

test("dungeon character can round-trip rewards and personal times",async()=>{
 await env.clearFirestore();
 const db=env.authenticatedContext(uid).firestore(),ref=doc(db,path),next=structuredClone(state);
 next.position.dungeonRewards={abyssal:{completed:true}};next.position.dungeonBestTimes={abyssal:420};
 await assertSucceeds(setDoc(ref,envelope(next)));
 next.position.dungeonBestTimes.abyssal=400;
 await assertSucceeds(runTransaction(db,async tx=>{await tx.get(ref);tx.set(ref,envelope(next));}));
 if((await getDoc(ref)).data().state.position.dungeonBestTimes.abyssal!==400)throw Error("Dungeon time not persisted");
});

test("new accounts still require valid cosmetics, and only owners can write their saves",async()=>{
 await env.clearFirestore();
 const db=env.authenticatedContext(uid).firestore(),ref=doc(db,path),bad=structuredClone(state);
 bad.character.skin="invalid";await assertFails(setDoc(ref,envelope(bad)));
 await assertFails(setDoc(doc(env.authenticatedContext("other").firestore(),path),envelope(state)));
 await assertSucceeds(setDoc(ref,envelope(state)));
 const moved=structuredClone(state);moved.character.skin="#123abc";
 await assertFails(setDoc(ref,envelope(moved)));
 moved.position.mapId="house";await assertSucceeds(setDoc(ref,envelope(moved)));
 moved.character.name="Different name";await assertFails(setDoc(ref,envelope(moved)));
});

test("first save and reset enforce base capacity without stopping a new character",async()=>{
 await env.clearFirestore();
 const db=env.authenticatedContext(uid).firestore(),ref=doc(db,path);
 const badBank=structuredClone(state);badBank.bank.capacity=125;
 const badSlots=structuredClone(state);badSlots.inventory.unlockedSlots=20;
 await assertFails(setDoc(ref,envelope(badBank)));
 await assertFails(setDoc(ref,envelope(badSlots)));
 await assertSucceeds(setDoc(ref,envelope(state)));
 await assertSucceeds(setDoc(ref,envelope(null)));
 await assertFails(setDoc(ref,envelope(badBank)));
 await assertFails(setDoc(ref,envelope(badSlots)));
 await assertSucceeds(setDoc(ref,envelope(state)));
});

test("non-dungeon character can round-trip its new loadout and Ranged XP",async()=>{
 await env.clearFirestore();
 const db=env.authenticatedContext(uid).firestore(),ref=doc(db,path),next=structuredClone(state);
 Object.assign(next.equipment,{fishing_bait:{id:"feather",quantity:15},fishing_hook:null,fishing_addon:null});
 next.skills.ranged=1234;next.equipment.sword={id:"wooden_shortbow",quantity:1};
 await assertSucceeds(setDoc(ref,envelope(next)));
 next.skills.ranged=1500;
 await assertSucceeds(runTransaction(db,async tx=>{await tx.get(ref);tx.set(ref,envelope(next));}));
 if((await getDoc(ref)).data().state.skills.ranged!==1500)throw Error("Ranged XP not persisted");
});

test("item requirements are public balance data but only active staff can write bounded known skills",async()=>{
 await env.clearFirestore();
 await env.withSecurityRulesDisabled(async ctx=>{
  for(const [id,role,status] of [["req-admin","admin","active"],["req-member","moderator","active"],["req-suspended","admin","suspended"]]){
   await setDoc(doc(ctx.firestore(),"users",id),{role,status});
  }
 });
 const ref=db=>doc(db,"rpgItemRequirements","starter_blade");
 const docData=()=>({equip:{attack:4,crafting:2},use:{fishing:7,mining:5},updatedAt:serverTimestamp()});
 const db=env.authenticatedContext("req-admin").firestore(),member=env.authenticatedContext("req-member").firestore(),suspended=env.authenticatedContext("req-suspended").firestore();
 await assertSucceeds(setDoc(ref(db),docData()));
 await assertSucceeds(getDoc(ref(env.unauthenticatedContext().firestore())));
 await assertFails(setDoc(ref(member),docData()));
 await assertFails(setDoc(ref(suspended),docData()));
 await assertFails(setDoc(ref(db),{...docData(),equip:{unknown:3}}));
 await assertFails(setDoc(ref(db),{...docData(),use:{mining:1001}}));
 await assertFails(setDoc(ref(db),{...docData(),use:{mining:"5"}}));
 await assertFails(setDoc(ref(db),{...docData(),extra:true}));
});

const altPath="users/"+uid+"/rpgSaves/character2";
const explicitMode={iron:false,difficulty:"hardcore",traveler:true,adventurous:false};
test("three owner-only character slots require valid immutable modes; server claims names",async()=>{
 await env.clearFirestore();
 await env.withSecurityRulesDisabled(ctx=>setDoc(doc(ctx.firestore(),"users/"+uid),{role:"owner",status:"active"}));
 const db=env.authenticatedContext(uid,{email_verified:true}).firestore(),ref=doc(db,altPath);
 const initial=structuredClone(state);initial.character.name="";initial.features={characterMode:explicitMode};
 await assertSucceeds(setDoc(ref,envelope(initial)));
 await assertSucceeds(setDoc(doc(db,altPath.replace("character2","character3")),envelope(initial)));
 await assertFails(setDoc(doc(db,altPath.replace("character2","character4")),envelope(initial)));
 await assertFails(getDoc(doc(env.authenticatedContext("another-player").firestore(),altPath)));
 const named=structuredClone(initial);named.character.name="One-of-one Hero";
 await assertFails(setDoc(ref,envelope(named)));
 await env.withSecurityRulesDisabled(ctx=>setDoc(doc(ctx.firestore(),altPath),envelope(named)));
 const changed=structuredClone(named);changed.features.characterMode.difficulty="easy";
 await assertFails(setDoc(ref,envelope(changed)));await assertFails(setDoc(ref,envelope(null)));
 const retired=structuredClone(named);retired.features.hardcoreDeath={at:1797440000000,sceneId:"outside",x:29.5,y:43.5,totalLevel:2001,memorial:true,name:named.character.name};
 await assertSucceeds(setDoc(ref,envelope(retired)));
 await assertFails(setDoc(ref,envelope(named)));await assertFails(setDoc(ref,envelope(null)));
});
test("an RPG debit can only fund its bound slot, and Iron cannot spend mixed-wallet coins",async()=>{
 await env.clearFirestore();
 await env.withSecurityRulesDisabled(ctx=>setDoc(doc(ctx.firestore(),"users/"+uid),{role:"owner",status:"active"}));
 const p3=altPath.replace("character2","character3"),wallet="users/"+uid+"/wallets/starCoins";
 const open=structuredClone(state);open.features={characterMode:{...explicitMode,difficulty:"normal",traveler:false}};
 const iron=structuredClone(open);iron.features.characterMode.iron=true;
 await env.withSecurityRulesDisabled(async ctx=>{const db=ctx.firestore();await setDoc(doc(db,altPath),envelope(open));await setDoc(doc(db,path),envelope(state));await setDoc(doc(db,p3),envelope(iron));await setDoc(doc(db,wallet),{balance:3000});});
 const db=env.authenticatedContext(uid,{email_verified:true}).firestore(),w=doc(db,wallet);
 const next=s=>({...s,position:{...s.position,mapId:"bank"},bank:{...s.bank,capacity:125}});
 const purchase=(slot,entries)=>runTransaction(db,async tx=>{
  tx.update(w,{balance:2000,rpgSpendSlot:slot,rpgSpendAt:serverTimestamp()});
  for(const [p,s] of entries)tx.set(doc(db,p),envelope(next(s)));
 });
 await assertFails(purchase("character2",[[altPath,open],[path,state]]));
 await assertFails(purchase("character3",[[p3,iron]]));
 await assertSucceeds(purchase("character2",[[altPath,open]]));
});

test("an existing named primary save can choose its modes once without changing names",async()=>{
 await env.clearFirestore();
 await env.withSecurityRulesDisabled(ctx=>setDoc(doc(ctx.firestore(),"users/"+uid),{role:"owner",status:"active"}));
 await env.withSecurityRulesDisabled(ctx=>setDoc(doc(ctx.firestore(),path),envelope(state)));
 const ref=doc(env.authenticatedContext(uid,{email_verified:true}).firestore(),path),selected=structuredClone(state);
 selected.features={characterMode:{...explicitMode}};
 const renamed=structuredClone(selected);renamed.character.name="A replacement name";
 await assertFails(setDoc(ref,envelope(renamed)));
 await assertSucceeds(setDoc(ref,envelope(selected)));
 const altered=structuredClone(selected);altered.features.characterMode.iron=true;
 await assertFails(setDoc(ref,envelope(altered)));
 const fakeClaim=structuredClone(selected);fakeClaim.features.characterNameKey="f".repeat(64);
 await assertFails(setDoc(ref,envelope(fakeClaim)));
});
