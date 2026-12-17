import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {WillowfinTutorial,TUTORIAL_ID,tutorialJournal,daggerEquipHint} from "../rpg/script/willowfin-tutorial.js";
import {restoreOnboarding,BRONZE_GEAR,RANGED_GEAR} from "../rpg/script/willowfin-onboarding.js";
import {puddletonVillageSpot,insideWillowfinVillage} from "../rpg/script/coralie-village-route.js";
import {archeryRecipes} from "../rpg/script/archery.js";
import {interactFarm} from "../rpg/script/farming.js";
import {produce} from "../rpg/script/recipes.js";
const data=id=>JSON.parse(readFileSync(new URL("../rpg/json/"+id+".json",import.meta.url)));
function fixture(stage){
 const items=data("items"),recipe=archeryRecipes(data("recipes"));items.wooden_short_bow={name:"Wooden Shortbow"};items.bronze_arrow_tip={name:"Bronze arrow tips"};
 const counts={},bank={capacity:2,stacks:{}},inventory={count:id=>counts[id]??0,capacityFor:()=>0,add:(id,n)=>(counts[id]=(counts[id]??0)+n,true)};
 const p={skills:{cooking:{level:1},smithing:{level:1},fletching:{level:1}},equipment:{get:()=>null,slots:{}}};
 const g={featureState:{[TUTORIAL_ID]:restoreOnboarding({version:2,stage,farmActionCredit:true})},inventory,bank,world:{items,recipes:recipe,farmPlots:{},life:{fish:{minnow:{raw:"raw_pond_minnow",cookLevel:1},trout:{raw:"raw_trout",cookLevel:15}}}},player:p,tools:{currentId:"bronze_dagger"},renderQuest(){},notify(){}};
 const tutorial=g.tutorial=Object.assign(Object.create(WillowfinTutorial.prototype),{game:g,npcs:[]});
 return {g,tutorial,counts,bank};
}
test("actual farming tools count only the same plots worked after Coralie finishes her first talk",()=>{
 const {g,tutorial}=fixture("marina"),p=g.player;
 const plots=g.world.farmPlots;
 Object.assign(g.world,{id:"outside",tileSize:10,areaAt:()=>({x:49,y:51}),visualTile:()=>"G",objects:[],regions:[]});
 Object.assign(g,{scene:g.world,clock:{minutes:360},waterSupply:{can:9},audio:{playEffect(){}}});g.tools.currentId="can";
 g.inventory.count=()=>30;g.inventory.exchange=()=>true;
 Object.assign(p,{x:15,y:55,facing:"down",seedChoice:"cabbage_seed"});p.skills.farming={level:1};
 const use=(kind,x)=>{p.x=10*x+5;p.tool={toolType:kind,radius:1,capacity:9};assert(interactFarm(g),kind+" on "+x);};
 for(let x=1;x<=4;x++){use("hoe",x);use("seed_bag",x);use("watering_can",x);}
 tutorial.checkFarm();assert.deepEqual(tutorial.state.tilled,[]);
 tutorial.state.coralieBriefed=true;
 for(let x=1;x<=4;x++){plots[x+",6"].wetUntilMs=0;use("watering_can",x);}
 assert.deepEqual(tutorial.state.planted,[]);assert.deepEqual(tutorial.state.watered,[]);
 use("hoe",6);use("seed_bag",6);assert.deepEqual(tutorial.state.planted,["6,6"]);
 plots["6,6"].wetUntilMs=Date.now()+6000;tutorial.checkFarm();assert.equal(tutorial.state.watered.length,0,"weather and soil moisture never count");
 plots["6,6"].wetUntilMs=0;g.waterSupply.can=9;use("watering_can",6);assert.deepEqual(tutorial.state.watered,["6,6"]);assert.equal(g.waterSupply.can,8);
 assert.equal(interactFarm(g),false);assert.equal(g.waterSupply.can,8);
 const saved=restoreOnboarding(JSON.parse(JSON.stringify(tutorial.state)));
 assert.deepEqual(saved.tilled,["6,6"]);assert.deepEqual(saved.planted,["6,6"]);assert.deepEqual(saved.watered,["6,6"]);
 assert.equal(tutorial.stage,"marina","manual conversation still starts the lesson");
});
test("tutorial seed placement skips nearby old bare soil, and re-hoeing bare soil makes it eligible",()=>{
 const {g,tutorial}=fixture("plant");const p=g.player;
 const blank=()=>({crop:null,watered:0,growth:0,dead:false});
 const plots={"5,6":blank(),"5,7":blank(),"5,8":{...blank(),crop:"cabbage"}};
 Object.assign(g.world,{id:"outside",tileSize:10,areaAt:()=>({x:49,y:51}),visualTile:()=>"G",objects:[],regions:[],farmPlots:plots});
 Object.assign(g,{scene:g.world,clock:{minutes:360},audio:{playEffect(){}}});
 let seeds=4;g.inventory.count=()=>seeds;g.inventory.exchange=([{quantity}])=>{seeds-=quantity;return true;};
 Object.assign(p,{x:55,y:55,facing:"down",seedChoice:"cabbage_seed"});p.skills.farming={level:1};
 const tool=(toolType,radius)=>p.tool={toolType,radius};
 tool("seed_bag",1);assert(interactFarm(g));assert.equal(seeds,4);assert.equal(plots["5,6"].crop,null);
 p.y=65;tool("hoe",2);assert(interactFarm(g));assert.deepEqual(tutorial.state.tilled,["5,7"]);
 assert.equal(plots["5,7"].watered,0);assert.equal(plots["5,8"].crop,"cabbage");
 p.y=55;tool("seed_bag",2);assert(interactFarm(g));assert.equal(seeds,3);
 assert.equal(plots["5,6"].crop,null);assert.equal(plots["5,7"].crop,"cabbage");
 assert.deepEqual(tutorial.state.planted,["5,7"]);
});
test("legacy unfinished farm progress inferred from the field is cleared without touching later quests or rewards",()=>{
 const old={version:2,stage:"water",planted:["1,1"],watered:["1,1"],farmTaughtPlant:true,claims:["seeds","bronze"],houseSpawned:true};
 const updated=restoreOnboarding(old);assert.equal(updated.stage,"till");assert(updated.coralieBriefed);assert(!updated.farmTaughtPlant);
 assert.deepEqual(updated.planted,[]);assert.deepEqual(updated.watered,[]);assert.deepEqual(updated.claims,old.claims);
 assert.equal(restoreOnboarding({...old,stage:"smithIntro"}).stage,"smithIntro");
});
test("Coralie farm lessons and village handoff wait for explicit interaction",()=>{
 const {g,tutorial}=fixture("till");
 const npc={id:"tutorial-marina",name:"Coralie",x:5,y:5,type:"npc"};
 Object.assign(g.world,{tileSize:48,farmPlots:Object.fromEntries([1,2,3,4].map(x=>[x+",1",{crop:"cabbage",watered:0}]))});
 Object.assign(g,{scene:g.world,loading:{hidden:true},paused:()=>false,mobile:{menuOpen:false},combat:{hostile:()=>false}});
 Object.assign(g.player,{character:{name:"Tester"},x:264,y:288});
 let shown=[],finish;
 Object.assign(tutorial,{npcs:[npc],updateHint(){},show(lines,done){shown.push(lines);finish=done;return true;}});
  const keys=Object.keys(g.world.farmPlots);
 for(const k of keys)g.world.farmPlots[k].crop=null;
 tutorial.tilledPlots(keys);
 for(const k of keys)g.world.farmPlots[k].crop="cabbage";
 tutorial.planted(keys);tutorial.wateredPlots(keys);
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
 const line=()=>typeof shown[0][1]==="function"?shown[0][1](g):(shown[0].text??shown[0][1]);
 for(let x=1;x<=4;x++)g.world.farmPlots[x+",1"]={crop:null,watered:-1};
 tutorial.tilledPlots(Object.keys(g.world.farmPlots));assert.equal(tutorial.stage,"plant");
 assert(tutorial.talk(npc));assert.match(line(),/Plant four seeds/);assert.equal(shown.length,1);finish();
 for(let x=1;x<=3;x++){
  g.world.farmPlots[x+",1"].crop="cabbage";tutorial.planted([x+",1"]);
  assert.equal(tutorial.stage,"plant");assert.equal(tutorial.farmInstruction(),false);
  assert(tutorial.talk(npc));assert.match(line(),new RegExp(x+"/4 tutorial seeds"));assert.equal(shown.length,1);
  assert.equal(tutorial.state.farmTaughtWater,false);
 }
 g.world.farmPlots["4,1"].crop="cabbage";tutorial.planted(["4,1"]);assert.equal(tutorial.stage,"water");
 assert(tutorial.talk(npc));assert.match(line(),/Water all four/);assert.equal(shown.length,1);finish();
 for(let x=1;x<=3;x++){
  g.world.farmPlots[x+",1"].watered=0;tutorial.wateredPlots([x+",1"]);
  assert.equal(tutorial.stage,"water");assert(tutorial.talk(npc));assert.match(line(),/Water all four/);assert.equal(shown.length,1);
 }
 g.world.farmPlots["4,1"].watered=0;tutorial.wateredPlots(["4,1"]);assert.equal(tutorial.stage,"villageIntro");
 assert(tutorial.talk(npc));assert.match(line(),/very own little farm/);finish();assert.equal(tutorial.stage,"introductions");
});
test("dry and empty soil do not give planting or watering credit",()=>{
 const {g,tutorial}=fixture("till");
 g.world.farmPlots={"1,1":{crop:null,watered:0},"2,1":{crop:"cabbage",watered:-1}};
 tutorial.checkFarm();assert.equal(tutorial.stage,"till");assert.deepEqual(tutorial.state.planted,[]);assert.deepEqual(tutorial.state.watered,[]);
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
 g.bank.stacks.arrow_shaft=g.world.recipes.arrow_shaft.quantity;
 tutorial.supplies("arrows");const supplied=id=>(g.bank.stacks[id]??0)+(g.dungeonRewards?.[id]??0);
 assert.equal(supplied("feather"),100);assert.equal(supplied("bronze_arrow_tip"),100);
 assert.equal(supplied("arrow_shaft"),100);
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

test("other tutorial conversations stay manual, even beside their speaker",()=>{
 const {g,tutorial}=fixture("slimeIntro");
 const ember={id:"blacksmith-worker",name:"Ember Flint",x:5,y:5},coralie={id:"tutorial-marina",name:"Coralie",x:5,y:5},puddleton={id:"tutorial-aqualily",name:"Puddleton",x:5,y:5};
 Object.assign(g.world,{tileSize:48});
 Object.assign(g,{scene:g.world,loading:{hidden:true},paused:()=>false,mobile:{menuOpen:false},combat:{hostile:()=>false}});
 Object.assign(g.player,{character:{name:"Tester"},x:264,y:288});
 let shown=0;
 Object.assign(tutorial,{npcs:[coralie,puddleton],updateHint(){},show(){shown++;return true;}});
 const scenes=[["slimeIntro",ember],["fishIntro",coralie],["fishDone",coralie],...["logsIntro","cookIntro","cookDone","ranged","arcadeIntro"].map(stage=>[stage,puddleton])];
 for(const [stage,npc] of scenes){
  tutorial.setStage(stage);g.scene=npc===ember?{id:"blacksmith",tileSize:48}:g.world;
  const before=shown;tutorial.tick(1);assert.equal(shown,before,stage);
  assert(tutorial.talk(npc),stage);assert.equal(shown,before+1,stage);
 }
});

test("a saved catch goes back to Coralie, then Puddleton interrupts in the original scene",()=>{
 const {g,tutorial}=fixture("fishDone");
 const coralie={id:"tutorial-marina",name:"Coralie"},puddleton={id:"tutorial-aqualily",name:"Puddleton"};
 tutorial.npcs=[coralie,puddleton];tutorial.syncPeople();
 assert.equal(puddleton.collected,true);
 assert.equal(tutorialJournal(g).startNpc,coralie.id);
 assert.deepEqual(tutorialJournal(g).notes,["Talk to Coralie about your catch."]);
 let lines,done,joined=0;
 tutorial.joinFishingConversation=()=>{joined++;puddleton.collected=false;};
 tutorial.show=(next,finish)=>{lines=next;done=finish;return true;};
 assert(tutorial.talk(coralie));
 assert.deepEqual(lines.map(({speaker,text})=>({speaker,text})),[...WILLOWFIN_ONBOARDING_DIALOGUE.fishDone,...WILLOWFIN_ONBOARDING_DIALOGUE.logs].map(({speaker,text})=>({speaker,text})));
 assert.equal(lines[0].speaker,"Coralie");
 const christmas=lines.findIndex(line=>line.text==="Our Christmas party.");
 assert.deepEqual(lines.slice(christmas-2,christmas+4).map(({speaker,text})=>[speaker,text]),[
  ["Puddleton","Coralie might know how to catch fish, but if you want something edible, you're better off listening to me."],
  ["Coralie","What's that supposed to mean?"],
  ["Puddleton","Our Christmas party."],
  ["Coralie","That happened one time!"],
  ["Puddleton","You burned a hundred fish in a row."],
  ["Player","A hundred?"]
 ]);
 assert.equal(joined,0);assert.equal(tutorial.stage,"fishDone");
 const entrance=lines.find(line=>line.onEnter);
 assert.equal(entrance.speaker,"Puddleton");
 assert.equal(entrance.text,"Absolutely not.");
 entrance.onEnter();assert.equal(joined,1);assert.equal(puddleton.collected,false);
 assert(lines.some(line=>line.speaker==="Puddleton"&&line.text==="Find a tree and chop yourself a log."));
 done();assert.equal(tutorial.stage,"logs");
 assert.equal(tutorialJournal(g).startNpc,puddleton.id);
 assert.equal(tutorialJournal(g).notes[0],"Chop and collect a standard log.");
});
test("Puddleton assigns the next log before closing her cooking debrief, and legacy pauses still resume",()=>{
 for(const [stage,sections,next] of [
  ["cookDone",["cookDone","ranged"],"rangeLog"],
  ["ranged",["ranged"],"rangeLog"],
  ["logsIntro",["logs"],"logs"]
 ]){
  const {tutorial}=fixture(stage);
  let lines,done;
  tutorial.show=(copy,finish)=>{lines=copy;done=finish;return true;};
  assert(tutorial.talk({id:"tutorial-aqualily",name:"Puddleton"}));
  assert.deepEqual(lines,sections.flatMap(section=>WILLOWFIN_ONBOARDING_DIALOGUE[section]));
  assert.equal(tutorial.stage,stage);
  done();assert.equal(tutorial.stage,next);
 }
});
test("early smelting, smithing and combat survive reload and require manual blacksmith handoffs",()=>{
 const {g,tutorial,counts}=fixture("smithIntro");
 const ember={id:"blacksmith-worker",type:"npc",name:"Ember Flint"};
 let lines,done;
 tutorial.show=(next,finish)=>{lines=next;done=finish;return true;};
 const talk=()=>{assert(tutorial.talk(ember));assert.equal(typeof done,"function");const advance=done;done=null;advance();};
 talk();assert.equal(tutorial.stage,"mine");
 counts.copper_ore=1;tutorial.mined("copper_ore");
 counts.tin_ore=1;tutorial.mined("tin_ore");
 assert.equal(tutorial.stage,"oreReturn");done=null;
 g.gainXp=()=>{};g.inventory.exchange=(cost,out)=>{for(const {id,quantity} of cost)counts[id]-=quantity;for(const {id,quantity} of out)counts[id]=(counts[id]??0)+quantity;return true;};
 assert(produce(g,"bronze_bar","forge").ok);
 assert(produce(g,"bronze_dagger","blacksmith").ok);assert.equal(counts.bronze_bar,0);
 tutorial.defeatedEnemy({monsterId:"slime",dummy:true});
 assert.equal(tutorial.state.early.slime,false);
 tutorial.defeatedEnemy({monsterId:"slime"},true);
 assert.equal(tutorial.state.early.slime,false);
 tutorial.defeatedEnemy({monsterId:"slime"});
 g.featureState[TUTORIAL_ID]=restoreOnboarding(JSON.parse(JSON.stringify(tutorial.state)));
 assert.equal(tutorial.stage,"oreReturn");assert.equal(done,null,"an action must not pop open conversation");
 talk();assert.match(lines[0][1],/already seen a fight/);assert.equal(tutorial.stage,"slimeIntro");
 talk();assert.match(lines[0][1],/already took down a slime/);assert.equal(tutorial.stage,"bronzeReward");
});
test("early quest actions count at their corresponding stages and stay separate from unrelated items",()=>{
 const {g,tutorial,counts}=fixture("villageIntro");
 const freshNpc=id=>({id,type:"npc"});
 for(const id of ["a","a","b","c","d","e","f"])tutorial.meetEarly(freshNpc(id));
 assert.deepEqual(tutorial.state.met,["a","b","c","d","e"]);
 tutorial.setStage("introductions");tutorial.checkEarly();assert.equal(tutorial.stage,"villageDone");
 tutorial.pickedUp("wood","shop");assert.equal(tutorial.state.early.logs,0);
 tutorial.pickedUp("wood","tree-drop-first");
 tutorial.event("firemaking");
 tutorial.caughtFish("raw_pond_minnow","net");assert.equal(tutorial.state.fish,null);
 counts.raw_pond_minnow=1;tutorial.caughtFish("raw_pond_minnow","rod");
 tutorial.cooked("raw_trout");assert.equal(tutorial.state.early.cooked,false);
 tutorial.cooked("raw_pond_minnow");
 tutorial.made("arrow_shaft",15);
 tutorial.made("bronze_arrow",30);
 tutorial.finishArcade(false);
 g.fisherQuest={stage:7};
 const run=(action,expected)=>{tutorial.setStage(action);tutorial.checkEarly();assert.equal(tutorial.stage,expected,action);};
 for(const pair of [["oldFin","oldFinDone"],["fish","fishDone"],["logs","tinderbox"],["fire","cookIntro"],["cook","cookDone"],["rangeLog","rangeLog"],["shafts","arrowsIntro"],["arrows","arrows"],["arcade","arcadeDone"]])run(...pair);
 assert.equal(tutorial.freeArcade(),true,"early paid round must not take away free practice");
 tutorial.setStage("arcadeCheckpoint");tutorial.finishArcade(true);
 assert.equal(tutorial.freeArcade(),false);assert.equal(tutorial.stage,"arcadeCheckpoint");
 tutorial.setStage("rangeLog");tutorial.pickedUp("wood","tree-drop-second");assert.equal(tutorial.stage,"shaftsIntro");
 tutorial.setStage("arrows");tutorial.made("bronze_arrow",70);assert.equal(tutorial.stage,"rangedEquipment");
});
test("old saves precheck existing bar or dagger without treating purchased ores as mining",()=>{
 const {tutorial,counts,g}=fixture("mine");counts.copper_ore=1;counts.tin_ore=1;tutorial.checkEarly();assert.equal(tutorial.stage,"mine");
 tutorial.setStage("smelt");counts.bronze_bar=1;tutorial.checkEarly();assert.equal(tutorial.stage,"barReturn");
 tutorial.setStage("smith");g.bank.stacks.bronze_dagger=1;tutorial.checkEarly();assert.equal(tutorial.stage,"daggerReturn");
 const legacy=restoreOnboarding({version:2,stage:"rangeLog",farmActionCredit:true});
 assert.equal(legacy.early.logs,1,"old saves already completed the first woodcutting lesson");
});

test("Ember explains how to open Inventory using the active input and custom key",()=>{
 assert.match(daggerEquipHint(),/^Press I to open Inventory/);
 const {g,tutorial,counts}=fixture("daggerReturn");counts.bronze_dagger=1;
 const npc={id:"blacksmith-worker"};
 let lines,done;
 tutorial.show=(x,cb)=>{lines=x;done=cb;return true;};
 assert(tutorial.talk(npc));const prompt=lines.at(-1)[1];assert.equal(prompt,daggerEquipHint);
 for(const [inputKind,expected] of [["xbox",/^Press B/],["playstation",/^Press Circle/],["touch",/^Tap Menu, then tap Inventory/],["keyboard",/^Press P/]]){
  g.mobile={inputKind};g.controls={keys:{inventory:"p"}};
  assert.match(prompt(g),expected);assert.match(prompt(g),/Equip Bronze Dagger/);
 }
 done();assert.equal(tutorial.stage,"equip");
 assert(tutorial.talk(npc));assert.equal(lines[0][1],daggerEquipHint);
});

test("Puddleton only takes safe village tiles and never follows to the farm",()=>{
 const w={width:90,tileSize:48,regions:[{id:"village",startX:30,endX:50,startY:25,endY:45}]},npc={collected:false};
 assert.equal(puddletonVillageSpot(w,npc,{x:34,y:76},()=>true),null);
 const spot=puddletonVillageSpot(w,npc,{x:49,y:44},()=>true,{x:47,y:43});
 assert(spot&&insideWillowfinVillage(w,spot.x,spot.y));
 assert(Math.hypot(spot.x-47,spot.y-43)>1);
 assert.equal(npc.collected,false);
});
test("Puddleton teaches live crafting bindings in both fletching lessons and repeats them if asked",()=>{
 const npc={id:"tutorial-aqualily",name:"Puddleton"};
 for(const [stage,recipe] of [["shaftsIntro","Arrow Shaft"],["shafts","Arrow Shaft"],["arrowsIntro","Bronze Arrow"],["arrows","Bronze Arrow"]]){
  const {g,tutorial,counts}=fixture(stage);
  Object.assign(counts,{wood:1,knife:1,arrow_shaft:100,feather:100,bronze_arrow_tip:100});
  let hint;
  tutorial.show=lines=>{hint=lines.at(-1)[1];return true;};
  assert(tutorial.talk(npc));
  assert.equal(typeof hint,"function");
  for(const [inputKind,expected] of [["xbox","Press X"],["playstation","Press Square"],["keyboard","Press P"],["touch","Tap Menu, then Crafting"]]){
   g.mobile={inputKind};g.controls={keys:{craft:"p"}};
   assert(hint(g).startsWith(expected));
   assert(hint(g).includes("Fletching tab, then select "+recipe));
  }
 }
});
test("after Old Fin, Coralie walks up and starts the fishing lesson once",()=>{
 const {g,tutorial}=fixture("oldFin");
 const npc={id:"tutorial-marina",name:"Coralie",type:"npc",x:5,y:5,facing:"down"};
 Object.assign(g.world,{id:"outside",tileSize:48,width:30,height:30,visualTile:()=>"G",objects:[npc],portals:[],tiles:Array(30).fill("G".repeat(30))});
 let paused=true,hostile=false,shown=[],finish;
 Object.assign(g,{scene:g.world,loading:{hidden:true},paused:()=>paused,mobile:{menuOpen:false},combat:{hostile:()=>hostile},fisherQuest:{stage:7}});
 Object.assign(g.player,{character:{name:"Tester"},x:8.5*48,y:5.5*48,radius:10});
 Object.assign(tutorial,{npcs:[npc],hint:{},updateHint(){},show(lines,done){shown.push(lines);finish=done;return true;}});
 tutorial.tick(.2);assert.equal(shown.length,0);
 paused=false;g.scene={id:"house"};tutorial.tick(.2);assert.equal(tutorial.stage,"oldFinDone");assert.equal(shown.length,0);assert.equal(npc.x,5);
 g.scene=g.world;hostile=true;tutorial.tick(.2);assert.equal(npc.x,5);
 hostile=false;tutorial.tick(.2);assert(npc.x>5,"Coralie should walk toward the player");assert.equal(shown.length,0);
 for(let i=0;i<40&&!shown.length;i++)tutorial.tick(.1);
 assert.equal(shown.length,1);assert.match(shown[0][0].text,/How did things go with Old Fin/);
 assert.match(shown[0].at(-2).text,/Find a fishing spot/);
 assert.deepEqual(shown[0].slice(0,-1),[...WILLOWFIN_ONBOARDING_DIALOGUE.oldFinDone,...WILLOWFIN_ONBOARDING_DIALOGUE.fish]);
 assert.match(shown[0].at(-1)[1](g),/need a Fishing Rod/);
 assert.doesNotMatch(shown[0].at(-1)[1](g),/\bnet\b/i);
 finish();assert.equal(tutorial.stage,"fish");
 tutorial.tick(.2);assert.equal(shown.length,1);
});
