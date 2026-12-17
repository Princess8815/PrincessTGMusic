import test from "node:test";
import assert from "node:assert/strict";
import {fishingInput,restoreGuides} from "../rpg/script/guides.js";
test("fishing guide uses its own saved flag so veteran saves without it still qualify",()=>{
 assert.deepEqual(restoreGuides(["basics","rain"]),["basics","rain"]);
 assert.deepEqual(restoreGuides(["fishing","fishing","retired"]),["fishing"]);
});
test("fishing prompts show only the active input family",()=>{
 assert.match(fishingInput("touch","net"),/Drag/);
 assert.match(fishingInput("playstation","fly"),/Cross \/ R2/);
 assert.match(fishingInput("xbox","harpoon"),/A \/ RT/);
 assert.match(fishingInput("keyboard","fly"),/Space \/ Enter/);
 assert.doesNotMatch(fishingInput("keyboard","rod"),/Space|RT/);
});
