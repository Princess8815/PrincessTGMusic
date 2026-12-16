"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),factory=require("./easy-death.cjs");
function fixture(){
 let now=1000000;const data=new Map([
 ["users/owner/rpgSaves/character",{state:{features:{characterMode:{difficulty:"easy"}},character:{name:"Axolotl"}}}],
 ["users/owner/wallets/starCoins",{balance:18099}]
 ]);
 function snapshot(path){const obj=data.get(path);return {id:path.split("/").at(-1),exists:obj!==undefined,data:()=>obj,get:key=>key.split(".").reduce((v,p)=>v?.[p],obj)};}
 function ref(path){return {path,collection:id=>ref(path+"/"+id),doc:id=>ref(path+"/"+id),get:async()=>snapshot(path),where:()=>({limit:()=>({get:async()=>({docs:[...data.keys()].filter(k=>k.startsWith(path+"/")).map(snapshot)})})})};}
 const db={collection:ref,runTransaction:async run=>{
  const writes=[];const result=await run({get:async r=>snapshot(r.path),create:(r,v)=>writes.push(()=>{assert(!data.has(r.path));data.set(r.path,v);}),set:(r,v)=>writes.push(()=>data.set(r.path,v)),update:(r,v)=>writes.push(()=>data.set(r.path,{...data.get(r.path),...v}))});
  for(const write of writes)write();return result;
 }};
 const calls=factory({db,onCall:(_,fn)=>fn,FieldValue:{serverTimestamp:()=>now},fail:(code,message)=>{throw Object.assign(new Error(message),{code});},clock:()=>now});
 const req={auth:{uid:"owner"},data:{slot:"character",id:"00000000-0000-0000-0000-000000000001",sceneId:"outside",x:30,y:12}};
 return {calls,req,data,balance:()=>data.get("users/owner/wallets/starCoins").balance,advance:n=>now+=n};
}
test("debit and claim are idempotent, exact, and separate from client amounts",async()=>{
 const {calls,req,balance}=fixture();req.data.coins=999999999;
 const d=await calls.dropRpgEasyDeathCoins(req);assert.equal(d.grave.coins,180);assert.equal(balance(),17919);
 const retry=await calls.dropRpgEasyDeathCoins(req);assert.deepEqual(retry,d);assert.equal(balance(),17919);
 const active=await calls.listRpgEasyDeathGraves(req);assert.deepEqual(active,{graves:[d.grave]});
 assert.deepEqual(await calls.reclaimRpgEasyDeathCoins(req),{ok:true});assert.equal(balance(),18099);
 assert.deepEqual(await calls.reclaimRpgEasyDeathCoins(req),{ok:true});assert.equal(balance(),18099);
 assert.deepEqual(await calls.listRpgEasyDeathGraves(req),{graves:[]});
});
test("other accounts, slots, and difficulties cannot use or refund escrow",async()=>{
 const {calls,req,data,balance}=fixture();
 await assert.rejects(calls.dropRpgEasyDeathCoins({...req,auth:null}),{code:"unauthenticated"});
 await assert.rejects(calls.dropRpgEasyDeathCoins({...req,data:{...req.data,slot:"../character"}}),{code:"invalid-argument"});
 await assert.rejects(calls.reclaimRpgEasyDeathCoins({...req,auth:{uid:"other"}}),{code:"failed-precondition"});
 data.get("users/owner/rpgSaves/character").state.features.characterMode.difficulty="normal";
 await assert.rejects(calls.dropRpgEasyDeathCoins(req),{code:"failed-precondition"});assert.equal(balance(),18099);
});
test("expiry is server-timed; expired receipts cannot pay out or redebit",async()=>{
 const {calls,req,balance,advance}=fixture();await calls.dropRpgEasyDeathCoins(req);
 advance(300000);assert.deepEqual(await calls.reclaimRpgEasyDeathCoins(req),{ok:false});
 assert.deepEqual(await calls.dropRpgEasyDeathCoins(req),{grave:null});assert.equal(balance(),17919);
 assert.deepEqual(await calls.listRpgEasyDeathGraves(req),{graves:[]});
});
