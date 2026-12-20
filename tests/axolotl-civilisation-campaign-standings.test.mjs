import test from "node:test";
import assert from "node:assert/strict";
import {createSoloAi} from "../script/axolotl-civilisation-solo-ai.mjs";
import {campaignStandings} from "../script/axolotl-civilisation-campaign-standings.mjs";
test("the entire NPC roster ranks alongside the player with equal scores sharing rank",()=>{
 const rivals=createSoloAi("easy",100000).rivals;
 rivals.forEach((npc,i)=>{npc.prestige=i===0?200:i===1?100:0;});
 const rows=campaignStandings(100,rivals);
 assert.equal(rows.length,rivals.length+1);
 assert.equal(rows[0].id,rivals[0].id);
 assert.equal(rows[1].mine,true);
 assert.equal(rows[1].rank,2);
 assert.equal(rows[2].rank,2);
 assert.equal(rows[3].rank,4);
 assert.ok(rows.slice(3).every(row=>row.rank===4));
});
