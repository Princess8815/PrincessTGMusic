import test from "node:test";
import assert from "node:assert/strict";
import {captureFarmPlots,restoreFarm} from "../rpg/script/farming.js";
test("tilled empty and planted plots survive both old and new save formats",()=>{const farmPlots={"2,3":{crop:null,growth:0,watered:-1,dead:false},"4,5":{crop:"turnip",growth:2,watered:0,dead:false}};const world={regions:[{id:"farm",startX:0,endX:8,startY:0,endY:8}],tiles:Array(8).fill("GGGGGGGG"),objects:[],items:{},farmPlots};const game={world,player:{}};const farmTiles=captureFarmPlots(world);restoreFarm(game,{farmTiles,gameMinutes:360});assert.deepEqual(world.farmPlots,farmPlots);restoreFarm(game,{farmPlots,gameMinutes:360});assert.deepEqual(world.farmPlots,farmPlots);});
