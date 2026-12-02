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
