import test from "node:test";
import assert from "node:assert/strict";
import {lessonAfter,restoreTutorial,tutorialJournal,TUTORIAL_ID} from "../rpg/script/willowfin-tutorial.js";

test("legacy saves start the tutorial without rewriting character or quest progress",()=>{
 const features={construction:{xp:25},[TUTORIAL_ID]:{stage:"completed",arrived:true}};
 assert.deepEqual(restoreTutorial(features[TUTORIAL_ID]),{stage:"intro",arrived:false,woodCut:false,woodBefore:0});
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
 assert.deepEqual(restoreTutorial({stage:"wood",woodCut:true,woodBefore:3}),{stage:"wood",arrived:true,woodCut:true,woodBefore:3});
 assert.equal(tutorialJournal({featureState:{[TUTORIAL_ID]:{stage:"aqualily"}}}).startNpc,"tutorial-aqualily");
});
