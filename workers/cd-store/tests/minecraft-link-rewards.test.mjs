import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {DatabaseSync} from "node:sqlite";
import {awardLinkBonusWithStorage,linkedProfile,paidMembership,linkedMembership,processConfirmedLinkReward,processPendingLinkRewards,linkBonusEnabled,linkProfileEnabled,LINK_BONUS,walletBalance} from "../minecraft-link-rewards.mjs";
import {minecraftSiteLink,minecraftServerProof,minecraftServerProfile,minecraftServerMembership} from "../minecraft-links.mjs";
const t0=1700000000000,secret="a".repeat(64),profileSecret="b".repeat(64);
const J1="1b661044-c145-4687-8266-3550b847e42c",J2="db0804b9-119c-4aac-8f26-a2faf6d57f01",B1="2533274879058350";
const root="projects/fixture/databases/(default)/documents";
const s=stringValue=>({stringValue});
const integer=integerValue=>({integerValue:String(integerValue)});
const schemas=["0007_minecraft_account_links.sql","0008_minecraft_link_rewards.sql","0009_minecraft_bank_slots.sql"].map(f=>readFileSync(new URL("../migrations/"+f,import.meta.url),"utf8")).join("\n");
function firestore(){
 let version=0,hook=null,throwNext=false,lostResponse=false;
 const docs=new Map(),auth=new Map(),commits=[];
 const put=(path,fields)=>docs.set(path,{fields:structuredClone(fields),updateTime:"v"+ ++version});
 const user=(uid="alice",coins=0)=>{put("users/"+uid,{status:s("active"),role:s("user")});if(coins!==null)put("users/"+uid+"/wallets/starCoins",{currency:s("starCoins"),balance:integer(coins),otherField:s("preserve")});auth.set(uid,"active");};
 const read=async p=>structuredClone(docs.get(p)||null);
 const commit=async writes=>{
  if(hook){const f=hook;hook=null;f();}
  if(throwNext){throwNext=false;throw Error("temporary outage");}
  const pathOf=w=>(w.verify||w.update.name).slice(root.length+1);
  for(const w of writes){
   const current=docs.get(pathOf(w)),p=w.currentDocument;
   if(p?.exists!==undefined&&p.exists!==!!current||p?.updateTime!==undefined&&p.updateTime!==current?.updateTime)return false;
  }
  // Writes are applied only after all predicates pass.
  for(const w of writes){
   if(w.verify)continue;
   const path=pathOf(w),old=docs.get(path);
   const next=w.updateMask?{...old?.fields,...w.update.fields}:structuredClone(w.update.fields);
   for(const t of w.updateTransforms||[])next[t.fieldPath]=integer(Number(next[t.fieldPath]?.integerValue||0)+Number(t.increment.integerValue));
   put(path,next);
  }
  commits.push(structuredClone(writes));
  if(lostResponse){lostResponse=false;throw Error("response lost after commit");}
  return true;
 };
 const balance=uid=>walletBalance(docs.get("users/"+uid+"/wallets/starCoins")||null);
 return {docs,auth,commits,put,user,read,commit,root,balance,
  verifyAuth:async uid=>auth.get(uid)||"absent",
  beforeCommit:f=>{hook=f;},throwBefore:()=>{throwNext=true;},throwAfterCommit:()=>{lostResponse=true;}};
}
const award=(fs,uid,edition="java",minecraftId=J1)=>awardLinkBonusWithStorage({...fs,uid,edition,minecraftId,clock:()=>t0});
function d1(){
 const db=new DatabaseSync(":memory:");db.exec(schemas);
 function prepare(sql){return{bind(...args){const stmt=db.prepare(sql);return {
  async first(){return stmt.get(...args)||null;},
  async all(){return {results:stmt.all(...args)};},
  async run(){return {meta:{changes:Number(stmt.run(...args).changes)}};}
 };}};}
 const D1={prepare,async batch(items){db.exec("BEGIN");try{const results=[];for(const item of items)results.push(await item.run());db.exec("COMMIT");return results;}catch(e){db.exec("ROLLBACK");throw e;}}};
 return {db,D1};
}
function integration(){
 const {db,D1}=d1(),fs=firestore();
 const env={ORDERS:D1,STORE_MODE:"live",FIREBASE_PROJECT:"fixture",REWARD_FIREBASE_PROJECT:"fixture",MINECRAFT_LINK_ENABLED:"yes",MINECRAFT_LINK_JAVA:"yes",MINECRAFT_LINK_BEDROCK:"yes",MINECRAFT_LINK_SECRET:secret,MINECRAFT_PROFILE_ENABLED:"yes",MINECRAFT_PROFILE_SECRET:profileSecret};
 let now=t0,sequence=0;
 const getUid=async(_e,token)=>token;
 const site=(uid,action,extra={})=>minecraftSiteLink(env,{idToken:uid,action,...extra},{now,getUid,generateCode:()=>String(++sequence).padStart(32,"0")});
 const proof=(code,id=J1,edition="java")=>minecraftServerProof(env,new Request("https://example.test/minecraft/server-verify",{headers:{Authorization:"Bearer "+secret}}),{code,edition,minecraftId:id,minecraftName:"ActualPlayer"},{now});
 const profile=(id=J1,edition="java",password=profileSecret,extra={},headers={})=>minecraftServerProfile(env,new Request("https://example.test/minecraft/server-profile",{method:"POST",headers:{Authorization:"Bearer "+password,...headers}}),{edition,minecraftId:id,minecraftName:"ActualPlayer",...extra},{storageFactory:async()=>fs});
 const link=async(uid,edition="java",id=J1)=>{const {code}=await site(uid,"issue",{edition});await proof(code,id,edition);return site(uid,"confirm",{edition,minecraftId:id});};
 const queue=()=>db.prepare("SELECT * FROM minecraft_link_reward_queue ORDER BY linked_at,uid").all();
 const process=(uid,edition,id)=>processConfirmedLinkReward(env,uid,edition,id,{now,storageFactory:async()=>fs});
 const schedule=()=>processPendingLinkRewards(env,{now,storageFactory:async()=>fs});
 return {env,db,fs,site,proof,profile,link,queue,process,schedule,advance:ms=>{now+=ms;}};
}
test("verified UID gets exactly 500 in real wallet; no membership multiplier, preserve metadata",async()=>{
 const fs=firestore();fs.user("alice",1000);
 fs.put("users/alice",{status:s("active"),role:s("owner")});
 const r=await award(fs,"alice");
 assert.deepEqual(r,{status:"claimed",awarded:500,balance:1500});
 assert.equal(fs.balance("alice"),1500);
 assert.equal(fs.docs.get("users/alice/wallets/starCoins").fields.otherField.stringValue,"preserve");
 assert.equal(fs.docs.get("users/alice/minecraftLinkRewards/firstLink").fields.amount.integerValue,"500");
 assert.equal(fs.commits[0].length,4);assert.equal(LINK_BONUS,500);
 assert.equal((await award(fs,"alice")).awarded,0);
 assert.equal(fs.balance("alice"),1500);assert.equal(fs.commits.length,1);
});
test("two editions racing, relinking and distinct account reusing either immutable identity never produce a second grant",async()=>{
 const fs=firestore();fs.user("alice",0);fs.user("bob",50);fs.user("carol",10);
 const both=await Promise.all([award(fs,"alice","java",J1),award(fs,"alice","bedrock",B1)]);
 assert.equal(both.reduce((n,r)=>n+(r.awarded||0),0),500);
 assert.equal(fs.balance("alice"),500);
 assert.equal((await award(fs,"alice","java",J2)).awarded,0);
 assert.equal((await award(fs,"bob","java",J1)).status,"used");
 assert.equal((await award(fs,"bob","bedrock",B1)).status,"used");
 assert.equal((await award(fs,"carol","java",J2)).status,"used");
 assert.equal(fs.balance("bob"),50);assert.equal(fs.balance("carol"),10);
 assert.equal([...fs.docs.keys()].filter(p=>p.startsWith("minecraftLinkRewardIdentities/")).length,3);
});
test("same game identity concurrently linked to two distinct UID claims yields only one reward",async()=>{
 const fs=firestore();fs.user("alice",10);fs.user("bob",0);
 const r=await Promise.all([award(fs,"alice"),award(fs,"bob")]);
 assert.equal(r.filter(x=>x.awarded===500).length,1);
 assert.equal(fs.balance("alice")+fs.balance("bob"),510);
 assert.equal(r.filter(x=>x.status==="used").length,1);
});
test("wallet CAS retries concurrent spend or other earnings, existing wallet absent, no balance overwrite",async()=>{
 const fs=firestore();fs.user("alice",1000);
 fs.beforeCommit(()=>fs.put("users/alice/wallets/starCoins",{currency:s("starCoins"),balance:integer(950)}));
 const r=await award(fs,"alice");assert.equal(r.balance,1450);assert.equal(fs.balance("alice"),1450);
 const blank=firestore();blank.user("alice",null);
 assert.equal((await award(blank,"alice")).awarded,500);
 assert.equal(blank.balance("alice"),500);
 const bad=firestore();bad.user("alice",Number.MAX_SAFE_INTEGER);
 await assert.rejects(award(bad,"alice"));assert.equal(bad.commits.length,0);
 bad.put("users/alice/wallets/starCoins",{currency:s("starCoins"),balance:{doubleValue:1.25}});
 await assert.rejects(award(bad,"alice"));assert.equal(bad.commits.length,0);
});
test("Firestore commit succeeded then response was lost: retry finds receipt and cannot duplicate",async()=>{
 const fs=firestore();fs.user("alice",20);fs.throwAfterCommit();
 await assert.rejects(award(fs,"alice"));assert.equal(fs.balance("alice"),520);
 assert.equal((await award(fs,"alice")).awarded,0);assert.equal(fs.balance("alice"),520);
});
test("inactive, archived, unverified or deleted site account cannot get coins",async()=>{
 for(const [status,auth] of [["banned","active"],["archived","active"],["active","inactive"],["active","absent"]]){
  const fs=firestore();fs.user("alice",50);fs.put("users/alice",{status:s(status),role:s("user")});fs.auth.set("alice",auth);
  const r=await award(fs,"alice");assert.ok(["inactive","absent"].includes(r.status));assert.equal(fs.balance("alice"),50);assert.equal(fs.commits.length,0);
 }
});
test("D1 proof alone cannot enqueue or award; confirm queues atomically; disabled flags prevent processing",async()=>{
 const f=integration();f.fs.user("alice",100);
 const {code}=await f.site("alice","issue",{edition:"java"});
 await f.proof(code);assert.equal(f.queue().length,0);assert.equal(f.fs.balance("alice"),100);
 await assert.rejects(f.site("alice","confirm",{edition:"java",minecraftId:J2}),e=>e.status===409);
 assert.equal(f.queue().length,0);
 const result=await f.site("alice","confirm",{edition:"java",minecraftId:J1});
 assert.equal(result.links.length,1);assert.equal(f.queue().length,1);assert.equal(f.fs.balance("alice"),100);
 await f.schedule();assert.equal(f.fs.balance("alice"),100);assert.equal(f.queue().length,1);
 f.env.MINECRAFT_LINK_BONUS_ENABLED="yes";
 await f.schedule();assert.equal(f.queue().length,0);assert.equal(f.fs.balance("alice"),600);
});
test("D1 outbox survives transient Firestore outage and unlink/relink; pending retry is idempotent",async()=>{
 const f=integration();f.fs.user("alice",100);f.fs.user("bob",0);
 await f.link("alice");
 f.env.MINECRAFT_LINK_BONUS_ENABLED="yes";f.fs.throwBefore();
 await f.schedule();assert.equal(f.queue().length,1);assert.equal(f.queue()[0].attempts,1);
 assert.equal(f.fs.balance("alice"),100);
 await f.site("alice","unlink",{edition:"java",minecraftId:J1});
 assert.equal(f.queue().length,1); // immutable verified record outlives mutable link
 f.advance(31000);f.fs.throwAfterCommit();await f.schedule();assert.equal(f.fs.balance("alice"),600);assert.equal(f.queue().length,1);
 f.advance(61000);await f.schedule();assert.equal(f.fs.balance("alice"),600);assert.equal(f.queue().length,0);
 // Simulate relink confirmation with new website account, while grants are
 // temporarily disabled for setup: pending job later confirms no duplicate.
 delete f.env.MINECRAFT_LINK_BONUS_ENABLED;
 await f.link("bob");f.env.MINECRAFT_LINK_BONUS_ENABLED="yes";await f.schedule();
 assert.equal(f.fs.balance("bob"),0);assert.equal(f.queue().length,0);
});
test("private profile route uses separate server credential, no browser access, no forged UID/balance",async()=>{
 const f=integration();f.fs.user("alice",199);
 assert.deepEqual(await f.profile(),{linked:false,starCoins:null,bonusStatus:"disabled"});
 await f.link("alice");
 for(const [secretValue,extra,headers,status] of [[secret,{}, {},403],[profileSecret,{uid:"bob"}, {},400],[profileSecret,{starCoins:999}, {},400],[profileSecret,{}, {Origin:"https://princesstg-creations.com"},403]]){
  await assert.rejects(f.profile(J1,"java",secretValue,extra,headers),e=>e.status===status);
 }
 await assert.rejects(f.profile("d8d5a69e-5b88-3d89-8d35-77c837551d38"),e=>e.status===400);
 assert.deepEqual(await f.profile(),{linked:true,starCoins:199,bonusStatus:"disabled"});
 f.env.MINECRAFT_LINK_BONUS_ENABLED="yes";
 assert.deepEqual(await f.profile(),{linked:true,starCoins:199,bonusStatus:"pending"});
 await f.schedule();assert.deepEqual(await f.profile(),{linked:true,starCoins:699,bonusStatus:"claimed"});
 f.env.MINECRAFT_PROFILE_ENABLED="no";
 await assert.rejects(f.profile(),e=>e.status===503);
});
test("profile does not reveal stale balance after unlink, relink, inactive auth or edition disabled",async()=>{
 const f=integration();f.fs.user("alice",1000);f.fs.user("bob",50);
 await f.link("alice","bedrock",B1);
 assert.deepEqual(await f.profile(B1,"bedrock"),{linked:true,starCoins:1000,bonusStatus:"disabled"});
 f.env.MINECRAFT_LINK_BEDROCK="no";
 await assert.rejects(f.profile(B1,"bedrock"),e=>e.status===503);
 f.env.MINECRAFT_LINK_BEDROCK="yes";
 f.fs.auth.set("alice","inactive");
 assert.deepEqual(await f.profile(B1,"bedrock"),{linked:false,starCoins:null,bonusStatus:"unavailable"});
 f.fs.auth.set("alice","active");
 let changed=false;
 const storage={...f.fs,read:async p=>{
  if(!changed){changed=true;f.db.prepare("DELETE FROM minecraft_links WHERE edition='bedrock' AND minecraft_id=?").run(B1);}
  return f.fs.read(p);
 }};
 assert.deepEqual(await linkedProfile(f.env,{edition:"bedrock",id:B1},{storageFactory:async()=>storage}),{linked:false,starCoins:null,bonusStatus:"disabled"});
});
test("live/sandbox and secret gates fail closed, no environment credentials in browser",()=>{
 const f=integration();f.env.MINECRAFT_LINK_BONUS_ENABLED="yes";
 assert.equal(linkBonusEnabled(f.env),true);assert.equal(linkProfileEnabled(f.env),true);
 f.env.STORE_MODE="test";assert.equal(linkBonusEnabled(f.env),false);assert.equal(linkProfileEnabled(f.env),false);
 f.env.STORE_MODE="live";f.env.REWARD_FIREBASE_PROJECT="other";assert.equal(linkBonusEnabled(f.env),false);assert.equal(linkProfileEnabled(f.env),false);
 f.env.REWARD_FIREBASE_PROJECT="fixture";delete f.env.MINECRAFT_PROFILE_SECRET;assert.equal(linkProfileEnabled(f.env),false);
 const worker=readFileSync(new URL("../worker.js",import.meta.url),"utf8");
 assert.ok(worker.indexOf('url.pathname==="/minecraft/server-profile"')<worker.indexOf('if(!allowed)'));
 const ui=readFileSync(new URL("../../../script/profile-minecraft.js",import.meta.url),"utf8");
 assert.doesNotMatch(ui,/MINECRAFT_PROFILE_SECRET|MINECRAFT_LINK_BONUS_ENABLED/);
});


test("authoritative membership schedule: expired/future/scheduled/legacy, next boundary <=20s",()=>{
 const stamp=t=>({timestampValue:new Date(t).toISOString()});
 const doc=(tier,expiry,grants,legacy)=>({fields:{tier:s(tier),expiresAt:stamp(expiry),...(grants===undefined?{}:{creditGrants:s(JSON.stringify(grants))}),...(legacy===undefined?{}:{legacyUntil:stamp(legacy)})}});
 assert.equal(paidMembership(null,t0).tier,"free");
 assert.equal(paidMembership(doc("marina",t0),t0).tier,"free");
 assert.equal(paidMembership(doc("aqualily",t0+90000),t0).tier,"aqualily");
 let grants=[{id:"one",tier:"flowey",start:t0-1000,end:t0+1000,periods:1},{id:"two",tier:"marina",start:t0+1000,end:t0+90000,periods:1}];
 assert.deepEqual(paidMembership(doc("marina",t0+90000,grants),t0),{tier:"flowey",validUntil:t0+1000});
 assert.equal(paidMembership(doc("marina",t0+90000,grants),t0+1000).tier,"marina");
 assert.equal(paidMembership(doc("marina",t0+90000,[]),t0).tier,"free");
 assert.equal(paidMembership(doc("marina",t0+90000,[],t0+1000),t0).tier,"flowey");
});
test("private membership route verifies link/auth/current actual paid or live complimentary; forged tiers, sandbox and previews cannot grant",async()=>{
 const f=integration();f.fs.user("alice",100);
 const query=(extra={},password=profileSecret,headers={})=>minecraftServerMembership(f.env,new Request("https://example.test/minecraft/server-membership",{headers:{Authorization:"Bearer "+password,...headers}}),{edition:"java",minecraftId:J1,minecraftName:"ActualPlayer",...extra},{now:t0,storageFactory:async()=>f.fs});
 await assert.rejects(query(),e=>e.status===503);
 f.env.MINECRAFT_MEMBERSHIP_ENABLED="yes";
 assert.equal((await query()).tier,"free");await f.link("alice");
 assert.equal((await query()).tier,"free");
 f.fs.put("memberships/alice",{tier:s("aqualily"),expiresAt:{timestampValue:new Date(t0+60000).toISOString()}});
 assert.equal((await query()).tier,"aqualily");
 await assert.rejects(query({tier:"marina"}),e=>e.status===400);
 await assert.rejects(query({},secret),e=>e.status===403);
 await assert.rejects(query({},profileSecret,{Origin:"https://princesstg-creations.com"}),e=>e.status===403);
 f.fs.put("users/alice",{status:s("active"),role:s("owner")});
 assert.equal((await query()).tier,"marina");
 f.fs.put("staffMembershipOverrides/alice",{mode:s("marina")});
 assert.equal((await query()).tier,"aqualily"); // preview cannot elevate paid term
 f.fs.put("staffMembershipOverrides/alice",{mode:s("actual")});
 assert.equal((await query()).tier,"marina");
 f.fs.auth.set("alice","inactive");assert.equal((await query()).tier,"free");
 f.fs.auth.set("alice","active");await f.site("alice","unlink",{edition:"java",minecraftId:J1});assert.equal((await query()).tier,"free");
});


test("verified membership lookup includes paid permanent bank slots even at free tier and excludes revoked/unlinked",async()=>{
 const f=integration();f.fs.user("alice",0);await f.link("alice");f.env.MINECRAFT_MEMBERSHIP_ENABLED="yes";f.env.MINECRAFT_BANK_ENTITLEMENTS_ENABLED="yes";
 const query=()=>linkedMembership(f.env,{edition:"java",id:J1},{now:t0,storageFactory:async()=>f.fs});
 f.db.prepare("INSERT INTO minecraft_bank_slot_orders(id,uid,units,created_at,updated_at,status) VALUES(?,?,?,?,?,?)").run(J2,"alice",3,t0,t0,"paid");
 assert.deepEqual(await query(),{tier:"free",validUntil:t0+20000,extraSlots:150});
 f.db.prepare("UPDATE minecraft_bank_slot_orders SET status='revoked' WHERE id=?").run(J2);
 assert.equal((await query()).extraSlots,0);
 f.db.prepare("UPDATE minecraft_bank_slot_orders SET status='paid' WHERE id=?").run(J2);await f.site("alice","unlink",{edition:"java",minecraftId:J1});
 assert.equal((await query()).extraSlots,0);
});
