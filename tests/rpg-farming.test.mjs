import test from "node:test";
import assert from "node:assert/strict";
import {rectangleForRadius,advanceFarm,nearestPlantablePlots,CROPS} from "../rpg/script/farming.js";
test("regular cabbage is a level-one spring crop",()=>{assert.equal(CROPS.cabbage.level,1);assert.deepEqual(CROPS.cabbage.seasons,["Spring"]);assert.equal(CROPS.red_cabbage.level>1,true);});
test("hoe radius yields exactly n tiles and chooses closest factor pair",()=>{assert.deepEqual([1,2,3,4,6,9].map(rectangleForRadius),[{width:1,length:1},{width:1,length:2},{width:1,length:3},{width:2,length:2},{width:2,length:3},{width:3,length:3}]);});
test("only watered plots grow once at the new day",()=>{const game={clock:{minutes:1800},farmLastDay:0,world:{farmPlots:{a:{crop:"turnip",growth:0,watered:0,dead:false},b:{crop:"turnip",growth:0,watered:-1,dead:false}}}};advanceFarm(game);assert.equal(game.world.farmPlots.a.growth,1);assert.equal(game.world.farmPlots.b.growth,0);advanceFarm(game);assert.equal(game.world.farmPlots.a.growth,1);});

test("scarce seeds prioritize nearby empty plots over farm-save insertion order",()=>{
 const far={},behind={},front={},occupied={crop:"turnip"},blocked={},nearest={};
 const world={tileSize:10,areaAt:()=>({x:49,y:51}),visualTile:()=>"G",objects:[{x:5,y:5}],farmPlots:{"9,9":far,"5,4":behind,"5,6":front,"6,5":occupied,"5,5":blocked,"4,5":nearest}};
 assert.deepEqual(nearestPlantablePlots(world,{x:52,y:55,facing:"down"}),[nearest,front,behind,far]);
 assert.equal(nearestPlantablePlots(world,{x:55,y:55,facing:"up"})[0],behind);
});
