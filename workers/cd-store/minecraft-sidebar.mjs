/** Read-only, server-authenticated Minecraft sidebar access. No reward or wallet writes. */
import {accessToken} from "./rewards.js";
import {fieldsToState} from "./membership-fulfillment.mjs";
import {scheduledMembership,membershipGrants,asTime} from "../../script/membership-schedule.mjs";
import {activeTier} from "../../script/membership-tiers.mjs";
import {activeMembershipStaff,STAFF_MEMBERSHIP_MODES} from "../../script/staff-membership-core.mjs";
const fail=(message,status=503)=>{throw Object.assign(Error(message),{status});};
const encoder=new TextEncoder();
const sha=async x=>new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(x)));
const equal=(a,b)=>{let diff=a.length^b.length;for(let i=0;i<a.length;i++)diff|=a[i]^(b[i]||0);return diff===0;};
const hex64=x=>typeof x==="string"&&x.length===64&&/^[0-9a-f]+$/i.test(x);
const uuid=x=>typeof x==="string"&&x.length===36&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x);
const validUid=x=>typeof x==="string"&&x.length>0&&x.length<=128&&!/[\/\u0000-\u001f]/.test(x)&&x!=="."&&x!=="..";
const unavailable=()=>({status:"unavailable",starCoins:null});
const unlinked=()=>({status:"unlinked",starCoins:null});
const enabled=env=>env.STORE_MODE==="live"&&!!env.ORDERS&&!!env.FIREBASE_PROJECT&&env.REWARD_FIREBASE_PROJECT===env.FIREBASE_PROJECT&&env.MINECRAFT_SIDEBAR_ENABLED==="yes"&&env.MINECRAFT_LINK_ENABLED==="yes"&&env.MINECRAFT_LINK_JAVA==="yes"&&hex64(env.MINECRAFT_SIDEBAR_SECRET)&&env.MINECRAFT_SIDEBAR_SECRET.toLowerCase()!==String(env.MINECRAFT_LINK_SECRET||"").toLowerCase();
export function starCoinBalance(doc){
 if(!doc)return 0;
 const currency=doc.fields?.currency?.stringValue;
 if(currency&&currency!=="starCoins")fail("Wallet currency unavailable.");
 if(typeof doc.updateTime!=="string"||!doc.updateTime)fail("Wallet revision unavailable.");
 const raw=doc.fields?.balance?.integerValue;
 if(raw===undefined&&!doc.fields?.balance)return 0;
 if(typeof raw!=="string"||!/^\d+$/.test(raw)||!Number.isSafeInteger(Number(raw))||Number(raw)<0)fail("Wallet balance unavailable.");
 return Number(raw);
}
/** Live, server-written paid membership terms authorize a decorative rank. */
export function membershipRank(doc,now){
 const free={membershipTier:"bubbles",membershipValidUntil:null};
 if(!doc)return free;
 if(typeof doc.updateTime!=="string"||!doc.updateTime||!doc.fields)return {membershipTier:null,membershipValidUntil:null};
 const state=fieldsToState(doc.fields);
 const unknown={membershipTier:null,membershipValidUntil:null};
 if(doc.fields.tier&&(!state.tier||!["bubbles","flowey","aqualily","marina"].includes(state.tier)))return unknown;
 if(doc.fields.creditGrants){
  try{const raw=JSON.parse(state.creditGrants);if(!Array.isArray(raw)||membershipGrants(state.creditGrants)?.length!==raw.length)return unknown;}catch{return unknown;}
 }
 const current=scheduledMembership(state,now);
 if(current.tier==="bubbles")return free;
 if(!["flowey","aqualily","marina"].includes(current.tier))return {membershipTier:null,membershipValidUntil:null};
 const grants=membershipGrants(state.creditGrants);
 const legacy=asTime(state.legacyUntil),boundary=Number.isFinite(legacy)?legacy:grants?.[0]?.start;
 const end=Math.min(current.expiry,current.grant?.end??(grants===null?current.expiry:boundary));
 if(!Number.isSafeInteger(end)||end<=now)return {membershipTier:null,membershipValidUntil:null};
 return {membershipTier:current.tier,membershipValidUntil:end};
}
/** Match the website effective tier: verified active owner/admin gets the
 * complimentary tier or their live staff override. No client-supplied role,
 * paid rank or test-mode record is ever accepted. Staff lease requires revalidation. */
export async function effectiveMinecraftRank(api,uid,account,now){
 const free={membershipTier:"bubbles",membershipValidUntil:null};
 const unknown={membershipTier:null,membershipValidUntil:null};
 const role=account?.fields?.role?.stringValue,status=account?.fields?.status?.stringValue||"active";
 // Website currentTier is inactive when status is not active or role is banned.
 if(status!=="active"||role==="banned")return free;
 if(activeMembershipStaff({role,status})){
  const override=await api.read("staffMembershipOverrides/"+uid);
  const mode=override?.fields?.mode?.stringValue;
  if(override&&(!mode||!STAFF_MEMBERSHIP_MODES.includes(mode)))return unknown;
  const tier=activeTier({staff:true,override:mode??"actual",active:true},now);
  if(tier==="bubbles")return free;
  if(!["flowey","aqualily","marina"].includes(tier))return unknown;
  // Complimentary terms do not expire on the website; this is a freshness
  // lease (not a subscription expiry), so role demotion/free-mode changes fail closed.
  const end=now+45000;
  return Number.isSafeInteger(end)?{membershipTier:tier,membershipValidUntil:end}:unknown;
 }
 return membershipRank(await api.read("memberships/"+uid),now);
}
async function storage(env){
 const project=env.FIREBASE_PROJECT;
 const root="https://firestore.googleapis.com/v1/projects/"+encodeURIComponent(project)+"/databases/(default)/documents/";
 const token=await accessToken(env,project);
 const headers={Authorization:"Bearer "+token};
 const read=async path=>{
  const r=await fetch(root+path.split("/").map(encodeURIComponent).join("/"),{headers,cf:{cacheTtl:0}});
  if(r.status===404)return null;
  if(!r.ok)fail("Account profile unavailable.");
  return r.json();
 };
 const verifyAuth=async uid=>{
  const authToken=await accessToken(env,project,"https://www.googleapis.com/auth/identitytoolkit");
  const r=await fetch("https://identitytoolkit.googleapis.com/v1/projects/"+encodeURIComponent(project)+"/accounts:lookup",{
   method:"POST",headers:{Authorization:"Bearer "+authToken,"Content-Type":"application/json"},body:JSON.stringify({localId:[uid]})});
  if(!r.ok)fail("Account verification unavailable.");
  const member=(await r.json()).users?.find(u=>u.localId===uid);
  return !!member&&!member.disabled&&member.emailVerified===true;
 };
 return {read,verifyAuth};
}
export async function minecraftSidebar(env,request,input,{storageFactory=storage,now=Date.now()}={}){
 if(!enabled(env))fail("Minecraft sidebar is not open yet.");
 if(request.headers.has("Origin"))fail("Server authorization required.",403);
 const auth=request.headers.get("Authorization")||"";
 if(auth.length!==71||!auth.startsWith("Bearer ")||!equal(await sha(auth.slice(7)),await sha(env.MINECRAFT_SIDEBAR_SECRET)))fail("Server authorization required.",403);
 // Only strict Java immutable player identity is accepted. The authenticated game server supplies this from its own session.
 // Never accept UID, username, link code, account token, balance, target player or edition supplied by any browser.
 if(input?.edition!=="java"||!uuid(input.minecraftId)||Object.keys(input).some(k=>!["edition","minecraftId"].includes(k)))fail("Invalid server identity.",400);
 const id=input.minecraftId.toLowerCase();
 const find=()=>env.ORDERS.prepare("SELECT uid,linked_at FROM minecraft_links WHERE edition='java' AND minecraft_id=?").bind(id).first();
 const row=await find();if(!row)return unlinked();
 if(!validUid(row.uid))return unavailable();
 try{
  const api=await storageFactory(env);
  if(!await api.verifyAuth(row.uid))return unavailable();
  const account=await api.read("users/"+row.uid);
  if(!account)return unavailable();
  const accountStatus=account.fields?.status?.stringValue||"active";
  if(!(accountStatus==="active"||(accountStatus==="banned"&&Number.isFinite(Date.parse(account.fields?.banUntil?.timestampValue))&&Date.parse(account.fields.banUntil.timestampValue)<=now)))return unavailable();
  const wallet=await api.read("users/"+row.uid+"/wallets/starCoins");
  const balance=starCoinBalance(wallet);
  // Rank lookup failure does not fabricate paid access or break an otherwise verified wallet.
  let rank={membershipTier:null,membershipValidUntil:null};
  try{rank=await effectiveMinecraftRank(api,row.uid,account,now);}catch{}
  // A concurrent unlink/relink must never expose the previous member's wallet.
  const current=await find();
  if(!current||current.uid!==row.uid||current.linked_at!==row.linked_at)return unlinked();
  return {status:"linked",starCoins:balance,...rank};
 }catch{return unavailable();}
}
