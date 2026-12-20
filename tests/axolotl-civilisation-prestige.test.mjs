import test from "node:test";
import assert from "node:assert/strict";
import {advanceCivilisation,restoreCivilisation,serializeCivilisation,startBuilding,startTraining} from "../script/axolotl-civilisation-core.mjs";
import {startResearch} from "../script/axolotl-civilisation-tech.mjs";
import {dispatchDungeon} from "../script/axolotl-civilisation-expeditions.mjs";
import {citySpriteMarkup,cityTier} from "../script/axolotl-civilisation-city-art.mjs";
import {firestorePrestigeBoard,standings,validRankName} from "../script/axolotl-civilisation-rankings.mjs";
const NOW=1000000;
const fixture=()=>restoreCivilisation({landCostVersion:2,buildings:{rallyStation:1,house:1,storehouse:10},
 resources:{food:250,wood:250,stone:250,iron:250,gold:250},huts:8,population:6,
 techPoints:10000,techLevels:{musterGrounds:1,garrisonNetwork:1},troops:{warrior:8}},NOW);
test("five distinct city silhouettes progress from roofs to walls, towers and keep",()=>{
 const levels=[1,3,5,7,9], art=levels.map(level=>citySpriteMarkup(level));
 assert.equal(new Set(art).size,5);
 assert.deepEqual(levels.map(cityTier),[1,2,3,4,5]);
 assert.ok(art[4].length>art[2].length&&art[2].length>art[0].length);
 assert.notEqual(citySpriteMarkup(10,true),citySpriteMarkup(10,false));
});
test("Prestige credits completed offline jobs once, not queued jobs, and retains historical score on save",()=>{
 const v=fixture(), baseline=v.prestige;
 assert.ok(baseline>0);
 assert.ok(startBuilding(v,"hut",NOW));assert.ok(startResearch(v,"agriculture",NOW));
 assert.ok(startTraining(v,"worker",1,1,NOW));
 assert.equal(v.prestige,baseline);
 let replay=restoreCivilisation(JSON.parse(JSON.stringify(serializeCivilisation(v))),NOW+51000);
 advanceCivilisation(replay,NOW+51000);
 assert.equal(replay.prestige,baseline+3+12+1);
 replay=restoreCivilisation(JSON.parse(JSON.stringify(serializeCivilisation(replay))),NOW+51000);
 advanceCivilisation(replay,NOW+90000);
 assert.equal(replay.prestige,baseline+16);
});
test("combat loss does not erase Prestige, and a later win awards it once",()=>{
 const v=fixture(), start=v.prestige;
 assert.ok(dispatchDungeon(v,1,{warrior:1},NOW));advanceCivilisation(v,NOW+60000);
 assert.equal(v.expeditions.lastBattle.won,false);assert.equal(v.prestige,start);
 assert.ok(dispatchDungeon(v,1,{warrior:6},NOW+60000));advanceCivilisation(v,NOW+180000);
 assert.equal(v.expeditions.lastBattle.won,true);assert.ok(v.prestige>start);
 const earned=v.prestige;advanceCivilisation(v,NOW+190000);assert.equal(v.prestige,earned);
});
test("rankings share tied ranks and publish only a confirmed save projection",async()=>{
 assert.deepEqual(standings([{alias:"Aster",prestige:50},{alias:"Reed",prestige:75},{alias:"Moss",prestige:75}]).map(r=>r.rank),[1,1,3]);
 assert.equal(validRankName("<skip>"),false);
 assert.equal(validRankName("Aster Pond"),true);
 const writes=[],ref=()=>({});
 const sdk={collection:ref,doc:ref,setDoc:async(_ref,row)=>writes.push(row),deleteDoc:async()=>writes.push("removed"),serverTimestamp:()=>"server-time"};
 const board=firestorePrestigeBoard(sdk,{},"self");
 await assert.rejects(board.publish("Aster Pond",{uid:"other",prestige:500,townHall:2}));
 await board.publish("Aster Pond",{uid:"self",prestige:500,townHall:2,resources:{wood:100},email:"never sent"});
 assert.deepEqual(writes,[{alias:"Aster Pond",prestige:500,townHall:2,updatedAt:"server-time"}]);
 await board.remove();assert.equal(writes.at(-1),"removed");
});
