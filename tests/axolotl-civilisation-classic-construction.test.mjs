import test from "node:test";
import assert from "node:assert/strict";
import {classicConstructionSeconds as seconds,classicConstructionQuote} from "../script/axolotl-civilisation-classic-construction.mjs";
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
  assert.equal(seconds("townHall",10),460800);
  assert.equal(seconds("walls",10),921600);
  assert.equal(seconds("storehouse",10),307200);
  for(const id of ["hospital","academy","researchFacility","constructor"])assert.equal(seconds(id,1),null);
});
test("quotes use actual target level in Classic Solo and leave other modes and custom buildings unchanged",()=>{
  const solo=city(), old=city({},legacy);
  assert.equal(cityBuildQuote(solo,0,"townHall").seconds,3600);
  assert.equal(cityBuildQuote(old,0,"townHall").seconds,360);
  assert.deepEqual(cityBuildQuote(solo,0,"townHall").costs,{food:800,wood:12000,stone:10000,iron:400});
  assert.deepEqual(cityBuildQuote(old,0,"townHall").costs,{food:80,wood:1200,stone:1000,iron:40});
  assert.equal(cityBuildQuote(solo,CITY_WALL_INDEX,"walls").seconds,1800);
  assert.equal(cityBuildQuote(city({wall:8}),CITY_WALL_INDEX,"walls").seconds,128*3600);
  assert.equal(cityBuildQuote(solo,3,"house").seconds,75);
  assert.equal(cityBuildQuote(city({house:1}),2,"house").seconds,150);
  assert.equal(cityBuildQuote(city({house:10}),2,"house").seconds,61440);
  assert.equal(cityBuildQuote(city({house:10}),2,"house").costs.wood,409600);
  assert.equal(classicConstructionQuote(solo,"farm",11).seconds,25344);
  assert.equal(classicConstructionQuote(solo,"farm",11).costs.wood,253440);
  assert.equal(classicConstructionQuote(solo,"farm",1000).seconds,30*86400);
  assert.equal(classicConstructionQuote(solo,"farm",1000).costs.wood,1e12);
  assert.equal(cityBuildQuote(solo,3,"storehouse").seconds,600);
  assert.equal(cityBuildQuote(solo,3,"school").seconds,480);
  assert.notEqual(cityBuildQuote(old,3,"school").seconds,480);
  assert.notDeepEqual(cityBuildQuote(solo,3,"school").costs,cityBuildQuote(old,3,"school").costs);
  assert.equal(plotQuote(solo,"farm",0).seconds,120);
  for(const [id,[base,food,wood,stone,iron]] of Object.entries({
    farm:[30,50,300,200,150],woodcutter:[45,100,100,250,300],
    quarry:[60,180,500,150,400],ironMine:[90,210,600,500,200],
  })){
    assert.equal(plotQuote(solo,id).seconds,base);
    assert.notEqual(plotQuote(old,id).seconds,base);
    assert.deepEqual(plotQuote(solo,id).costs,{food,wood,stone,iron});
    assert.notDeepEqual(plotQuote(old,id).costs,{food,wood,stone,iron});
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
  assert.deepEqual(classicConstructionQuote(solo,"school",level).costs,{food:120*2**(level-1),wood:2500*2**(level-1),stone:1500*2**(level-1),iron:200*2**(level-1)});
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

test("all 20 original building types retain their published base rows, including the Feasting Hall exception",()=>{
  const solo=city();
  const expected={
    house:[100,500,100,50,75],storehouse:[100,1500,1000,300,600],
    tavern:[300,2000,1000,400,240],feastingHall:[400,2500,1200,700,300],
    embassy:[200,2000,500,300,720],marketplace:[1000,1000,1000,1000,750],
    school:[120,2500,1500,200,480],rallyStation:[100,600,2000,150,150],
    barracks:[250,1200,1500,500,300],beaconTower:[150,1000,3000,300,450],
    forge:[125,1000,600,1200,180],stable:[1200,2000,800,1000,270],
    workshop:[150,1500,500,1500,540],reliefStation:[1500,5000,4500,500,3600],
    farm:[50,300,200,150,30],woodcutter:[100,100,250,300,45],
    quarry:[180,500,150,400,60],ironMine:[210,600,500,200,90],
    walls:[3000,1500,10000,500,1800],townHall:[200,3000,2500,100,900],
  };
  for(const [id,values] of Object.entries(expected)){
    for(let level=1;level<=10;level++){
      if(id==="townHall"&&level===1)continue; // Farm/city starts with Town Hall 1.
      const multiple=2**(level-1);
      const [food,wood,stone,iron]=values.slice(0,4).map(v=>v*multiple);
      const seconds=id==="feastingHall"&&level>=2?720*2**(level-2):values[4]*multiple;
      assert.deepEqual(classicConstructionQuote(solo,id,level),{costs:{food,wood,stone,iron},seconds});
    }
  }
});

test("already paid level-10 Walls and Town Hall finish at their previous deadline",()=>{
  for(const [id,plot,options,old] of [
    ["walls",CITY_WALL_INDEX,{wall:9},921610],
    ["townHall",0,{hall:9},461170],
  ]){
    const solo=city(options);
    const saved=serializeCivilisation(solo);
    saved.construction={id,plot,finishesAt:now+old*1000,recordedMs:old*1000};
    const restored=restoreCivilisation(saved,now+1000,opts);
    assert.equal(restored.construction.finishesAt,saved.construction.finishesAt);
    assert.equal(restored.construction.recordedMs,saved.construction.recordedMs);
  }
});
