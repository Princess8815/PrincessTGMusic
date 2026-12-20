import test from "node:test";
import assert from "node:assert/strict";
import {classicResearchSeconds,CLASSIC_RESEARCH_PRICE_PROFILE} from "../script/axolotl-civilisation-classic-research.mjs";
import {advanceCivilisation,restoreCivilisation,serializeCivilisation} from "../script/axolotl-civilisation-core.mjs";
import {researchQuote,researchRequirementLabel,startResearch,techUnlocked} from "../script/axolotl-civilisation-tech.mjs";

import {classicResearchData} from "../script/axolotl-civilisation-classic-data.mjs";
import {researchPrerequisites} from "../script/axolotl-civilisation-tree.mjs";

const now=1000;
const classic={upgradeAcademy:true,sharedResearch:true,classicHousing:true,classicResources:true};
const legacy={...classic,classicHousing:false,classicResources:false};
function city(opts=classic,tech={}){
  const resources={gold:99999,wood:99999,stone:99999,iron:99999,food:99999};
  return restoreCivilisation({economyVersion:17,buildings:{school:9,townHall:6},
    city:{base:{school:1,townHall:1}},techLevels:{forestry:5,metalCasting:4,militaryScience:4,...tech},resources},now,opts);
}
test("Classic research matches the exact browser data while custom tech retains its original quote",()=>{
  const state=city(), old=city(legacy);
  for(let level=1;level<=10;level++){
    assert.equal(classicResearchSeconds("construction",level),1800*2**(level-1));
    assert.equal(classicResearchSeconds("machinery",level),2400*2**(level-1));
  }
  assert.equal(classicResearchSeconds("construction",11),null);
  assert.equal(classicResearchSeconds("militaryScience",1),900);
  assert.equal(classicResearchSeconds("militaryScience",10),128*3600);
  assert.equal(classicResearchSeconds("militaryTradition",10),170*3600+40*60);
  assert.equal(classicResearchSeconds("archery",10),341*3600+20*60);
  const expected={construction:1800,machinery:2400,militaryTradition:1200,archery:2400};
  for(const [id,seconds] of Object.entries(expected)){
    assert.ok(techUnlocked(state,id));
    assert.equal(researchQuote(state,id).seconds,seconds);
    assert.equal(researchQuote(state,id,{legacyTiming:true}).seconds,5);
    assert.deepEqual(researchQuote(state,id,{legacyPricing:true}).costs,researchQuote(old,id).costs);
    assert.equal(researchQuote(old,id).seconds,5);
  }
  const official=["agriculture","forestry","stoneworking","metallurgy","metalCasting","informatics","militaryScience","militaryTradition","ironWorking","logistics","compass","horsebackRiding","archery","stockpile","medicine","construction","engineering","machinery","privateering"];
  for(const id of official)for(let level=1;level<=10;level++){
    state.techLevels[id]=level-1;
    assert.deepEqual(researchQuote(state,id),classicResearchData(id,level));
  }
  assert.deepEqual(researchQuote(state,"irrigation"),researchQuote(old,"irrigation"));
  assert.deepEqual(classicResearchData("militaryScience",3),{costs:{food:2400,wood:400,stone:100,iron:600,gold:10000},seconds:3600});
  assert.equal(classicResearchSeconds("horsebackRiding",7),12800);
  state.techLevels.metalCasting=0;
  state.techLevels.machinery=0;
  assert.equal(startResearch(state,"machinery",now),false);
});
test("both new longer and old longer research orders retain their saved deadlines",()=>{
  const fresh=city();
  assert.ok(startResearch(fresh,"construction",now,null,{pinLevel:true}));
  const newDeadline=now+1800_000;
  assert.equal(fresh.research.finishesAt,newDeadline);
  const fromNew=restoreCivilisation(serializeCivilisation(fresh),now+1000,classic);
  assert.equal(fromNew.research.finishesAt,newDeadline);
  advanceCivilisation(fromNew,newDeadline-1);
  assert.equal(fromNew.techLevels.construction,0);
  advanceCivilisation(fromNew,newDeadline);
  assert.equal(fromNew.techLevels.construction,1);

  const old=city(legacy,{machinery:9});
  Object.assign(old.resources,{gold:200000,wood:200000,iron:200000});
  assert.ok(startResearch(old,"machinery",now,null,{pinLevel:true}));
  const oldDeadline=now+1814400_000;
  assert.equal(old.research.finishesAt,oldDeadline);
  assert.equal(restoreCivilisation(serializeCivilisation(old),now+1000,classic).research.finishesAt,oldDeadline);

  const oldShort=city(legacy);
  assert.ok(startResearch(oldShort,"construction",now,null,{pinLevel:true}));
  assert.equal(restoreCivilisation(serializeCivilisation(oldShort),now+1000,classic).research.finishesAt,now+5000);
});

test("research deducts the exact original resource amounts and pins its quote",()=>{
  const state=city();
  const prices={gold:1000,food:500};
  assert.deepEqual(researchQuote(state,"agriculture"),{costs:prices,seconds:400});
  state.resources.gold=prices.gold-1;
  const before={...state.resources};
  assert.equal(startResearch(state,"agriculture",now,null,{pinLevel:true}),false);
  assert.deepEqual(state.resources,before);
  state.resources.gold++;
  assert.ok(startResearch(state,"agriculture",now,null,{pinLevel:true}));
  assert.deepEqual(state.research,{id:"agriculture",targetLevel:1,finishesAt:now+400000,
    paidCosts:prices,priceProfile:CLASSIC_RESEARCH_PRICE_PROFILE});
  assert.equal(state.resources.food,before.food-500);
  assert.equal(state.resources.gold,0);
  assert.equal(state.resources.wood,before.wood);
  assert.deepEqual(restoreCivilisation(serializeCivilisation(state),now+1000,classic).research,state.research);
});

test("matching completed local facility levels gate new Classic research orders",()=>{
  for(const [id,building,label] of [["militaryScience","forge","Forge"],["horsebackRiding","stable","Stable"],["metalCasting","workshop","Workshop"]]){
    const state=city(classic,{militaryScience:5});
    state.techLevels[id]=2;
    const levels=building==="workshop"?state.buildings:state.city.levels;
    levels[building]=2;
    assert.equal(techUnlocked(state,id),false);
    assert.equal(techUnlocked(state,id,{legacyRequirements:true}),true);
    assert.equal(researchRequirementLabel(state,id),label+" Level 3");
    assert.match(researchPrerequisites(id,state),new RegExp(label+" Lv 3"));
    state.construction={id:building,plot:5,finishesAt:now+1000};
    assert.equal(techUnlocked(state,id),false,"unfinished facility must not unlock research");
    levels[building]=3;
    assert.equal(techUnlocked(state,id),true);
    state.construction=null;
  }
  const old=city(legacy,{militaryScience:5});
  assert.equal(techUnlocked(old,"horsebackRiding"),true);
});

test("earlier paid facility research stays queued without the newly required building",()=>{
  const old=city(legacy);
  old.techLevels.militaryScience=0;
  assert.ok(startResearch(old,"militaryScience",now,null,{pinLevel:true}));
  const restored=restoreCivilisation(serializeCivilisation(old),now+1000,classic);
  assert.equal(techUnlocked(restored,"militaryScience"),false);
  assert.deepEqual(restored.research,old.research);
  advanceCivilisation(restored,old.research.finishesAt);
  assert.equal(restored.techLevels.militaryScience,1);
});

test("Classic Academy 1 permits Lumbering first, but Masonry and Mining require Academy 2",()=>{
  const state=city();
  state.buildings.school=1;
  assert.equal(state.techLevels.agriculture,0);
  assert.equal(techUnlocked(state,"forestry"),true);
  assert.equal(techUnlocked(state,"forestry",{legacyRequirements:true}),false);
  assert.equal(researchPrerequisites("forestry",state),"Requires Academy Lv 1");
  state.techLevels.forestry=0;
  assert.ok(startResearch(state,"forestry",now,null,{pinLevel:true}));
  assert.deepEqual(restoreCivilisation(serializeCivilisation(state),now+1000,classic).research,state.research);
  state.research=null;
  state.techLevels.agriculture=1;
  for(const id of ["stoneworking","metallurgy"]){
    assert.equal(techUnlocked(state,id),false);
    assert.equal(techUnlocked(state,id,{legacyRequirements:true}),true);
    assert.equal(researchRequirementLabel(state,id),"Academy Level 2");
    assert.match(researchPrerequisites(id,state),/Academy Lv 2/);
  }
  state.buildings.school=2;
  assert.equal(techUnlocked(state,"stoneworking"),true);
  assert.equal(techUnlocked(state,"metallurgy"),true);

  const old=city(legacy);
  old.buildings.school=1;
  assert.equal(techUnlocked(old,"forestry"),false);
  old.techLevels.agriculture=1;
  assert.equal(techUnlocked(old,"stoneworking"),true);
  assert.equal(techUnlocked(old,"metallurgy"),true);
});
