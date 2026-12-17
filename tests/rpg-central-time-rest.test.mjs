import test from "node:test";
import assert from "node:assert/strict";
import {calendarAt,advanceActivityClock} from "../rpg/script/calendar.js";
import {worldMinute,centralCivilMinute,WORLD_ZONE} from "../rpg/script/central-world-clock.js";
import {fullyRested,restAt,restTransition} from "../rpg/script/day-transition.js";
const calendar=s=>calendarAt(centralCivilMinute(Date.parse(s)));
test("Central date and seasons roll over at local midnight, not at UTC midnight",()=>{
 assert.equal(WORLD_ZONE,"America/Chicago");
 const before=calendar("2027-03-20T04:59:00Z"),after=calendar("2027-03-20T05:00:00Z");
 assert.deepEqual([before.date,before.season,before.time],[19,"Winter","11:59 PM"]);
 assert.deepEqual([after.date,after.season,after.time],[20,"Spring","12:00 AM"]);
 assert.deepEqual([calendar("2027-12-22T03:00:00Z").date,calendar("2027-12-22T03:00:00Z").season],[21,"Winter"]);
});
test("Central observes daylight saving and skips the missing hour",()=>{
 assert.equal(calendar("2027-03-14T07:59:00Z").time,"1:59 AM");
 assert.equal(calendar("2027-03-14T08:00:00Z").time,"3:00 AM");
 assert.equal(calendar("2027-11-07T06:59:00Z").time,"1:59 AM");
 assert.equal(calendar("2027-11-07T07:00:00Z").time,"1:00 AM");
});
test("personal activity seconds and old save minutes do not determine Willowfin date",()=>{
 const g={clock:{minutes:1559,fraction:0},worldTime:centralCivilMinute(Date.parse("2027-01-01T06:00:00Z"))};
 advanceActivityClock(g.clock,1.2);assert.equal(g.clock.minutes,1560,"legacy timers cross 2 AM without triggering sleep");
 assert.equal(calendarAt(worldMinute(g)).year,2027);assert.equal(calendarAt(worldMinute(g)).time,"12:00 AM");
});
test("rest awards one point to each stat per full second and caps them independently",()=>{
 const limits={maxHealth:10,maxStamina:20};const start={health:9,stamina:16};
 assert.deepEqual(restAt(limits,start,999),start);
 assert.deepEqual(restAt(limits,start,1000),{health:10,stamina:17});
 assert.deepEqual(restAt(limits,start,2000),{health:10,stamina:18});
 assert.deepEqual(restAt(limits,start,8000),{health:10,stamina:20});
 assert.equal(fullyRested({...limits,...restAt(limits,start,3999)}),false);
 assert.equal(fullyRested({...limits,...restAt(limits,start,4000)}),true);
});
test("bed wake waits until both meters are full and saves once without jumping either clock",async()=>{
 const p=new Map();const prev=globalThis.document;
 globalThis.document={getElementById(id){if(!p.has(id))p.set(id,{hidden:true,textContent:"",classList:{add(){},remove(){}}});return p.get(id);}};
 try{let now=0,saves=0;const snapshots=[];const g={active:true,clock:{minutes:2200,fraction:0},worldTime:12345,player:{stats:{health:6,maxHealth:8,stamina:11,maxStamina:14}},vitals:{render({health,stamina}){snapshots.push([health,stamina]);}}};
 const ok=await restTransition(g,{now:()=>now,pause:async ms=>{now+=ms;},persist:async()=>{saves++;return true;}});
 assert.equal(ok,true);assert.equal(saves,1);assert.equal(now,3000);assert.deepEqual(snapshots,[[6,11],[7,12],[8,13],[8,14]]);
 assert.equal(g.clock.minutes,2200);assert.equal(g.worldTime,12345);assert.equal(p.get("rpg-day-transition").hidden,true);
 }finally{globalThis.document=prev;}
});
