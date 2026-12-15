import {verifyFirebaseIdentity,accessToken} from "../cd-store/rewards.js";
import {activeTier,TIERS,meetsTier} from "../../script/membership-tiers.mjs";
import {scheduledMembership,scheduledCreditPeriod,DAY} from "../../script/membership-schedule.mjs";

export const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
export const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function creativeIdentity(req,env,{verify=verifyFirebaseIdentity,serviceToken=accessToken,fetchDocument=fetch}={}){
 const token=req.headers.get("Authorization")?.match(/^Bearer (.+)$/i)?.[1];
 if(!token)fail("Sign in required",401);
 const uid=await verify(env.FIREBASE_PROJECT,token,true);
 const sandbox=env.CREATIVE_MODE==="test";
 // The sandbox only exercises staff spend. Firestore's self-read rules let
 // us verify that account without copying a Firebase service-account secret.
 const access=sandbox?token:await serviceToken(env,env.FIREBASE_PROJECT);
 const root="https://firestore.googleapis.com/v1/projects/"+env.FIREBASE_PROJECT+"/databases/(default)/documents/";
 const read=async(path,fields=[])=>{
  const mask=new URLSearchParams(fields.map(f=>["mask.fieldPaths",f]));
  const r=await fetchDocument(root+path+(fields.length?"?"+mask.toString():""),{headers:{Authorization:"Bearer "+access}});
  if(r.status===404)return null;
  if(!r.ok)fail("Membership verification unavailable",503);
  return (await r.json()).fields;
 };
 const id=encodeURIComponent(uid);
 if(sandbox){
  const a=await read("users/"+id,["role","status"]);
  if(!a||!["admin","owner"].includes(a.role?.stringValue)||(a.status?.stringValue||"active")!=="active")
   fail("Active staff access required for the AI sandbox.",403);
  const tierOverride=await read("staffTestMembershipOverrides/"+id,["mode"]);
  return {uid,staff:true,previewOwner:a.role?.stringValue==="owner"&&a.status?.stringValue==="active",tier:activeTier({staff:true,override:tierOverride?.mode?.stringValue})};
 }
 const [a,m,o]=await Promise.all([read("users/"+id),read("memberships/"+id),read("staffMembershipOverrides/"+id)]);
 if(!a||(a.status?.stringValue||"active")!=="active"||a.role?.stringValue==="banned")fail("Active account required",403);
 const staff=["admin","owner"].includes(a.role?.stringValue);
 const account={
  uid,staff,...(a.role?.stringValue==="owner"&&a.status?.stringValue==="active"?{owner:true}:{}),tier:m?.tier?.stringValue,expiresAt:m?.expiresAt?.timestampValue,
  creditGrants:m?.creditGrants?.stringValue,legacyUntil:m?.legacyUntil?.timestampValue,
  grantStart:Date.parse(m?.creditStart?.timestampValue||""),grantId:m?.creditGrantId?.stringValue||"",periods:Number(m?.creditPeriods?.integerValue||0)
 };
 return {...account,tier:staff?activeTier({staff,override:o?.mode?.stringValue}):scheduledMembership(account).tier};
}

export function requireTier(account,tier){if(!meetsTier(account.tier,tier))fail("Requires "+TIERS[tier].name+" membership",403);}
export const creditPeriod=scheduledCreditPeriod;
export {topupRate} from "../cd-store/creative-topups.mjs";

const ledgerReady=new WeakMap();
export async function initLedger(db){
 if(!db)fail("Creative ledger unavailable",503);
 if(!ledgerReady.has(db)){
  const tables=(async()=>{
   await db.prepare("CREATE TABLE IF NOT EXISTS creative_usage (id TEXT PRIMARY KEY, uid TEXT NOT NULL, period TEXT NOT NULL, units INTEGER NOT NULL CHECK(units>=0), state TEXT NOT NULL, created INTEGER NOT NULL)").run();
   await db.prepare("CREATE INDEX IF NOT EXISTS creative_usage_period ON creative_usage(uid,period)").run();
   await db.prepare("CREATE INDEX IF NOT EXISTS creative_usage_created ON creative_usage(created)").run();
   await db.prepare(`CREATE TABLE IF NOT EXISTS creative_requests (
    uid TEXT NOT NULL, request_id TEXT NOT NULL, period TEXT NOT NULL, kind TEXT NOT NULL,
    reserved INTEGER NOT NULL CHECK(reserved>0), units INTEGER NOT NULL CHECK(units>=0 AND units<=reserved),
    provider_units INTEGER NOT NULL DEFAULT 0 CHECK(provider_units>=0),
    purchased_units INTEGER NOT NULL DEFAULT 0 CHECK(purchased_units>=0 AND purchased_units<=units),
    state TEXT NOT NULL CHECK(state IN ('reserved','settled','released','needs_review')),
    created INTEGER NOT NULL, updated INTEGER NOT NULL, PRIMARY KEY(uid,request_id))`).run();
   await db.prepare("CREATE INDEX IF NOT EXISTS creative_requests_period ON creative_requests(uid,period)").run();
   await db.prepare("CREATE INDEX IF NOT EXISTS creative_requests_date ON creative_requests(created)").run();
   const purchasedColumn=async()=>!!(await db.prepare("PRAGMA table_info(creative_requests)").bind().all()).results?.some(c=>c.name==="purchased_units");
   if(!await purchasedColumn()){
    try{await db.prepare("ALTER TABLE creative_requests ADD COLUMN purchased_units INTEGER NOT NULL DEFAULT 0 CHECK(purchased_units>=0 AND purchased_units<=units)").run();}
    catch(e){if(!await purchasedColumn())throw e;}
   }
   await db.prepare("CREATE INDEX IF NOT EXISTS creative_requests_history ON creative_requests(uid,created)").run();
   await db.prepare(`CREATE TABLE IF NOT EXISTS creative_topups (
    receipt TEXT PRIMARY KEY, uid TEXT NOT NULL, units INTEGER NOT NULL CHECK(units>0),
    revoked INTEGER NOT NULL DEFAULT 0 CHECK(revoked IN (0,1)), created INTEGER NOT NULL)`).run();
   await db.prepare("CREATE INDEX IF NOT EXISTS creative_topups_uid ON creative_topups(uid)").run();
  })().catch(err=>{ledgerReady.delete(db);throw err;});
  ledgerReady.set(db,tables);
 }
 await ledgerReady.get(db);
}

const byPeriod=`(SELECT COALESCE(SUM(units-purchased_units),0) FROM creative_requests WHERE uid=? AND period=?)
 +(SELECT COALESCE(SUM(units),0) FROM creative_usage WHERE uid=? AND period=?)`;
const since=`(SELECT COALESCE(SUM(MAX(units,provider_units)),0) FROM creative_requests WHERE created>=?)
 +(SELECT COALESCE(SUM(units),0) FROM creative_usage WHERE created>=?)`;

const paidBalance=`(SELECT COALESCE(SUM(units),0) FROM creative_topups WHERE uid=? AND revoked=0)
 -(SELECT COALESCE(SUM(purchased_units),0) FROM creative_requests WHERE uid=?)`;

const ownerLedgerReady=new WeakMap();
async function initOwnerLedger(db){
 await initLedger(db);
 if(!ownerLedgerReady.has(db)){
  const tables=(async()=>{
   await db.prepare(`CREATE TABLE IF NOT EXISTS creative_owner_allowances (
    uid TEXT PRIMARY KEY, budget INTEGER NOT NULL CHECK(budget>=0),
    set_to INTEGER NOT NULL CHECK(set_to>=0 AND set_to<=100000),
    updated INTEGER NOT NULL)`).run();
   await db.prepare(`CREATE TABLE IF NOT EXISTS creative_owner_allowance_changes (
    id INTEGER PRIMARY KEY, uid TEXT NOT NULL, set_to INTEGER NOT NULL, created INTEGER NOT NULL)`).run();
   for(const [suffix,op] of [["insert","INSERT"],["update","UPDATE"]]){
    await db.prepare(`CREATE TRIGGER IF NOT EXISTS creative_owner_allowance_audit_${suffix}
     AFTER ${op} ON creative_owner_allowances BEGIN
      INSERT INTO creative_owner_allowance_changes(uid,set_to,created) VALUES(NEW.uid,NEW.set_to,NEW.updated);
     END`).run();
   }
  })().catch(err=>{ownerLedgerReady.delete(db);throw err;});
  ownerLedgerReady.set(db,tables);
 }
 await ownerLedgerReady.get(db);
}

const OWNER_PERIOD="owner:self-v1",OWNER_MAX=100_000;
// A separate non-expiring allowance, not a purchase, refund or member benefit.
const walletPeriod=(a,now)=>a.owner===true
 ?{key:OWNER_PERIOD,budget:0,refreshAt:null}
 :creditPeriod(a,now);
const walletBudget=(a,p)=>a.owner===true
 ?{sql:"COALESCE((SELECT budget FROM creative_owner_allowances WHERE uid=?),0)",args:[a.uid]}
 :{sql:"?",args:[p.budget]};

export async function setOwnerAllowance(db,a,remaining,now=Date.now()){
 if(a.owner!==true)fail("Active owner access required.",403);
 if(!Number.isSafeInteger(remaining)||remaining<0||remaining>OWNER_MAX)
  fail("Enter a whole number from 0 to 100,000.",400);
 await requireCreativeLedgerMode(db,"live");
 await initOwnerLedger(db);
 // Set available credits to the requested amount, counting reservations in
 // the same atomic write. Purchased credit receipts are never changed.
 await db.prepare(`INSERT INTO creative_owner_allowances(uid,budget,set_to,updated)
  VALUES(?,?+(${byPeriod}),?,?)
  ON CONFLICT(uid) DO UPDATE SET budget=excluded.budget,set_to=excluded.set_to,updated=excluded.updated`)
  .bind(a.uid,remaining,a.uid,OWNER_PERIOD,a.uid,OWNER_PERIOD,remaining,now).run();
 return balance(db,a,now);
}

// Call only from a trusted, verified payment/coin settlement, never directly
// from a browser request. A repeated receipt cannot mint more credits.
export async function recordPurchasedCredits(db,{receipt,uid,units,now=Date.now()}){
 if(typeof receipt!=="string"||!receipt||receipt.length>160||typeof uid!=="string"||!uid||!Number.isSafeInteger(units)||units<1||units>1_000_000)fail("Invalid Creative Credit receipt");
 await initLedger(db);
 await db.prepare("INSERT INTO creative_topups(receipt,uid,units,created) VALUES(?,?,?,?) ON CONFLICT(receipt) DO NOTHING").bind(receipt,uid,units,now).run();
 const original=await db.prepare("SELECT uid,units,revoked FROM creative_topups WHERE receipt=?").bind(receipt).first();
 if(original?.uid!==uid||original.units!==units)fail("Creative Credit receipt does not match",409);
 return {revoked:original.revoked===1};
}
export async function revokePurchasedCredits(db,{receipt,uid,units,now=Date.now()}){
 await initLedger(db);
 // A refund that arrives before checkout fulfillment saves a tombstone.
 await db.prepare(`INSERT INTO creative_topups(receipt,uid,units,revoked,created) VALUES(?,?,?,1,?)
  ON CONFLICT(receipt) DO UPDATE SET revoked=1 WHERE uid=excluded.uid AND units=excluded.units`).bind(receipt,uid,units,now).run();
 const original=await db.prepare("SELECT uid,units,revoked FROM creative_topups WHERE receipt=?").bind(receipt).first();
 if(original?.uid!==uid||original.units!==units||original.revoked!==1)fail("Creative Credit refund does not match receipt",409);
}
export async function requireCreativeLedgerMode(db,mode){
 let row;try{row=await db?.prepare("SELECT mode FROM creative_environment WHERE id=1").bind().first();}catch{}
 if(!["test","live"].includes(mode)||row?.mode!==mode)fail("Creative Credit wallet environment has not been configured.",503);
}
export async function balance(db,a,now=Date.now()){
 if(a.owner===true)await initOwnerLedger(db);else await initLedger(db);
 const p=walletPeriod(a,now),b=walletBudget(a,p);
 const r=await db.prepare("SELECT "+b.sql+" AS budget,"+byPeriod+" AS used,"+paidBalance+" AS purchased").bind(...b.args,a.uid,p.key,a.uid,p.key,a.uid,a.uid).first();
 const available=Math.max(0,Number(r?.budget||0)-Number(r?.used||0)),purchasedRemaining=Math.max(0,Number(r?.purchased||0));
 return {tier:a.tier,budget:p.budget,remaining:available+purchasedRemaining,allowanceRemaining:a.owner===true?0:available,purchasedRemaining,refreshAt:p.refreshAt??null,
  ...(a.owner===true?{ownerAllowanceRemaining:available,ownerAllowanceMax:OWNER_MAX}:{})};
}

export function spendingCaps(env,{publicGeneration=false}={}){
 // Per-user mode is explicit, production-only and does not bypass the wallet.
 const policy=env.CREATIVE_SPENDING_POLICY;
 if(policy!==undefined&&!["shared","per_user"].includes(policy))fail("Creative spending policy is not configured",503);
 if(policy==="per_user"&&env.CREATIVE_MODE!=="live")fail("Per-user spending policy is only available in live mode",503);
 if(policy==="per_user"&&publicGeneration)return {perUser:true};

 const daily=Number(env.CREATIVE_GLOBAL_DAILY_CREDITS),monthly=Number(env.CREATIVE_GLOBAL_MONTHLY_CREDITS);
 if(!Number.isSafeInteger(daily)||!Number.isSafeInteger(monthly)||daily<=0||monthly<daily)fail("Creative spending limits are not configured",503);
 return {daily,monthly};
}

export async function reserve(db,a,{units,requestId,kind,caps},now=Date.now()){
 if(!UUID.test(requestId||"")||!Number.isSafeInteger(units)||units<1||!["image","text","voice"].includes(kind))fail("Invalid Creative Credit request");
 requestId=requestId.toLowerCase();
 if(a.owner===true)await initOwnerLedger(db);else await initLedger(db);
 const perUser=caps?.perUser===true;
 if(!perUser&&(!Number.isSafeInteger(caps?.daily)||!Number.isSafeInteger(caps?.monthly)||caps.daily<=0||caps.monthly<caps.daily))fail("Creative spending limits are not configured",503);
 const p=walletPeriod(a,now),b=walletBudget(a,p),day=now-DAY,d=new Date(now),month=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1);
 // The wallet check and reservation remain atomic in both policies. Shared
 // mode additionally checks provider usage from all accounts in the same write.
 const sharedCheck=perUser?"":` AND (${since})+?<=? AND (${since})+?<=?`;
 const sql=`WITH wallet AS (SELECT MAX(0,${b.sql}-(${byPeriod})) AS allowance,MAX(0,${paidBalance}) AS purchased)
   INSERT INTO creative_requests (uid,request_id,period,kind,reserved,units,purchased_units,state,created,updated)
   SELECT ?,?,?,?,?,?,MAX(0,?-allowance),'reserved',?,? FROM wallet
   WHERE allowance+purchased>=?${sharedCheck}
   ON CONFLICT(uid,request_id) DO NOTHING`;
 const result=await db.prepare(sql).bind(...b.args,a.uid,p.key,a.uid,p.key,a.uid,a.uid,
  a.uid,requestId,p.key,kind,units,units,units,now,now,units,...(perUser?[]:[day,day,units,caps.daily,month,month,units,caps.monthly])).run();
 if(result.meta.changes===1)return {uid:a.uid,id:requestId,units};
 const prior=await db.prepare("SELECT state FROM creative_requests WHERE uid=? AND request_id=?").bind(a.uid,requestId).first();
 if(prior)fail("This request was already submitted. Check your Creative Credit history.",409);
 const remaining=(await balance(db,a,now)).remaining;
 if(remaining<units)fail("Not enough Creative Credits",402);
 if(perUser)fail("Creative Credit reservation did not complete. Try again.",503);
 fail("The shared Creative Credit spending cap was reached. Try later.",429);
}

export async function settle(db,r,units,state="settled",providerUnits=units){
 if(!Number.isSafeInteger(units)||units<0||units>r.units||!Number.isSafeInteger(providerUnits)||providerUnits<0||!["settled","released","needs_review"].includes(state))fail("Usage could not be verified",502);
 await db.prepare("UPDATE creative_requests SET units=?,purchased_units=MAX(0,?-(reserved-purchased_units)),provider_units=?,state=?,updated=? WHERE uid=? AND request_id=? AND state='reserved'")
  .bind(units,units,providerUnits,state,Date.now(),r.uid,r.id).run();
}
export async function history(db,a,{before=Number.MAX_SAFE_INTEGER,beforeId="",limit=40}={}){
 await initLedger(db);
 const result=await db.prepare(`SELECT id,kind,units,estimatedCredits,created,state FROM (
  SELECT request_id AS id,kind,units,reserved AS estimatedCredits,created,state FROM creative_requests
   WHERE uid=? AND (created<? OR (created=? AND request_id<?))
  UNION ALL
  SELECT id,'image' AS kind,units,units AS estimatedCredits,created,state FROM creative_usage
   WHERE uid=? AND (created<? OR (created=? AND id<?))
 ) ORDER BY created DESC,id DESC LIMIT ?`).bind(a.uid,before,before,beforeId,a.uid,before,before,beforeId,limit+1).all();
 const transactions=(result.results??[]).slice(0,limit),last=transactions.at(-1);
 return {transactions,next:result.results?.length>limit?{before:last.created,id:last.id}:null};
}
