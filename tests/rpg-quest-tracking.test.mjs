import test from "node:test";
import assert from "node:assert/strict";
import {trackingSelection,trackedQuestTarget,drawQuestArrow} from "../rpg/script/quest-tracking.js";
import {TUTORIAL_ID} from "../rpg/script/willowfin-tutorial.js";

const fin="fishermens_lost_rod",mayor="mayors_rat_problem";
function fixture(){
 const door=(target,x,y,label)=>({target,x,y,label});
 const hall={id:"townhall",portals:[door("rat-cellar",5,6,"Cellar stairs"),door("outside",5,9)],objects:[{id:"mayor-maribel",x:4,y:3}]};
 const cellar={id:"rat-cellar",portals:[door("townhall",2,3,"Up to Town Hall")],enemySpawns:[{id:"rat-king",x:8,y:9}]};
 const smith={id:"blacksmith",objects:[{id:"blacksmith-interaction",x:4,y:2}]};
 const home={id:"house",portals:[door("outside",5,9)]};
 const world={id:"outside",portals:[door("townhall",20,11,"Enter Town Hall"),door("blacksmith",19,10,"Enter Blacksmith")],interiors:{townhall:hall,"rat-cellar":cellar,blacksmith:smith,house:home},objects:[
  {id:"tutorial-marina",x:2,y:4},{id:"tutorial-aqualily",x:3,y:5},{id:"old-fin",x:14,y:10},{id:"slime-burrow-dirt",x:40,y:19}],
  regions:[{id:"slime-meadow",startX:30,endX:42,startY:10,endY:28}],houseReturn:{x:8,y:9}};
 return {world,scene:world,player:{completedQuests:[]},ratQuest:{stage:0},fisherQuest:{stage:0},inventory:{count:()=>0},featureState:{[TUTORIAL_ID]:{stage:"intro"}}};
}

test("new quests take over once; turning off and switching stay in effect until another quest starts",()=>{
 assert.equal(trackingSelection(null,[fin],undefined),fin);
 assert.equal(trackingSelection(null,[fin,mayor],null),null);
 assert.equal(trackingSelection([fin],[fin,mayor],null),mayor);
 assert.equal(trackingSelection([fin,mayor],[fin,mayor],fin),fin);
 assert.equal(trackingSelection([fin,mayor],[fin,mayor],null),null);
 assert.equal(trackingSelection([fin,mayor],[mayor],fin),null);
});

test("Old Fin objectives change between meadow, quest giver, burrow, and anvil",()=>{
 const g=fixture(),aim=()=>trackedQuestTarget(g,fin);
 assert.equal(aim(),null);
 g.fisherQuest.stage=1;assert.deepEqual(aim(),{scene:"outside",x:36,y:19,label:"Slime Meadow"});
 g.fisherQuest.stage=2;assert.equal(aim().label,"Old Fin");
 g.fisherQuest.stage=3;assert.equal(aim().label,"Slime Burrow");
 g.dungeonRewards={broken_fishing_rod:1};assert.equal(aim().label,"Old Fin");
 g.fisherQuest.stage=4;assert.equal(aim().label,"Enter Blacksmith");
 g.scene=g.world.interiors.blacksmith;assert.equal(aim().label,"Blacksmith's anvil");
 g.fisherQuest.stage=7;assert.equal(aim(),null);
});

test("interior tracking uses doors and stairs, then the boss and the turn-in NPC",()=>{
 const g=fixture(),aim=()=>trackedQuestTarget(g,mayor);
 g.ratQuest.stage=1;
 g.scene=g.world.interiors.house;assert.deepEqual(aim(),{scene:"house",x:5.5,y:9.5,label:"Exit toward Rat King"});
 g.scene=g.world;assert.equal(aim().label,"Enter Town Hall");
 g.scene=g.world.interiors.townhall;assert.equal(aim().label,"Cellar stairs");
 g.scene=g.world.interiors["rat-cellar"];assert.equal(aim().label,"Rat King");
 g.ratQuest.stage=2;assert.equal(aim().label,"Up to Town Hall");
 g.scene=g.world.interiors.townhall;assert.equal(aim().label,"Mayor Maribel");
});

test("unlocated tutorial tasks point back to the NPC who gave the lesson",()=>{
 const g=fixture(),aim=()=>trackedQuestTarget(g,TUTORIAL_ID);
 assert.equal(aim(),null);
 g.featureState[TUTORIAL_ID].stage="water";assert.equal(aim().label,"Coralie");
 g.featureState[TUTORIAL_ID].stage="fletch";assert.equal(aim().label,"Puddleton");
 g.featureState[TUTORIAL_ID].stage="oldFin";g.fisherQuest.stage=1;assert.equal(aim().label,"Slime Meadow");
});

test("the blue quest arrow uses the camera-relative screen bearing",()=>{
 const offsets=[],degrees=[];
 const c={save(){},restore(){},beginPath(){},closePath(){},fill(){},stroke(){},moveTo(){},lineTo(){},translate(...v){offsets.push(v);},rotate(a){degrees.push(a);}};
 drawQuestArrow(c,{dx:0,dy:5},72,72);
 assert.equal(c.fillStyle,"#55baff");
 assert.ok(Math.abs(offsets[1][0])<1e-8);
 assert.equal(offsets[1][1],63);
 assert.equal(degrees[0],Math.PI/2);
});


test("Coralie tracks the player-facing fishing dock, not Old Fin",()=>{
 const g=fixture(),target=()=>trackedQuestTarget(g,TUTORIAL_ID);
 g.featureState[TUTORIAL_ID].stage="oldFinDone";assert.equal(target().label,"Coralie");
 g.featureState[TUTORIAL_ID].stage="fish";assert.deepEqual(target(),{scene:"outside",x:12,y:66.5,label:"Willowfin fishing dock"});
});

test("the fishing lesson points to Coralie's riverbank when available",()=>{
 const g=fixture();
 g.featureState[TUTORIAL_ID].stage="fish";
 g.tutorial={coralieRiverHome:{x:42,y:36,waterfront:true}};
 assert.deepEqual(trackedQuestTarget(g,TUTORIAL_ID),{scene:"outside",x:42.5,y:36.5,label:"Willowfin riverbank"});
});
