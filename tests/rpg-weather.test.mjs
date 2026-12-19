import test from "node:test";
import assert from "node:assert/strict";
import {regionalWeather,rainBetween,watersCrops} from "../rpg/script/weather.js";
import {advanceFarm} from "../rpg/script/farming.js";
import {soilMoisture} from "../rpg/script/crop-timing.js";
const region={id:"willowfin",climate:"Moderate"};
test("moderate weather has mostly dry periods and fronts do not fill a whole day",()=>{
 let wet=0,total=0;
 for(let day=0;day<365;day++){let count=0;for(let block=0;block<4;block++){const w=regionalWeather(region,day*1440+block*360+180);if(["Rain","Storm","Snow"].includes(w.condition))count++;}assert.ok(count<=2);wet+=count;total+=4;}
 assert.ok(wet/total<.15);
});
test("rain waters every living plot and grows the crop without waiting for dawn",()=>{
 const world={regions:[{id:"farm",startX:0,startY:0,endX:10,endY:10}],farmPlots:{a:{crop:"turnip",growth:0,watered:-1,dead:false},b:{crop:"turnip",growth:0,watered:-1,dead:false}},geography:{areas:{farm:{region:"willowfin"}},regions:{willowfin:region},waterTiles:{}}};
 let minute=360;while(minute<45*1440&&!watersCrops(regionalWeather(region,minute).condition))minute+=360;
 assert.ok(minute<45*1440);
 const day=Math.floor((minute-360)/1440),g={world,clock:{minutes:minute},farmLastDay:day,farmWeatherMinute:minute-1};
 const realNow=1800000000000;
 advanceFarm(g,realNow,minute);
 assert.equal(soilMoisture(world.farmPlots.a,realNow),100);
 assert.equal(soilMoisture(world.farmPlots.b,realNow),100);
 assert.equal(world.farmPlots.a.growthMs,0);
 advanceFarm(g,realNow+12000,minute);
 assert.equal(world.farmPlots.a.growthMs,12000);
 advanceFarm(g,realNow+12000,minute);
 assert.equal(world.farmPlots.a.growthMs,12000,"same instant does not grant growth twice");
 let dry=minute+360;while(watersCrops(regionalWeather(region,dry).condition))dry+=360;
 advanceFarm(g,realNow+18000,dry);
 assert.equal(soilMoisture(world.farmPlots.a,realNow+18000),99);
 assert.equal(g.clock.minutes,minute,"real rain does not advance the saved calendar");
 assert.equal(rainBetween(region,minute,minute),true);
});
