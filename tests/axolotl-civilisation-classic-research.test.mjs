import test from "node:test";
import assert from "node:assert/strict";
import {classicResearchSeconds} from "../script/axolotl-civilisation-classic-research.mjs";
import {advanceCivilisation,restoreCivilisation,serializeCivilisation} from "../script/axolotl-civilisation-core.mjs";
import {researchQuote,startResearch,techUnlocked} from "../script/axolotl-civilisation-tech.mjs";

const now=1000;
const classic={upgradeAcademy:true,sharedResearch:true,classicHousing:true,classicResources:true};
const legacy={...classic,classicHousing:false,classicResources:false};
function city(opts=classic,tech={}){
  const resources={gold:99999,wood:99999,stone:99999,iron:99999,food:99999};
  return restoreCivilisation({economyVersion:17,buildings:{school:9,townHall:6},
    city:{base:{school:1,townHall:1}},techLevels:{forestry:5,metalCasting:4,militaryScience:4,...tech},resources},now,opts);
}
test("Classic research uses documented base curves and leaves unverified Academy technologies unchanged",()=>{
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
    assert.deepEqual(researchQuote(state,id).costs,researchQuote(old,id).costs);
    assert.equal(researchQuote(old,id).seconds,5);
  }
  assert.deepEqual(researchQuote(state,"agriculture"),researchQuote(old,"agriculture"));
  state.techLevels.metalCasting=0;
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
