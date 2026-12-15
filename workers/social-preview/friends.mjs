import {verifyFirebaseIdentity} from "../cd-store/rewards.js";
async function studioIdentity(req,env){
 const token=req.headers.get("Authorization")?.match(/^Bearer (.+)$/)?.[1];
 if(!token)throw Object.assign(Error("Sign in required"),{status:401});
 const identity=await verifyFirebaseIdentity(env.FIREBASE_PROJECT,token,true,true);
 const url="https://firestore.googleapis.com/v1/projects/"+env.FIREBASE_PROJECT+"/databases/(default)/documents/users/"+encodeURIComponent(identity.uid)+"?mask.fieldPaths=role&mask.fieldPaths=status";
 const res=await fetch(url,{headers:{Authorization:"Bearer "+token}});
 if(!res.ok)throw Object.assign(Error("Account not available"),{status:[403,404].includes(res.status)?403:503});
 const fields=(await res.json()).fields;
 return {...identity,role:fields?.role?.stringValue,status:fields?.status?.stringValue};
}
const json=(data,status=200)=>Response.json(data,{status});
const err=(status,error)=>json({error},status);
const idPattern=/^[0-9a-f-]{36}$/i;
const codePattern=/^[0-9a-f]{32}$/i;
export const schema=`
CREATE TABLE IF NOT EXISTS social_friend_profiles (
 uid TEXT PRIMARY KEY, code TEXT UNIQUE, label TEXT NOT NULL, last_request INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS social_friend_pairs (
 id TEXT UNIQUE NOT NULL, lo TEXT NOT NULL, hi TEXT NOT NULL,
 requester TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('pending','accepted')),
 created INTEGER NOT NULL, PRIMARY KEY(lo,hi)
);`;
export function createFriendsWorker({identify=studioIdentity}={}){
 return {async fetch(req,env){
  const origin=req.headers.get("Origin"), expected=env.SOCIAL_PREVIEW_ORIGIN;
  if(env.SOCIAL_PREVIEW_ENABLED!=="yes"||!/^https:\/\/[a-z0-9-]+\.princesstgcreations\.pages\.dev$/.test(expected||"")||origin!==expected)return err(404,"Private preview unavailable.");
  const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"Authorization, Content-Type","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store"};
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
  let response;
  try{
   const a=await identify(req,env);
   if(!a.email||a.status!=="active"||!["owner","admin","user"].includes(a.role)||!(env.SOCIAL_PREVIEW_UIDS||"").split(",").map(s=>s.trim()).includes(a.uid))response=err(403,"Invite-only preview.");
   else response=await route(req,env.DB,a.uid);
  }catch(e){response=err(e.status===401?401:e.status===403?403:503,e.status===401?"Sign in to continue.":e.status===403?"A verified active preview account is required.":"Friends preview unavailable.");}
  const result=new Headers(response.headers);for(const [k,v] of Object.entries(headers))result.set(k,v);
  return new Response(response.body,{status:response.status,headers:result});
 }};
}
async function route(req,db,uid){
 const path=new URL(req.url).pathname;
 if(path!=="/friends")return err(404,"Not found.");
 const stmt=(s,...args)=>db.prepare(s).bind(...args);
 if(req.method==="GET"){
  const own=await stmt("SELECT code,label FROM social_friend_profiles WHERE uid=?",uid).first();
  const pairs=await stmt(`SELECT f.id,f.status, f.requester=? AS outgoing, p.label FROM social_friend_pairs f
   JOIN social_friend_profiles p ON p.uid=CASE WHEN f.lo=? THEN f.hi ELSE f.lo END
   WHERE f.lo=? OR f.hi=? ORDER BY f.created DESC LIMIT 200`,uid,uid,uid,uid).all();
  return json({profile:own||null,connections:pairs.results});
 }
 if(req.method!=="POST")return err(405,"Method not allowed.");
 if(!req.body||!req.headers.get("Content-Type")?.startsWith("application/json"))return err(400,"Expected JSON.");
 let input;
 try{
  let raw="",n=0;const reader=req.body.getReader(),decoder=new TextDecoder();
  for(;;){const r=await reader.read();if(r.done)break;n+=r.value.byteLength;if(n>2048){void reader.cancel().catch(()=>{});return err(413,"Request too large.");}raw+=decoder.decode(r.value,{stream:true});}
  input=JSON.parse(raw+decoder.decode());if(!input||typeof input!=="object")return err(400,"Expected JSON.");
 }catch{return err(400,"Invalid request.");}
 const {action,id}=input;
 if(action==="enable"){
  const label=typeof input.label==="string"?input.label.trim():"";
  if(!label||label.length>32||/[\p{Cc}\p{Cf}]/u.test(label))return err(400,"Enter a display name up to 32 characters.");
  const code=crypto.randomUUID().replaceAll("-","");
  await stmt("INSERT INTO social_friend_profiles(uid,code,label) VALUES (?,?,?) ON CONFLICT(uid) DO UPDATE SET code=excluded.code,label=excluded.label",uid,code,label).run();
  return json({ok:true,code});
 }
 if(action==="disable"){
  await stmt("UPDATE social_friend_profiles SET code=NULL WHERE uid=?",uid).run();
  return json({ok:true});
 }
 if(action==="request"){
  const code=typeof input.code==="string"?input.code.trim().toLowerCase():"";
  if(!codePattern.test(code))return err(400,"Enter a complete friend code.");
  const now=Date.now();
  const charged=await stmt("UPDATE social_friend_profiles SET last_request=? WHERE uid=? AND code IS NOT NULL AND last_request<=?",now,uid,now-10_000).run();
  if(!charged.meta.changes)return err(429,"Enable your profile first, or wait 10 seconds before trying again.");
  const peer=await stmt("SELECT uid FROM social_friend_profiles WHERE code=? AND uid<>?",code,uid).first();
  if(!peer)return err(404,"That friend code is unavailable.");
  const [lo,hi]=[uid,peer.uid].sort();
  const result=await stmt(`INSERT INTO social_friend_pairs(id,lo,hi,requester,status,created)
    SELECT ?,?,?,?,'pending',? WHERE EXISTS (SELECT 1 FROM social_friend_profiles WHERE uid=? AND code=?)
    AND (SELECT count(*) FROM social_friend_pairs WHERE lo=? OR hi=?)<100
    AND (SELECT count(*) FROM social_friend_pairs WHERE lo=? OR hi=?)<100
    ON CONFLICT(lo,hi) DO NOTHING`,crypto.randomUUID(),lo,hi,uid,now,peer.uid,code,uid,uid,peer.uid,peer.uid).run();
  if(!result.meta.changes)return err(409,"The request could not be added; check your existing connections.");
  return json({ok:true},201);
 }
 if(!idPattern.test(typeof id==="string"?id:""))return err(400,"Invalid connection.");
 const membership="id=? AND (lo=? OR hi=?)";
 const actions={
  accept:["UPDATE social_friend_pairs SET status='accepted' WHERE "+membership+" AND status='pending' AND requester<>?",[uid]],
  decline:["DELETE FROM social_friend_pairs WHERE "+membership+" AND status='pending' AND requester<>?",[uid]],
  cancel:["DELETE FROM social_friend_pairs WHERE "+membership+" AND status='pending' AND requester=?",[uid]],
  remove:["DELETE FROM social_friend_pairs WHERE "+membership+" AND status='accepted'",[]]
 };
 if(!Object.hasOwn(actions,action))return err(400,"Unknown action.");
 const [sql,args]=actions[action],result=await stmt(sql,id,uid,uid,...args).run();
 return result.meta.changes?json({ok:true}):err(404,"Connection is no longer available.");
}
export default createFriendsWorker();
