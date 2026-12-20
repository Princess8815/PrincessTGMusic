import test from "node:test";
import assert from "node:assert/strict";
import {achievementRows} from "../script/axolotl-civilisation-achievements.mjs";
import {barbarianTile} from "../script/axolotl-civilisation-world-map.mjs";
const rows=input=>Object.fromEntries(achievementRows(input).map(row=>[row.id,row]));

test("an empty campaign earns nothing and exposes stable save-safe IDs",()=>{
 const all=achievementRows();
 assert.equal(new Set(all.map(row=>row.id)).size,all.length);
 assert.ok(all.every(r=>/^[-a-z]{1,32}$/.test(r.id)&&r.title&&r.description&&r.need>0&&!r.earned&&r.count<r.need));
 assert.ok(all.some(r=>r.group==="achievement")&&all.some(r=>r.group==="milestone"));
});

test("progress prefers live active city, combines city economy, and dedupes shared tech",()=>{
 const capital={population:55,prestige:400,buildings:{townHall:2,farm:10},techLevels:{agriculture:4,archery:1},troops:{worker:33}};
 const active={population:49,prestige:689,buildings:{townHall:10,quarry:10},techLevels:{agriculture:6,archery:2},troops:{worker:58},expeditions:{march:{troops:{archer:9}}}};
 const data={capital,active,empire:{active:2,cities:[{id:2,state:{population:0}}]}};
 const before=JSON.stringify(data), b=rows(data);
 assert.equal(JSON.stringify(data),before);
 for(const id of ["busy-burrow","fieldwork","pond-renowned","mustered-gills","two-ponds","stone-and-banner"])
   assert.equal(b[id].earned,true,id);
 assert.equal(b["scholarly-pond"].count,8);
 assert.equal(b["scholarly-pond"].earned,false);
});

test("campaign objectives use confirmed outcomes and distinguish conquest site types",()=>{
 const npc=Array.from({length:60},(_,i)=>"b"+(i+1)).find(id=>barbarianTile(id)?.level===10);
 const data={capital:{expeditions:{lastResource:{completedAt:100,loot:{wood:20}}}},roster:[{id:1},{id:2,npc},{id:3,ancient:"ancient-12-1"}],attacksWon:13,allied:true,victory:{at:100}};
 const b=rows(data);
 for(const id of ["seasoned-commander","valley-haul","allied-ponds","barbarian-banner","frontier-crown","historic-banner","ancient-victory"])
   assert.equal(b[id].earned,true,id);
 assert.equal(rows({active:{expeditions:{lastResource:{at:10,homeAt:15}}}})["valley-haul"].earned,false);
});
