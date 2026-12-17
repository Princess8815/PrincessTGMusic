import test from "node:test";
import assert from "node:assert/strict";
import {rectangleForRadius,advanceFarm,cropReady,CROPS,captureFarmPlots,restoreFarm} from "../rpg/script/farming.js";
import {advanceCropTiming,cropDurationMs,FULL_MOISTURE_MS,soilMoisture,wetCropPlot} from "../rpg/script/crop-timing.js";
test("hoe radius yields exactly n tiles and chooses closest factor pair",()=>{assert.deepEqual([1,2,3,4,6,9].map(rectangleForRadius),[{width:1,length:1},{width:1,length:2},{width:1,length:3},{width:2,length:2},{width:2,length:3},{width:3,length:3}]);});


const now=1700000000000;
const plot=(crop="turnip",growth=0,watered=-1)=>({crop,growth,watered,dead:false});
test("soil loses exactly one point every six elapsed seconds and growth pauses at zero",()=>{
 const def=CROPS.turnip,p=plot("turnip");
 // Use a deliberately longer crop so drying can interrupt it before harvest.
 const slow={...def,level:99,days:19};wetCropPlot(p,slow,now,0);
 for(const [delta,moist] of [[0,100],[5999,100],[6000,99],[599999,1],[600000,0],[2400000,0]])assert.equal(soilMoisture(p,now+delta,0),moist);
 advanceCropTiming(p,slow,now+2400000);assert.equal(p.growthMs,FULL_MOISTURE_MS);
 wetCropPlot(p,slow,now+2400000,0);advanceCropTiming(p,slow,now+2410000);
 assert.equal(p.growthMs,FULL_MOISTURE_MS+10000);assert.equal(soilMoisture(p,now+2410000,0),99);
});
test("higher farming levels always grow slower while starter crops stay under a minute",()=>{
 assert.ok(cropDurationMs(CROPS.turnip)<60000);
 for(let level=1;level<99;level++)assert.ok(cropDurationMs({level,days:60})<cropDurationMs({level:level+1,days:1}));
 assert.ok(cropDurationMs({level:99,days:19})>FULL_MOISTURE_MS);
});
test("legacy levels and old save watering survive without fast-clock jumps accelerating crop growth",()=>{
 const a=plot("turnip",1,0),b=plot("turnip"),world={farmPlots:{a,b}},game={clock:{minutes:360},world,farmMigrationDay:0};
 const duration=cropDurationMs(CROPS.turnip);
 advanceFarm(game,now,0);assert.equal(a.growth,1);assert.equal(a.growthMs,Math.round(duration/3));assert.equal(b.growthMs,0);
 game.clock.minutes+=1440*365;advanceFarm(game,now+1000,0);
 assert.equal(a.growthMs,Math.round(duration/3)+1000);assert.equal(a.dead,false);assert.equal(b.growthMs,0);
 advanceFarm(game,now+duration,0);assert.ok(cropReady(world,a));assert.equal(cropReady(world,b),false);
});
test("saves round-trip wet expiration and completed growth without resetting the timer",()=>{
 const original=plot("kale"),def=CROPS.kale;
 wetCropPlot(original,def,now,0);advanceCropTiming(original,def,now+30000);
 const world={id:"outside",regions:[],tiles:["GGG","GGG","GGG"],objects:[],items:{},farmLand:[],areaAt:()=>({x:49,y:51}),farmPlots:{"1,1":original}};
 const game={world,player:{},clock:{minutes:360}};const farmTiles=captureFarmPlots(world);
 restoreFarm(game,{farmTiles,gameMinutes:360,farmEstateVersion:1},now+45000);
 advanceFarm(game,now+45000,0);const p=world.farmPlots["1,1"];
 assert.equal(p.growthMs,45000);assert.equal(p.wetUntilMs,now+FULL_MOISTURE_MS);assert.equal(soilMoisture(p,now+45000,0),93);
});
test("a 3×3 sprinkler keeps covered soil moist while other dry soil stays dry",()=>{
 const a=plot("turnip"),b=plot("turnip"),world={farmPlots:{"2,2":a,"4,4":b}},game={clock:{minutes:360},world,featureState:{construction:{furniture:[{kind:"f48",scene:"outside",x:1,y:1}]}}};
 advanceFarm(game,now,0);advanceFarm(game,now+60000,0);
 assert.equal(cropReady(world,a),true);assert.equal(soilMoisture(a,now+60000,0),100);
 assert.equal(b.growthMs,0);assert.equal(soilMoisture(b,now+60000,0),0);
});
