import test from "node:test";
import assert from "node:assert/strict";
import {persistDungeonCheckpoint} from "../rpg/script/dungeon-results.js";
test("declined dungeon save keeps Retry visible and never claims rewards saved",async()=>{
 const status={},retry={};let ok=false,calls=0;
 const game={saves:{status:{textContent:"Permission denied."},flush:async()=>{calls++;return ok;}}};
 assert.equal(await persistDungeonCheckpoint(game,status,retry),false);
 assert.equal(retry.hidden,false);assert.equal(retry.disabled,false);assert.match(status.textContent,/Not saved yet.*Permission denied/);
 ok=true;assert.equal(await persistDungeonCheckpoint(game,status,retry),true);
 assert.equal(calls,2);assert.equal(retry.hidden,true);assert.match(status.textContent,/rewards saved/);
});
