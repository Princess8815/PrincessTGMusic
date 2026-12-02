
import test from "node:test";
import assert from "node:assert/strict";
import {newGame,step,replay,rollRewards,fruiterDenominator,difficulty,dropKind,hardDropKind,hungerLimit} from "../../../script/apple-catcher-core.mjs";
test("replay matches the browser simulation, including a lost run",()=>{
 let s=newGame(42,1),moves=[];const start=s;while(!s.done&&s.tick<300){const t=s.tick+1,target=Math.floor(t/20)%5;if(target!==s.target)moves.push([t,target]);s=step(s,target).state;}
 assert.deepEqual(replay(start,s.tick,moves).state,s);
 assert.throws(()=>replay(start,400,[]));assert.throws(()=>replay(start,2,[[1,5]]));
});
test("fresh apple earns one point; misses and rotten catches cost lives",()=>{
 const a={lane:2,born:0,due:1,rotten:false},s={...newGame(7,1),apples:[a]};
 assert.equal(step(s).state.score,1);assert.equal(step(s).catches.length,1);
 assert.equal(step({...s,apples:[{...a,lane:0}]}).state.lives,2);
 assert.equal(step({...s,apples:[{...a,rotten:true}]}).state.lives,2);
 assert.equal(step({...s,apples:[{...a,rotten:true,lane:0}]}).state.lives,3);
});
test("milestones and increasingly likely Fruiter",()=>{
 assert.deepEqual(rollRewards([{score:49,tick:1}],n=>n-1),[]);
 assert.deepEqual(rollRewards([{score:50,tick:1}],n=>n===5?0:n-1),["appey"]);
 assert.deepEqual(rollRewards([{score:25000,tick:1}],n=>n-1),["apple-tree-basket"]);
 assert.deepEqual(rollRewards([{score:1,tick:1}],()=>0),["fruiter"]);
 assert.equal(fruiterDenominator(0),10000);assert.ok(fruiterDenominator(600)<10000);assert.equal(difficulty(600),1);
});
test("a perfect solver can reach 1,000 without impossible overlapping arrivals",()=>{
 let s=newGame(42,1);while(!s.done&&s.score<1000&&s.tick<100000){
 const a=s.apples[0];let t=s.target;
 if(a)t=a.rotten?(a.lane+1)%5:a.lane;
 s=step(s,t).state;
 }assert.equal(s.score,1000);assert.equal(s.lives,3);
});

test("Appey rolls on every fresh catch at score 50 and above, with one unlock per batch",()=>{
 const eligible=[49,50,51,52,73,74,75].map(score=>({score,tick:100}));
 let rolls=0;
 const found=rollRewards(eligible,n=>n===5?(++rolls===6?0:4):n-1);
 assert.equal(rolls,6);
 assert.deepEqual(found,["appey"]);
 assert.deepEqual(rollRewards(eligible,n=>n===5?0:n-1),["appey"]);
 assert.deepEqual(rollRewards([{score:49,tick:1}],n=>n===5?0:n-1),[]);
});

test("continuous replay and stackable bonuses",()=>{
 let s=newGame(123,4),moves=[];const start=s;
 while(!s.done&&s.tick<250){const t=s.tick+1,target=49+(t*17)%503;if(target!==s.target)moves.push([t,target]);s=step(s,target).state;}
 assert.deepEqual(replay(start,s.tick,moves).state,s);
 const drop=kind=>({x:300,y:321,vx:0,vy:8,kind});
 s={...newGame(4,4),nextSpawn:999,apples:[drop("double"),drop("double"),drop("life"),drop("apple")]};
 s=step(s).state;assert.equal(s.multiplier,4);assert.equal(s.score,4);assert.equal(s.lives,4);
});
test("rim collision deflects, missed bonus is harmless, frenzy protects and pauses",()=>{
 const s={...newGame(3,4),nextSpawn:999};
 let r=step({...s,apples:[{x:345,y:301,vx:0,vy:12,kind:"apple"}]}).state;
 assert.ok(r.apples[0].vx>0);assert.equal(r.score,0);
 r=step({...s,apples:[{x:30,y:409,vx:0,vy:8,kind:"double"}]}).state;assert.equal(r.lives,3);
 r=step({...s,apples:[{x:300,y:321,vx:0,vy:8,kind:"frenzy"}]}).state;
 assert.equal(r.frenzyUntil-r.tick,200);assert.equal(r.recoveryUntil-r.frenzyUntil,40);
 r=step({...r,apples:[{x:30,y:409,vx:0,vy:8,kind:"apple"}]}).state;assert.equal(r.lives,3);
 r=step({...r,tick:r.frenzyUntil-1,nextSpawn:r.frenzyUntil,apples:[]}).state;assert.equal(r.apples.length,0);assert.equal(r.nextSpawn,r.recoveryUntil);
 assert.deepEqual(rollRewards([{score:25002,previousScore:24998,tick:1}],n=>n-1),["apple-tree-basket"]);
});

test("v3 harmless misses, rotten catches and tax penalties",()=>{
 const drop=(kind,x=300,y=321)=>({x,y,vx:0,vy:8,kind});
 const s={...newGame(5,3),score:30,multiplier:8,nextSpawn:999};
 assert.equal(step({...s,apples:[drop("apple",30,409)]}).state.lives,3);
 assert.equal(step({...s,apples:[drop("rotten")]}).state.lives,2);
 assert.equal(step({...s,apples:[drop("half")]}).state.multiplier,4);
 assert.equal(step({...s,multiplier:1,apples:[drop("half")]}).state.multiplier,1);
 const taxed=step({...s,apples:[drop("taxes")]}).state;
 assert.equal(taxed.taxUntil-taxed.tick,200);
 assert.ok(step(taxed).state.apples.some(a=>a.kind==="tax"));
 const penalty=step({...s,apples:[drop("tax")]});assert.equal(penalty.state.score,22);assert.equal(penalty.catches.length,0);
 assert.equal(step({...s,score:2,apples:[drop("tax")]}).state.score,0);
 assert.equal(step({...s,apples:[drop("tax",30,409)]}).state.score,30);
 const legacy={...newGame(5,2),nextSpawn:999,apples:[drop("apple",30,409)]};assert.equal(step(legacy).state.lives,2);
});

test("v4 drop balance and multiplier-based bonus points",()=>{
 const counts=tick=>{const out={};for(let i=0;i<1000;i++){const k=dropKind(i,tick);out[k]=(out[k]||0)+1;}return out;};
 const early=counts(0),late=counts(15000);
 assert.equal(early.life,2);assert.equal(early.double,40);assert.equal(early.half,40);assert.ok(late.rotten>early.rotten);
 const drop=kind=>({x:300,y:321,vx:0,vy:8,kind});const s={...newGame(5,4),multiplier:4,nextSpawn:999};
 const bonus=step({...s,apples:[drop("axolotl"),drop("golden")]});assert.equal(bonus.state.score,440);assert.ok(bonus.catches.every(c=>c.bonus));
 assert.equal(step({...s,apples:[drop("life-loss")]}).state.lives,2);
 assert.equal(step({...s,frenzyUntil:200,apples:[drop("life-loss")]}).state.lives,3);
 assert.deepEqual(rollRewards([{score:25000,previousScore:24900,tick:1,bonus:true}],()=>0),["apple-tree-basket"]);
});

test("v5 harvest timer, hazard wave and difficulty",()=>{
 const drop=(kind,x=300,y=321)=>({x,y,vx:0,vy:8,kind});
 const s={...newGame(5,5),nextSpawn:999,nextHazard:999,hunger:1};
 assert.equal(step(s).state.lives,2);
 assert.equal(step({...s,apples:[drop("apple")]}).state.lives,3);
 assert.equal(step({...s,apples:[drop("apple")]}).state.hunger,hungerLimit(1));
 assert.equal(step({...s,frenzyUntil:200,recoveryUntil:240}).state.lives,3);
 assert.equal(step({...s,hunger:100,apples:[drop("apple",30,409)]}).state.lives,3);
 assert.equal(step({...s,hunger:100,multiplier:64,apples:[drop("double")]}).state.multiplier,64);
 const wave=step({...s,hunger:100,nextHazard:1}).state.apples;
 assert.equal(wave.length,3);assert.equal(wave.filter(a=>a.kind==="rotten").length,2);
 const count=t=>Array.from({length:1000},(_,i)=>hardDropKind(i,t)).filter(k=>k==="rotten").length;
 assert.ok(count(12000)>count(0));assert.equal(hungerLimit(99999),70);
});

test("v6 frenzy ends without clearing airborne drops or delaying ordinary spawns",()=>{
 const s={...newGame(8,6),nextSpawn:999,nextHazard:999,apples:[{x:300,y:321,vx:0,vy:8,kind:"frenzy"},{x:150,y:100,vx:0,vy:5,kind:"rotten"}]};
 const active=step(s).state;assert.equal(active.frenzyUntil-active.tick,200);assert.equal(active.recoveryUntil,active.frenzyUntil);assert.ok(active.apples.some(a=>a.kind==="rotten"));
 const end=step({...active,tick:active.frenzyUntil-1,nextSpawn:active.frenzyUntil,apples:[{x:200,y:100,vx:0,vy:5,kind:"frenzy-apple"}]}).state;
 assert.ok(end.apples.some(a=>a.kind==="frenzy-apple"));assert.ok(end.apples.length>=2);assert.ok(end.nextSpawn-end.tick<40);
});
