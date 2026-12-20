import assert from "node:assert/strict";
import test from "node:test";
import {firestoreWalletReader,readCivilisationWallet} from "../script/axolotl-civilisation-wallet.mjs";

test("reads only the signed-in player's shared wallet from the server",async()=>{
  const db={},path=["users","test-user","wallets","starCoins"];
  const sdk={doc:(actual,...parts)=>{assert.equal(actual,db);assert.deepEqual(parts,path);return parts;},
    getDocFromServer:async ref=>{assert.deepEqual(ref,path);return {exists:()=>true,data:()=>({balance:431})};}};
  assert.equal(await firestoreWalletReader(sdk,db)("test-user"),431);
  sdk.getDocFromServer=async()=>({exists:()=>false});
  assert.equal(await firestoreWalletReader(sdk,db)("test-user"),0);
  sdk.getDocFromServer=async()=>({exists:()=>true,data:()=>({balance:"431"})});
  await assert.rejects(firestoreWalletReader(sdk,db)("test-user"),/verified/);
});
test("a network error or missing shop route leaves real balance visible but transactions blocked",async()=>{
  for(const error of [new TypeError("Failed to fetch"),Object.assign(Error("Not found"),{status:404})]){
    const state=await readCivilisationWallet(async()=>{throw error;},async()=>680);
    assert.equal(state.balance,680);assert.equal(state.available,false);
    assert.match(state.status,/Purchases and item use are unavailable/);
  }
});
test("confirmed shop state wins and auth failures never fall back",async()=>{
  const noFallback=()=>assert.fail("Unexpected fallback");
  assert.deepEqual(await readCivilisationWallet(async()=>({balance:2,meta:{}}),noFallback),{balance:2,meta:{},available:true});
  await assert.rejects(readCivilisationWallet(async()=>{throw Object.assign(Error("Denied"),{status:403});},noFallback),/Denied/);
});
test("two unavailable sources are not interpreted as zero coins",async()=>{
  const offline=async()=>{throw new TypeError("Failed to fetch");};
  assert.equal((await readCivilisationWallet(offline,offline)).balance,null);
});
