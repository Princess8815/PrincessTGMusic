import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {lessonAfter,restoreTutorial,tutorialJournal,TUTORIAL_ID,openingStep,moveToTutorialHouse,WillowfinTutorial} from "../rpg/script/willowfin-tutorial.js";

test("legacy saves start the tutorial without rewriting character or quest progress",()=>{
 const features={construction:{xp:25},[TUTORIAL_ID]:{stage:"completed",arrived:true}};
 assert.deepEqual(restoreTutorial(features[TUTORIAL_ID]),{stage:"intro",houseSpawned:false,openingSeen:false,reviewCreator:false,woodCut:false,woodBefore:0});
 assert.equal(tutorialJournal({featureState:features}).status,"unstarted");
 assert.deepEqual(features.construction,{xp:25});
 assert.equal(features[TUTORIAL_ID].stage,"completed");
});
test("farm lessons advance only in order; a filmed jump does not count as gameplay",()=>{
 for(const [stage,event,next] of [["till","till","plant"],["plant","plant","water"],["water","water","aqualily"],["wood","wood","fletch"],["fletch","fletching","fire"],["fire","firemaking","jump"],["jump","jump","melee"]])
  assert.equal(lessonAfter(stage,event),next);
 assert.equal(lessonAfter("intro","jump"),"intro");
 assert.equal(lessonAfter("till","plant"),"till");
 assert.equal(lessonAfter("fletch","melee"),"fletch");
});
test("Old Fin is a real prerequisite, and catching a fish does not finish the tutorial",()=>{
 assert.equal(lessonAfter("melee","melee",{fin:3}),"oldFin");
 assert.equal(lessonAfter("oldFin","fishing",{fin:3}),"oldFin");
 assert.equal(lessonAfter("oldFin","oldFin",{fin:6}),"oldFin");
 assert.equal(lessonAfter("oldFin","oldFin",{fin:7}),"fish");
 assert.equal(lessonAfter("melee","melee",{fin:7}),"fish");
 const stage=lessonAfter("fish","fishing",{fin:7});
 assert.equal(stage,"chapterBreak");
 assert.equal(tutorialJournal({featureState:{[TUTORIAL_ID]:{stage}}}).status,"started");
});
test("saved quest checkpoints resume without repeating the return to the farm",()=>{
 assert.deepEqual(restoreTutorial({stage:"wood",woodCut:true,woodBefore:3}),{stage:"wood",houseSpawned:false,openingSeen:true,reviewCreator:false,woodCut:true,woodBefore:3});
 assert.equal(tutorialJournal({featureState:{[TUTORIAL_ID]:{stage:"aqualily"}}}).startNpc,"tutorial-aqualily");
});

test("intro and skip lead to the creator before the movement tutorial",()=>{
 const state=restoreTutorial(null);
 assert.equal(openingStep(state,false),"intro");
 state.openingSeen=true;
 assert.equal(openingStep(state,false),"character");
 assert.equal(openingStep(state,true),"controls");
 const replay=restoreTutorial({stage:"intro",reviewCreator:true});
 assert.equal(openingStep(replay,true),"intro");
 replay.openingSeen=true;
 assert.equal(openingStep(replay,true),"character");
 WillowfinTutorial.prototype.creatorSaved.call({game:{featureState:{[TUTORIAL_ID]:replay}}});
 assert.equal(openingStep(replay,true),"controls");
 assert.equal(openingStep(restoreTutorial({stage:"wood"}),true),null);
});

test("characters spawn inside once, using clear floor without restarting progressed tutorial saves",()=>{
 const house=JSON.parse(readFileSync(new URL("../rpg/json/maps/house.json",import.meta.url),"utf8"));
 const world={tileSize:house.tileSize,interiors:{house}},s=restoreTutorial({stage:"wood",arrived:true});
 const p={mapId:"outside",radius:11,x:99,y:103,elevation:300,character:{name:"Marina"},completedQuests:["kept"]};
 const blocked=({x,y})=>[(x+.5)*48,(y+.5)*48];
 const [sx,sy]=blocked(house.spawn);
 assert.equal(moveToTutorialHouse(world,p,s,()=>false),false);
 assert.equal(s.houseSpawned,false);
 assert.equal(p.mapId,"outside");
 assert.equal(moveToTutorialHouse(world,p,s,(_,x,y)=>x!==sx||y!==sy),true);
 assert.equal(p.mapId,"house");assert.notDeepEqual([p.x,p.y],[sx,sy]);assert.equal(p.elevation,0);
 assert.equal(s.stage,"wood");assert.equal(p.character.name,"Marina");assert.deepEqual(p.completedQuests,["kept"]);
 p.mapId="outside";assert.equal(moveToTutorialHouse(world,p,s),false);assert.equal(p.mapId,"outside");
 assert.equal(restoreTutorial(s).houseSpawned,true);
});

test("replay cannot reset a live character or an unauthorized test character",()=>{
 const game={saves:{testMode:false},adminTest:{allowed:true}};
 assert.equal(WillowfinTutorial.prototype.restartTestOpening.call({game}),false);
 game.saves.testMode=true;game.adminTest.allowed=false;
 assert.equal(WillowfinTutorial.prototype.restartTestOpening.call({game}),false);
});

test("startup delegates to the opening, and the verified test replay keeps creator fields",()=>{
 const game=readFileSync(new URL("../rpg/script/game.js",import.meta.url),"utf8");
 const character=readFileSync(new URL("../rpg/script/character.js",import.meta.url),"utf8");
 const admin=readFileSync(new URL("../rpg/script/admin-test.js",import.meta.url),"utf8");
 assert.match(game,/this.loading.hidden=true;this.canvas.focus\(\);this.tutorial.openStartup\(\)/);
 assert.match(character,/this.fill\(c\);if\(this.required&&!c.name\)/);
 assert.match(admin,/s.testMode===true[\s\S]*await verifyStaff\(\)[\s\S]*g.tutorial.restartTestOpening\(\)/);
});
