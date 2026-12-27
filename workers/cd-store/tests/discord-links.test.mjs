import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {DatabaseSync} from "node:sqlite";
import {discordSiteLink,cleanupDiscordLinks} from "../discord-links.mjs";
const sql=readFileSync(new URL("../migrations/0008_discord_account_links.sql",import.meta.url),"utf8");
function fixture(){
 const db=new DatabaseSync(":memory:");db.exec(sql);
 function prepare(q){return {bind(...args){const s=db.prepare(q);return{async first(){return s.get(...args)||null;},async all(){return {results:s.all(...args)};},async run(){return {meta:{changes:Number(s.run(...args).changes)}};}};}};}
 const ORDERS={prepare,async batch(items){db.exec("BEGIN");try{const out=[];for(const x of items)out.push(await x.run());db.exec("COMMIT");return out;}catch(e){db.exec("ROLLBACK");throw e;}}};
 const env={ORDERS,STORE_MODE:"live",FIREBASE_PROJECT:"test",REWARD_FIREBASE_PROJECT:"test",DISCORD_LINK_ENABLED:"yes",DISCORD_CLIENT_ID:"158251234567890123",DISCORD_PUBLIC_PKCE:"yes"};
 let now=1700000000000,seq=0,requests=[],id="123456789012345678";
 const getUid=async(_,token)=>{if(!["alice","bob"].includes(token))throw Object.assign(Error("Auth required"),{status:401});return token;};
 const fetcher=async(url,init)=>{requests.push({url,init});if(url.endsWith("/token"))return Response.json({access_token:"example-token-not-real",token_type:"Bearer",scope:"identify"});if(url.endsWith("/users/@me"))return Response.json({id,username:"verified-user"});return new Response(null,{status:204});};
 const call=(uid,action,data={})=>discordSiteLink(env,{idToken:uid,action,...data},{now,getUid,fetcher,generate:()=>String(++seq).padStart(64,"0")});
 return {db,env,call,requests,advance:n=>now+=n,now:()=>now};
}
const rejected=(p,status)=>assert.rejects(p,e=>e.status===status);
test("identity only, explicit confirmation, private state, PKCE exchange and no stored token",async()=>{
 const f=fixture(),start=await f.call("alice","start");const u=new URL(start.url);
 assert.equal(u.origin,"https://discord.com");assert.equal(u.searchParams.get("scope"),"identify");assert.equal(u.searchParams.get("code_challenge_method"),"S256");assert.equal(u.searchParams.get("state"),start.state);
 const d=f.db.prepare("SELECT * FROM discord_link_challenges").get();assert.notEqual(d.state_hash,start.state);assert(!start.url.includes(d.verifier));
 await rejected(f.call("bob","finish",{state:start.state,code:"validcode"}),409);
 await rejected(f.call("alice","confirm",{discordId:"123456789012345678"}),409);
 const proof=await f.call("alice","finish",{state:start.state,code:"validcode"});assert.equal(proof.link,null);assert.equal(proof.pending.name,"verified-user");assert.equal(f.requests[0].init.body.get("code_verifier"),d.verifier);assert.equal(f.requests[0].init.body.has("client_secret"),false);assert.equal(f.requests[0].init.redirect,"error");assert.equal(f.requests[2].url.endsWith("/revoke"),true);
 assert.equal(f.db.prepare("SELECT verifier FROM discord_link_challenges").get().verifier,"");
 await rejected(f.call("alice","finish",{state:start.state,code:"validcode"}),409);
 await rejected(f.call("alice","confirm",{discordId:"888888888888888888"}),409);assert.equal((await f.call("alice","confirm",{discordId:proof.pending.id})).link.name,"verified-user");
 assert.equal(f.db.prepare("SELECT * FROM discord_links").get().access_token,undefined);
});
test("readiness, account isolation, duplicate identity, expiry, unlink, cleanup",async()=>{
 const f=fixture();delete f.env.DISCORD_LINK_ENABLED;assert.equal((await f.call("alice","status")).available,false);await rejected(f.call("alice","start"),503);
 f.env.DISCORD_LINK_ENABLED="yes";const a=await f.call("alice","start");await rejected(f.call("alice","start"),409);f.advance(601000);await rejected(f.call("alice","finish",{state:a.state,code:"validcode"}),409);
 const s=await f.call("alice","start");await f.call("alice","finish",{state:s.state,code:"validcode"});await f.call("alice","confirm",{discordId:"123456789012345678"});
 const b=await f.call("bob","start");await rejected(f.call("bob","finish",{state:b.state,code:"validcode"}),409);assert.equal((await f.call("bob","unlink",{discordId:"123456789012345678"})).link,null);assert.equal((await f.call("alice","status")).link.name,"verified-user");
 f.advance(86500000);await cleanupDiscordLinks(f.env,{now:f.now(),account:async()=>null});assert.equal((await f.call("alice","status")).link,null);
});

