import test from "node:test";
import assert from "node:assert/strict";
import {HERO_XP_INTEGER_LIMIT} from "../script/axolotl-civilisation-heroes.mjs";
import {TROOP_MAX} from "../script/axolotl-civilisation-training.mjs";
import {ITEMS,itemOffer,applyItem,emptyShop,supplyTargets,supplyCount} from "../script/axolotl-civilisation-shop-core.mjs";
const at=1_000_000;
const request=(item,more={})=>({server:"solo",item,...more});
const use=(item,target,job)=>request(item,{action:"use",target,job});
function apply(s,m,r){const offer=itemOffer(s,m,r,at);assert.ok(!offer.error,offer.error);return applyItem(s,m,r,offer,at);}
test("XP bottles stock separately and award only an owned hero, including past level 50",()=>{
 const s={heroes:{reed:{xp:100,role:"military"},ink:{xp:60_015,role:"idle"}}},m=emptyShop();
 apply(s,m,request("heroXp250"));
 apply(s,m,request("heroXp1000"));
 assert.equal(s.heroes.reed.xp,100);
 assert.match(itemOffer(s,m,use("heroXp250","hero","lotus"),at).error,/hired hero/);
 assert.equal(supplyCount(m,"heroXp250"),1);
 assert.match(apply(s,m,use("heroXp250","hero","reed")),/250 hero XP/);
 assert.equal(s.heroes.reed.xp,350);
 assert.match(apply(s,m,use("heroXp1000","hero","ink")),/1,000 hero XP/);
 assert.equal(s.heroes.ink.xp,61_015);
 assert.deepEqual(supplyTargets(s,ITEMS.heroXp250,at).map(row=>row.key),["reed","ink"]);
 s.heroes.ink.xp=HERO_XP_INTEGER_LIMIT;
 assert.deepEqual(supplyTargets(s,ITEMS.heroXp250,at).map(row=>row.key),["reed"]);
});
test("barracks orders target one specific slot and fortification orders target wall defenses",()=>{
 const left={id:"warrior",count:8,finishesAt:at+1_800_000},right={...left},fort={id:"trebuchet",count:1,finishesAt:at+10_000};
 const s={training:{1:left,2:right},expeditions:{fortJob:fort,march:{arrivesAt:at+50_000}}},m=emptyShop();
 apply(s,m,request("armyTrain15"));apply(s,m,request("armyFort15"));
 const target=supplyTargets(s,ITEMS.armyTrain15,at)[1];
 apply(s,m,use("armyTrain15","training",target.key));
 assert.equal(right.finishesAt,at+900_000);assert.equal(left.finishesAt,at+1_800_000);
 const wall=supplyTargets(s,ITEMS.armyFort15,at)[0];
 assert.match(itemOffer(s,m,use("armyFort15","training",target.key),at).error,/Invalid/);
 apply(s,m,use("armyFort15","fort",wall.key));
 assert.equal(fort.finishesAt,at);assert.equal(s.expeditions.march.arrivesAt,at+50_000);
 assert.equal(supplyCount(m,"armyFort15"),0);
});
test("field medkits restore only wounded in the chosen type, honoring queued and returning troop capacity",()=>{
 const s={resources:{gold:0},troops:{warrior:TROOP_MAX-13},training:{1:{id:"warrior",count:5}},expeditions:{march:{troops:{warrior:2}}},hospital:{wounded:{warrior:26,scout:5}}},m=emptyShop();
 apply(s,m,request("armyMedkit25"));apply(s,m,request("armyMedkit25"));
 assert.match(apply(s,m,use("armyMedkit25","wounded","warrior")),/^6 wounded/);
 assert.equal(s.resources.gold,0);assert.equal(s.hospital.wounded.warrior,20);assert.equal(s.hospital.wounded.scout,5);
 assert.equal(s.troops.warrior,TROOP_MAX-7);
 assert.match(itemOffer(s,m,use("armyMedkit25","wounded","warrior"),at).error,/No wounded troops/);
 assert.equal(supplyCount(m,"armyMedkit25"),1);
});
