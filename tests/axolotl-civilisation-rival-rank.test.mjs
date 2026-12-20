import test from "node:test";
import assert from "node:assert/strict";
import {createSoloAi,restoreSoloAi,advanceSoloAi,adjustSoloRivalHonor} from "../script/axolotl-civilisation-solo-ai.mjs";

test("NPC prestige grows with development and Honor persists independent of troop strength",()=>{
 const start=10_000,ai=createSoloAi("normal",start), rival=ai.rivals[0];
 assert.equal(rival.prestige,0);assert.equal(rival.honor,0);
 advanceSoloAi(ai,start+3*60000);
 assert.ok(rival.prestige>0);
 assert.equal(adjustSoloRivalHonor(ai,rival.id,55),55);
 const restored=restoreSoloAi(JSON.parse(JSON.stringify(ai)),"normal",start+3*60000).rivals[0];
 assert.equal(restored.honor,55);assert.equal(restored.prestige,rival.prestige);
 assert.equal(adjustSoloRivalHonor(ai,rival.id,-90),-55);assert.equal(rival.honor,0);
});
