import test from "node:test";
import assert from "node:assert/strict";
import {debitVillageCoins} from "../grove-purchase.mjs";
const slot=(n)=>({mapValue:{fields:{id:{stringValue:"coin"},quantity:{integerValue:String(n)}}}});
test("village coins are taken from unlocked inventory stacks only",()=>{const original=[slot(1000),slot(2000)];const result=debitVillageCoins(original,10,2500);assert.deepEqual(result,[{nullValue:null},slot(500)]);assert.deepEqual(original,[slot(1000),slot(2000)]);});
test("insufficient or locked coins cannot be used",()=>{assert.throws(()=>debitVillageCoins([...Array(10).fill({nullValue:null}),slot(2500)],10,2500),/Not enough village coins/);});
