import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {lessonAfter,marinaToolHint,movementHelpRows,openingCaptionAt,restoreTutorial,tutorialJournal,TUTORIAL_ID,openingStep,moveToTutorialHouse,WillowfinTutorial} from "../rpg/script/willowfin-tutorial.js";

test("Willowfin opening captions use the aligned cast and door knock before Corvin",()=>{
 assert.match(openingCaptionAt(0),/Rain/);
 assert.match(openingCaptionAt(1.5),/^Lily:/);
 assert.match(openingCaptionAt(11.25),/knocks/);
 assert.equal(openingCaptionAt(12.12),"");
 assert.equal(openingCaptionAt(12.48),"Corvin: Who could that be?");
 assert.match(openingCaptionAt(158.8),/^You:.*grow some/);
 assert.match(openingCaptionAt(187.0),/^Marlow: There it is/);
 assert.equal(openingCaptionAt(193),"");
});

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

test("regular admin character can replay with no change to saved quests or appearance",t=>{
 const oldDoc=globalThis.document;
 globalThis.document={querySelector:()=>null};
 t.after(()=>{if(oldDoc===undefined)delete globalThis.document;else globalThis.document=oldDoc;});
 const home=JSON.parse(readFileSync(new URL("../rpg/json/maps/house.json",import.meta.url),"utf8"));home.buildings=[];home.terrainKinds=undefined;
 const state=restoreTutorial({stage:"wood",houseSpawned:true,woodCut:true,woodBefore:9});
 const character={name:"Tester",pronouns:"she/her"};
 const game={active:true,loading:{hidden:true},world:{interiors:{house:home}},player:{mapId:"outside",x:1,y:2,character},
  featureState:{[TUTORIAL_ID]:state,otherQuest:{completed:true}},combat:{stop(){}},renderer:{},expedition:{update(){}},
  saves:{testMode:false,uid:"admin",auth:{currentUser:{uid:"admin"}}},adminTest:{allowed:false}};
 const tutorial={game,openStartup:()=>true,hint:{}};
 assert.equal(WillowfinTutorial.prototype.replayOpening.call(tutorial),false);
 game.adminTest.allowed=true;game.saves.auth.currentUser.uid="different-user";
 assert.equal(WillowfinTutorial.prototype.replayOpening.call(tutorial),false);
 game.saves.auth.currentUser.uid="admin";
 assert.equal(WillowfinTutorial.prototype.replayOpening.call(tutorial),true);
 assert.equal(game.player.mapId,"house");
 assert.equal(openingStep(tutorial.replayState,true),"intro");
 tutorial.replayState.openingSeen=true;
 assert.equal(openingStep(tutorial.replayState,true),"character");
 assert.equal(WillowfinTutorial.prototype.finishReplayReview.call(tutorial),true);
 assert.equal(openingStep(tutorial.replayState,true),"controls");
 assert.equal(game.featureState[TUTORIAL_ID],state);
 assert.equal(state.stage,"wood");assert.equal(state.woodBefore,9);
 assert.equal(game.player.character,character);assert.deepEqual(game.featureState.otherQuest,{completed:true});
});

test("startup delegates to the opening, and the verified test replay keeps creator fields",()=>{
 const game=readFileSync(new URL("../rpg/script/game.js",import.meta.url),"utf8");
 const character=readFileSync(new URL("../rpg/script/character.js",import.meta.url),"utf8");
 const admin=readFileSync(new URL("../rpg/script/admin-test.js",import.meta.url),"utf8");
 assert.match(game,/this.loading.hidden=true;this.canvas.focus\(\);this.tutorial.openStartup\(\)/);
 assert.match(character,/this.fill\(c\);if\(this.required&&!c.name\)/);
 assert.match(admin,/const safe=\(\)=>this.canUse\(s\)&&g.saves===s[\s\S]*await verifyStaff\(\)[\s\S]*g.tutorial.restartOpening\(\)/);
 assert.match(character,/if\(this.reviewOnly\)\{if\(g.tutorial\?\.finishReplayReview\(\)\)/);
});

test("the static movement guide shows Xbox RT for objects and doors, with device-specific labels",()=>{
 const rt=movementHelpRows("xbox").at(-1);
 assert.deepEqual(rt,{name:"Interact",input:"RT",note:"Use objects and open doors."});
 assert.equal(movementHelpRows("playstation").at(-1).input,"R2");
 assert.equal(movementHelpRows("touch").at(-1).input,"Interact button");
 assert.equal(movementHelpRows("keyboard",{up:"z",left:"q",down:"s",right:"d",jump:" ",interact:"f"}).at(-1).input,"F");
});

test("only the story opening is a narrated film",()=>{
 const js=readFileSync(new URL("../rpg/script/willowfin-tutorial.js",import.meta.url),"utf8");
 const audio=readFileSync(new URL("../rpg/script/audio.js",import.meta.url),"utf8");
 const media=readFileSync(new URL("../rpg/assets/tutorial/willowfin-arrival.mp4",import.meta.url));
 assert.ok(media.includes(Buffer.from("soun")),"the story intro must keep its approved audio");
 assert.match(js,/if\(step==="intro"\)\{this.video\(\);return true;\}/);
 assert.match(js,/if\(step==="controls"\)\{this.controlsScreen\(\);return true;\}/);
 const guide=js.slice(js.indexOf(" controlsScreen(){"),js.indexOf(" show(lines,"));
 assert.match(guide,/How to move/);
 assert.doesNotMatch(guide,/createElement\(["'](?:video|audio)|\.play\(|setNarrationActive/);
 assert.doesNotMatch(js,/willowfin-movement|elevenlabs|xi-api-key/i);
 assert.match(js,/Play with narration/);
 assert.match(js,/Mute narration/);
 assert.match(audio,/this.musicVolume\*\(narration \? \.17 : 1\)/);
});

test("Marina's tool hint uses the active device or the remapped keyboard binding",()=>{
 assert.match(marinaToolHint({mobile:{inputKind:"xbox",touch:true}}),/^Press Y to switch tools/);
 assert.match(marinaToolHint({mobile:{inputKind:"playstation"}}),/^Press Triangle to switch tools/);
 assert.match(marinaToolHint({mobile:{touch:true}}),/^Tap the tool slot/);
 assert.match(marinaToolHint({controls:{keys:{tool:"n"}}}),/^Press N to switch tools/);
 assert.match(marinaToolHint(),/^Press T to switch tools.*hoe/);
});

test("Marina reveals the tool hint only after her dialogue successfully hands over seeds",()=>{
 const g={inventory:{capacityFor:()=>4,add:()=>true},player:{equipment:{get:()=>null}},mobile:{inputKind:"xbox"}};
 let complete;const view={game:g,stage:"marina",hint:{hidden:true,textContent:""},
  show(_lines,finish){complete=finish;},setStage(stage){this.stage=stage;},updateHint:WillowfinTutorial.prototype.updateHint};
 WillowfinTutorial.prototype.greet.call(view);assert.equal(view.hint.hidden,true);
 complete();assert.equal(view.stage,"till");assert.equal(view.hint.hidden,false);assert.match(view.hint.textContent,/Press Y/);
 const blocked={...view,stage:"marina",hint:{hidden:true,textContent:""},game:{...g,inventory:{capacityFor:()=>0}}};
 WillowfinTutorial.prototype.greet.call(blocked);complete();assert.equal(blocked.stage,"marina");assert.equal(blocked.hint.hidden,true);
});

test("admin restart saves only the tutorial reset, preserves other progress and uses the existing avatar",async()=>{
 const home=JSON.parse(readFileSync(new URL("../rpg/json/maps/house.json",import.meta.url),"utf8"));home.buildings=[];home.terrainKinds=undefined;
 const previous=restoreTutorial({stage:"wood",houseSpawned:true,woodCut:true,woodBefore:3});
 const character={name:"Tester"},otherQuest={stage:7},plots={"3,4":{crop:"beans"}};
 const world={interiors:{house:home},farmPlots:plots},features={[TUTORIAL_ID]:previous,fisherQuest:otherQuest};
 const g={active:true,loading:{hidden:true},world,player:{mapId:"outside",x:1,y:2,character},
  featureState:features,combat:{stop(){}},renderer:{},expedition:{update(){}},renderQuest(){},
  adminTest:{allowed:true},saves:{uid:"admin",auth:{currentUser:{uid:"admin"}},save:()=>false}};
 const npc={name:"Aqualily",x:4,home:{x:3},walkingIn:true};
 const t={game:g,hint:{},npcs:[npc],syncPeople:WillowfinTutorial.prototype.syncPeople,greeted:true};
 assert.equal(await WillowfinTutorial.prototype.restartOpening.call(t),false);
 assert.equal(g.player.mapId,"outside");assert.equal(features[TUTORIAL_ID],previous);assert.equal(npc.walkingIn,true);
 let saves=0;g.saves.save=()=>{
  saves++;assert.equal(g.player.mapId,"house");assert.equal(features[TUTORIAL_ID].stage,"intro");
  return true;
 };
 assert.equal(await WillowfinTutorial.prototype.restartOpening.call(t),true);
 const restarted=features[TUTORIAL_ID];
 assert.deepEqual(restarted,{...restoreTutorial(null),houseSpawned:true});
 assert.equal(saves,1);assert.equal(t.greeted,false);assert.equal(npc.walkingIn,false);
 assert.equal(features.fisherQuest,otherQuest);assert.equal(world.farmPlots,plots);assert.equal(g.player.character,character);
 restarted.openingSeen=true;assert.equal(openingStep(restarted,true),"controls");
 g.saves.auth.currentUser.uid="other";
 assert.equal(await WillowfinTutorial.prototype.restartOpening.call(t),false);
 assert.equal(saves,1);
});
