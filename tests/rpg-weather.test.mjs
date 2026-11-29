import test from "node:test";
import assert from "node:assert/strict";
import {regionalWeather,rainBetween,watersCrops} from "../rpg/script/weather.js";
import {advanceFarm} from "../rpg/script/farming.js";
const region={id:"willowfin",climate:"Moderate"};
test("moderate weather has mostly dry periods and fronts do not fill a whole day",()=>{
 let wet=0,total=0;
 for(let day=0;day<365;day++){let count=0;for(let block=0;block<4;block++){const w=regionalWeather(region,day*1440+block*360+180);if(["Rain","Storm","Snow"].includes(w.condition))count++;}assert.ok(count<=2);wet+=count;total+=4;}
 assert.ok(wet/total<.15);
});
test("rain waters every living plot even while player is away, and growth only happens at dawn",()=>{
 const world={regions:[{id:"farm",startX:0,startY:0,endX:10,endY:10}],farmPlots:{a:{crop:"turnip",growth:0,watered:-1,dead:false},b:{crop:"turnip",growth:0,watered:-1,dead:false}},geography:{areas:{farm:{region:"willowfin"}},regions:{willowfin:region},waterTiles:{}}};
 let minute=360;while(minute<45*1440&&!watersCrops(regionalWeather(region,minute).condition))minute+=360;
 assert.ok(minute<45*1440);
 const day=Math.floor((minute-360)/1440),g={world,clock:{minutes:minute},farmLastDay:day,farmWeatherMinute:minute-1};
 advanceFarm(g);assert.equal(world.farmPlots.a.watered,day);assert.equal(world.farmPlots.b.watered,day);assert.equal(world.farmPlots.a.growth,0);
 g.clock.minutes=(day+1)*1440+360;advanceFarm(g);assert.equal(world.farmPlots.a.growth,1);advanceFarm(g);assert.equal(world.farmPlots.a.growth,1);
 assert.equal(rainBetween(region,minute,minute),true);
});
