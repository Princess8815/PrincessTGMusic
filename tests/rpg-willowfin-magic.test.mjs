import test from "node:test";
import assert from "node:assert/strict";
import {WillowfinTutorial,TUTORIAL_ID,tutorialJournal} from "../rpg/script/willowfin-tutorial.js";
import {restoreOnboarding,NOVICE_WIZARD_GEAR,TUTORIAL_RUNES,TUTORIAL_DONE} from "../rpg/script/willowfin-onboarding.js";
import {registerArcaneItems} from "../rpg/script/arcane-catalog.js";
import {magicSpell,spendSpellRunes} from "../rpg/script/magic.js";
import {Combat} from "../rpg/script/combat.js";
import {essenceQuestAction,essenceQuestStage,TABLET,RUNE_STAGE} from "../rpg/script/essence-quest.js";
const vey={id:"tutorial-vey",name:"Sorcerer Vey"};
function fixture(){
 const items=registerArcaneItems({coin:{name:"Village Coins"}});
 const counts={},seen=[],scene={tileSize:32,enemies:[]},p={x:16,y:16,facing:"right",weaponSheathed:false,skills:{magic:{level:1}},equipment:{item:()=>items.air_wand,get:()=>({id:"air_wand"}),slots:{}}};
 const g={world:{items},scene,player:p,active:true,canOccupy:()=>true,featureState:{[TUTORIAL_ID]:restoreOnboarding({version:2,stage:"arcadeDone"})},
  inventory:{count:id=>counts[id]??0,capacityFor:()=>9999,add:(id,n)=>{counts[id]=(counts[id]??0)+n;return true;},exchange(){throw Error("Air Dust should not spend inventory runes");}},
  renderQuest(){},notify(){},audio:{playEffect(){}},workQueue:{cancel(){}},combatLoadouts:{active:true,settings:()=>({manualSpell:"air_dust"})}};
 const tutorial=g.tutorial=Object.assign(Object.create(WillowfinTutorial.prototype),{game:g,npcs:[],show(lines,done){seen.push(lines);this.done=done;return true;}});
 const combat=Object.assign(Object.create(Combat.prototype),{game:g,time:100,spellReady:new Map(),magicGlobalUntil:0,preferredTarget:()=>null});
 return {g,p,tutorial,combat,counts,seen,items};
}
test("range debrief goes right into Vey; a real manual cast without an enemy completes the task",()=>{
 const {g,p,tutorial,combat,counts,seen}=fixture();
 assert(essenceQuestAction(g,TABLET).body.includes("Complete First Roots"));
 assert(tutorial.talk({id:"tutorial-aqualily",name:"Puddleton"}));
 tutorial.done();assert.equal(tutorial.stage,"magicIntro");assert.equal(seen.at(-1)[0][0],vey.name);
 tutorial.done();assert.equal(tutorial.stage,"magicPractice");
 for(const id of ["air_wand",...NOVICE_WIZARD_GEAR.map(r=>r[0])])assert.equal(counts[id],1);
 assert.equal(combat.castSelected("auto"),"No target in melee reach.");
 assert.equal(combat.manualCast(),true);
 assert(Number.isFinite(p.attackAnim.x));assert.equal(tutorial.stage,"magicReturn");assert.equal(counts.coin,50);
 assert(tutorial.talk(vey));const claim=tutorial.done;claim();claim();
 for(const id of TUTORIAL_RUNES)assert.equal(counts[id],100);
 assert.equal(tutorial.stage,TUTORIAL_DONE);
 g.featureState[TUTORIAL_ID]=restoreOnboarding(JSON.parse(JSON.stringify(tutorial.state)));
 assert.equal(tutorialJournal(g).status,"completed");assert.equal(tutorialJournal(g).questPoints,1);
 assert.equal(tutorial.talk(vey),false);
 essenceQuestAction(g,TABLET).choices[0].action();assert.equal(essenceQuestStage(g),RUNE_STAGE.TABLET);
});
test("the wand supplies only air and only while equipped",()=>{
 const {g,p}=fixture();
 assert.equal(spendSpellRunes(magicSpell("air_dust"),1,g.inventory,p),"");
 assert.match(spendSpellRunes(magicSpell("fire_dust"),10,g.inventory,p),/Not enough fire/);
 assert.match(spendSpellRunes(magicSpell("air_dust"),1,g.inventory,{}),/Not enough air/);
 assert.match(spendSpellRunes(magicSpell("air_spark"),1,g.inventory,p),/Magic level 13/);
});
test("a previously opened Missing Rune quest remains available",()=>{
 const {g}=fixture();g.featureState.essenceQuest={version:3,stage:RUNE_STAGE.TABLET};
 assert(essenceQuestAction(g,TABLET).turns);
});
