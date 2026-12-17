import test from "node:test";
import assert from "node:assert/strict";
import {START_DATE} from "../rpg/script/calendar.js";
import {EXTRA_FISH,SEASONAL_FISH} from "../rpg/script/food-catalog.js";
import {LifeSkills,eligibleFish,mergeFishOverride} from "../rpg/script/life-skills.js";
import {regionalWeather,WEATHER} from "../rpg/script/weather.js";

function civilMinute(month,day,hour){
 return (Date.UTC(2027,month-1,day)-START_DATE)/60000+hour*60;
}
function shoreline(type,fish){
 return {id:"outside",tileSize:1,tiles:[["W"],["."]],life:{fish},regions:[{id:"village",startX:0,startY:0,endX:1,endY:2}],geography:{areas:{village:{region:"willowfin",water:type}},regions:{willowfin:{climate:"Moderate"}},waterTiles:{}}};
}
const player=level=>({x:.5,y:1.5,facing:"up",skills:{fishing:{level}}});
const dates={Spring:[4,15],Summer:[7,15],Autumn:[10,15],Winter:[1,15]};

test("Pond Minnow stays a level-1 catch and recipe after a narrowing saved override",()=>{
 const starter=EXTRA_FISH.pond_minnow;
 const restored=mergeFishOverride("pond_minnow",starter,{...starter,raw:"raw_trout",cooked:"cooked_trout",level:65,cookLevel:99,setup:["worm_bait"],method:"fly",climates:["Cold"],waterTypes:["Ocean"],seasons:["Winter"],weather:["Snow"],periods:["Night"]});
 for(const key of ["raw","cooked","level","cookLevel","climates","waterTypes","periods","weather","seasons","method","setup"])assert.deepEqual(restored[key],starter[key],key);
 for(const type of ["River","Stream","Pond","Lake"]){
  const world=shoreline(type,{pond_minnow:restored});
  for(const [m,d] of Object.values(dates))for(const hour of [0,5,11,18,23]){
   assert.equal(eligibleFish(world,player(1),civilMinute(m,d,hour),{method:"rod",ids:[]})[0]?.raw,"raw_pond_minnow");
  }
 }
 assert.equal(eligibleFish(shoreline("Ocean",{pond_minnow:restored}),player(1),civilMinute(1,15,0),{method:"rod",ids:[]}).length,0);
 const conditions=new Set(),world=shoreline("River",{pond_minnow:restored}),begin=civilMinute(1,1,0);
 for(let min=begin;min<begin+365*1440;min+=360){
  const {condition}=regionalWeather({id:"willowfin",climate:"Moderate"},min);
  conditions.add(condition);
  assert.equal(eligibleFish(world,player(1),min,{method:"rod",ids:[]})[0]?.raw,"raw_pond_minnow");
 }
 assert.deepEqual([...conditions].sort(),[...WEATHER].sort());
});

test("each advanced seasonal cohort has recurring day and night catches in its own season only",()=>{
 const counts={Spring:0,Summer:0,Autumn:0,Winter:0};
 for(const [id,itsSeason] of Object.entries(SEASONAL_FISH)){
  const d=EXTRA_FISH[id];
  counts[itsSeason]++;
  assert.ok(d.level>=90);
  assert.deepEqual(d.seasons,[itsSeason]);
  assert.deepEqual(mergeFishOverride(id,d,{...d,seasons:Object.keys(dates)}).seasons,[itsSeason]);
  const world=shoreline(d.waterTypes[0],{[id]:d});
  for(const [season,[m,j]] of Object.entries(dates))for(const day of [j-6,j,j+6])for(const hour of [0,6,13,20]){
   assert.equal(eligibleFish(world,player(120),civilMinute(m,day,hour),{method:d.method,ids:d.setup??[]}).length,+(season===itsSeason),id+" at "+season+" "+day+" "+hour);
  }
 }
 assert.deepEqual(counts,{Spring:2,Summer:2,Autumn:2,Winter:2});
});

test("cast uses the captured world minute rather than the virtual activity clock",()=>{
 const d=EXTRA_FISH.astral_whitefish,fish={astral_whitefish:d},rod={fishingMethod:"fly"},notifications=[];
 const game={scene:shoreline("Lake",fish),world:{life:{fish}},clock:{minutes:civilMinute(7,15,12)},worldTime:civilMinute(1,15,0),combat:{hostile:()=>false},player:{...player(120),equipment:{item:()=>rod,get:()=>({id:"feather",quantity:1})}},inventory:{capacityFor:()=>0},notify:msg=>notifications.push(msg)};
 const life={game};
 assert.equal(LifeSkills.prototype.cast.call(life,rod,{method:"fly",ids:[]}),true);
 assert.deepEqual(notifications,["Inventory full."]);
 game.worldTime=civilMinute(7,15,12);
 assert.equal(LifeSkills.prototype.cast.call(life,rod,{method:"fly",ids:[]}),true);
 assert.deepEqual(notifications,["Inventory full.","No fish biting here in these conditions."]);
});
