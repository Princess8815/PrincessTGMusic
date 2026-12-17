import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {DatabaseSync} from "node:sqlite";
import {createVoiceStudioWorker} from "./worker.mjs";

function fixture(){
 const db=new DatabaseSync(":memory:");
 db.exec(readFileSync(new URL("./schema.sql",import.meta.url),"utf8"));
 const wrap=(sql,args=[])=>{
  const stmt=db.prepare(sql);
  return {bind:(...a)=>wrap(sql,a),first:async()=>stmt.get(...args),all:async()=>({results:stmt.all(...args)}),run:async()=>({meta:stmt.run(...args)})};
 };
 const fields=(role,status="active")=>({role:{stringValue:role},status:{stringValue:status}});
 const users={owner:fields("owner"),admin:fields("admin"),marina:fields("user"),ordinary:fields("user"),unverified:fields("user"),archived:fields("user","archived")};
 const worker=createVoiceStudioWorker({lookup:async(_env,uid)=>users[uid],identify:async req=>{
  const uid=req.headers.get("Authorization")?.slice(7);
  if(!users[uid])throw Object.assign(Error("Sign in required"),{status:401});
  return {uid,role:users[uid].role.stringValue,status:users[uid].status.stringValue,email:uid==="unverified"?null:uid+"@example.test"};
 }});
 const opened=[];
 const env={DB:{prepare:wrap},AUDIO:{get:async path=>{opened.push(path);return {body:"audio"};}},DAILY_CHARACTER_LIMIT:"100000"};
 const call=async(uid,path,data)=>worker.fetch(new Request("https://example.test"+path,{method:data?"POST":"GET",headers:uid?{Authorization:"Bearer "+uid}:{},body:data?JSON.stringify(data):undefined}),env);
 const record=(id,actor,script="line")=>db.prepare("INSERT INTO recordings VALUES (?,?,?,?,?,?,?)").run(id,"voice","model",script,Date.now(),actor,"ready");
 return {call,record,db,opened,users};
}
test("only owner grants or revokes; scope requires active regular account and independently verified email",async()=>{
 const {call,db,users}=fixture();
 assert.equal((await call(null,"/access")).status,401);
 for(const uid of ["admin","marina","ordinary"])assert.equal((await call(uid,"/access")).status,403);
 assert.equal((await call("admin","/access/grant",{uid:"marina"})).status,403);
 assert.equal((await call("owner","/access/grant",{uid:"admin"})).status,409);
 assert.equal((await call("owner","/access/grant",{uid:"archived"})).status,409);
 assert.equal((await call("owner","/access/grant",{uid:"missing"})).status,409);
 assert.deepEqual(await (await call("owner","/access/grant",{uid:"marina"})).json(),{ok:true,uid:"marina",enabled:true});
 assert.deepEqual(await (await call("marina","/access")).json(),{kind:"voice_studio"});
 assert.equal(users.marina.role.stringValue,"user");
 assert.equal((await call("marina","/access/grant",{uid:"ordinary"})).status,403);
 assert.equal((await call("owner","/access/grant",{uid:"unverified"})).status,200);
 assert.equal((await call("unverified","/access")).status,403);
 users.marina.status.stringValue="archived";
 assert.equal((await call("marina","/access")).status,403);
 users.marina.status.stringValue="active";
 assert.equal((await call("owner","/access/revoke",{uid:"marina"})).status,200);
 assert.equal((await call("marina","/access")).status,403);
 assert.equal(db.prepare("SELECT count(*) AS total FROM voice_studio_access").get().total,1);
 db.close();
});
test("a scoped account cannot see another person's scripts, reuse their IDs, or reach staff actions",async()=>{
 const {call,record,db,opened}=fixture();
 await call("owner","/access/grant",{uid:"marina"});record("owner-private","owner");record("marina-line","marina");
 assert.deepEqual((await (await call("marina","/recordings")).json()).results.map(a=>a.id),["marina-line"]);
 assert.equal((await call("marina","/audio/owner-private")).status,404);
 assert.equal((await call("marina","/audio/marina-line")).status,200);
 assert.deepEqual(opened,["marina-line.mp3"]);
 assert.equal((await call("marina","/generate",{id:"owner-private",voiceId:"voice",modelId:"model",script:"line"})).status,409);
 assert.deepEqual(await (await call("marina","/generate",{id:"marina-line",voiceId:"voice",modelId:"model",script:"line"})).json(),{id:"marina-line",cached:true});
 for(const [path,payload] of [["/voice-aliases",null],["/song",null],["/recordings/delete",{id:"marina-line"}]])assert.equal((await call("marina",path,payload)).status,403,path);
 assert.equal((await (await call("owner","/recordings")).json()).results.length,2);
 db.close();
});
test("scoped generation checks its own quota inside the database reservation",async()=>{
 const {call,record,db}=fixture();
 await call("owner","/access/grant",{uid:"marina"});
 record("day-one","marina","a".repeat(9999));
 const denied=await call("marina","/generate",{id:"too-much",voiceId:"voice",modelId:"model",script:"12"});
 assert.equal(denied.status,429);
 assert.equal(db.prepare("SELECT id FROM recordings WHERE id='too-much'").get(),undefined);
 db.close();
});
