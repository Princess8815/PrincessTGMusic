import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {DatabaseSync} from "node:sqlite";
import {minecraftSiteLink,minecraftServerProof,minecraftLinkAvailability,cleanupMinecraftLinks} from "../minecraft-links.mjs";
const schema=readFileSync(new URL("../migrations/0007_minecraft_account_links.sql",import.meta.url),"utf8")+readFileSync(new URL("../migrations/0008_minecraft_link_rewards.sql",import.meta.url),"utf8");
const secret="a".repeat(64);
const uuid1="1b661044-c145-4687-8266-3550b847e42c",uuid2="db0804b9-119c-4aac-8f26-a2faf6d57f01";
const XUID="2533274879058350";
function fixture(){
 const db=new DatabaseSync(":memory:");db.exec(schema);
 function prepare(sql){return {bind(...args){const stmt=db.prepare(sql);return {
  async first(){return stmt.get(...args)||null;},
  async all(){return {results:stmt.all(...args)};},
  async run(){return {meta:{changes:Number(stmt.run(...args).changes)}};}
 };}};}
 const d1={prepare,async batch(items){db.exec("BEGIN");try{const results=[];for(const item of items)results.push(await item.run());db.exec("COMMIT");return results;}catch(e){db.exec("ROLLBACK");throw e;}}};
 const env={ORDERS:d1,STORE_MODE:"live",FIREBASE_PROJECT:"fixture",REWARD_FIREBASE_PROJECT:"fixture",MINECRAFT_LINK_ENABLED:"yes",MINECRAFT_LINK_JAVA:"yes",MINECRAFT_LINK_BEDROCK:"yes",MINECRAFT_LINK_SECRET:secret};
 let now=1700000000000,sequence=0;
 const getUid=async(_env,token)=>{if(!["alice","bob","carol"].includes(token))throw Object.assign(Error("Not authenticated"),{status:401});return token;};
 const website=(uid,action,extra={})=>minecraftSiteLink(env,{idToken:uid,action,...extra},{now,getUid,generateCode:()=>String(++sequence).padStart(32,"0")});
 const server=(code,id=uuid1,edition="java",password=secret,name="ActualPlayer")=>minecraftServerProof(env,new Request("https://example.test/minecraft/server-verify",{headers:{Authorization:"Bearer "+password}}),{code,edition,minecraftId:id,minecraftName:name},{now});
 const advance=ms=>now+=ms;
 return {env,website,server,advance,db,now:()=>now};
}
const rejects=(promise,status)=>assert.rejects(promise,e=>e.status===status);
test("launch disabled unless explicit service secret and per-edition approval exist",async()=>{
 const f=fixture();delete f.env.MINECRAFT_LINK_SECRET;
 assert.deepEqual(minecraftLinkAvailability(f.env),{java:false,bedrock:false});
 assert.deepEqual((await f.website("alice","status")).links,[]);
 await rejects(f.website("alice","issue",{edition:"java"}),503);
 f.env.MINECRAFT_LINK_SECRET=secret;delete f.env.MINECRAFT_LINK_BEDROCK;
 assert.deepEqual(minecraftLinkAvailability(f.env),{java:true,bedrock:false});
 await rejects(f.website("alice","issue",{edition:"bedrock"}),503);
 f.env.STORE_MODE="test";
 assert.deepEqual(minecraftLinkAvailability(f.env),{java:false,bedrock:false});
});
test("website can never prove ownership by supplying a username or Minecraft ID",async()=>{
 const f=fixture();const request=await f.website("alice","issue",{edition:"java",minecraftId:uuid1,minecraftName:"Forged"});
 const status=await f.website("alice","status");
 assert.equal(status.pending[0].verified,false);assert.equal(status.pending[0].minecraftId,null);
 assert.equal(status.pending[0].code,undefined);assert.equal(status.pending[0].challenge_hash,undefined);
 const hash=f.db.prepare("SELECT challenge_hash FROM minecraft_link_challenges").get().challenge_hash;
 assert.notEqual(hash,request.code);assert.equal(hash.length,64);
 await rejects(f.website("alice","confirm",{edition:"java",minecraftId:uuid1}),409);
 await rejects(f.website("alice","prove",{edition:"java",code:request.code,minecraftId:uuid1}),400);
 await rejects(f.server(request.code,uuid1,"java","b".repeat(64)),403);
 await rejects(minecraftSiteLink(f.env,{action:"status",idToken:"forged-token"}),401);
 await rejects(minecraftServerProof(f.env,new Request("https://example.test/minecraft/server-verify",{headers:{Origin:"https://princesstg-creations.com",Authorization:"Bearer "+secret}}),{code:request.code,edition:"java",minecraftId:uuid1,minecraftName:"ActualPlayer"}),403);
 assert.equal((await f.website("alice","status")).links.length,0);
});
test("valid Java proof requires explicit confirmation and protects wrong-player confirmation",async()=>{
 const f=fixture(),{code}=await f.website("alice","issue",{edition:"java"});
 assert.deepEqual(await f.server(code),{accepted:true});
 assert.equal((await f.website("alice","status")).links.length,0);
 assert.equal((await f.website("alice","status")).pending[0].name,"ActualPlayer");
 await rejects(f.website("alice","confirm",{edition:"java",minecraftId:uuid2}),409);
 await rejects(f.website("bob","confirm",{edition:"java",minecraftId:uuid1}),409);
 await rejects(f.server(code,uuid2),409);
 assert.deepEqual(await f.server(code),{accepted:true}); // idempotent trusted server retry
 const result=await f.website("alice","confirm",{edition:"java",minecraftId:uuid1});
 assert.equal(result.links[0].minecraftId,uuid1);assert.equal(result.links[0].name,"ActualPlayer");
 assert.deepEqual(result.pending,[]);
 await rejects(f.server(code),409);
 await rejects(f.website("alice","issue",{edition:"java"}),409);
});
test("duplicate Minecraft ID never links to a second member even with a separately approved proof",async()=>{
 const f=fixture();const a=await f.website("alice","issue",{edition:"java"}),b=await f.website("bob","issue",{edition:"java"});
 await f.server(a.code);await f.server(b.code);
 await f.website("alice","confirm",{edition:"java",minecraftId:uuid1});
 await rejects(f.website("bob","confirm",{edition:"java",minecraftId:uuid1}),409);
 assert.equal((await f.website("bob","status")).links.length,0);
 // Already linked identity rejected at proof-time for a new attempt.
 const c=await f.website("carol","issue",{edition:"java"});
 await rejects(f.server(c.code),409);
 assert.equal(f.db.prepare("SELECT COUNT(*) AS n FROM minecraft_links").get().n,1);
});
test("expiry, edition mismatch, reissue limits and cancel prevent code replay",async()=>{
 const f=fixture();const a=await f.website("alice","issue",{edition:"java"});
 await rejects(f.server(a.code,XUID,"bedrock"),409);
 await rejects(f.website("alice","issue",{edition:"java"}),429);
 f.advance(30000);
 const b=await f.website("alice","issue",{edition:"java"});
 await rejects(f.server(a.code),409);
 await f.server(b.code);
 f.advance(600000);
 await rejects(f.website("alice","confirm",{edition:"java",minecraftId:uuid1}),409);
 await rejects(f.server(b.code),409);
 const c=await f.website("alice","issue",{edition:"java"});
 await f.website("alice","cancel",{edition:"java"});
 await rejects(f.server(c.code),409);
 await rejects(f.website("alice","issue",{edition:"java"}),429); // cancel cannot evade rate limit
});
test("Bedrock uses XUID, not gamertag or offline Java UUID; both editions may coexist",async()=>{
 const f=fixture();const j=await f.website("alice","issue",{edition:"java"}),b=await f.website("alice","issue",{edition:"bedrock"});
 await rejects(f.server(j.code,"d8d5a69e-5b88-3d89-8d35-77c837551d38"),400);
 await rejects(f.server(b.code,"ActualPlayer","bedrock"),400);
 await rejects(f.server(b.code,"18446744073709551616","bedrock"),400);
 await f.server(j.code);await f.server(b.code,XUID,"bedrock",secret,"Actual Player");
 await f.website("alice","confirm",{edition:"java",minecraftId:uuid1});
 const result=await f.website("alice","confirm",{edition:"bedrock",minecraftId:XUID});
 assert.equal(result.links.length,2);assert.equal(result.links.find(x=>x.edition==="bedrock").name,"Actual Player");
});
test("unlink is authenticated, scoped and invalidates proof reuse; another member may link afterward",async()=>{
 const f=fixture(),{code}=await f.website("alice","issue",{edition:"java"});await f.server(code);await f.website("alice","confirm",{edition:"java",minecraftId:uuid1});
 await rejects(f.website("imposter","unlink",{edition:"java",minecraftId:uuid1}),401);
 await f.website("bob","unlink",{edition:"java",minecraftId:uuid1});
 await f.website("alice","unlink",{edition:"java",minecraftId:uuid2});
 assert.equal((await f.website("alice","status")).links.length,1);
 const result=await f.website("alice","unlink",{edition:"java",minecraftId:uuid1});
 assert.deepEqual(result.links,[]);await rejects(f.server(code),409);
 const b=await f.website("bob","issue",{edition:"java"});await f.server(b.code);await f.website("bob","confirm",{edition:"java",minecraftId:uuid1});
 assert.equal((await f.website("bob","status")).links.length,1);
});
test("scheduled cleanup removes expired proofs and archived/missing accounts but keeps active links",async()=>{
 const f=fixture();for(const [uid,id] of [["alice",uuid1],["bob",uuid2]]){
  const {code}=await f.website(uid,"issue",{edition:"java"});await f.server(code,id);await f.website(uid,"confirm",{edition:"java",minecraftId:id});
 }
 await f.website("carol","issue",{edition:"bedrock"});f.advance(86400000);
 await cleanupMinecraftLinks(f.env,{now:f.now(),account:async(_e,uid)=>uid==="alice"?{status:{stringValue:"archived"}}:{status:{stringValue:"active"}}});
 assert.equal(f.db.prepare("SELECT COUNT(*) AS n FROM minecraft_link_challenges").get().n,0);
 const links=f.db.prepare("SELECT uid FROM minecraft_links").all();assert.deepEqual(links.map(x=>x.uid),["bob"]);
});
test("site HTML has a native accessible Minecraft tab; worker isolates trusted game proof path",()=>{
 const p=readFileSync(new URL("../../../pages/profile.html",import.meta.url),"utf8"),w=readFileSync(new URL("../worker.js",import.meta.url),"utf8"),s=readFileSync(new URL("../../../script/profile-minecraft.js",import.meta.url),"utf8");
 assert.match(p,/id="profile-tab-minecraft".*aria-controls="profile-panel-minecraft"/);
 assert.match(p,/id="profile-panel-minecraft".*aria-labelledby="profile-tab-minecraft"/);
 assert.match(p,/profile-minecraft\.js/);
 assert.ok(w.indexOf('url.pathname==="/minecraft/server-verify"')<w.indexOf('if(!allowed)'));
 assert.ok(w.indexOf('url.pathname==="/minecraft/account-link"')>w.indexOf('if(!allowed)'));
 assert.doesNotMatch(s,/MINECRAFT_LINK_SECRET|innerHTML|localStorage/);
});

