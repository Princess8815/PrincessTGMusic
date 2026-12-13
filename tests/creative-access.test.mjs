import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {balance,history,reserve,settle,spendingCaps,creditPeriod,initLedger,recordPurchasedCredits,setOwnerAllowance,topupRate,creativeIdentity} from "../workers/ai/creative-access.mjs";
import {publicImages} from "../workers/ai/public-images.mjs";
import {SANDBOX_TEXT} from "../script/creative-sandbox-core.mjs";

const now=Date.UTC(2026,11,10),day=86400000,caps={daily:3000,monthly:6000};
const a={uid:"author",tier:"flowey",expiresAt:now+365*day}, b={...a,uid:"other"};
const reqID=i=>"00000000-0000-4000-8000-"+String(i).padStart(12,"0");
function fixture(t){
 const sql=new DatabaseSync(":memory:");
 sql.exec("CREATE TABLE creative_environment (id INTEGER PRIMARY KEY, mode TEXT NOT NULL); INSERT INTO creative_environment VALUES (1,'live');");
 t.after(()=>sql.close());
 const DB={prepare(q){
  return {bind(...args){
   return {run:async()=>({meta:{changes:sql.prepare(q).run(...args).changes}}),
    first:async()=>sql.prepare(q).get(...args),all:async()=>({results:sql.prepare(q).all(...args)})};
  },run:async()=>sql.prepare(q).run()};
 }};
 return {DB,sql};
}
const data=(i,units,c=caps)=>({requestId:reqID(i),kind:"text",units,caps:c});

test("legacy payer keeps Flowey credits with a stable key and expiry boundary",()=>{
 const p=creditPeriod(a,now);
 assert.deepEqual(p,{key:"legacy:2026-12",budget:2000});
 assert.equal(creditPeriod(a,now+400*day).budget,0);
 assert.equal(creditPeriod({...a,staff:true,tier:"bubbles"},now).budget,0);
});
test("annual grant provides exactly 12 budgets and no five-day gap",()=>{
 const account={...a,tier:"aqualily",creditGrants:[{id:"annual",tier:"aqualily",start:now,end:now+365*day,periods:12}]};
 const days=Array.from({length:365},(_,i)=>creditPeriod(account,now+i*day));
 assert.equal(days.filter(d=>d.budget===0).length,0);
 assert.equal(new Set(days.map(d=>d.key)).size,12);
 assert.equal(days[364].key,"annual:11");
 assert.equal(days[364].refreshAt,now+365*day);
 assert.equal(creditPeriod(account,now+365*day).budget,0);
});
test("D1 SQL reserves atomically, caps concurrent use, deduplicates and isolates history",async t=>{
 const {DB,sql}=fixture(t);
 await initLedger(DB);
 sql.prepare("INSERT INTO creative_usage VALUES(?,?,?,?,?,?)").run("old",a.uid,"legacy:2026-12",400,"settled",now-1);
 const settled=await Promise.allSettled([reserve(DB,a,data(1,900),now),reserve(DB,a,data(2,900),now)]);
 assert.equal(settled.filter(v=>v.status==="fulfilled").length,1);
 assert.equal(settled.find(v=>v.status==="rejected").reason.status,402);
 const receipt=settled.find(v=>v.status==="fulfilled").value;
 await assert.rejects(()=>reserve(DB,a,{...data(1,50),requestId:receipt.id},now),{status:409});
 assert.equal((await balance(DB,a,now)).remaining,700);
 await settle(DB,receipt,600);await settle(DB,receipt,0,"released");
 assert.equal((await balance(DB,a,now)).remaining,1000);
 await reserve(DB,b,data(1,1500),now);
 await assert.rejects(()=>reserve(DB,a,data(3,800),now),{status:429});
 const historyA=(await history(DB,a)).transactions;
 assert.deepEqual(historyA.map(v=>v.units),[600,400]);
 assert.equal((await history(DB,b)).transactions.length,1);
});
test("global monthly cap remains enforced when the rolling daily window passes",async t=>{
 const {DB}=fixture(t),limits={daily:1000,monthly:1500};
 await reserve(DB,a,data(1,1000,limits),now);
 await assert.rejects(()=>reserve(DB,b,data(2,501,limits),now+2*day),{status:429});
 assert.equal((await reserve(DB,b,data(3,500,limits),now+2*day)).units,500);
 assert.throws(()=>spendingCaps({CREATIVE_GLOBAL_DAILY_CREDITS:"0",CREATIVE_GLOBAL_MONTHLY_CREDITS:"5"}),{status:503});
});

function routeFixture(t,overrides={}){
 const {DB}=fixture(t),env={DB,PUBLIC_CREATIVE_ENABLED:"yes",OPENAI_API_KEY:"only-a-test-stub",
  CREATIVE_GLOBAL_DAILY_CREDITS:"5000",CREATIVE_GLOBAL_MONTHLY_CREDITS:"10000",
  CREATIVE_IMAGE_OUTPUT_TOKENS:'{"low":800,"medium":2500,"high":8000}',...overrides};
 let member={...a,expiresAt:Date.now()+day},calls=[];
 const route=(path,input,handle)=>publicImages(new Request("https://local.invalid"+path,
  input===undefined?{}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(input)}),
  env,path,{}, {identity:async()=>member,fetchProvider:async(url,opts)=>{
   calls.push({url,body:JSON.parse(opts.body)});
   assert.ok(handle,"must not call a real provider");return handle();
  }});
 return {env,route,calls,tier:tier=>{member={...member,tier};}};
}
test("public AI stays off and tier gates are server-side",async t=>{
 const f=routeFixture(t,{PUBLIC_CREATIVE_ENABLED:"no"});
 await assert.rejects(()=>f.route("/creative/images",{prompt:"Pink axolotl",quality:"low"}),{status:503});
 f.env.PUBLIC_CREATIVE_ENABLED="yes";
 await assert.rejects(()=>f.route("/creative/images",{prompt:"Pink axolotl",quality:"high",tier:"marina",credits:9000}),{status:403});
 f.tier("bubbles");
 await assert.rejects(()=>f.route("/creative/text/quote",{prompt:"A novel",maxOutputTokens:1000}),{status:403});
 assert.equal(f.calls.length,0);
});
test("quote does not spend; text generation settles actual usage and sends no stored result to the ledger",async t=>{
 const {route,calls}=routeFixture(t);
 const input={prompt:"The axolotl crosses the stream.",maxOutputTokens:2500,requestId:reqID(4)};
 const quote=await (await route("/creative/text/quote",input)).json();
 assert.equal(calls.length,0);assert.ok(quote.credits>1);
 await assert.rejects(()=>route("/creative/text",{...input,maxCredits:1}),{status:409});
 const r=await route("/creative/text",{...input,maxCredits:quote.credits},()=>Response.json({
  output:[{type:"message",content:[{type:"output_text",text:"Across the stream."}]}],
  usage:{input_tokens:19,output_tokens:9}
 }));
 assert.deepEqual(await r.json(),{text:"Across the stream.",credits:1,truncated:false,requestId:reqID(4)});
 assert.equal(calls[0].body.store,false);assert.equal(calls[0].body.max_output_tokens,2500);
 assert.match(calls[0].body.safety_identifier,/^[0-9a-f]{64}$/);
 await assert.rejects(()=>route("/creative/text",input),{status:409});
 const rows=(await (await route("/creative/history")).json()).transactions;
 assert.equal(rows[0].state,"settled");assert.equal(rows[0].units,1);
 assert.doesNotMatch(JSON.stringify(rows),/stream/);
});
test("image billing reconciles verified output and preserves uncertain reservations",async t=>{
 const {route}=routeFixture(t),input={prompt:"Pink axolotl",quality:"low",requestId:reqID(5)};
 const prices=await (await route("/creative/image-prices")).json();
 const r=await route("/creative/images",{...input,maxCredits:prices.prices.low},()=>Response.json({
  data:[{b64_json:"YWJj"}],usage:{input_tokens:10,output_tokens:100}
 }));
 assert.equal(r.headers.get("X-Creative-Credits"),"4");assert.equal(await r.text(),"abc");
 await assert.rejects(()=>route("/creative/images",{...input,requestId:reqID(6)},()=>new Response("{}",{status:429})),{status:502});
 await assert.rejects(()=>route("/creative/images",{...input,requestId:reqID(7)},()=>new Response("{}",{status:503})),{status:502});
 const rows=(await (await route("/creative/history")).json()).transactions;
 assert.equal(rows.find(r=>r.id===reqID(6)).state,"released");assert.equal(rows.find(r=>r.id===reqID(6)).units,0);
 assert.equal(rows.find(r=>r.id===reqID(7)).state,"needs_review");assert.ok(rows.find(r=>r.id===reqID(7)).units>0);
});

test("provider overage counts globally without debiting more than the approved hold",async t=>{
 const {DB}=fixture(t),limits={daily:500,monthly:1000};
 const reservation=await reserve(DB,a,data(9,100,limits),now);
 await settle(DB,reservation,100,"needs_review",460);
 assert.equal((await balance(DB,a,now)).remaining,1900);
 await assert.rejects(()=>reserve(DB,b,data(10,50,limits),now),{status:429});
});

test("history pagination does not drop simultaneous reservations",async t=>{
 const {DB}=fixture(t);
 for(const n of [11,12,13,14,15])await reserve(DB,a,data(n,1),now);
 const first=await history(DB,a,{limit:2});
 assert.deepEqual(first.transactions.map(r=>r.id),[reqID(15),reqID(14)]);
 const second=await history(DB,a,{before:first.next.before,beforeId:first.next.id,limit:2});
 assert.deepEqual(second.transactions.map(r=>r.id),[reqID(13),reqID(12)]);
});

test("staff have no included AI credits at any plan and receive the Marina top-up rate",async t=>{
 const {DB}=fixture(t), staff={...a,uid:"staff",staff:true,tier:"marina"};
 for(const tier of ["bubbles","flowey","aqualily","marina"]){
  assert.equal(creditPeriod({...staff,tier},now).budget,0);
  assert.equal(topupRate({...staff,tier}),1);
 }
 assert.equal(topupRate({tier:"bubbles"}),null);
 assert.equal(topupRate({tier:"flowey"}),null);
 assert.equal(topupRate({tier:"aqualily"}),2);
 assert.equal(topupRate({tier:"marina"}),1);
 await assert.rejects(()=>reserve(DB,staff,data(50,1),now),{status:402});
 const receipt={receipt:"test-paid-staff",uid:staff.uid,units:200,now};
 await Promise.all([recordPurchasedCredits(DB,receipt),recordPurchasedCredits(DB,receipt)]);
 await assert.rejects(()=>recordPurchasedCredits(DB,{...receipt,uid:b.uid}),{status:409});
 const purchases=await Promise.allSettled([reserve(DB,staff,data(51,150),now),reserve(DB,staff,data(52,150),now)]);
 const reserved=purchases.find(p=>p.status==="fulfilled").value;
 assert.equal(purchases.filter(p=>p.status==="fulfilled").length,1);
 await settle(DB,reserved,100);
 const remaining=await balance(DB,{...staff,tier:"flowey"},now+35*day);
 assert.equal(remaining.allowanceRemaining,0);
 assert.equal(remaining.purchasedRemaining,100);
 assert.equal((await balance(DB,b,now)).purchasedRemaining,0);
});
test("included credits are used first and releasing a mixed hold restores purchased credits",async t=>{
 const {DB}=fixture(t),hold=data(53,2050);
 await recordPurchasedCredits(DB,{uid:a.uid,receipt:"ordinary-topup",units:200,now});
 const r=await reserve(DB,a,hold,now);
 const held=await balance(DB,a,now);
 assert.equal(held.allowanceRemaining,0);
 assert.equal(held.purchasedRemaining,150);
 await settle(DB,r,1980);
 const end=await balance(DB,a,now);
 assert.equal(end.allowanceRemaining,20);
 assert.equal(end.purchasedRemaining,200);
});
test("included allowances reset while the purchased remainder carries into the next period",async t=>{
 const {DB}=fixture(t),first=Date.UTC(2026,11,10),second=Date.UTC(2027,0,10);
 await recordPurchasedCredits(DB,{uid:a.uid,receipt:"persistent-topup",units:500,now:first});
 const reservation=await reserve(DB,a,data(55,2100),first);
 await settle(DB,reservation,2100);
 const after=await balance(DB,a,second);
 assert.equal(after.allowanceRemaining,2000);
 assert.equal(after.purchasedRemaining,400);
 assert.equal(after.remaining,2400);
});

test("sandbox verifies only the signed-in staff account and its preview override",async()=>{
 const paths=[],token="only-a-test-token";
 const req=new Request("https://worker.invalid/creative/balance",{headers:{Authorization:"Bearer "+token}});
 const identity=(role,status="active")=>creativeIdentity(req,{FIREBASE_PROJECT:"test-fixture",CREATIVE_MODE:"test"},{
  verify:async(project,identityToken,verifiedEmail)=>{
   assert.equal(project,"test-fixture");assert.equal(identityToken,token);assert.equal(verifiedEmail,true);return "staff-fixture";
  },
  serviceToken:async()=>{throw Error("Sandbox must not request service credentials");},
  fetchDocument:async(url,{headers})=>{
   const u=new URL(url),record=u.pathname.split("/documents/")[1];paths.push(record);
   assert.equal(headers.Authorization,"Bearer "+token);
   if(record==="users/staff-fixture"){
    assert.deepEqual(u.searchParams.getAll("mask.fieldPaths"),["role","status"]);
    return Response.json({fields:{role:{stringValue:role},status:{stringValue:status}}});
   }
   assert.equal(record,"staffTestMembershipOverrides/staff-fixture");
   assert.deepEqual(u.searchParams.getAll("mask.fieldPaths"),["mode"]);
   return Response.json({fields:{mode:{stringValue:"aqualily"}}});
  }
 });
 assert.deepEqual(await identity("owner"),{uid:"staff-fixture",staff:true,tier:"aqualily"});
 await assert.rejects(()=>identity("user"),{status:403});
 await assert.rejects(()=>identity("admin","banned"),{status:403});
 assert.deepEqual(paths,["users/staff-fixture","staffTestMembershipOverrides/staff-fixture","users/staff-fixture","users/staff-fixture"]);
});

test("sandbox runs only one fixed metered staff request against the checked test wallet",async t=>{
 const {DB,sql}=fixture(t),env={DB,CREATIVE_MODE:"test",PUBLIC_CREATIVE_ENABLED:"yes",OPENAI_API_KEY:"test-key-stub",CREATIVE_GLOBAL_DAILY_CREDITS:"10",CREATIVE_GLOBAL_MONTHLY_CREDITS:"50"};
 let account={uid:"supporter",tier:"marina",staff:false},calls=0;
 const route=(path,input)=>publicImages(new Request("https://worker.invalid"+path,input?{method:"POST",body:JSON.stringify(input)}:{}),env,path,{},{
  identity:async()=>account,fetchProvider:async(url,opts)=>{
   calls++;assert.match(url,/\/v1\/responses$/);assert.equal(JSON.parse(opts.body).input,SANDBOX_TEXT.prompt);
   return Response.json({output:[{type:"message",content:[{type:"output_text",text:"Bubbly sandbox OK."}]}],usage:{input_tokens:20,output_tokens:8}});
  }
 });
 assert.deepEqual(await (await route("/creative/status")).json(),{enabled:false,mode:"test"});
 await assert.rejects(()=>route("/creative/balance"),{status:503});
 sql.exec("UPDATE creative_environment SET mode='test'");
 assert.deepEqual(await (await route("/creative/status")).json(),{enabled:true,mode:"test"});
 await assert.rejects(()=>route("/creative/text",SANDBOX_TEXT),{status:403});
 account={...account,staff:true};
 const input={...SANDBOX_TEXT,requestId:reqID(61),maxCredits:1};
 await assert.rejects(()=>route("/creative/images",{}),{status:404});
 await assert.rejects(()=>route("/creative/text",{...input,prompt:"A different prompt"}),{status:400});
 await assert.rejects(()=>route("/creative/text",input),{status:402});
 assert.equal(calls,0);
 await recordPurchasedCredits(DB,{uid:account.uid,receipt:"sandbox-stripe-fixture",units:2000});
 const before=await (await route("/creative/balance")).json();
 const answer=await (await route("/creative/text",input)).json();
 const after=await (await route("/creative/balance")).json();
 assert.equal(before.purchasedRemaining,2000);assert.equal(after.purchasedRemaining,1999);
 assert.equal(after.allowanceRemaining,0);assert.equal(answer.credits,1);
 await assert.rejects(()=>route("/creative/text",input),{status:409});
 assert.equal(calls,1);
});

test("explicit live per-user policy cannot bypass balances or consume another member's credits",async t=>{
 const {DB,sql}=fixture(t),opts={publicGeneration:true};
 const env={CREATIVE_MODE:"live",CREATIVE_SPENDING_POLICY:"per_user",CREATIVE_GLOBAL_DAILY_CREDITS:"1",CREATIVE_GLOBAL_MONTHLY_CREDITS:"1"};
 const policy=spendingCaps(env,opts);
 assert.deepEqual(spendingCaps(env),{daily:1,monthly:1}); // legacy staff editing remains capped
 assert.throws(()=>spendingCaps({...env,CREATIVE_MODE:"test"},opts),{status:503});
 assert.throws(()=>spendingCaps({...env,CREATIVE_SPENDING_POLICY:"typo"},opts),{status:503});
 await assert.rejects(()=>reserve(DB,a,data(99,10,{}),now),{status:503});
 const first=await reserve(DB,a,data(1,2000,policy),now);await settle(DB,first,2000,"settled",2100);
 await assert.rejects(()=>reserve(DB,a,data(2,1,policy),now),{status:402});
 const second=await reserve(DB,b,data(1,1000,policy),now);await settle(DB,second,750);
 assert.equal((await balance(DB,b,now)).remaining,1250);
 assert.equal(sql.prepare("SELECT provider_units FROM creative_requests WHERE uid=?").get(a.uid).provider_units,2100);
 await assert.rejects(()=>reserve(DB,b,data(1,1,policy),now),{status:409});
 await assert.rejects(()=>reserve(DB,{...b,uid:"staff",staff:true},data(1,1,policy),now),{status:402});
 await assert.rejects(()=>reserve(DB,b,data(4,1000,{daily:1,monthly:1}),now),{status:429});
});

test("live staged flags are off and text alone can be enabled without unlocking images",async t=>{
 const f=routeFixture(t,{CREATIVE_MODE:"live",CREATIVE_SPENDING_POLICY:"per_user",PUBLIC_CREATIVE_ENABLED:"no",PUBLIC_CREATIVE_TEXT_ENABLED:"no",CREATIVE_GLOBAL_DAILY_CREDITS:"1",CREATIVE_GLOBAL_MONTHLY_CREDITS:"1"});
 const input={prompt:"Write one line about an axolotl.",maxOutputTokens:2500,requestId:reqID(100)};
 const status=async()=> (await f.route("/creative/status")).json();
 assert.deepEqual(await status(),{enabled:false,textEnabled:false,mode:"live"});
 await assert.rejects(()=>f.route("/creative/text/quote",input),{status:503});
 f.env.PUBLIC_CREATIVE_TEXT_ENABLED="yes";
 assert.deepEqual(await status(),{enabled:false,textEnabled:true,mode:"live"});
 await assert.rejects(()=>f.route("/creative/images/quote",{}),{status:503});
 await assert.rejects(()=>f.route("/creative/image-prices"),{status:503});
 assert.ok((await (await f.route("/creative/text/quote",input)).json()).credits>1);
 const result=await f.route("/creative/text",input,()=>Response.json({status:"completed",usage:{input_tokens:10,output_tokens:10},output:[{type:"message",content:[{type:"output_text",text:"An axolotl waved."}]}]}));
 assert.equal((await result.json()).text,"An axolotl waved.");
 assert.equal(f.calls.length,1);
 assert.match(f.calls[0].url,/\/responses$/);
});

test("only the owner can set a separate self-allowance; reservations don't change purchased receipts",async t=>{
 const {DB,sql}=fixture(t),owner={...a,owner:true,staff:true},admin={...a,staff:true};
 await assert.rejects(()=>setOwnerAllowance(DB,admin,100,now),{status:403});
 for(const n of [-1,1.2,100001,"100"])await assert.rejects(()=>setOwnerAllowance(DB,owner,n,now),{status:400});
 await recordPurchasedCredits(DB,{receipt:"paid-backend",uid:owner.uid,units:100,now});
 assert.equal((await setOwnerAllowance(DB,owner,200,now)).remaining,300);
 assert.equal((await balance(DB,admin,now)).remaining,100);
 assert.equal((await balance(DB,b,now)).remaining,2000);
 const first=await reserve(DB,owner,data(1,175),now);
 assert.equal((await balance(DB,owner,now)).ownerAllowanceRemaining,25);
 await settle(DB,first,150);
 const next=await setOwnerAllowance(DB,owner,40,now+1);
 assert.equal(next.ownerAllowanceRemaining,40);
 assert.equal(next.purchasedRemaining,100);
 assert.equal((await balance(DB,owner,now+40*day)).ownerAllowanceRemaining,40);
 const mixed=await reserve(DB,owner,data(2,80),now+1);await settle(DB,mixed,60);
 const final=await balance(DB,owner,now+1);
 assert.equal(final.ownerAllowanceRemaining,0);
 assert.equal(final.purchasedRemaining,80);
 const audit=sql.prepare("SELECT set_to FROM creative_owner_allowance_changes WHERE uid=? ORDER BY id").all(owner.uid).map(r=>r.set_to);
 assert.deepEqual(audit,[200,40]);
});

test("the owner route is live-only, rejects foreign target fields, and uses the verified caller",async t=>{
 const f=routeFixture(t,{CREATIVE_MODE:"live"});
 await assert.rejects(()=>f.route("/creative/owner-allowance",{remaining:500,owner:true}),{status:403});
 const {DB,sql}=fixture(t),path="/creative/owner-allowance";
 const go=(input,mode="live",owner=true)=>publicImages(new Request("https://local.invalid"+path,{method:"POST",body:JSON.stringify(input)}),{
  DB,CREATIVE_MODE:mode,PUBLIC_CREATIVE_ENABLED:"yes",
 },path,{}, {identity:async()=>({...a,staff:true,owner})});
 await assert.rejects(()=>go({uid:b.uid,remaining:500}),{status:400});
 assert.equal((await (await go({remaining:123})).json()).ownerAllowanceRemaining,123);
 sql.exec("UPDATE creative_environment SET mode='test'");
 await assert.rejects(()=>go({remaining:500},"test"),{status:404});
 await assert.rejects(()=>setOwnerAllowance(DB,{...a,owner:true},500,now),{status:503});
});

test("the ownership claim comes from an active Firestore owner record, not token content",async()=>{
 const req=new Request("https://local.invalid/creative/balance",{headers:{Authorization:"Bearer fake"}});
 const role=(role,status)=>creativeIdentity(req,{FIREBASE_PROJECT:"fixture",CREATIVE_MODE:"live"},{
  verify:async()=>"verified-uid",serviceToken:async()=>"server-token",
  fetchDocument:async url=>url.includes("/users/")?Response.json({fields:{role:{stringValue:role},status:{stringValue:status}}}):new Response(null,{status:404}),
 });
 assert.equal((await role("owner","active")).owner,true);
 assert.equal((await role("admin","active")).owner,undefined);
 await assert.rejects(()=>role("owner","disabled"),{status:403});
});
