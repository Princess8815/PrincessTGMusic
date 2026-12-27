import {test} from "node:test";
import assert from "node:assert/strict";
import {minecraftSidebar,starCoinBalance} from "../minecraft-sidebar.mjs";
const secret="b".repeat(64),ids=["1b661044-c145-4687-8266-3550b847e42c","db0804b9-119c-4aac-8f26-a2faf6d57f01","f0a1b2c3-aabb-4aab-8dde-f0a1b2c3d4e5"];
function fixture(){
 const rows=new Map([[ids[0],{uid:"alice",linked_at:10}],[ids[1],{uid:"bob",linked_at:20}]]);
 const wallet=n=>({updateTime:"now",fields:{currency:{stringValue:"starCoins"},balance:{integerValue:String(n)}}});
 const docs=new Map([["users/alice",{fields:{status:{stringValue:"active"}}}],["users/bob",{fields:{status:{stringValue:"active"}}}],["users/alice/wallets/starCoins",wallet(123456789)],["users/bob/wallets/starCoins",wallet(45)]]);
 const reads=[],authCalls=[];
 const env={ORDERS:{prepare(sql){assert.match(sql,/edition='java' AND minecraft_id=\?/);return{bind(id){return{first:async()=>rows.get(id)||null};}};}},STORE_MODE:"live",FIREBASE_PROJECT:"fixture",REWARD_FIREBASE_PROJECT:"fixture",MINECRAFT_LINK_ENABLED:"yes",MINECRAFT_LINK_JAVA:"yes",MINECRAFT_LINK_SECRET:"a".repeat(64),MINECRAFT_SIDEBAR_ENABLED:"yes",MINECRAFT_SIDEBAR_SECRET:secret};
 const req=(key=secret,origin)=>new Request("https://example.test/minecraft/server-sidebar",{headers:{Authorization:"Bearer "+key,...origin&&{Origin:origin}}});
 const storageFactory=async()=>({verifyAuth:async uid=>{authCalls.push(uid);return true;},read:async path=>{reads.push(path);return docs.get(path)||null;}});
 const lookup=(id=ids[0],request=req(),input={edition:"java",minecraftId:id},opts={})=>minecraftSidebar(env,request,input,{storageFactory,...opts});
 return {rows,docs,reads,authCalls,env,req,lookup,storageFactory};
}
test("two authenticated Java identities receive only their actual authoritative balances",async()=>{
 const f=fixture();
 assert.deepEqual(await f.lookup(ids[0]),{status:"linked",starCoins:123456789});
 assert.deepEqual(f.reads,["users/alice","users/alice/wallets/starCoins"]);
 f.reads.length=0;
 assert.deepEqual(await f.lookup(ids[1]),{status:"linked",starCoins:45});
 assert.deepEqual(f.reads,["users/bob","users/bob/wallets/starCoins"]);
 assert.deepEqual(f.authCalls,["alice","bob"]);
});
test("unlinked identities never query Firebase or reveal website data",async()=>{
 const f=fixture();assert.deepEqual(await f.lookup(ids[2]),{status:"unlinked",starCoins:null});
 assert.equal(f.reads.length,0);assert.equal(f.authCalls.length,0);
});
test("wrong secret, linking secret, origin, extra UID/target/code and offline UUID rejected",async()=>{
 const f=fixture();for(const key of ["","a".repeat(64),"c".repeat(64)])await assert.rejects(f.lookup(ids[0],f.req(key)),e=>e.status===403);
 await assert.rejects(f.lookup(ids[0],f.req(secret,"https://princesstg-creations.com")),e=>e.status===403);
 for(const extra of [{uid:"bob"},{target:ids[1]},{code:"private"},{balance:999},{name:"Bob"}])await assert.rejects(f.lookup(ids[0],f.req(),{edition:"java",minecraftId:ids[0],...extra}),e=>e.status===400);
 await assert.rejects(f.lookup(ids[0],f.req(),{edition:"java",minecraftId:"1b661044-c145-3687-8266-3550b847e42c"}),e=>e.status===400);
 await assert.rejects(f.lookup(ids[0],f.req(),{edition:"bedrock",minecraftId:ids[0]}),e=>e.status===400);
 assert.deepEqual(f.reads,[]);
});
test("disabled flags, non-live environment and reused credential fail closed",async()=>{
 const f=fixture();for(const [k,v] of [["STORE_MODE","sandbox"],["MINECRAFT_LINK_JAVA","no"],["MINECRAFT_SIDEBAR_ENABLED","no"],["MINECRAFT_SIDEBAR_SECRET",f.env.MINECRAFT_LINK_SECRET]]){
  const old=f.env[k];f.env[k]=v;await assert.rejects(f.lookup(),e=>e.status===503);f.env[k]=old;
 }
});
test("wallet missing is zero only when identity and current account are verified",async()=>{
 const f=fixture();f.docs.delete("users/alice/wallets/starCoins");
 assert.deepEqual(await f.lookup(),{status:"linked",starCoins:0});
 f.docs.delete("users/alice");assert.deepEqual(await f.lookup(),{status:"unavailable",starCoins:null});
});
test("disabled/unverified auth, archived account, malformed wallet and outage suppress balance",async()=>{
 const f=fixture();assert.deepEqual(await f.lookup(ids[0],f.req(),undefined,{storageFactory:async()=>({verifyAuth:async()=>false})}),{status:"unavailable",starCoins:null});
 f.docs.get("users/alice").fields.status.stringValue="archived";assert.deepEqual(await f.lookup(),{status:"unavailable",starCoins:null});
 f.docs.get("users/alice").fields.status.stringValue="active";f.docs.get("users/alice/wallets/starCoins").fields.balance.integerValue="-100";
 assert.deepEqual(await f.lookup(),{status:"unavailable",starCoins:null});
 assert.deepEqual(await f.lookup(ids[0],f.req(),undefined,{storageFactory:async()=>{throw Error("offline")}}),{status:"unavailable",starCoins:null});
});
test("unlink and relink race suppress former owner's balance",async()=>{
 const f=fixture();for(const next of [null,{uid:"bob",linked_at:30},{uid:"alice",linked_at:31}]){
  f.rows.set(ids[0],{uid:"alice",linked_at:10});
  const storageFactory=async()=>{const api=await f.storageFactory();return{...api,read:async path=>{const doc=await api.read(path);if(path.endsWith("starCoins")){if(next)f.rows.set(ids[0],next);else f.rows.delete(ids[0]);}return doc;}};};
  assert.deepEqual(await f.lookup(ids[0],f.req(),undefined,{storageFactory}),{status:"unlinked",starCoins:null});
 }
});
test("wallet strict integer safe boundaries; no fabricated amount on invalid data",()=>{
 assert.equal(starCoinBalance(null),0);
 for(const amount of ["-1","NaN","1.5","9007199254740992"])assert.throws(()=>starCoinBalance({updateTime:"x",fields:{balance:{integerValue:amount}}}));
});

