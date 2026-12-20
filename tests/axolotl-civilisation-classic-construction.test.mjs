import test from "node:test";
import assert from "node:assert/strict";
import {classicConstructionSeconds as seconds,classicAcademyCosts} from "../script/axolotl-civilisation-classic-construction.mjs";
import {buildingQuote,cityBuildQuote,constructionMillis,restoreCivilisation,serializeCivilisation,startCityBuilding,startBuilding,startFieldUpgrade} from "../script/axolotl-civilisation-core.mjs";
import {CITY_WALL_INDEX} from "../script/axolotl-civilisation-city-plots.mjs";
import {plotQuote} from "../script/axolotl-civilisation-fields.mjs";
import {hireHero,assignHero} from "../script/axolotl-civilisation-heroes.mjs";

const now=1_000_000, opts={upgradeAcademy:true,soloLoyalty:true,classicHousing:true,classicResources:true};
const legacy={...opts,classicHousing:false,classicResources:false};
function city({house=0,wall=0,hall=2,farm=1}={},settings=opts){
  const resources=Object.fromEntries(["food","wood","stone","iron","gold"].map(k=>[k,100000]));
  return restoreCivilisation({economyVersion:17,lastTickAt:now,resources,buildings:{townHall:hall,farm,tavern:1,house},
    city:{base:{townHall:1,tavern:1},levels:{walls:wall,feastingHall:2},lots:house?{2:{id:"house",level:house}}:{}},
    fieldLevels:{farm:{0:2}}},now,settings);
}
test("recorded classic building anchors deliberately exclude fictional and post-10 levels",()=>{
  for(const [id,base] of Object.entries({farm:30,woodcutter:45,quarry:60,ironMine:90,house:75})){
    for(let lvl=1;lvl<=10;lvl++) assert.equal(seconds(id,lvl),base*2**(lvl-1));
    assert.equal(seconds(id,11),null);
  }
  for(let lvl=1;lvl<=9;lvl++){
    assert.equal(seconds("walls",lvl),1800*2**(lvl-1));
    assert.equal(seconds("storehouse",lvl),600*2**(lvl-1));
    if(lvl>=2)assert.equal(seconds("townHall",lvl),1800*2**(lvl-2));
  }
  assert.equal(seconds("townHall",1),null);
  assert.equal(seconds("townHall",10),461170);
  assert.equal(seconds("walls",10),921610);
  assert.equal(seconds("storehouse",10),300000);
  for(const id of ["hospital","academy","rallyStation","constructor"])assert.equal(seconds(id,1),null);
});
test("quotes use the target level in classic Solo without changing costs, legacy timing, or unfounded building curves",()=>{
  const solo=city(), old=city({},legacy);
  assert.equal(cityBuildQuote(solo,0,"townHall").seconds,3600);
  assert.equal(cityBuildQuote(old,0,"townHall").seconds,360);
  assert.deepEqual(cityBuildQuote(solo,0,"townHall").costs,cityBuildQuote(old,0,"townHall").costs);
  assert.equal(cityBuildQuote(solo,CITY_WALL_INDEX,"walls").seconds,1800);
  assert.equal(cityBuildQuote(city({wall:8}),CITY_WALL_INDEX,"walls").seconds,128*3600);
  assert.equal(cityBuildQuote(solo,3,"house").seconds,75);
  assert.equal(cityBuildQuote(city({house:1}),2,"house").seconds,150);
  assert.equal(cityBuildQuote(city({house:10}),2,"house").seconds,219.9);
  assert.equal(cityBuildQuote(solo,3,"storehouse").seconds,600);
  assert.equal(cityBuildQuote(solo,3,"school").seconds,480);
  assert.notEqual(cityBuildQuote(old,3,"school").seconds,480);
  assert.notDeepEqual(cityBuildQuote(solo,3,"school").costs,cityBuildQuote(old,3,"school").costs);
  assert.equal(plotQuote(solo,"farm",0).seconds,120);
  for(const [id,base] of Object.entries({farm:30,woodcutter:45,quarry:60,ironMine:90})){
    assert.equal(plotQuote(solo,id).seconds,base);
    assert.notEqual(plotQuote(old,id).seconds,base);
    assert.deepEqual(plotQuote(solo,id).costs,plotQuote(old,id).costs);
  }
  assert.equal(buildingQuote("townHall",1,solo).seconds,1800);
  assert.equal(buildingQuote("townHall",1,old).seconds,180);
});
test("new jobs apply existing bonuses to the base and old/new active deadlines survive save restoration",()=>{
  const solo=city();
  assert.ok(hireHero(solo,"reed","timing",{rotating:true}));
  assert.ok(assignHero(solo,"reed","mayor"));
  solo.techLevels.construction=3;
  const quote=cityBuildQuote(solo,3,"house");
  const duration=constructionMillis(solo,quote);
  assert.ok(duration>0&&duration<quote.seconds*1000);
  assert.ok(startCityBuilding(solo,3,"house",now,null,{recordTiming:true}));
  assert.equal(solo.construction.finishesAt,now+duration);
  let saved=serializeCivilisation(solo);
  assert.deepEqual(restoreCivilisation(saved,now+1000,opts).construction,solo.construction);
  const oldDeadline=now+15_000;
  saved={...saved,construction:{id:"house",plot:3,finishesAt:oldDeadline,recordedMs:15_000}};
  assert.deepEqual(restoreCivilisation(saved,now+1000,opts).construction,saved.construction);
  const field=city();
  assert.ok(startFieldUpgrade(field,"farm",0,now,null,{recordTiming:true}));
  assert.equal(field.construction.finishesAt,now+120_000);
  assert.deepEqual(restoreCivilisation(serializeCivilisation(field),now+1000,opts).construction,field.construction);
  const newField=city();
  assert.ok(startBuilding(newField,"ironMine",now,null,{recordTiming:true}));
  assert.equal(newField.construction.finishesAt,now+90_000);
  assert.deepEqual(restoreCivilisation(serializeCivilisation(newField),now+1000,opts).construction,newField.construction);
});

test("construction quotes display hours, minutes and seconds rather than raw seconds",async()=>{
  const {describeCost}=await import("../script/axolotl-civilisation-plot-inspector.mjs");
  assert.equal(describeCost({costs:{wood:20},seconds:12205}),"20 wood · 3h 23m 25s");
  assert.equal(describeCost({costs:{},seconds:461170}),"5d 8h 6m 10s");
  assert.equal(describeCost({costs:{},seconds:0,instant:true}),"Instant");
});

test("Academy construction quotes and charges the original classic Evony costs",()=>{
 const solo=city();
 for(let level=1;level<=10;level++){
  assert.equal(seconds("school",level),480*2**(level-1));
  assert.deepEqual(classicAcademyCosts(level),{food:120*2**(level-1),wood:2500*2**(level-1),stone:1500*2**(level-1),iron:200*2**(level-1)});
 }
 assert.ok(startCityBuilding(solo,3,"school",now,null,{recordTiming:true}));
 assert.equal(solo.construction.finishesAt,now+480000);
 const saved=serializeCivilisation(solo);
 const existing={...saved.construction,finishesAt:now+600000};
 assert.equal(restoreCivilisation({...saved,construction:existing},now+1000,opts).construction.finishesAt,now+600000);
 assert.equal(restoreCivilisation(saved,now+1000,opts).construction.finishesAt,now+480000);
 const atFour=restoreCivilisation({...saved,construction:null,buildings:{...saved.buildings,school:1},
  city:{...saved.city,lots:{...saved.city.lots,3:{id:"school",level:4}}}},now,opts);
 const cost={food:1920,wood:40000,stone:24000,iron:3200};
 assert.deepEqual(cityBuildQuote(atFour,3,"school").costs,cost);
 assert.equal(cityBuildQuote(atFour,3,"school").seconds,7680);
 atFour.resources={...cost,wood:cost.wood-1};
 assert.equal(startCityBuilding(atFour,3,"school",now),false);
 assert.equal(atFour.resources.iron,cost.iron);
 atFour.resources.wood++;
 assert.ok(startCityBuilding(atFour,3,"school",now));
 assert.equal(atFour.construction.finishesAt,now+7680000);
 for(const id of Object.keys(cost))assert.equal(atFour.resources[id],0);
});
