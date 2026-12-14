import test from "node:test";
import assert from "node:assert/strict";
import {SORCERER,essenceQuestAction,essenceQuestStage,essenceJournal,awakenEssenceRock} from "../rpg/script/essence-quest.js";
import {addEssenceMine,ESSENCE_ITEM,interactEssenceMine,leaveEssenceMine} from "../rpg/script/essence-mine.js";
import {craftAltarRunes} from "../rpg/script/arcane-crafting.js";
import {registerArcaneItems,ARCANE_RUNES} from "../rpg/script/arcane-catalog.js";
import {Inventory} from "../rpg/script/inventory.js";

function fixture(){
 const world={id:"outside",name:"Willowfin",tileSize:48,items:registerArcaneItems({}),interiors:{},portals:[],returnPoints:{}};
 addEssenceMine(world,{x:31,y:24});
 world.interiors.trial={id:"trial",essenceTrial:true,tileSize:48,spawn:{x:2,y:2}};
 const player={x:0,y:0,mapId:"outside",equipment:{item:()=>({toolType:"pickaxe"}),get:()=>({id:"bronze_pickaxe"})}};
 const g={world,player,active:true,inventory:Object.assign(Object.create(Inventory.prototype),{items:world.items,slots:Array(30).fill(null),coins:0,unlockedSlots:30,render(){}}),get scene(){return world.interiors[player.mapId]??world;},notify(){},combat:{hostile:()=>false,clearEncounter(){}},workQueue:{cancel(){}},clearKeys(){},location:{},audio:{playEffect(){}},gainXp(){},featureState:{},saves:{save(){}}};
 return g;
}
test("Vey's quest requires both teleport clues, a trial clear, essence, and a crafted rune before repeat access",()=>{
 const g=fixture(),air=ARCANE_RUNES.air;let tries=0;
 const npc=()=>essenceQuestAction(g,SORCERER,{startTrials(){tries++;g.player.mapId="trial";}});
 assert.equal(essenceJournal(g).status,"unstarted");assert.equal(awakenEssenceRock(g),false);
 assert.equal(npc().action,undefined);assert.equal(essenceQuestStage(g),1);
 essenceQuestAction(g,"vey-portal-focus");assert.equal(essenceQuestStage(g),1);
 essenceQuestAction(g,"vey-wind-tablet");assert.equal(essenceJournal(g).target,"vey-portal-focus");
 essenceQuestAction(g,"vey-portal-focus");assert.equal(essenceQuestStage(g),3);
 assert.equal(g.essenceRun,undefined);npc().action();assert.equal(tries,1);
 assert.ok(awakenEssenceRock(g));assert.equal(essenceQuestStage(g),4);
 const t=g.scene.tileSize;Object.assign(g.player,{x:8.5*t,y:23.9*t,facing:"up"});
 interactEssenceMine(g,g.essenceRun.startsAt+1);assert.equal(g.inventory.count(ESSENCE_ITEM),0);
 leaveEssenceMine(g);assert.equal(g.inventory.count(ESSENCE_ITEM),1);
 assert.equal(npc().action,undefined);assert.equal(g.inventory.count(air.locator),1);assert.equal(g.player.arcaneLocator,"air");
 assert.equal(npc().complete,undefined);assert.equal(g.inventory.count(air.locator),1);
 assert.equal(craftAltarRunes(g,"air",1,()=>false).ok,false);assert.equal(essenceQuestStage(g),5);
 assert.equal(craftAltarRunes(g,"air",1,()=>true).ok,true);assert.equal(essenceQuestStage(g),6);
 assert.ok(npc().complete);assert.equal(g.inventory.count(air.rune),0);
 assert.deepEqual(g.player.completedQuests,["the_missing_rune"]);
 const restored=fixture();restored.featureState=structuredClone(g.featureState);
 assert.equal(essenceJournal(restored).status,"completed");essenceQuestAction(restored,SORCERER).action();
 assert.equal(restored.scene.id,"essence-mine");assert.equal(restored.dungeonLoot.length,0);
});

test("an authored Air Altar takes priority and the fallback returns only if removed",async()=>{
 const {BOARDWALK_AIR_ALTAR,installStarterAirAltar,applyArcaneAltarEdit,arcaneLocatorTarget}=await import("../rpg/script/arcane-altars.js");
 const g=fixture(),w=g.world;w.alwaysStarterAir=true;
 const allow=()=>"";
 assert.equal(installStarterAirAltar(w),true);
 assert.equal(arcaneLocatorTarget(w,{arcaneLocator:"air"}).tileX,BOARDWALK_AIR_ALTAR.x);
 assert.equal(applyArcaneAltarEdit(w,{id:"air",uid:"air-1",action:"place",x:38,y:25},allow),true);
 assert.equal(w.portals.filter(p=>p.arcaneAltar==="air").length,1);
 assert.equal(arcaneLocatorTarget(w,{arcaneLocator:"air"}).tileX,38);
 assert.equal(applyArcaneAltarEdit(w,{id:"air",uid:"air-2",action:"remove",source:"arcane-altar-air"},allow),true);
 assert.equal(arcaneLocatorTarget(w,{arcaneLocator:"air"}).tileX,BOARDWALK_AIR_ALTAR.x);
});

test("a failed first haul does not trap the player before the locator",()=>{
 const g=fixture(),air=ARCANE_RUNES.air;
 g.featureState.essenceQuest={stage:3};g.player.mapId="trial";
 assert.equal(awakenEssenceRock(g),true);assert.equal(leaveEssenceMine(g,"fall"),true);
 assert.equal(g.inventory.count(ESSENCE_ITEM),0);
 const reward=essenceQuestAction(g,SORCERER);
 assert.match(reward.body,/Starlight Boardwalk/);
 assert.equal(g.inventory.count(air.locator),1);assert.equal(essenceQuestStage(g),5);
 assert.match(essenceJournal(g).objective,/Rune Essence/);
 assert.equal(essenceJournal(g).target,SORCERER);
 g.inventory.add(ESSENCE_ITEM,1);
 assert.equal(essenceJournal(g).target,"arcane-altar-air");
 assert.equal(craftAltarRunes(g,"air",1,()=>true).ok,true);
 assert.equal(essenceQuestAction(g,SORCERER).complete,true);
});

test("a banked locator is not duplicated, and a full pack gets a recoverable instruction",()=>{
 const g=fixture(),air=ARCANE_RUNES.air;
 g.featureState.essenceQuest={stage:4};
 for(let i=0;i<30;i++)g.inventory.add(ESSENCE_ITEM,1);
 assert.match(essenceQuestAction(g,SORCERER).body,/Free one inventory slot/);
 assert.equal(essenceQuestStage(g),4);
 g.bank={stacks:{[air.locator]:1}};
 assert.match(essenceQuestAction(g,SORCERER).body,/withdraw it/);
 assert.equal(essenceQuestStage(g),5);
 assert.equal(g.inventory.count(air.locator),0);
 assert.match(essenceJournal(g).objective,/Withdraw/);
});

test("crafting Air on a self-made locator after the trials still counts after Vey tunes it",()=>{
 const g=fixture(),air=ARCANE_RUNES.air;
 g.featureState.essenceQuest={stage:4};
 g.inventory.add(air.locator,1);g.inventory.add(ESSENCE_ITEM,1);
 assert.equal(craftAltarRunes(g,"air",1,()=>true).ok,true);
 assert.equal(essenceQuestStage(g),4);
 assert.match(essenceQuestAction(g,SORCERER).body,/already crafted/);
 assert.equal(essenceQuestStage(g),6);
 assert.equal(essenceQuestAction(g,SORCERER).complete,true);
});
