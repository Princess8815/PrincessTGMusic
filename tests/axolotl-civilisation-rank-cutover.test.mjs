import test from "node:test";
import assert from "node:assert/strict";
import {NORMAL_SOLO_AUTHORITY,resolveNormalSolo} from "../script/axolotl-civilisation-rank-cutover.mjs";
test("normal Solo activates authority without overwriting a legacy snapshot",async()=>{
 assert.equal(NORMAL_SOLO_AUTHORITY,true);
 const authority={read:async()=>({ok:true,campaign:{revision:2}})};
 const result=await resolveNormalSolo({authority,loadLegacy:async()=>{throw Error("do not open legacy");}});
 assert.equal(result.kind,"authority");assert.equal(result.session,authority);
});
test("a verified read failure cannot switch the user to a different city",async()=>{
 const authority={read:async()=>({ok:false,message:"temporary outage"})};
 await assert.rejects(resolveNormalSolo({authority,loadLegacy:async()=>{throw Error("do not open legacy");}}),/temporary outage/);
 assert.deepEqual(await resolveNormalSolo({authority,forceLegacy:true,loadLegacy:async()=>"saved"}),{kind:"legacy",saved:"saved"});
 assert.deepEqual(await resolveNormalSolo({authority:{read:async()=>({ok:true,campaign:null})},loadLegacy:async()=>null}),{kind:"empty"});
});
