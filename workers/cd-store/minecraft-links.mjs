import { accessToken, verifyFirebaseIdentity } from "./rewards.js";
import {enqueueConfirmedReward,processConfirmedLinkReward,linkProfileEnabled,linkedProfile,linkedMembership} from "./minecraft-link-rewards.mjs";

const EDITIONS=["java","bedrock"], TTL=10*60*1000, REISSUE=30*1000;
const encoder=new TextEncoder();
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(value))),b=>b.toString(16).padStart(2,"0")).join("");
const equal=(a,b)=>{let diff=a.length^b.length;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^(b.charCodeAt(i)||0);return diff===0;};
const freshCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");
const editionOf=value=>{if(!EDITIONS.includes(value))fail("Choose Java or Bedrock Edition.");return value;};
const validCode=value=>typeof value==="string"&&/^[0-9a-f]{32}$/i.test(value);
const live=env=>env.STORE_MODE==="live"&&!!env.ORDERS&&!!env.FIREBASE_PROJECT&&env.REWARD_FIREBASE_PROJECT===env.FIREBASE_PROJECT;
const ready=env=>live(env)&&env.MINECRAFT_LINK_ENABLED==="yes"&&/^[0-9a-f]{64}$/i.test(env.MINECRAFT_LINK_SECRET||"");
export function minecraftLinkAvailability(env){return {java:ready(env)&&env.MINECRAFT_LINK_JAVA==="yes",bedrock:ready(env)&&env.MINECRAFT_LINK_BEDROCK==="yes"};}
const requireAvailable=(env,edition)=>{if(!minecraftLinkAvailability(env)[edition])fail("Minecraft account linking is not open for this edition yet.",503);};
function normalizeIdentity(edition,id,name){
 if(typeof id!=="string"||typeof name!=="string")fail("Invalid server identity.");
 if(edition==="java"){
  // Reject v3 offline-mode identities and non-Mojang UUID-shaped identifiers.
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)||!/^[A-Za-z0-9_]{1,16}$/.test(name))fail("Invalid Java identity.");
  return {id:id.toLowerCase(),name};
 }
 if(!/^[1-9][0-9]{0,19}$/.test(id)||BigInt(id)>18446744073709551615n||!name.trim()||name.length>32||/[\p{C}]/u.test(name))fail("Invalid Bedrock identity.");
 return {id,name};
}
async function currentAccount(env,uid){
 const project=env.FIREBASE_PROJECT,serviceToken=await accessToken(env,project);
 const response=await fetch("https://firestore.googleapis.com/v1/projects/"+encodeURIComponent(project)+"/databases/(default)/documents/users/"+encodeURIComponent(uid),{headers:{Authorization:"Bearer "+serviceToken},cf:{cacheTtl:0}});
 if(response.status===404)return null;
 if(!response.ok)fail("Account verification unavailable.",503);
 return (await response.json()).fields||{};
}
function activeAccount(fields,now){
 if(!fields)return false;
 const status=fields.status?.stringValue||"active";
 return status==="active"||status==="banned"&&Number.isFinite(Date.parse(fields.banUntil?.timestampValue))&&Date.parse(fields.banUntil.timestampValue)<=now;
}
async function verifySiteAccount(env,idToken,now){
 if(!live(env))fail("Minecraft linking is not available in preview.",503);
 const uid=await verifyFirebaseIdentity(env.FIREBASE_PROJECT,idToken,true,false,{requireAccount:true});
 const claims=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(idToken.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0))));
 const serviceToken=await accessToken(env,env.FIREBASE_PROJECT,"https://www.googleapis.com/auth/identitytoolkit");
 const response=await fetch("https://identitytoolkit.googleapis.com/v1/projects/"+encodeURIComponent(env.FIREBASE_PROJECT)+"/accounts:lookup",{method:"POST",headers:{Authorization:"Bearer "+serviceToken,"Content-Type":"application/json"},body:JSON.stringify({localId:[uid]})});
 if(!response.ok)fail("Account verification unavailable.",503);
 const user=(await response.json()).users?.find(u=>u.localId===uid);
 if(!user||user.disabled||user.emailVerified!==true||user.email!==claims.email||Number(user.validSince||0)>claims.auth_time)fail("Sign in again with a verified account.",401);
 if(!activeAccount(await currentAccount(env,uid),now))fail("An active account is required.",403);
 return uid;
}
const linkedRow=(db,uid,edition)=>db.prepare("SELECT edition,minecraft_id,minecraft_name,linked_at FROM minecraft_links WHERE uid=? AND edition=?").bind(uid,edition).first();
const pendingRow=(db,uid,edition,now)=>db.prepare("SELECT edition,minecraft_id,minecraft_name,expires_at,verified_at FROM minecraft_link_challenges WHERE uid=? AND edition=? AND expires_at>?").bind(uid,edition,now).first();
const publicLink=row=>row?{edition:row.edition,minecraftId:row.minecraft_id,name:row.minecraft_name,linkedAt:row.linked_at}:null;
const publicPending=row=>row?{edition:row.edition,minecraftId:row.minecraft_id,name:row.minecraft_name,expiresAt:row.expires_at,verified:row.verified_at!==null}:null;
async function ownState(env,uid,now){
 const available=minecraftLinkAvailability(env);
 const db=env.ORDERS;
 if(!db)return {available,links:[],pending:[]};
 try{
  const [links,pending]=await Promise.all([
   db.prepare("SELECT edition,minecraft_id,minecraft_name,linked_at FROM minecraft_links WHERE uid=?").bind(uid).all(),
   db.prepare("SELECT edition,minecraft_id,minecraft_name,expires_at,verified_at FROM minecraft_link_challenges WHERE uid=? AND expires_at>?").bind(uid,now).all()
  ]);
  return {available,links:(links.results||[]).map(publicLink),pending:(pending.results||[]).map(publicPending)};
 }catch(e){
  // A pre-launch deployment may ship the UI and backend before D1 is migrated.
  // Never treat a database outage as an empty account when linking is enabled.
  if(!available.java&&!available.bedrock&&/no such table: minecraft_link/i.test(String(e.message)))return {available,links:[],pending:[]};
  fail("Minecraft account linking storage is temporarily unavailable.",503);
 }
}
export async function minecraftSiteLink(env,input,{now=Date.now(),getUid=verifySiteAccount,generateCode=freshCode}={}){
 const action=input?.action;
 if(!["status","issue","confirm","cancel","unlink"].includes(action))fail("Unknown link action.");
 const uid=await getUid(env,input.idToken,now);
 if(action==="status")return ownState(env,uid,now);
 const edition=editionOf(input.edition),db=env.ORDERS;
 if(action==="issue"||action==="confirm")requireAvailable(env,edition);
 if(action==="issue"){
  if(await linkedRow(db,uid,edition))fail("Unlink your existing account first.",409);
  const code=generateCode();
  if(!validCode(code))fail("Code generation unavailable.",503);
  // Issuing another code replaces the entire previous proof. Both the
  // uniqueness guard and the rate limit are part of this atomic write.
  const result=await db.prepare(`INSERT INTO minecraft_link_challenges(uid,edition,challenge_hash,created_at,expires_at)
   SELECT ?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM minecraft_links WHERE uid=? AND edition=?)
   ON CONFLICT(uid,edition) DO UPDATE SET challenge_hash=excluded.challenge_hash,
    created_at=excluded.created_at,expires_at=excluded.expires_at,minecraft_id=NULL,minecraft_name=NULL,verified_at=NULL
   WHERE minecraft_link_challenges.created_at<=?`).bind(uid,edition,await hash(code.toLowerCase()),now,now+TTL,uid,edition,now-REISSUE).run();
  if(result.meta?.changes!==1)fail("Wait 30 seconds before requesting another code.",429);
  return {edition,code,expiresAt:now+TTL};
 }
 if(action==="cancel"){
  await db.prepare("UPDATE minecraft_link_challenges SET expires_at=0,minecraft_id=NULL,minecraft_name=NULL,verified_at=NULL WHERE uid=? AND edition=?").bind(uid,edition).run();
  return ownState(env,uid,now);
 }
 if(action==="confirm"){
  // A stale page cannot confirm a different player. The browser provides an
  // expected ID, but only the stored server proof is used as the inserted ID.
  const pending=await pendingRow(db,uid,edition,now);
  if(!pending||pending.verified_at===null||input.minecraftId!==pending.minecraft_id)fail("Verify that account on the Minecraft server first, then refresh.",409);
  const [inserted]=await db.batch([
   db.prepare(`INSERT INTO minecraft_links(uid,edition,minecraft_id,minecraft_name,linked_at,account_checked_at)
    SELECT uid,edition,minecraft_id,minecraft_name,?,? FROM minecraft_link_challenges
    WHERE uid=? AND edition=? AND expires_at>? AND verified_at IS NOT NULL AND minecraft_id=?
    ON CONFLICT DO NOTHING`).bind(now,now,uid,edition,now,input.minecraftId),
   enqueueConfirmedReward(db,uid,edition,input.minecraftId),
   db.prepare(`DELETE FROM minecraft_link_challenges WHERE uid=? AND edition=? AND minecraft_id=?
    AND EXISTS(SELECT 1 FROM minecraft_links WHERE uid=? AND edition=? AND minecraft_id=?)`).bind(uid,edition,input.minecraftId,uid,edition,input.minecraftId)
  ]);
  if(inserted.meta?.changes!==1){
   const current=await linkedRow(db,uid,edition);
   if(current?.minecraft_id!==input.minecraftId)fail("This Minecraft account is already linked or its verification expired.",409);
  }
  // Queue and link confirmation were one D1 batch. A transient Firestore
  // failure cannot undo the link; durable outbox and scheduled retry handle it.
  try{await processConfirmedLinkReward(env,uid,edition,input.minecraftId,{now});}catch{console.warn("Minecraft link reward pending");}
  return ownState(env,uid,now);
 }
 // Unlink only the authenticated account's currently shown identity, not
 // arbitrary users, and invalidate concurrent or stale pending challenges.
 if(typeof input.minecraftId!=="string"||input.minecraftId.length>36)fail("Invalid link.");
 await db.batch([
  db.prepare("DELETE FROM minecraft_link_challenges WHERE uid=? AND edition=? AND EXISTS(SELECT 1 FROM minecraft_links WHERE uid=? AND edition=? AND minecraft_id=?)").bind(uid,edition,uid,edition,input.minecraftId),
  db.prepare("DELETE FROM minecraft_links WHERE uid=? AND edition=? AND minecraft_id=?").bind(uid,edition,input.minecraftId)
 ]);
 // Idempotent; never reveal whether a link belongs to a different member.
 return ownState(env,uid,now);
}
export async function minecraftServerProof(env,request,input,{now=Date.now()}={}){
 // Deliberately no browser origin or Firebase token can authorize proof.
 // Only the server holds this randomly generated 256-bit shared secret.
 if(!ready(env))fail("Minecraft verification is not open yet.",503);
 if(request.headers.has("Origin"))fail("Server authorization required.",403);
 const authorization=request.headers.get("Authorization")||"";
 if(authorization.length!==71||!authorization.startsWith("Bearer ")||!equal(await hash(authorization.slice(7)),await hash(env.MINECRAFT_LINK_SECRET)))fail("Server authorization required.",403);
 const edition=editionOf(input?.edition);
 requireAvailable(env,edition);
 const code=input.code;
 if(!validCode(code))fail("Invalid or expired linking code.",409);
 const {id,name}=normalizeIdentity(edition,input.minecraftId,input.minecraftName);
 const codeHash=await hash(code.toLowerCase()),db=env.ORDERS;
 // No client supplied identity is accepted by the site route; this write
 // can only be made by a trusted server session using the private secret.
 const result=await db.prepare(`UPDATE minecraft_link_challenges SET minecraft_id=?,minecraft_name=?,verified_at=?
  WHERE challenge_hash=? AND edition=? AND expires_at>? AND verified_at IS NULL
  AND NOT EXISTS(SELECT 1 FROM minecraft_links WHERE edition=? AND minecraft_id=?)`).bind(id,name,now,codeHash,edition,now,edition,id).run();
 if(result.meta?.changes!==1){
  // Safe retries for the same server-authenticated player; a different
  // identity, expired challenge or replay after finalization is rejected.
  const row=await db.prepare("SELECT minecraft_id FROM minecraft_link_challenges WHERE challenge_hash=? AND edition=? AND expires_at>? AND verified_at IS NOT NULL").bind(codeHash,edition,now).first();
  if(row?.minecraft_id!==id)fail("Invalid, expired or already used linking code.",409);
 }
 return {accepted:true};
}
async function authorizedProfileIdentity(env,request,input){
 if(!linkProfileEnabled(env))fail("Minecraft profile verification is not open yet.",503);
 if(request.headers.has("Origin"))fail("Server authorization required.",403);
 const authorization=request.headers.get("Authorization")||"";
 if(authorization.length!==71||!authorization.startsWith("Bearer ")||!equal(await hash(authorization.slice(7)),await hash(env.MINECRAFT_PROFILE_SECRET)))fail("Server authorization required.",403);
 if(!input||Object.keys(input).some(k=>!["edition","minecraftId","minecraftName"].includes(k)))fail("Invalid profile request.");
 const edition=editionOf(input.edition);
 requireAvailable(env,edition);
 const {id}=normalizeIdentity(edition,input.minecraftId,input.minecraftName);
 return {edition,id};
}
export async function minecraftServerProfile(env,request,input,opts={}){
 return linkedProfile(env,await authorizedProfileIdentity(env,request,input),opts);
}
export async function minecraftServerMembership(env,request,input,opts={}){
 return linkedMembership(env,await authorizedProfileIdentity(env,request,input),opts);
}
// Old challenges expire even if the feature is switched off. Archived/deleted
// website accounts must not indefinitely retain a game identity.
export async function cleanupMinecraftLinks(env,{now=Date.now(),account=currentAccount}={}){
 if(!live(env))return;
 const db=env.ORDERS;
 try{
  await db.prepare("DELETE FROM minecraft_link_challenges WHERE expires_at<=? AND created_at<=?").bind(now,now-REISSUE).run();
  const rows=await db.prepare("SELECT uid FROM minecraft_links GROUP BY uid HAVING MIN(account_checked_at)<=? ORDER BY MIN(account_checked_at) LIMIT 20").bind(now-86400000).all();
  for(const {uid} of rows.results||[]){
   const accountFields=await account(env,uid);
   if(!accountFields||accountFields.status?.stringValue==="archived"){
    await db.batch([
     db.prepare("DELETE FROM minecraft_link_challenges WHERE uid=?").bind(uid),
     db.prepare("DELETE FROM minecraft_links WHERE uid=?").bind(uid)
    ]);
   }else await db.prepare("UPDATE minecraft_links SET account_checked_at=? WHERE uid=?").bind(now,uid).run();
  }
 }catch(e){
  if(/no such table: minecraft_link/i.test(String(e.message))&&!ready(env))return;
  throw e;
 }
}
