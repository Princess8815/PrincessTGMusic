import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {botGame,botAverage,LEVELS,newLeague,leaguePairs,completeLeagueGame,handicap} from "./bowling-modes.mjs";
import {scoreFrames} from "./bowling-core.mjs";
const {scoreGame}=createRequire(import.meta.url)("./bowling-score.cjs");
test("all bot difficulties produce legal variable scores near their assigned average",()=>{for(let i=0;i<LEVELS.length;i++){const [lo,hi]=LEVELS[i];for(let j=0;j<10;j++){const avg=botAverage(i+1);assert.ok(avg>=lo&&avg<=hi);const f=botGame(avg);assert.equal(scoreFrames(f).total,scoreGame(f));}}for(const target of [1,25,75,120,150,200,250,280,290,299,300]){const scores=Array.from({length:300},()=>scoreGame(botGame(target)));const mean=scores.reduce((a,b)=>a+b,0)/scores.length;assert.ok(Math.abs(mean-target)<8);if(target<300)assert.ok(new Set(scores).size>1);}});
test("eight entrants produce 28 unique league pairings and a top-four championship",()=>{const league=newLeague(0,"scratch",150),seen=new Set();for(let round=0;round<7;round++){league.round=round;for(const [a,b] of leaguePairs(league)){const key=[a.id,b.id].sort().join(":");assert.ok(!seen.has(key));seen.add(key);}}assert.equal(seen.size,28);league.round=0;for(let i=0;i<9&&!league.finished;i++)completeLeagueGame(league,300,0);assert.equal(league.qualified.length,4);assert.equal(league.won,true);});
test("handicap uses 90 percent of 220 with no negative allowance",()=>{assert.equal(handicap(150),63);assert.equal(handicap(220),0);assert.equal(handicap(300),0);});
