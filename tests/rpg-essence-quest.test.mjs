import test from "node:test";
import assert from "node:assert/strict";
import {TABLET,FOCUS,RUNE_STAGE,arcaneCraftingUnlocked,SORCERER,essenceQuestAction,essenceQuestStage,essenceJournal,awakenEssenceRock,visitEssenceMine} from "../rpg/script/essence-quest.js";
import {installTrialLayout,TRIAL_HUB} from "../rpg/script/essence-trial-world.js";
import {ESSENCE_ENTRY_INTERVAL_MS} from "../rpg/script/essence-entry-bank.js";
import {LOOM_SOURCE} from "../rpg/script/essence-mine-layout.js";
import {ESSENCE_ITEM,interactEssenceMine,leaveEssenceMine,essenceTimeLabel} from "../rpg/script/essence-mine.js";
import {craftAltarRunes} from "../rpg/script/arcane-crafting.js";
import {registerArcaneItems,ARCANE_RUNES} from "../rpg/script/arcane-catalog.js";
import {LIBRARIAN,LIBRARY} from "../rpg/script/missing-rune-world.js";
import {questLocations} from "../rpg/script/quest-log.js";
import {registerRuneQuestItems,FOCUS_SPINDLE,FOCUS_RECIPE,SPELL_SCROLL,BROKEN_LOCATOR,BROKEN_SPINDLE} from "../rpg/script/rune-quest-items.js";
import {produce} from "../rpg/script/recipes.js";
import {bankWithdraw} from "../rpg/script/bank.js";
import {Inventory} from "../rpg/script/inventory.js";

function fixture(){
 const world={id:"outside",name:"Willowfin",tileSize:48,items:registerArcaneItems({}),interiors:{},portals:[],returnPoints:{}};
 world.items.wood={name:"Wood",category:"Material"};registerRuneQuestItems(world.items);
 world.recipes={[FOCUS_SPINDLE]:FOCUS_RECIPE};
 installTrialLayout(world,{x:31,y:24});
 world.interiors.trial={id:"trial",essenceTrial:true,tileSize:48,spawn:{x:2,y:2}};
 const player={x:0,y:0,mapId:"outside",skills:{fletching:{level:1}},equipment:{item:()=>({toolType:"pickaxe"}),get:()=>({id:"bronze_pickaxe"})}};
 const g={world,player,active:true,bank:{capacity:100,stacks:{}},inventory:Object.assign(Object.create(Inventory.prototype),{items:world.items,slots:Array(30).fill(null),coins:0,unlockedSlots:30,render(){}}),get scene(){return world.interiors[player.mapId]??world;},notify(){},combat:{hostile:()=>false,clearEncounter(){}},workQueue:{cancel(){}},clearKeys(){},location:{},audio:{playEffect(){}},gains:[],gainXp(...args){this.gains.push(args);},featureState:{willowfin_first_roots:{stage:"magicComplete"}},saves:{save(){}}};
 return g;
}
const S=RUNE_STAGE;
const veyOpening="Hey, Vey. I found this in the ruins. It looks magical. Can you tell me about it?";
test("older saves headed to Vey see the revised player-first conversation without a reset",()=>{
 for(const save of [{version:2,stage:S.TABLET},{stage:2},{version:3,stage:S.TABLET,brokenSpindleFound:true}]){
  const g=fixture();
  g.featureState.essenceQuest=JSON.parse(JSON.stringify(save));
  assert.equal(g.inventory.count(BROKEN_SPINDLE),0);
  assert.equal(essenceJournal(g).target,SORCERER);
  const visit=essenceQuestAction(g,SORCERER);
  assert.deepEqual(visit.turns.map(t=>t[0]),["player","action","vey"]);
  assert.equal(visit.turns[0][1],veyOpening);
  assert.equal(essenceQuestStage(g),S.TABLET,"viewing or backing out does not advance the quest");
  visit.onContinue();
  assert.equal(essenceQuestStage(g),S.LIBRARY);
  assert.match(essenceQuestAction(g,SORCERER).body,/kettle/);
 }
});
test("a new save takes the broken focus piece before Vey can know about it",()=>{
 const g=fixture(),talk=()=>essenceQuestAction(g,SORCERER);
 assert.doesNotMatch(talk().body,/ruins/i);
 essenceQuestAction(g,TABLET).choices[0].action();
 assert.match(talk().body,/kettle/);
 assert.equal(essenceJournal(g).target,FOCUS);
 const examine=essenceQuestAction(g,FOCUS);
 assert.equal(examine.choices,undefined,"investigating takes the spindle without a menu choice");
 assert.match(examine.turns[0][1],/Maybe Vey knows/);
 assert.match(examine.turns[1][1],/lift the broken spindle/);
 assert.equal(examine.turns[1][0],"action");
 assert.equal(g.inventory.count(BROKEN_SPINDLE),1);
 essenceQuestAction(g,FOCUS);assert.equal(g.inventory.count(BROKEN_SPINDLE),1);
 const loaded=fixture();
 loaded.featureState=JSON.parse(JSON.stringify(g.featureState));
 assert.equal(loaded.featureState.essenceQuest.brokenSpindleFound,true);
 assert.equal(essenceJournal(loaded).target,SORCERER);
 assert.equal(essenceQuestAction(loaded,SORCERER).turns[0][1],veyOpening);
 g.featureState.essenceQuest={version:3,stage:S.TABLET}; // pre-fix backpack saves still work
 assert.equal(talk().turns[0][1],veyOpening);
});
test("tablet to library to spindle, then scroll, trials, essence, and Air Rune",()=>{
 const g=fixture(),air=ARCANE_RUNES.air;let teleports=0;
 const npc=()=>essenceQuestAction(g,SORCERER,{startTrials(){teleports++;g.player.mapId=TRIAL_HUB;g.scene.trialOpenSeals=7;}});
 assert.equal(essenceJournal(g).status,"unstarted");assert.equal(essenceJournal(g).target,TABLET);
 assert.match(essenceJournal(g).spoiler,/Rune Guardian.*5/);
 assert.equal(awakenEssenceRock(g),false);assert.equal(arcaneCraftingUnlocked(g),false);
 npc();essenceQuestAction(g,FOCUS);assert.equal(essenceQuestStage(g),S.NEW);
 const tablet=essenceQuestAction(g,TABLET);assert.match(tablet.turns[0][1],/ball will fall/);assert.equal(essenceQuestStage(g),S.NEW);tablet.choices[1].action();assert.equal(essenceQuestStage(g),S.NEW);tablet.choices[0].action();assert.equal(essenceQuestStage(g),S.TABLET);assert.equal(essenceJournal(g).spoiler,"");
 assert.equal(essenceJournal(g).target,FOCUS);assert.equal(npc().onContinue,undefined);
 essenceQuestAction(g,FOCUS);assert.equal(g.inventory.count(BROKEN_SPINDLE),1);
 const found=npc();assert.equal(found.turns[0][0],"player");assert.equal(found.turns[1][0],"action");found.onContinue();assert.equal(essenceJournal(g).target,LIBRARY);
 const scene={id:LIBRARY,objects:[{id:LIBRARIAN,x:8,y:6}]};
 assert.equal(questLocations(g,scene).find(x=>x.id==="the_missing_rune").label,"Librarian Elowen");
 essenceQuestAction(g,LIBRARIAN).onContinue();npc().onContinue();assert.equal(essenceQuestStage(g),S.LOG);
 assert.equal(npc().action,undefined);g.inventory.add("wood",1);npc().onContinue();
 assert.equal(essenceQuestStage(g),S.FLETCH);
 assert.equal(produce(g,FOCUS_SPINDLE,"portable").ok,true);
 assert.deepEqual(g.gains,[["fletching",10,true]]);
 assert.equal(produce(g,FOCUS_SPINDLE,"portable").ok,false);
 let showMaze=0;essenceQuestAction(g,FOCUS,{openFocus(){showMaze++;}}).choices[0].action();
 assert.equal(showMaze,1);assert.equal(essenceQuestStage(g),S.FOCUS);
 // Browser test exercises the puzzle and reward callback. Start after the solved board here.
 g.inventory.exchange([{id:FOCUS_SPINDLE,quantity:1}],[]);
 g.featureState.essenceQuest.stage=S.SCROLL;g.featureState.essenceQuest.focusLootPending=true;
 const loot=essenceQuestAction(g,FOCUS);
 loot.choices[1].action();assert.equal(g.inventory.count(SPELL_SCROLL),0);
 loot.choices[0].action();assert.equal(g.inventory.count(SPELL_SCROLL),1);assert.equal(g.inventory.count(BROKEN_LOCATOR),1);
 const scroll=npc();assert.match(scroll.turns.map(x=>x[1]).join(" "),/A locator for what/);
 scroll.choices[1].action();assert.equal(essenceQuestStage(g),S.READY);
 npc().choices[0].action();assert.equal(teleports,1);
 g.player.mapId=TRIAL_HUB;g.scene.trialOpenSeals=7;assert.ok(awakenEssenceRock(g));assert.equal(essenceQuestStage(g),S.REPORT);
 const t=g.scene.tileSize;Object.assign(g.player,{x:LOOM_SOURCE.x*t,y:(LOOM_SOURCE.z+.35)*t,facing:"up"});
 interactEssenceMine(g,2000);assert.equal(g.inventory.count(ESSENCE_ITEM),0);
 leaveEssenceMine(g);assert.equal(g.inventory.count(ESSENCE_ITEM),0);assert.equal(g.bank.stacks[ESSENCE_ITEM],1);
 npc().onContinue();assert.equal(g.inventory.count(air.locator),1);assert.equal(g.player.arcaneLocator,"air");
 assert.match(essenceJournal(g).objective,/Withdraw Rune Essence from your bank/);
 assert.equal(bankWithdraw(g,ESSENCE_ITEM,1),"");
 assert.equal(craftAltarRunes(g,"air",1,()=>false).ok,false);assert.equal(essenceQuestStage(g),S.LOCATOR);
 assert.equal(craftAltarRunes(g,"air",1,()=>true).ok,true);assert.equal(essenceQuestStage(g),S.RUNE);
 const done=npc();assert.ok(done.complete);done.onContinue();assert.equal(g.inventory.count(air.rune),0);assert.equal(arcaneCraftingUnlocked(g),true);
 assert.equal(g.featureState.runeEssenceEntries.entries,20);
 assert.equal(essenceJournal(g).questPoints,2);
 assert.deepEqual(g.player.completedQuests,["the_missing_rune"]);
 const restored=fixture();restored.featureState=structuredClone(g.featureState);
 assert.equal(essenceJournal(restored).status,"completed");essenceQuestAction(restored,SORCERER).action();
 assert.equal(restored.scene.id,TRIAL_HUB);assert.equal(restored.dungeonLoot.length,0);
 assert.equal(restored.featureState.runeEssenceEntries.entries,19);
});
test("discovery blocks Arcane Crafting until the quest tutorial or completion",()=>{
 const g=fixture();g.inventory.add(ESSENCE_ITEM,1);
 assert.match(craftAltarRunes(g,"air",1,()=>true).reason,/Complete The Missing Rune/);
 assert.equal(g.inventory.count(ESSENCE_ITEM),1);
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
 g.featureState.essenceQuest={stage:3};g.player.mapId=TRIAL_HUB;g.scene.trialOpenSeals=7;
 assert.equal(awakenEssenceRock(g),true);assert.equal(leaveEssenceMine(g,"fall"),true);
 assert.equal(g.inventory.count(ESSENCE_ITEM),0);
 const ordinary=essenceQuestAction(g,SORCERER);
 assert.match(ordinary.body,/kettle/);
 assert.equal(ordinary.choices[0].label,"Enter Rune Essence Dungeon");
 ordinary.choices[0].action();
 assert.equal(g.scene.id,TRIAL_HUB);
 assert.equal(essenceQuestStage(g),S.REPORT);
 assert.equal(leaveEssenceMine(g),true);
 g.inventory.add(ESSENCE_ITEM,1);
 essenceQuestAction(g,SORCERER).onContinue();
 assert.equal(g.inventory.count(air.locator),1);
 assert.equal(essenceQuestStage(g),S.LOCATOR);
 assert.equal(essenceJournal(g).target,"arcane-altar-air");
 assert.equal(craftAltarRunes(g,"air",1,()=>true).ok,true);
 const done=essenceQuestAction(g,SORCERER);assert.equal(done.complete,true);done.onContinue();
});

test("a banked locator is not duplicated, and a full pack gets a recoverable instruction",()=>{
 const g=fixture(),air=ARCANE_RUNES.air;
 g.featureState.essenceQuest={stage:4};
 for(let i=0;i<30;i++)g.inventory.add(ESSENCE_ITEM,1);
 assert.match(essenceQuestAction(g,SORCERER).body,/hands are full.*come back/i);
 assert.equal(essenceQuestAction(g,SORCERER).onContinue,undefined);
 assert.equal(essenceQuestStage(g),S.REPORT);
 g.bank={stacks:{[air.locator]:1}};
 const info=essenceQuestAction(g,SORCERER);assert.doesNotMatch(info.body,/Withdraw|bank/);info.action();
 assert.equal(essenceQuestStage(g),S.LOCATOR);
 assert.equal(g.inventory.count(air.locator),0);
 assert.match(essenceJournal(g).objective,/Withdraw/);
});

test("crafting Air on a self-made locator after the trials still counts after Vey tunes it",()=>{
 const g=fixture(),air=ARCANE_RUNES.air;
 g.featureState.essenceQuest={stage:4};
 g.inventory.add(air.locator,1);g.inventory.add(ESSENCE_ITEM,1);
 assert.equal(craftAltarRunes(g,"air",1,()=>true).ok,true);
 assert.equal(essenceQuestStage(g),S.REPORT);
 const info=essenceQuestAction(g,SORCERER);assert.match(info.body,/already made/);info.action();
 assert.equal(essenceQuestStage(g),S.RUNE);
 const done=essenceQuestAction(g,SORCERER);assert.equal(done.complete,true);done.onContinue();
});

test("missing quest requirements never turn ordinary Vey conversation into an instruction",()=>{
 for(const stage of [S.NEW,S.TABLET,S.LIBRARY,S.BOOK,S.LOG,S.FLETCH,S.FOCUS,S.SCROLL,S.REPORT,S.LOCATOR,S.RUNE]){
  const g=fixture();g.featureState.essenceQuest={version:3,stage};
  const info=essenceQuestAction(g,SORCERER);
  assert.equal(info.heading,"Sorcerer Vey");
  assert.equal(info.npc,true);
  assert.match(info.body,/kettle/,String(stage));
  assert.equal(info.onContinue,undefined);
  assert.equal(essenceQuestStage(g),stage);
  assert.equal(g.inventory.count(ARCANE_RUNES.air.locator),0,"talking doesn't hand over a replacement");
 }
});
test("investigating finds the quest piece even with a full backpack",()=>{
 const g=fixture();
 g.featureState.essenceQuest={version:3,stage:S.TABLET};
 for(let i=0;i<30;i++)assert.equal(g.inventory.add(ESSENCE_ITEM,1),true);
 assert.equal(essenceQuestAction(g,FOCUS).script,"examine");
 assert.equal(g.inventory.count(BROKEN_SPINDLE),0);
 assert.equal(essenceQuestAction(g,SORCERER).turns[0][1],veyOpening);
});

test("a temporarily blocked final return can arm on a later hub frame, then first ore starts at 1:00",()=>{
 const g=fixture();g.featureState.essenceQuest={version:3,stage:S.READY};g.player.mapId=TRIAL_HUB;g.scene.trialOpenSeals=7;
 const t=g.scene.tileSize;Object.assign(g.player,{x:LOOM_SOURCE.x*t,y:(LOOM_SOURCE.z+1.24)*t,facing:"up"});
 g.saves.bankPending=true;assert.equal(awakenEssenceRock(g),false);assert.equal(essenceQuestStage(g),S.READY);
 g.saves.bankPending=false;assert.equal(awakenEssenceRock(g),true);
 assert.equal(awakenEssenceRock(g),false,"subsequent frames do not reset the clock");
 assert.equal(essenceTimeLabel(g.essenceRun,1000000),"Ready");
 assert.equal(interactEssenceMine(g,1000000),true);assert.equal(essenceTimeLabel(g.essenceRun,1000000),"1:00");
 assert.equal(g.featureState.runeEssenceEntries,undefined,"the quest's first haul does not spend or create entries");
});
test("repeat entries persist, refill offline, and are not charged if Vey cannot send you",()=>{
 const g=fixture(),now=10000000;g.featureState.essenceQuest={version:3,stage:S.DONE};
 g.saves.blocked=true;assert.equal(visitEssenceMine(g,now),false);assert.equal(g.featureState.runeEssenceEntries,undefined);
 g.saves.blocked=false;assert.equal(visitEssenceMine(g,now),true);assert.equal(visitEssenceMine(g,now),false);
 assert.equal(g.featureState.runeEssenceEntries.entries,19);assert.equal(leaveEssenceMine(g),true);
 const load=fixture();load.featureState=structuredClone(g.featureState);
 assert.equal(visitEssenceMine(load,now+ESSENCE_ENTRY_INTERVAL_MS),true);
 assert.equal(load.featureState.runeEssenceEntries.entries,19);
 assert.equal(leaveEssenceMine(load),true);
 load.featureState.runeEssenceEntries={entries:0,observedAt:now,refillAt:now+ESSENCE_ENTRY_INTERVAL_MS};
 assert.equal(visitEssenceMine(load,now),false);assert.equal(load.scene.id,"outside");
});

test("saved, banked essence lets Vey resume the handoff after freeing one slot",()=>{
 const g=fixture(),air=ARCANE_RUNES.air;
 g.featureState.essenceQuest={version:3,stage:S.REPORT};
 g.bank.stacks[ESSENCE_ITEM]=3;
 g.world.items.testFiller={name:"Test filler",maxStack:1,stackLimit:1};
 assert.equal(g.inventory.add("testFiller",30),true);
 const saved=structuredClone({featureState:g.featureState,bank:g.bank,slots:g.inventory.slots});
 const reloaded=fixture();
 reloaded.featureState=saved.featureState;reloaded.bank=saved.bank;
 reloaded.inventory.slots=saved.slots;reloaded.world.items.testFiller=g.world.items.testFiller;
 assert.match(essenceQuestAction(reloaded,SORCERER).body,/hands are full.*come back/i);
 assert.equal(essenceQuestStage(reloaded),S.REPORT);assert.equal(reloaded.bank.stacks[ESSENCE_ITEM],3);
 assert.equal(reloaded.inventory.exchange([{id:"testFiller",quantity:1}],[]),true);
 const visit=essenceQuestAction(reloaded,SORCERER);
 assert.equal(visit.script,"essence");visit.onContinue();
 assert.equal(essenceQuestStage(reloaded),S.LOCATOR);
 assert.equal(reloaded.inventory.count(air.locator),1);
 assert.equal(reloaded.bank.stacks[ESSENCE_ITEM],3);
});

test("the quest map does not pinpoint the altar during the locator search",()=>{
 const g=fixture(),air=ARCANE_RUNES.air;
 g.featureState.essenceQuest={version:3,stage:S.LOCATOR};
 g.inventory.add(ESSENCE_ITEM,1);g.inventory.add(air.locator,1);
 g.world.portals.push({x:19,y:24,target:"arcane-altar-air"});
 assert.equal(essenceJournal(g).target,"arcane-altar-air");
 assert.ok(!questLocations(g,g.world).some(marker=>marker.id==="the_missing_rune"));
});
