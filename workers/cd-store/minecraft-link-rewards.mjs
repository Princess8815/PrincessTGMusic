// Trusted Worker only. The actual PrincessTG website wallet is the sole balance.
// No client writes, membership multiplier, local Minecraft currency or user-provided amount.
import {accessToken} from "./rewards.js";
import {purchasedBankSlots} from "./minecraft-bank-slots.mjs";
import {scheduledMembership,membershipGrants,asTime} from "../../script/membership-schedule.mjs";

export const LINK_BONUS=500;
const fail=(message,status=503)=>{throw Object.assign(Error(message),{status});};
const value=x=>({stringValue:x});
const stamp=now=>({timestampValue:new Date(now).toISOString()});
const active=account=>(account?.fields?.status?.stringValue||"active")==="active"&&account?.fields?.role?.stringValue!=="banned";
export const linkBonusEnabled=env=>env.STORE_MODE==="live"&&!!env.ORDERS&&!!env.FIREBASE_PROJECT&&env.REWARD_FIREBASE_PROJECT===env.FIREBASE_PROJECT&&env.MINECRAFT_LINK_BONUS_ENABLED==="yes";
export const linkProfileEnabled=env=>env.STORE_MODE==="live"&&!!env.ORDERS&&!!env.FIREBASE_PROJECT&&env.REWARD_FIREBASE_PROJECT===env.FIREBASE_PROJECT&&env.MINECRAFT_PROFILE_ENABLED==="yes"&&/^[0-9a-f]{64}$/i.test(env.MINECRAFT_PROFILE_SECRET||"")&&env.MINECRAFT_PROFILE_SECRET.toLowerCase()!==String(env.MINECRAFT_LINK_SECRET||"").toLowerCase();
const validateUid=uid=>typeof uid==="string"&&uid.length>0&&uid.length<=128&&!/[\u0000-\u001f\/]/.test(uid)&&![".",".."].includes(uid);
const idPath=async(edition,id)=>{
 if(!["java","bedrock"].includes(edition)||typeof id!=="string"||!id)fail("Invalid bonus identity.");
 const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(edition+":"+id));
 return "minecraftLinkRewardIdentities/"+Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
};
function paths(uid){if(!validateUid(uid))fail("Invalid linked member.");const user="users/"+uid;return {user,wallet:user+"/wallets/starCoins",receipt:user+"/minecraftLinkRewards/firstLink"};}
const verify=(root,path,doc)=>({verify:root+"/"+path,currentDocument:doc?{updateTime:doc.updateTime}:{exists:false}});
const create=(root,path,fields)=>({update:{name:root+"/"+path,fields},currentDocument:{exists:false}});
function hasVersion(doc){return !!doc&&typeof doc.updateTime==="string"&&doc.updateTime.length>0;}
export function walletBalance(doc){
 if(!doc)return 0;
 if(!hasVersion(doc))fail("Wallet unavailable.");
 if(doc.fields?.currency?.stringValue&&doc.fields.currency.stringValue!=="starCoins")fail("Wallet currency mismatch.");
 const raw=doc.fields?.balance?.integerValue;
 if(raw===undefined&&!doc.fields?.balance)return 0;
 if(typeof raw!=="string"||!/^\d+$/.test(raw)||!Number.isSafeInteger(Number(raw))||Number(raw)<0)fail("Wallet balance unavailable.");
 return Number(raw);
}
async function firebaseStorage(env){
 const project=env.FIREBASE_PROJECT;
 const root="projects/"+project+"/databases/(default)/documents",origin="https://firestore.googleapis.com/v1/"+root;
 const token=await accessToken(env,project);
 const headers={Authorization:"Bearer "+token,"Content-Type":"application/json"};
 const read=async path=>{
  const r=await fetch(origin+"/"+path.split("/").map(encodeURIComponent).join("/"),{headers,cf:{cacheTtl:0}});
  if(r.status===404)return null;
  if(!r.ok)fail("Profile storage unavailable.");
  return r.json();
 };
 const commit=async writes=>{
  const r=await fetch(origin+":commit",{method:"POST",headers,body:JSON.stringify({writes})});
  if(r.ok)return true;
  const data=await r.json().catch(()=>({}));
  if([409,412].includes(r.status)||["ABORTED","FAILED_PRECONDITION","ALREADY_EXISTS"].includes(data.error?.status))return false;
  fail("Profile reward storage unavailable. The queued grant will retry.");
 };
 // Recheck current website Auth state without returning email or any account fields.
 const verifyAuth=async uid=>{
  const authToken=await accessToken(env,project,"https://www.googleapis.com/auth/identitytoolkit");
  const r=await fetch("https://identitytoolkit.googleapis.com/v1/projects/"+encodeURIComponent(project)+"/accounts:lookup",{
   method:"POST",headers:{Authorization:"Bearer "+authToken,"Content-Type":"application/json"},body:JSON.stringify({localId:[uid]})});
  if(!r.ok)fail("Profile account verification unavailable.");
  const user=(await r.json()).users?.find(u=>u.localId===uid);
  return !user?"absent":user.disabled||user.emailVerified!==true?"inactive":"active";
 };
 return {read,commit,root,verifyAuth};
}
/**
 * Only invoked for a persisted confirmed-link outbox record. All writes in
 * one Firestore commit: authoritative wallet + UID receipt + immutable game
 * identity marker. Existing wallet, account, and receipt checks cause races
 * to retry, never overwrite concurrent spending/earning.
 */
export async function awardLinkBonusWithStorage({read,commit,root,verifyAuth,uid,edition,minecraftId,clock=Date.now}){
 const p=paths(uid),identity=await idPath(edition,minecraftId);
 const authState=await verifyAuth(uid);
 if(authState!=="active")return {status:authState==="absent"?"absent":"inactive"};
 for(let i=0;i<5;i++){
  const [account,wallet,receipt,identityReceipt]=await Promise.all([read(p.user),read(p.wallet),read(p.receipt),read(identity)]);
  if(!account||account.fields?.status?.stringValue==="archived")return {status:"absent"};
  if(!active(account))return {status:"inactive"};
  if(!hasVersion(account)||(wallet&&!hasVersion(wallet))||(receipt&&!hasVersion(receipt))||(identityReceipt&&!hasVersion(identityReceipt)))fail("Reward records unavailable.");
  const balance=walletBalance(wallet);
  if(receipt){
   // Reserve other verified identities of this already-rewarded website UID.
   // This prevents later transfers/relinks of a second edition farming coins
   // through a different website account, without writing the wallet twice.
   if(!identityReceipt){
    const writes=[verify(root,p.user,account),verify(root,p.receipt,receipt),
      create(root,identity,{source:value("minecraft-first-link-v1"),grantedAt:stamp(clock()),paid:{booleanValue:false}})];
    if(!await commit(writes))continue;
   }
   return {status:"claimed",balance,awarded:0};
  }
  if(identityReceipt)return {status:"used",balance,awarded:0};
  if(!Number.isSafeInteger(balance+LINK_BONUS))fail("Reward exceeds supported wallet bounds.");
  const now=clock(),fields={source:value("minecraft-first-link-v1"),amount:{integerValue:String(LINK_BONUS)},grantedAt:stamp(now)};
  const writes=[
    verify(root,p.user,account),
    create(root,p.receipt,fields),
    create(root,identity,{source:fields.source,paid:{booleanValue:true},grantedAt:fields.grantedAt}),
    {update:{name:root+"/"+p.wallet,fields:{currency:value("starCoins")}},updateMask:{fieldPaths:["currency"]},
      currentDocument:wallet?{updateTime:wallet.updateTime}:{exists:false},
      updateTransforms:[{fieldPath:"balance",increment:{integerValue:String(LINK_BONUS)}}]}
  ];
  if(await commit(writes))return {status:"claimed",awarded:LINK_BONUS,balance:balance+LINK_BONUS};
 }
 fail("The verified reward will retry after concurrent changes.",409);
}
// The link-confirmation D1 batch adds a row only when a real verified link
// exists. The insert never accepts a client-supplied UID or unproven identity.
export function enqueueConfirmedReward(db,uid,edition,id){
 return db.prepare(`INSERT OR IGNORE INTO minecraft_link_reward_queue(uid,edition,minecraft_id,linked_at)
   SELECT uid,edition,minecraft_id,linked_at FROM minecraft_links WHERE uid=? AND edition=? AND minecraft_id=?`).bind(uid,edition,id);
}
const queueRow=(db,uid,edition,id)=>db.prepare("SELECT uid,edition,minecraft_id,linked_at,retry_at,attempts FROM minecraft_link_reward_queue WHERE uid=? AND edition=? AND minecraft_id=?").bind(uid,edition,id).first();
async function processRow(env,row,{now=Date.now(),storageFactory=firebaseStorage}={}){
 const db=env.ORDERS;
 const retry=async()=>{
  const delay=Math.min(3600000,30000*2**Math.min(7,Math.max(0,row.attempts||0)));
  await db.prepare("UPDATE minecraft_link_reward_queue SET attempts=attempts+1,retry_at=? WHERE uid=? AND edition=? AND minecraft_id=?").bind(now+delay,row.uid,row.edition,row.minecraft_id).run();
 };
 try{
  const storage=await storageFactory(env);
  const result=await awardLinkBonusWithStorage({...storage,uid:row.uid,edition:row.edition,minecraftId:row.minecraft_id,clock:()=>now});
  if(result.status==="inactive"){await retry();return;}
  // Even if a crash left this queue row after a successful Firestore commit,
  // replay will find its receipts. Never compensate/reverse the wallet here.
  if(["claimed","used","absent"].includes(result.status)){
   await db.prepare("DELETE FROM minecraft_link_reward_queue WHERE uid=? AND edition=? AND minecraft_id=?").bind(row.uid,row.edition,row.minecraft_id).run();
  }else await retry();
 }catch{await retry();} // leave verified link intact; no private identifiers or secret in logs.
}
export async function processConfirmedLinkReward(env,uid,edition,id,opts={}){
 if(!linkBonusEnabled(env))return;
 const row=await queueRow(env.ORDERS,uid,edition,id);
 const now=opts.now??Date.now();
 if(row&&row.retry_at<=now)await processRow(env,row,{...opts,now});
}
export async function processPendingLinkRewards(env,{now=Date.now(),storageFactory=firebaseStorage}={}){
 if(!linkBonusEnabled(env))return;
 const {results=[]}=await env.ORDERS.prepare("SELECT uid,edition,minecraft_id,linked_at,retry_at,attempts FROM minecraft_link_reward_queue WHERE retry_at<=? ORDER BY retry_at,linked_at LIMIT 8").bind(now).all();
 for(const row of results)await processRow(env,row,{now,storageFactory});
}
export async function linkedProfile(env,{edition,id},{storageFactory=firebaseStorage}={}){
 if(!linkProfileEnabled(env))fail("Profile linking is not open yet.");
 const db=env.ORDERS,bonus=linkBonusEnabled(env);
 const find=()=>db.prepare("SELECT uid,linked_at FROM minecraft_links WHERE edition=? AND minecraft_id=?").bind(edition,id).first();
 const unlinked={linked:false,starCoins:null,bonusStatus:bonus?"eligible":"disabled"};
 const row=await find();if(!row)return unlinked;
 const p=paths(row.uid),identity=await idPath(edition,id),storage=await storageFactory(env);
 if(await storage.verifyAuth(row.uid)!=="active")return {linked:false,starCoins:null,bonusStatus:"unavailable"};
 const [account,wallet,receipt,identityReceipt]=await Promise.all([storage.read(p.user),storage.read(p.wallet),storage.read(p.receipt),storage.read(identity)]);
 if(!account||!active(account))return {linked:false,starCoins:null,bonusStatus:"unavailable"};
 const balance=walletBalance(wallet);
 // Do not release the old account balance if an unlink/relink occurred while
 // fetching it. Neither website UID, email nor any receipt identifier returns.
 const current=await find();
 if(!current||current.uid!==row.uid||current.linked_at!==row.linked_at)return unlinked;
 return {linked:true,starCoins:balance,bonusStatus:receipt?"claimed":identityReceipt?"used":bonus?"pending":"disabled"};
}


// Uses the existing website's actual paid membership schedule, never a UI
// preview, sandbox balance, client assertion or complimentary staff override.
function firestoreValue(v,depth=0){
 if(v==null||depth>4)return undefined;
 if(typeof v.stringValue==="string")return v.stringValue;
 if(typeof v.timestampValue==="string")return v.timestampValue;
 if(typeof v.integerValue==="string"&&/^-?\d+$/.test(v.integerValue)&&Number.isSafeInteger(Number(v.integerValue)))return Number(v.integerValue);
 if(v.nullValue!==undefined)return null;
 if(v.arrayValue){const values=v.arrayValue.values||[];return values.length<=128?values.map(x=>firestoreValue(x,depth+1)):[];}
 if(v.mapValue){const fields=v.mapValue.fields||{};return Object.fromEntries(Object.entries(fields).filter(([k])=>["id","tier","start","end","periods","calendarAnchor"].includes(k)).map(([k,x])=>[k,firestoreValue(x,depth+1)]));}
 return undefined;
}
export function paidMembership(doc,now=Date.now()){
 const free={tier:"free",validUntil:now+20000};
 if(!doc)return free;
 const fields=doc.fields||{},f=k=>firestoreValue(fields[k]);
 const data={tier:f("tier"),expiresAt:f("expiresAt"),legacyUntil:f("legacyUntil"),creditGrants:f("creditGrants")};
 // A malformed present grant schedule is not treated as the legacy no-schedule case.
 if(fields.creditGrants&&data.creditGrants===undefined)data.creditGrants=[];
 const cur=scheduledMembership(data,now);
 if(!["flowey","aqualily","marina"].includes(cur.tier))return free;
 const grants=membershipGrants(data.creditGrants);
 const validUntil=Math.min(now+20000,cur.expiry,cur.grant?.end??Infinity,
  ...[asTime(data.legacyUntil),...(grants||[]).flatMap(g=>[g.start,g.end])].filter(t=>Number.isFinite(t)&&t>now));
 if(!(validUntil>now))return free;
 return {tier:cur.tier,validUntil};
}
export async function linkedMembership(env,{edition,id},{storageFactory=firebaseStorage,now=Date.now()}={}){
 if(!linkProfileEnabled(env)||env.MINECRAFT_MEMBERSHIP_ENABLED!=="yes")fail("Membership verification is not open yet.");
 const find=()=>env.ORDERS.prepare("SELECT uid,linked_at FROM minecraft_links WHERE edition=? AND minecraft_id=?").bind(edition,id).first();
 const free={tier:"free",validUntil:now+20000,extraSlots:0},row=await find();if(!row)return free;
 const storage=await storageFactory(env);
 if(await storage.verifyAuth(row.uid)!=="active")return free;
 const p=paths(row.uid);
 const [account,membership]=await Promise.all([storage.read(p.user),storage.read("memberships/"+row.uid)]);
 if(!account||!active(account))return free;
 // Website grants live complimentary membership to active owner/admin in
 // the actual/paid view. Explicit staff test views do not elevate access.
 // The sandbox staffTestMembershipOverrides collection is never consulted.
 let complimentary=false;
 if(["admin","owner"].includes(account.fields?.role?.stringValue)){
  const override=await storage.read("staffMembershipOverrides/"+row.uid);
  const mode=override?.fields?.mode?.stringValue;
  complimentary=!override||["actual","paid"].includes(mode);
 }
 const extraSlots=await purchasedBankSlots(env,row.uid);
 const current=await find();if(!current||current.uid!==row.uid||current.linked_at!==row.linked_at)return free;
 return {...(complimentary?{tier:"marina",validUntil:now+20000}:paidMembership(membership,now)),extraSlots};
}
