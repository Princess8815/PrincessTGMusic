import test from "node:test";
import assert from "node:assert/strict";
import {rectangleForRadius,advanceFarm} from "../rpg/script/farming.js";
test("hoe radius yields exactly n tiles and chooses closest factor pair",()=>{assert.deepEqual([1,2,3,4,6,9].map(rectangleForRadius),[{width:1,length:1},{width:1,length:2},{width:1,length:3},{width:2,length:2},{width:2,length:3},{width:3,length:3}]);});
test("only watered plots grow once at the new day",()=>{const game={clock:{minutes:1800},farmLastDay:0,world:{farmPlots:{a:{crop:"turnip",growth:0,watered:0,dead:false},b:{crop:"turnip",growth:0,watered:-1,dead:false}}}};advanceFarm(game);assert.equal(game.world.farmPlots.a.growth,1);assert.equal(game.world.farmPlots.b.growth,0);advanceFarm(game);assert.equal(game.world.farmPlots.a.growth,1);});
