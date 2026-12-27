import {verifySiteAccount} from "./minecraft-links.mjs";
const TTL=600000, REISSUE=30000, REDIRECT="https://princesstg-creations.com/pages/discord-link-callback";
const enc=new TextEncoder(),fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const digest=async t=>new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(t)));
const b64=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
const validState=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const validId=x=>typeof x==="string"&&/^[0-9]{17,20}$/.test(x);
const live=env=>env.STORE_MODE==="live"&&!!env.ORDERS&&!!env.FIREBASE_PROJECT&&env.REWARD_FIREBASE_PROJECT===env.FIREBASE_PROJECT;
const available=env=>live(env)&&env.DISCORD_LINK_ENABLED==="yes"&&validId(env.DISCORD_CLIENT_ID)&&(env.DISCORD_PUBLIC_PKCE==="yes"||typeof env.DISCORD_CLIENT_SECRET==="string"&&env.DISCORD_CLIENT_SECRET.length>=24);
async function state(env,uid,now){
 try{const db=env.ORDERS;const l=await db.prepare("SELECT discord_id,discord_name,linked_at FROM discord_links WHERE uid=?").bind(uid).first();
 const p=await db.prepare("SELECT discord_id,discord_name FROM discord_link_challenges WHERE uid=? AND expires_at>? AND verified_at IS NOT NULL").bind(uid,now).first();
 return {available:available(env),link:l?{id:l.discord_id,name:l.discord_name,linkedAt:l.linked_at}:null,pending:p?{id:p.discord_id,name:p.discord_name}:null};
 }catch(e){if(!available(env)&&/no such table: discord_link/i.test(String(e.message)))return {available:false,link:null,pending:null};fail("Discord linking storage unavailable.",503);}
}
async function identity(env,code,verifier,fetcher){
 const params=new URLSearchParams({client_id:env.DISCORD_CLIENT_ID,grant_type:"authorization_code",code,redirect_uri:REDIRECT,code_verifier:verifier});if(env.DISCORD_PUBLIC_PKCE!=="yes")params.set("client_secret",env.DISCORD_CLIENT_SECRET);
 let token;
 try{
 const res=await fetcher("https://discord.com/api/v10/oauth2/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:params,redirect:"error"});
 if(!res.ok)fail("Discord authorization expired or refused. Start again.",409);
 token=await res.json();
 if(typeof token.access_token!=="string"||!/^\S{10,1024}$/.test(token.access_token)||!/^bearer$/i.test(token.token_type)||String(token.scope).trim()!=="identify")fail("Discord authorization was not limited to identity.",409);
 const response=await fetcher("https://discord.com/api/v10/users/@me",{headers:{Authorization:"Bearer "+token.access_token},redirect:"error"});
 if(!response.ok)fail("Could not verify your Discord account.",409);
 const user=await response.json();
 if(!validId(user.id)||user.bot||typeof user.username!=="string"||!user.username.trim()||[...user.username].length>32||/[\p{C}]/u.test(user.username))fail("Invalid Discord account identity.",409);
 return {id:user.id,name:user.username};
 }catch(e){if(e.status)throw e;fail("Discord verification currently unavailable.",503);}
 finally{if(typeof token?.access_token==="string")try{
 const p=new URLSearchParams({client_id:env.DISCORD_CLIENT_ID,token:token.access_token});if(env.DISCORD_PUBLIC_PKCE!=="yes")p.set("client_secret",env.DISCORD_CLIENT_SECRET);
 await fetcher("https://discord.com/api/v10/oauth2/token/revoke",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:p,redirect:"error"});
 }catch{}}
}
export async function discordSiteLink(env,input,{now=Date.now(),getUid=verifySiteAccount,fetcher=fetch,generate=random}={}){
 if(!live(env))fail("Discord linking is not available in preview.",503);
 const action=input?.action;if(!["status","start","finish","confirm","cancel","unlink"].includes(action))fail("Unknown Discord link action.");
 const uid=await getUid(env,input.idToken,now),db=env.ORDERS;
 if(action==="status")return state(env,uid,now);
 if(["start","finish","confirm"].includes(action)&&!available(env))fail("Discord account linking is not open yet.",503);
 if(action==="start"){
 const s=generate(),verifier=generate();if(!validState(s)||!validState(verifier)||s===verifier)fail("Authorization generation unavailable.",503);
 const r=await db.prepare("INSERT INTO discord_link_challenges(uid,state_hash,verifier,created_at,expires_at) SELECT ?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM discord_links WHERE uid=?) ON CONFLICT(uid) DO UPDATE SET state_hash=excluded.state_hash,verifier=excluded.verifier,created_at=excluded.created_at,expires_at=excluded.expires_at,consumed_at=NULL,discord_id=NULL,discord_name=NULL,verified_at=NULL WHERE discord_link_challenges.created_at<=?").bind(uid,hex(await digest(s)),verifier,now,now+TTL,uid,now-REISSUE).run();
 if(Number(r.meta?.changes)!==1)fail("Unlink your account or wait 30 seconds before requesting another authorization.",409);
 const url=new URL("https://discord.com/oauth2/authorize");url.search=new URLSearchParams({client_id:env.DISCORD_CLIENT_ID,response_type:"code",redirect_uri:REDIRECT,scope:"identify",state:s,code_challenge:b64(await digest(verifier)),code_challenge_method:"S256",prompt:"consent"});
 return {url:url.href,state:s,expiresAt:now+TTL};
 }
 if(action==="finish"){
 if(!validState(input.state)||typeof input.code!=="string"||!/^[a-zA-Z0-9._~-]{6,1024}$/.test(input.code))fail("Invalid Discord authorization.",409);
 const hashed=hex(await digest(input.state));
 const p=await db.prepare("SELECT verifier FROM discord_link_challenges WHERE uid=? AND state_hash=? AND expires_at>? AND consumed_at IS NULL").bind(uid,hashed,now).first();
 if(!p||!validState(p.verifier))fail("Expired or invalid Discord authorization. Start again.",409);
 const claimed=await db.prepare("UPDATE discord_link_challenges SET consumed_at=?,verifier='' WHERE uid=? AND state_hash=? AND expires_at>? AND consumed_at IS NULL").bind(now,uid,hashed,now).run();
 if(Number(claimed.meta?.changes)!==1)fail("Discord authorization was already used.",409);
 const u=await identity(env,input.code,p.verifier,fetcher);
 const saved=await db.prepare("UPDATE discord_link_challenges SET discord_id=?,discord_name=?,verified_at=? WHERE uid=? AND state_hash=? AND expires_at>? AND consumed_at=? AND verified_at IS NULL AND NOT EXISTS(SELECT 1 FROM discord_links WHERE discord_id=?)").bind(u.id,u.name,now,uid,hashed,now,now,u.id).run();
 if(Number(saved.meta?.changes)!==1)fail("This Discord account is linked elsewhere or the authorization expired.",409);
 return state(env,uid,now);}
 if(action==="confirm"){
 if(!validId(input.discordId))fail("Review the verified account first.",409);
 const [inserted]=await db.batch([
 db.prepare("INSERT INTO discord_links(uid,discord_id,discord_name,linked_at,account_checked_at) SELECT uid,discord_id,discord_name,?,? FROM discord_link_challenges WHERE uid=? AND expires_at>? AND verified_at IS NOT NULL AND discord_id=? ON CONFLICT DO NOTHING").bind(now,now,uid,now,input.discordId),
 db.prepare("DELETE FROM discord_link_challenges WHERE uid=? AND discord_id=? AND EXISTS(SELECT 1 FROM discord_links WHERE uid=? AND discord_id=?)").bind(uid,input.discordId,uid,input.discordId)]);
 if(Number(inserted.meta?.changes)!==1){const cur=await state(env,uid,now);if(cur.link?.id!==input.discordId)fail("Discord account proof expired or was already linked.",409);}
 return state(env,uid,now);}
 if(action==="cancel"){await db.prepare("DELETE FROM discord_link_challenges WHERE uid=?").bind(uid).run();return state(env,uid,now);}
 if(!validId(input.discordId))fail("Review the linked account.",409);await db.prepare("DELETE FROM discord_links WHERE uid=? AND discord_id=?").bind(uid,input.discordId).run();return state(env,uid,now);
}
export async function cleanupDiscordLinks(env,{now=Date.now(),account}={}){
 if(!live(env))return;try{const db=env.ORDERS;await db.prepare("DELETE FROM discord_link_challenges WHERE expires_at<=?").bind(now).run();if(!account)return;const rows=await db.prepare("SELECT uid FROM discord_links WHERE account_checked_at<=? ORDER BY account_checked_at LIMIT 20").bind(now-86400000).all();for(const {uid} of rows.results||[]){const f=await account(env,uid);if(!f||f.status?.stringValue==="archived")await db.prepare("DELETE FROM discord_links WHERE uid=?").bind(uid).run();else await db.prepare("UPDATE discord_links SET account_checked_at=? WHERE uid=?").bind(now,uid).run();}}catch(e){if(!available(env)&&/no such table: discord_link/i.test(String(e.message)))return;throw e;}
}
