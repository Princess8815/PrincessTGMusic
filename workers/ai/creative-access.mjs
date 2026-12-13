import {verifyFirebaseIdentity,accessToken} from "../cd-store/rewards.js";
import {activeTier,TIERS,meetsTier} from "../../script/membership-tiers.mjs";
export const fail=(message,status=400)=>{throw Object.assign(Error(message),{status})};
export async function creativeIdentity(req,env){
 const token=req.headers.get("Authorization")?.match(/^Bearer (.+)$/)?.[1];if(!token)fail("Sign in required",401);
 const uid=await verifyFirebaseIdentity(env.FIREBASE_PROJECT,token,true);
 const access=await accessToken(env,env.FIREBASE_PROJECT);
 const root="https://firestore.googleapis.com/v1/projects/"+env.FIREBASE_PROJECT+"/databases/(default)/documents/";
 const read=async path=>{const r=await fetch(root+path,{headers:{Authorization:"Bearer "+access}});if(r.status===404)return null;if(!r.ok)fail("Membership verification unavailable",503);return (await r.json()).fields};
 const [a,m,o]=await Promise.all([read("users/"+encodeURIComponent(uid)),read("memberships/"+encodeURIComponent(uid)),read("staffMembershipOverrides/"+encodeURIComponent(uid))]);
 if(!a||(a.status?.stringValue||"active")!=="active"||a.role?.stringValue==="banned")fail("Active account required",403);
 const staff=["admin","owner"].includes(a.role?.stringValue),tier=activeTier({staff,override:o?.mode?.stringValue,expiresAt:m?.expiresAt?.timestampValue,tier:m?.tier?.stringValue});
 let grants=[];try{grants=JSON.parse(m?.creditGrants?.stringValue||"[]")}catch{};
 return {uid,staff,tier,grants,grantStart:Date.parse(m?.creditStart?.timestampValue||""),grantId:m?.creditGrantId?.stringValue||"",periods:Number(m?.creditPeriods?.integerValue||0)};
}
export function requireTier(account,tier){if(!meetsTier(account.tier,tier))fail("Requires "+TIERS[tier].name+" membership",403);}
export async function initLedger(db){
 await db.prepare("CREATE TABLE IF NOT EXISTS creative_usage (id TEXT PRIMARY KEY, uid TEXT NOT NULL, period TEXT NOT NULL, units INTEGER NOT NULL CHECK(units>=0), state TEXT NOT NULL, created INTEGER NOT NULL)").run();
 await db.prepare("CREATE INDEX IF NOT EXISTS creative_usage_period ON creative_usage(uid,period)").run();
}
export function creditPeriod(a,now=Date.now()){
 if(a.staff){return {key:"staff:"+new Date(now).toISOString().slice(0,7),budget:TIERS[a.tier].credits}}
 const grant=Array.isArray(a.grants)&&a.grants.find(g=>g.start<=now&&now<g.end&&Number.isSafeInteger(g.periods)&&g.periods>0&&g.periods<=12&&TIERS[g.tier]);
 if(grant){const index=Math.min(grant.periods-1,Math.floor((now-grant.start)/(30*86400000)));return {key:grant.id+":"+index,budget:TIERS[grant.tier].credits};}
 if(!a.grantId||!Number.isFinite(a.grantStart)||!Number.isSafeInteger(a.periods)||a.periods<1||a.periods>12)return {key:"legacy",budget:0};
 const elapsed=now-a.grantStart,index=Math.floor(elapsed/(30*86400000));
 if(elapsed<0||index>=a.periods)return {key:"expired",budget:0};
 return {key:a.grantId+":"+index,budget:TIERS[a.tier].credits};
}
export async function balance(db,a){await initLedger(db);const p=creditPeriod(a),r=await db.prepare("SELECT COALESCE(SUM(units),0) AS used FROM creative_usage WHERE uid=? AND period=?").bind(a.uid,p.key).first();return {tier:a.tier,budget:p.budget,remaining:Math.max(0,p.budget-Number(r?.used||0))}}
export async function reserve(db,a,units){
 if(!Number.isSafeInteger(units)||units<1)fail("Invalid credit reservation");
 await initLedger(db);const p=creditPeriod(a),id=crypto.randomUUID();
 const r=await db.prepare("INSERT INTO creative_usage SELECT ?,?,?,?,?,? WHERE (SELECT COALESCE(SUM(units),0) FROM creative_usage WHERE uid=? AND period=?)+?<=?").bind(id,a.uid,p.key,units,"reserved",Date.now(),a.uid,p.key,units,p.budget).run();
 if(r.meta.changes!==1)fail("Not enough Creative Credits",402);return {id,units};
}
export async function settle(db,r,units){if(!Number.isSafeInteger(units)||units<0||units>r.units)fail("Usage exceeded reservation",502);await db.prepare("UPDATE creative_usage SET units=?,state='settled' WHERE id=? AND state='reserved'").bind(units,r.id).run();}
