import test from "node:test";
import assert from "node:assert/strict";
import {cityResourceTotal,cityResourceRate} from "../script/axolotl-civilisation-resource-display.mjs";
test("city stocks use whole quantities without rounding up resources workers can spend",()=>{
 assert.deepEqual(cityResourceTotal(32.85,100),{text:"32 / 100",exact:"32 / 100",wide:false});
 assert.equal(cityResourceTotal(0.99,100).text,"0 / 100");
 assert.equal(cityResourceTotal(38.9,null).text,"38");
 assert.equal(cityResourceTotal(999999999,1000000000).exact,"999,999,999 / 1,000,000,000");
 assert.equal(cityResourceTotal(999999999,1000000000).text,"999M / 1B");
});
test("whole production rates preserve tiny gains and losses without claiming zero",()=>{
 assert.equal(cityResourceRate(.15),"+9/min");
 assert.equal(cityResourceRate(.08),"+5/min");
 assert.equal(cityResourceRate(-.0001),"−<1/h");
 assert.equal(cityResourceRate(3),"+3/s");
 assert.equal(cityResourceRate(0),"0/s");
});
