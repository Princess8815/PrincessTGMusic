import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {WillowfinTutorial,TUTORIAL_ID,tutorialJournal} from "../rpg/script/willowfin-tutorial.js";
import {restoreOnboarding,BRONZE_GEAR,RANGED_GEAR} from "../rpg/script/willowfin-onboarding.js";
import {archeryRecipes} from "../rpg/script/archery.js";
import {produce} from "../rpg/script/recipes.js";
const data=id=>JSON.parse(readFileSync(new URL("../rpg/json/"+id+".json",import.meta.url)));
function fixture(stage){
 const items=data("items"),recipe=archeryRecipes(data("recipes"));items.wooden_short_bow={name:"Wooden Shortbow"};items.bronze_arrow_tip={name:"Bronze arrow tips"};
 const counts={},bank={capacity:2,stacks:{}},inventory={count:id=>counts[id]??0,capacityFor:()=>0,add:(id,n)=>(counts[id]=(counts[id]??0)+n,true)};
 const p={skills:{cooking:{level:1},smithing:{level:1},fletching:{level:1}},equipment:{get:()=>null,slots:{}}};
 const g={featureState:{[TUTORIAL_ID]:restoreOnboarding({version:2,stage})},inventory,bank,world:{items,recipes:recipe,farmPlots:{},life:{fish:{minnow:{raw:"raw_pond_minnow",cookLevel:1},trout:{raw:"raw_trout",cookLevel:15}}}},player:p,tools:{currentId:"bronze_dagger"},renderQuest(){},notify(){}};
 const tutorial=g.tutorial=Object.assign(Object.create(WillowfinTutorial.prototype),{game:g,npcs:[]});
 return {g,tutorial,counts,bank};
}
test("background checks count existing planted and watered tiles but keep both lessons",()=>{
 const {g,tutorial}=fixture("till");
 const plots=Object.fromEntries([1,2,3,4].map(x=>[x+",1",{crop:"cabbage",watered:x===4?-1:0}]));
 plots["5,1"]={crop:null,watered:0};plots["6,1"]={crop:"turnip",dead:true,watered:0};
 g.world.farmPlots=plots;g.clock={minutes:360};
 tutorial.checkFarm();assert.equal(tutorial.stage,"water");assert.equal(tutorial.state.planted.length,4);assert.equal(tutorial.state.watered.length,3);
 plots["4,1"].watered=0;tutorial.checkFarm();assert.equal(tutorial.state.watered.length,4);assert.equal(tutorial.stage,"water");
 let finish;const speeches=[];
 tutorial.show=(lines,done)=>{speeches.push(lines);finish=done;return true;};
 assert(tutorial.farmInstruction());assert.match(speeches[0][0][1](g),/select your Rusty Sack/);assert.match(speeches[0][1][1],/already planted/);finish();
 assert.equal(tutorial.stage,"water");assert(tutorial.farmInstruction());assert.match(speeches[1][0][1](g),/watering can/);assert.match(speeches[1][1][1],/watered already/);finish();
 assert.equal(tutorial.stage,"villageIntro");assert.equal(tutorial.farmInstruction(),false);
});
test("Coralie farm lessons and village handoff wait for explicit interaction",()=>{
 const {g,tutorial}=fixture("till");
 const npc={id:"tutorial-marina",name:"Coralie",x:5,y:5,type:"npc"};
 Object.assign(g.world,{tileSize:48,farmPlots:Object.fromEntries([1,2,3,4].map(x=>[x+",1",{crop:"cabbage",watered:0}]))});
 Object.assign(g,{scene:g.world,loading:{hidden:true},paused:()=>false,mobile:{menuOpen:false},combat:{hostile:()=>false}});
 Object.assign(g.player,{character:{name:"Tester"},x:264,y:288});
 let shown=[],finish;
 Object.assign(tutorial,{npcs:[npc],updateHint(){},show(lines,done){shown.push(lines);finish=done;return true;}});
 tutorial.tick(1);assert.equal(tutorial.stage,"water");assert.equal(tutorial.state.watered.length,4);assert.equal(shown.length,0);
 assert.match(tutorialJournal(g).notes[0],/complete.*Talk to Coralie/);
 assert(tutorial.talk(npc));assert.match(shown.at(-1)[1][1],/already planted/);finish();
 tutorial.tick(1);assert.equal(shown.length,1);
 assert(tutorial.talk(npc));assert.match(shown.at(-1)[1][1],/watered already/);finish();
 tutorial.tick(1);assert.equal(tutorial.stage,"villageIntro");assert.equal(shown.length,2);
 assert(tutorial.talk(npc));finish();assert.equal(tutorial.stage,"introductions");
 for(let i=0;i<5;i++){assert(tutorial.introduce({id:"villager-"+i,type:"npc"}));finish();}
 tutorial.tick(1);assert.equal(tutorial.stage,"villageDone");assert.equal(shown.length,8);
 assert.equal(tutorialJournal(g).notes[0],"Return to Coralie.");
 assert(tutorial.talk(npc));assert.match(shown.at(-1)[0].text,/Making friends already/);
 finish();assert.equal(tutorial.stage,"smithIntro");
});
test("fresh farm requires four plants before the watering lesson and four watered plots before villagers",()=>{
 const {g,tutorial}=fixture("till");
 const npc={id:"tutorial-marina",name:"Coralie",type:"npc"};
 g.inventory.count=()=>4;
 let shown,finish;
 tutorial.show=(lines,done)=>{shown=lines;finish=done;return true;};
 const line=()=>typeof shown[0][1]==="function"?shown[0][1](g):shown[0].text;
 for(let x=1;x<=4;x++)g.world.farmPlots[x+",1"]={crop:null,watered:-1};
 tutorial.event("till");assert.equal(tutorial.stage,"plant");
 assert(tutorial.talk(npc));assert.match(line(),/Plant four seeds/);assert.equal(shown.length,1);finish();
 for(let x=1;x<=3;x++){
  g.world.farmPlots[x+",1"].crop="cabbage";tutorial.event("plant");
  assert.equal(tutorial.stage,"plant");assert.equal(tutorial.farmInstruction(),false);
  assert(tutorial.talk(npc));assert.match(line(),/Plant four seeds/);assert.equal(shown.length,1);
  assert.equal(tutorial.state.farmTaughtWater,false);
 }
 g.world.farmPlots["4,1"].crop="cabbage";tutorial.event("plant");assert.equal(tutorial.stage,"water");
 assert(tutorial.talk(npc));assert.match(line(),/Water all four/);assert.equal(shown.length,1);finish();
 for(let x=1;x<=3;x++){
  g.world.farmPlots[x+",1"].watered=0;tutorial.event("water");
  assert.equal(tutorial.stage,"water");assert(tutorial.talk(npc));assert.match(line(),/Water all four/);assert.equal(shown.length,1);
 }
 g.world.farmPlots["4,1"].watered=0;tutorial.event("water");assert.equal(tutorial.stage,"villageIntro");
 assert(tutorial.talk(npc));assert.match(line(),/very own little farm/);finish();assert.equal(tutorial.stage,"introductions");
});
test("dry and empty soil do not give planting or watering credit",()=>{
 const {g,tutorial}=fixture("till");
 g.world.farmPlots={"1,1":{crop:null,watered:0},"2,1":{crop:"cabbage",watered:-1}};
 tutorial.checkFarm();assert.equal(tutorial.stage,"plant");assert.deepEqual(tutorial.state.planted,["2,1"]);assert.deepEqual(tutorial.state.watered,[]);
});
test("five introductions are distinct; skipped or repeated mechanics cannot advance the quest",()=>{
 const {tutorial}=fixture("introductions");tutorial.show=(_lines,finish)=>{finish();return true;};
 for(const id of ["one","one","two","three","four","tutorial-marina"])tutorial.introduce({id,type:"npc"});
 assert.equal(tutorial.state.met.length,4);tutorial.made("bronze_arrow",100);assert.equal(tutorial.stage,"introductions");
 tutorial.introduce({id:"five",type:"npc"});assert.equal(tutorial.stage,"villageDone");
});
test("bronze uses one copper and one tin, and only real production counts",()=>{
 const {tutorial,counts,g}=fixture("mine");
 counts.copper_ore=1;counts.tin_ore=1;tutorial.mined("tin_ore");tutorial.mined("iron_ore");assert.equal(tutorial.stage,"mine");
 tutorial.mined("copper_ore");assert.equal(tutorial.stage,"oreReturn");
 tutorial.setStage("smelt");g.gainXp=()=>{};g.inventory.exchange=(cost,out)=>{for(const {id,quantity} of cost)counts[id]-=quantity;for(const {id,quantity} of out)counts[id]=(counts[id]??0)+quantity;return true;};
 const bar=produce(g,"bronze_bar","forge");assert.equal(bar.quantity,1);assert.equal(counts.copper_ore,0);assert.equal(counts.tin_ore,0);assert.equal(tutorial.stage,"barReturn");
 tutorial.setStage("slime");tutorial.defeatedEnemy({dummy:true,monsterId:"slime"});assert.equal(tutorial.stage,"slime");tutorial.defeatedEnemy({monsterId:"slime"});assert.equal(tutorial.stage,"bronzeReward");
});
test("first tutorial fish gets exactly one guaranteed success",()=>{
 const {tutorial}=fixture("fish");tutorial.caughtFish("raw_trout","rod");tutorial.caughtFish("raw_pond_minnow","net");assert.equal(tutorial.stage,"fish");
 tutorial.caughtFish("raw_pond_minnow","rod");assert.equal(tutorial.stage,"fishDone");
 tutorial.setStage("cook");assert.equal(tutorial.guaranteedCook("raw_trout"),false);assert.equal(tutorial.guaranteedCook("raw_pond_minnow"),true);
 tutorial.cooked("raw_pond_minnow");assert.equal(tutorial.stage,"cookDone");assert.equal(tutorial.guaranteedCook("raw_pond_minnow"),false);
});
test("gear and 100 exact arrows are granted just once, including with a full bag and bank",()=>{
 const {g,tutorial,bank}=fixture("arrows");
 tutorial.supplies("arrows");const supplied=id=>(g.bank.stacks[id]??0)+(g.dungeonRewards?.[id]??0);
 assert.equal(supplied("feather"),100);assert.equal(supplied("bronze_arrow_tip"),100);
 assert.equal(supplied("arrow_shaft")+g.world.recipes.arrow_shaft.quantity,100);
 for(let i=0;i<9;i++)tutorial.made("bronze_arrow",10);assert.equal(tutorial.stage,"arrows");
 tutorial.made("bronze_arrow",10);assert.equal(tutorial.stage,"rangedEquipment");
 tutorial.supplies("arrows");assert.equal(supplied("feather"),100);
 bank.capacity=100;tutorial.supplies("bronze");tutorial.supplies("ranged");
 assert.equal(bank.stacks.cooked_shrimp,50);for(const id of [...BRONZE_GEAR,...RANGED_GEAR])assert.equal(supplied(id),1,id);
 tutorial.supplies("bronze");assert.equal(bank.stacks.cooked_shrimp,50);
});
test("the free tutorial round concludes only once and stops at an extensible checkpoint",()=>{
 const {g,tutorial}=fixture("arcade");
 assert.equal(tutorial.freeArcade(),true);
 tutorial.finishArcade();assert.equal(tutorial.stage,"arcadeDone");assert.equal(tutorial.freeArcade(),false);
 tutorial.setStage("arcadeCheckpoint");assert.equal(tutorialJournal(g).status,"checkpoint");
 const claims=restoreOnboarding(JSON.parse(JSON.stringify(tutorial.state))).claims;assert.deepEqual(claims,["arcade"]);
});

import {WILLOWFIN_ONBOARDING_DIALOGUE} from "../rpg/script/willowfin-onboarding-dialogue.js";
test("Coralie tells players to follow the blue map arrow to the blacksmith",()=>{const line=WILLOWFIN_ONBOARDING_DIALOGUE.villageDone.at(-1);assert.equal(line.speaker,"Coralie");assert.match(line.text,/blue quest arrow on your map to the blacksmith/i);});

test("no later tutorial conversation starts automatically, even beside its speaker",()=>{
 const {g,tutorial}=fixture("slimeIntro");
 const ember={id:"blacksmith-worker",name:"Ember Flint",x:5,y:5},coralie={id:"tutorial-marina",name:"Coralie",x:5,y:5},puddleton={id:"tutorial-aqualily",name:"Puddleton",x:5,y:5};
 Object.assign(g.world,{tileSize:48});
 Object.assign(g,{scene:g.world,loading:{hidden:true},paused:()=>false,mobile:{menuOpen:false},combat:{hostile:()=>false}});
 Object.assign(g.player,{character:{name:"Tester"},x:264,y:288});
 let shown=0;
 Object.assign(tutorial,{npcs:[coralie,puddleton],approachPlayer(){},updateHint(){},show(){shown++;return true;}});
 const scenes=[["slimeIntro",ember],["oldFinDone",coralie],["fishIntro",coralie],...["fishDone","logsIntro","cookIntro","cookDone","ranged","arcadeIntro"].map(stage=>[stage,puddleton])];
 for(const [stage,npc] of scenes){
  tutorial.setStage(stage);g.scene=npc===ember?{id:"blacksmith",tileSize:48}:g.world;
  const before=shown;tutorial.tick(1);assert.equal(shown,before,stage);
  assert(tutorial.talk(npc),stage);assert.equal(shown,before+1,stage);
 }
});
