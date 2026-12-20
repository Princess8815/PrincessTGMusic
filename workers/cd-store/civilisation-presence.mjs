import {accessToken,verifyFirebaseIdentity} from "./rewards.js";

const DAY_MS=86_400_000, ACTIVE_MS=180_000, WRITE_INTERVAL_MS=45_000;
const fail=(message,status)=>{throw Object.assign(new Error(message),{status});};

export async function civilisationPresenceWithStorage({store,uid,input,readAccount,clock=Date.now}){
 if(typeof uid!=="string"||!uid||uid.length>128)fail("Sign in to record gameplay.",401);
 if(!store)fail("Civilisation player counts are unavailable.",503);
 const now=clock();
 if(input.action==="presence-heartbeat"){
  // A unique row per verified player, independent of saves, tabs, or servers.
  // Use an atomic, conditional update to limit writes even across devices.
  await store.prepare(`INSERT INTO civilisation_players(uid, last_seen_at) VALUES (?, ?)
    ON CONFLICT(uid) DO UPDATE SET last_seen_at=excluded.last_seen_at
    WHERE civilisation_players.last_seen_at<=?`).bind(uid,now,now-WRITE_INTERVAL_MS).run();
  return {ok:true};
 }
 if(input.action!=="presence-counts")fail("Invalid presence request.",400);
 const actor=await readAccount(uid);
 if(actor?.fields?.role?.stringValue!=="owner"||(actor.fields?.status?.stringValue||"active")!=="active")
  fail("Active site owner required.",403);
 const row=await store.prepare(`SELECT
    (SELECT COUNT(*) FROM civilisation_players WHERE last_seen_at>=?) AS playing,
    (SELECT COUNT(*) FROM civilisation_players WHERE last_seen_at>=?) AS played24h,
    (SELECT COUNT(*) FROM civilisation_players) AS allTime`).bind(now-ACTIVE_MS,now-DAY_MS).first();
 return {playing:row.playing,played24h:row.played24h,allTime:row.allTime};
}

export async function civilisationPresenceService(env,input){
 const project=env.FIREBASE_PROJECT;
 if(env.STORE_MODE!=="live"||!project||env.REWARD_FIREBASE_PROJECT!==project)fail("Civilisation player counts are unavailable.",503);
 // Account-based telemetry is independent of email confirmation. Owner reads still require it.
 const uid=await verifyFirebaseIdentity(project,input.idToken,input.action!=="presence-heartbeat",false,{requireAccount:true});
 const readAccount=async id=>{
  const token=await accessToken(env,project);
  const url="https://firestore.googleapis.com/v1/projects/"+encodeURIComponent(project)+"/databases/(default)/documents/users/"+encodeURIComponent(id);
  const response=await fetch(url,{headers:{Authorization:"Bearer "+token}});
  if(response.status===404)return null;
  if(!response.ok)fail("Civilisation player counts are unavailable.",503);
  return response.json();
 };
 return civilisationPresenceWithStorage({store:env.ORDERS,uid,input,readAccount});
}
