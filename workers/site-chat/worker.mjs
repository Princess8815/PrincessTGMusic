import {safeRpgChatPortrait} from "../../script/rpg-chat-cosmetics.mjs";
import {CHAT_MESSAGE_LIMIT,chatMessageLength} from "../../script/chat-message-limit.mjs";
import {filterChatProfanity,verifiedAdultForChat} from "./chat-safety.mjs";
import {screenChatMessage} from "./openai-moderation.mjs";
import {readRpgChatProfile,safeRpgChatName} from "./rpg-chat-name.mjs";
import {allowedSources,sourceForRoom,universalEnabled,bridgeSource,bridgeActor,safeBridgeName,parseCursor} from "./universal-chat.mjs";
import {verifyFirebaseIdentity} from "../cd-store/rewards.js";

const DAY=86_400_000, RETENTION=14*DAY, ORIGIN=/^https:\/\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.princesstgcreations\.pages\.dev$/;
const ID=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const ACTOR=/^[a-f0-9]{40}$/;
const RULES_VERSION="2026-12-preview-1",AI_REPORTER="ptg:openai-moderation";
const REPEAT_REASON="Repeated targeted harassment detected in chat. Chat posting is paused for 15 minutes.";
const SEVERE_REPORT="Held by OpenAI: high-scoring harassment or identity-based hate";
const MUTED_EFFECT="You can read, report and block in chat, and keep using the website and games. Only sending chat messages is disabled.";
const MUTE_MINUTES=new Set([15,60,1440,10080]);
const REASONS=new Set(["harassment","hate","sexual","personal-info","spam","other"]);
const enc=new TextEncoder();
const err=(message,status=400)=>Object.assign(new Error(message),{status});
const LIVE_ORIGIN="https://princesstg-creations.com";
const production=env=>env.RPG_CHAT_DEPLOYMENT==="production";
const open=env=>production(env)
 ? env.RPG_CHAT_PUBLIC_ENABLED==="yes" && signedInPreviewOpen(env)
   && typeof env.CHAT_ACTOR_SECRET==="string" && env.CHAT_ACTOR_SECRET.length>=32
   && Boolean(env.CHAT_DB)
 : env.CHAT_PREVIEW_ENABLED==="yes" && ORIGIN.test(env.CHAT_PREVIEW_ORIGIN||"");
const label=id=>"Member "+id.slice(0,7).toUpperCase();
const changes=result=>Number(result?.meta?.changes);
const jsonify=(value,status=200)=>Response.json(value,{status});

async function readJson(req){
 if(req.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase()!=="application/json")throw err("Expected JSON.",415);
 if(Number(req.headers.get("Content-Length"))>2500)throw err("Request too large.",413);
 if(!req.body)throw err("Request body required.");
 const reader=req.body.getReader(), bytes=new Uint8Array(2500);let used=0;
 try{
  for(;;){const {value,done}=await reader.read();if(done)break;
   if(used+value.byteLength>bytes.length){void reader.cancel().catch(()=>{});throw err("Request too large.",413);}
   bytes.set(value,used);used+=value.byteLength;
  }
  const value=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes.subarray(0,used)));
  if(!value||typeof value!=="object"||Array.isArray(value))throw err("Expected a JSON object.");
  return value;
 }catch(e){throw e.status?e:err("Invalid request.");}finally{reader.releaseLock();}
}
function normalizeMessage(value){
 if(typeof value!=="string")throw err("Enter a message.");
 const body=value.normalize("NFC").trim();
 if(!body||chatMessageLength(body)>CHAT_MESSAGE_LIMIT||/[\p{Cc}\p{Bidi_Control}\u200B\u2060\uFEFF]/u.test(body))throw err(`Enter one line, up to ${CHAT_MESSAGE_LIMIT} characters.`);
 if(/(?:https?:|www\.|\b[a-z][a-z0-9-]+\.(?:com|net|org|gg|io|dev|me|co|xyz)\b|[\w.+-]+@[\w-]+\.[\w.-]+)/i.test(body))throw err("Links and email addresses aren’t allowed in preview chat.");
 return body;
}
const eligibleSiteRoles=new Set(["user","admin","owner"]);
const signedInPreviewOpen=env=>env.CHAT_PREVIEW_SIGNED_IN_OPEN==="yes"&&env.CHAT_OPENAI_MODERATION==="yes"&&typeof env.OPENAI_API_KEY==="string"&&env.OPENAI_API_KEY.trim().length>0;
export const mayUseChatPreview=(env,invited,role)=>eligibleSiteRoles.has(role)&&(signedInPreviewOpen(env)||invited||(env.CHAT_PREVIEW_OWNER_ONLY_BOOTSTRAP==="yes"&&role==="owner"));
async function firebaseUser(req,env){
 const token=req.headers.get("Authorization")?.match(/^Bearer ([^\s]+)$/)?.[1];
 if(!token)throw err("Sign in to use Global Chat.",401);
 let uid;try{uid=await verifyFirebaseIdentity(env.FIREBASE_PROJECT,token,true);}catch(e){
  if(e.status===503)throw err("Sign-in verification unavailable.",503);
  throw err(e.status===403?"Verify your email to use Global Chat.":"Sign in again to use Global Chat.",e.status===403?403:401);
 }
 const roster=(env.CHAT_PREVIEW_UIDS||"").split(",").map(x=>x.trim()).filter(Boolean);
 const invited=roster.includes(uid);
 if(!invited&&env.CHAT_PREVIEW_OWNER_ONLY_BOOTSTRAP!=="yes"&&!signedInPreviewOpen(env))throw err("Global Chat is invite-only in this preview.",403);
 const url=new URL("https://firestore.googleapis.com/v1/projects/"+env.FIREBASE_PROJECT+"/databases/(default)/documents/users/"+encodeURIComponent(uid));
 url.searchParams.append("mask.fieldPaths","status");
 url.searchParams.append("mask.fieldPaths","role");
 // Fetch the exact Google endpoint and never forward the Firebase token on redirects.
 let r;
 try{r=await fetch(url.href,{headers:{Authorization:"Bearer "+token},redirect:"manual"});}
 catch{throw err("Account status verification unavailable.",503);}
 if(r.status===403||r.status===404)throw err("An active site account is required.",403);
 if(!r.ok)throw err("Account status verification unavailable.",503);
 const fields=(await r.json()).fields,role=fields?.role?.stringValue;
 if(!fields||fields.status?.stringValue!=="active"||!eligibleSiteRoles.has(role))
  throw err("An active site account is required.",403);
 if(!mayUseChatPreview(env,invited,role))throw err("Global Chat is invite-only in this preview.",403);
 const key=env.CHAT_ACTOR_SECRET;
 if(typeof key!=="string"||key.length<32)throw err("Preview chat is not configured.",503);
 const hmac=await crypto.subtle.importKey("raw",enc.encode(key),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const signed=new Uint8Array(await crypto.subtle.sign("HMAC",hmac,enc.encode("ptg-chat:"+uid)));
 return {actor:[...signed.slice(0,20)].map(n=>n.toString(16).padStart(2,"0")).join(""),staff:["admin","owner"].includes(role),adult:await verifiedAdultForChat(env.FIREBASE_PROJECT,uid,token),rpgProfile:()=>readRpgChatProfile(env.FIREBASE_PROJECT,uid,token)};
}
export function createChat({authenticate=firebaseUser,clock=Date.now,displayName=label,screenMessage=screenChatMessage}={}){
 const name=actor=>displayName(actor)||label(actor);
 const mentionCode=actor=>actor.slice(0,7).toUpperCase();
 const parsePortrait=value=>{try{return safeRpgChatPortrait(JSON.parse(value));}catch{return null;}};
 const hydrate=(m,session,filter=true)=>({id:m.id,actor:m.actor,name:filter?filterChatProfanity(m.external_name||m.rpg_name||name(m.actor)):(m.external_name||m.rpg_name||name(m.actor)),mentionCode:mentionCode(m.actor),body:filter?filterChatProfanity(m.body):m.body,created:m.created,own:m.actor===session.actor,...(m.rpg_portrait?{portrait:parsePortrait(m.rpg_portrait)}:{}),...(m.source?{source:m.source}:{})});
 return {async fetch(req,env){
  const origin=req.headers.get("Origin"),live=production(env),route=new URL(req.url).pathname;
  const universal=universalEnabled(env);
  const bridgeRoute=route==="/chat/bridge/publish"||route==="/chat/bridge/feed";
  const loopback=env.CHAT_ALLOW_LIVE_SERVER==="yes"&&["http://127.0.0.1:5502","http://localhost:5502"].includes(origin);
  if(!open(env)||(live
    ? !bridgeRoute&&(origin!==LIVE_ORIGIN||!(route==="/rpg-chat"||route.startsWith("/rpg-chat/")||universal&&(route==="/chat"||route.startsWith("/chat/"))))
    : !bridgeRoute&&!loopback&&origin!==env.CHAT_PREVIEW_ORIGIN))
   return jsonify({error:live?"RPG Chat is unavailable.":"Global Chat preview is closed."},404);
  const cors={...(bridgeRoute?{}:{"Access-Control-Allow-Origin":origin}),"Access-Control-Allow-Headers":"Authorization, Content-Type","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Cache-Control":"no-store","Vary":"Origin","X-Content-Type-Options":"nosniff"};
  let result;
  try{
   if(bridgeRoute&&(!universal||req.method==="OPTIONS"))throw err("Chat bridge unavailable.",404);
   if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
   let externalSource=null,externalData=null,session;
   if(bridgeRoute){
    externalSource=await bridgeSource(req,env);
    if(!externalSource)throw err("Chat bridge not authorized.",401);
    if(route==="/chat/bridge/publish"&&req.method==="POST"){
     externalData=await readJson(req);
     if(externalData.acceptedRules!==true)throw err("Accept the current cross-platform public chat rules before posting.",403);
     if(externalData.source!==undefined||externalData.actor!==undefined)throw err("Source and actor are server assigned.");
     const actor=await bridgeActor(externalSource,externalData.actorId,env.CHAT_ACTOR_SECRET);
     if(!actor)throw err("Invalid bridge identity.");
     session={actor,staff:false,adult:false};
    }else if(route==="/chat/bridge/feed"&&req.method==="GET")session={actor:"0".repeat(40),staff:false,adult:false};
    else throw err("Not found.",404);
   }else session=await authenticate(req,env);
   if(!session||!ACTOR.test(session.actor))throw err("Sign in to use Global Chat.",401);
   const {actor}=session, db=env.CHAT_DB, now=clock(), cutoff=now-RETENTION;
   if(!db)throw err("Global Chat preview storage unavailable.",503);
   const screening=env.CHAT_OPENAI_MODERATION==="yes";
   const rulesVersion=(screening?RULES_VERSION+"-screened-v2":RULES_VERSION)+(universal?"-universal-v1":"");
   const url=new URL(req.url);
   const profanityLocked=session.adult!==true,profanity=profanityLocked||url.searchParams.get("profanity")!=="off";
   const inRpg=route==="/rpg-chat"||route.startsWith("/rpg-chat/");
   const room=inRpg?"axolotl-rpg":"site";
   const path=externalData?"/chat":inRpg?"/chat"+route.slice("/rpg-chat".length):route;
   const source=externalSource||sourceForRoom(room);
   const scope=universal?"(m.room=? OR EXISTS(SELECT 1 FROM chat_universal_messages u WHERE u.message_id=m.id))":"m.room=?";
   const sourceProjection=universal?", COALESCE((SELECT source FROM chat_universal_messages u WHERE u.message_id=m.id),CASE WHEN m.room='axolotl-rpg' THEN 'rpg' ELSE 'website' END) AS source, (SELECT display_name FROM chat_universal_messages u WHERE u.message_id=m.id) AS external_name":"";
   const nameProjection=(inRpg||universal?", (SELECT name FROM rpg_chat_names WHERE actor=m.actor AND m.room='axolotl-rpg') AS rpg_name":"")+(inRpg?", (SELECT cosmetics FROM rpg_chat_portraits WHERE actor=m.actor AND m.room='axolotl-rpg') AS rpg_portrait":"");
   const relay=id=>db.prepare("INSERT OR IGNORE INTO chat_universal_relay(message_id) SELECT m.id FROM chat_messages m JOIN chat_universal_messages u ON u.message_id=m.id WHERE m.id=? AND m.state='visible'").bind(id);
   const publish=async id=>{
    const visible=db.prepare("UPDATE chat_messages SET state='visible' WHERE id=? AND state='hidden'").bind(id);
    const finalize=(updates=[])=>universal?db.batch([...updates,visible,relay(id)]):updates.length?db.batch([...updates,visible]):visible.run();
    if(!inRpg)return finalize();
    const profile=typeof session.rpgProfile==="function"?await session.rpgProfile():typeof session.rpgName==="function"?{name:await session.rpgName()}:undefined;
    if(profile===undefined)return finalize();
    const updates=[];
    if(Object.hasOwn(profile,"portrait")){
     const portrait=safeRpgChatPortrait(profile.portrait);
     updates.push(portrait?db.prepare("INSERT INTO rpg_chat_portraits(actor,cosmetics) VALUES(?,?) ON CONFLICT(actor) DO UPDATE SET cosmetics=excluded.cosmetics WHERE cosmetics<>excluded.cosmetics").bind(actor,JSON.stringify(portrait)):
      db.prepare("DELETE FROM rpg_chat_portraits WHERE actor=?").bind(actor));
    }
    const current=(await db.prepare("SELECT name FROM rpg_chat_names WHERE actor=?").bind(actor).first())?.name;
    const next=safeRpgChatName(profile.name);
    if(next===(current??null))return finalize(updates);
    let approved=false;
    if(next&&screening){
     try{approved=(await screenMessage(next,env.OPENAI_API_KEY))?.flagged===false;}catch{}
    }
    const update=approved?db.prepare("INSERT INTO rpg_chat_names(actor,name) VALUES(?,?) ON CONFLICT(actor) DO UPDATE SET name=excluded.name").bind(actor,next):
     db.prepare("DELETE FROM rpg_chat_names WHERE actor=?").bind(actor);
    return finalize([...updates,update]);
   };
   if(bridgeRoute&&path==="/chat/bridge/feed"){
    const after=parseCursor(url.searchParams.get("after"));
    if(Number.isNaN(after))throw err("Invalid relay cursor.");
    if(after===null){
     const latest=await db.prepare("SELECT COALESCE(MAX(seq),0) AS seq FROM chat_universal_relay").first();
     result=jsonify({messages:[],cursor:String(latest?.seq??0)});
    }else{
     const rows=(await db.prepare("SELECT r.seq,m.id,m.actor,m.body,m.created,m.state"+nameProjection+sourceProjection+" FROM chat_universal_relay r JOIN chat_messages m ON m.id=r.message_id WHERE r.seq>? ORDER BY r.seq LIMIT 100").bind(after).all()).results??[];
     result=jsonify({messages:rows.filter(m=>m.state==="visible"&&m.source!==externalSource&&m.created>=cutoff).map(m=>{const {id,actor,name,source,body,created}=hydrate(m,session,true);return {id,actor,name,source,body,created};}),cursor:String(rows.at(-1)?.seq??after)});
    }
   }else if(req.method==="GET"&&path==="/chat"){
    const accepted=await db.prepare("SELECT actor FROM chat_rules_acceptance WHERE actor=? AND version=?").bind(actor,rulesVersion).first();
    const selected=universal?allowedSources(url.searchParams.get("sources")):null;
    const querySources=universal?selected.map(()=>"?").join(","):null;
    const read=universal&&(!accepted||!selected.length)?{results:[]}:await db.prepare("SELECT m.id,m.actor,m.body,m.created"+nameProjection+sourceProjection+" FROM chat_messages m WHERE "+scope+" AND m.created>=? AND m.state='visible' AND NOT EXISTS (SELECT 1 FROM chat_blocks b WHERE b.blocker=? AND b.blocked=m.actor)"+(universal?" AND COALESCE((SELECT source FROM chat_universal_messages u WHERE u.message_id=m.id),CASE WHEN m.room='axolotl-rpg' THEN 'rpg' ELSE 'website' END) IN ("+querySources+")":"")+" ORDER BY m.created DESC, m.id DESC LIMIT 50").bind(room,cutoff,actor,...(selected||[])).all();
    const blocks=await db.prepare("SELECT blocked FROM chat_blocks WHERE blocker=? ORDER BY blocked").bind(actor).all();
    const mute=await db.prepare("SELECT started,expires,reason FROM chat_mutes WHERE actor=? AND expires>?").bind(actor,now).first();
    const rows=read.results??[];
    result=jsonify({messages:rows.reverse().map(m=>hydrate(m,session,profanity)),profanity,profanityLocked,name:name(actor),mentionCode:mentionCode(actor),blocks:(blocks.results??[]).map(b=>({id:b.blocked,name:name(b.blocked)})),staff:session.staff===true,rules:{version:rulesVersion,accepted:!!accepted},screening,universal,
      mute:mute?{started:mute.started,expires:mute.expires,reason:mute.reason,effect:MUTED_EFFECT}:null});
   }else if(req.method==="POST"&&path==="/chat/rules"){
    const {version,accept}=await readJson(req);
    if(version!==rulesVersion||accept!==true)throw err("Read and accept the current Chat Rules.");
    await db.prepare(`INSERT INTO chat_rules_acceptance(actor,version,accepted_at) VALUES(?,?,?)
     ON CONFLICT(actor) DO UPDATE SET version=excluded.version,accepted_at=excluded.accepted_at
     WHERE version<>excluded.version`).bind(actor,rulesVersion,now).run();
    result=jsonify({ok:true,version:rulesVersion});
   }else if(req.method==="POST"&&path==="/chat"){
    const data=externalData||await readJson(req), body=normalizeMessage(data.body), id=data.id;
    if(externalSource&&/^[\s]*[!/]/.test(body)||universal&&(/^[\s]*\//.test(body)||/(?:^|\s)\/(?:ptglink|ptgchat|msg|tell|w|whisper|r|reply)\b/i.test(body)||/\b[a-f0-9]{32}\b/i.test(body)))throw err("Only public chat messages can be relayed.");
    if(typeof id!=="string"||!ID.test(id))throw err("Invalid message ID.");
    if(externalSource)await db.prepare("INSERT INTO chat_rules_acceptance(actor,version,accepted_at) VALUES(?,?,?) ON CONFLICT(actor) DO UPDATE SET version=excluded.version,accepted_at=excluded.accepted_at WHERE version<>excluded.version").bind(actor,rulesVersion,now).run();
    if(!await db.prepare("SELECT actor FROM chat_rules_acceptance WHERE actor=? AND version=?").bind(actor,rulesVersion).first())throw err("Accept the Chat Rules before posting.",403);
    const insert=db.prepare(`INSERT INTO chat_messages(id,room,actor,body,created,state) SELECT ?,?,?,?,?,?
     WHERE NOT EXISTS (SELECT 1 FROM chat_mutes WHERE actor=? AND expires>?)
     AND (SELECT COUNT(*) FROM chat_messages WHERE actor=? AND created>?)<1
     AND (SELECT COUNT(*) FROM chat_messages WHERE actor=? AND created>?)<6
     AND (SELECT COUNT(*) FROM chat_messages WHERE actor=? AND created>?)<120
     ON CONFLICT(id) DO NOTHING`).bind(id,room,actor,body,now,screening?"hidden":"visible",actor,now,actor,now-2500,actor,now-60000,actor,now-DAY);
    const inserted=universal?(await db.batch([insert,db.prepare("INSERT OR IGNORE INTO chat_universal_messages(message_id,source,display_name) SELECT id,?,? FROM chat_messages WHERE id=? AND room=? AND actor=? AND body=? AND created=?").bind(source,null,id,room,actor,body,now)]))[0]:await insert.run();
    if(changes(inserted)!==1){
     const retry=await db.prepare("SELECT m.state,EXISTS(SELECT 1 FROM chat_reports WHERE message_id=m.id AND reporter=?) AS held FROM chat_messages m WHERE id=? AND room=? AND actor=? AND body=?"+(universal?" AND EXISTS(SELECT 1 FROM chat_universal_messages u WHERE u.message_id=m.id AND u.source=?)":"")).bind(AI_REPORTER,id,room,actor,body,...(universal?[source]:[])).first();
     if(retry?.state==="visible")result=jsonify({id});
     else if(retry?.held&&retry.state==="hidden")result=jsonify({id,held:true});
     else if(await db.prepare("SELECT actor FROM chat_mutes WHERE actor=? AND expires>?").bind(actor,now).first())throw err("Your chat account is temporarily muted.",403);
     else throw err("Please wait before sending another message.",429);
    }else if(!screening)result=jsonify({id},201);
    else{
     let decision;
     try{
      decision=await screenMessage(body,env.OPENAI_API_KEY);
      if(typeof decision?.flagged!=="boolean")throw Error("Invalid moderation decision.");
     }catch{
      // Preserve the rate-limit slot without retaining text that was never posted.
      await db.prepare("UPDATE chat_messages SET state='deleted',body='[not posted]' WHERE id=?").bind(id).run();
      throw err("Chat screening is temporarily unavailable. Your message wasn’t posted. Try again shortly.",503);
     }
     if(decision.flagged){
      const report=db.prepare("INSERT INTO chat_reports(message_id,reporter,reason,created) VALUES(?,?,?,?)")
       .bind(id,AI_REPORTER,decision.severe===true?SEVERE_REPORT:"Held by OpenAI moderation",now);
      if(decision.severe!==true)await report.run();
      else{
       // One SQL transaction; duplicate retries never add strikes. Use distinct
       // unresolved posts across both chat rooms, not raw report volume.
       const mute=db.prepare(`INSERT INTO chat_mutes(actor,expires,started,reason)
        SELECT ?,?,?,? WHERE (
         SELECT COUNT(DISTINCT LOWER(TRIM(m.body))) FROM chat_reports r JOIN chat_messages m ON m.id=r.message_id
         WHERE m.actor=? AND m.state='hidden' AND r.state='open' AND r.reporter=? AND r.reason=?
          AND r.created>=? AND r.created>COALESCE((SELECT started FROM chat_mutes WHERE actor=?),0)
        )>=2
        ON CONFLICT(actor) DO UPDATE SET expires=excluded.expires,started=excluded.started,reason=excluded.reason
        WHERE chat_mutes.expires<=excluded.started`).bind(actor,now+15*60000,now,REPEAT_REASON,actor,AI_REPORTER,SEVERE_REPORT,now-DAY,actor);
       await db.batch([report,mute]);
      }
      const active=await db.prepare("SELECT started,reason FROM chat_mutes WHERE actor=? AND expires>?").bind(actor,now).first();
      result=jsonify({id,held:true,autoMuted:active?.started===now&&active.reason===REPEAT_REASON},202);
     }else{
      if(externalSource){
       const proposed=safeBridgeName(data.name);
       if(proposed&&filterChatProfanity(proposed)===proposed){
        try{if((await screenMessage(proposed,env.OPENAI_API_KEY))?.flagged===false)
         await db.prepare("UPDATE chat_universal_messages SET display_name=? WHERE message_id=? AND source=?").bind(proposed,id,externalSource).run();
        }catch{}
       }
      }
      await publish(id);
      result=jsonify({id},201);
     }
    }
   }else if(req.method==="POST"&&path==="/chat/delete"){
    const {id}=await readJson(req);
    if(typeof id!=="string"||!ID.test(id))throw err("Invalid message ID.");
    const r=await db.prepare("UPDATE chat_messages SET state='deleted',body=CASE WHEN EXISTS(SELECT 1 FROM chat_reports WHERE message_id=chat_messages.id) THEN body ELSE '[deleted]' END WHERE id=? AND "+(universal?"(room=? OR EXISTS(SELECT 1 FROM chat_universal_messages u WHERE u.message_id=chat_messages.id))":"room=?")+" AND actor=? AND state<>'deleted'").bind(id,room,actor).run();
    if(changes(r)!==1)throw err("Message not found.",404);
    result=jsonify({ok:true});
   }else if(req.method==="POST"&&path==="/chat/block"){
    const {target,remove}=await readJson(req);
    if(typeof target!=="string"||!ACTOR.test(target)||target===actor)throw err("Invalid member.");
    if(remove===true)await db.prepare("DELETE FROM chat_blocks WHERE blocker=? AND blocked=?").bind(actor,target).run();
    else{
     const insert=await db.prepare(`INSERT INTO chat_blocks(blocker,blocked) SELECT ?,?
      WHERE (SELECT COUNT(*) FROM chat_blocks WHERE blocker=?)<100
      AND EXISTS(SELECT 1 FROM chat_messages WHERE actor=? AND ${universal?"(room=? OR EXISTS(SELECT 1 FROM chat_universal_messages u WHERE u.message_id=chat_messages.id))":"room=?"} AND created>=? AND state='visible')
      ON CONFLICT(blocker,blocked) DO NOTHING`).bind(actor,target,actor,target,room,cutoff).run();
     if(changes(insert)!==1&&!await db.prepare("SELECT blocker FROM chat_blocks WHERE blocker=? AND blocked=?").bind(actor,target).first())throw err("Couldn’t block this member. Check your blocked list.",409);
    }
    result=jsonify({ok:true});
   }else if(req.method==="POST"&&path==="/chat/report"){
    const {id,reason}=await readJson(req);
    if(typeof id!=="string"||!ID.test(id)||!REASONS.has(reason))throw err("Choose a valid reason.");
    const r=await db.prepare(`INSERT INTO chat_reports(message_id,reporter,reason,created) SELECT ?,?,?,?
     WHERE EXISTS (SELECT 1 FROM chat_messages WHERE id=? AND ${universal?"(room=? OR EXISTS(SELECT 1 FROM chat_universal_messages u WHERE u.message_id=chat_messages.id))":"room=?"} AND actor<>? AND state='visible' AND created>=?)
     AND (SELECT COUNT(*) FROM chat_reports WHERE reporter=? AND created>?)<10
     ON CONFLICT(message_id,reporter) DO NOTHING`).bind(id,actor,reason,now,id,room,actor,cutoff,actor,now-DAY).run();
    if(changes(r)!==1&&!await db.prepare("SELECT r.message_id FROM chat_reports r JOIN chat_messages m ON m.id=r.message_id WHERE r.message_id=? AND r.reporter=? AND "+scope).bind(id,actor,room).first())
     throw err("Couldn’t report this message, or your daily report limit was reached.",409);
    result=jsonify({ok:true});
   }else if(path==="/chat/moderation"&&(req.method==="GET"||req.method==="POST")){
    if(!session.staff)throw err("Staff only.",403);
    if(req.method==="GET"){
     const rows=(await db.prepare(`SELECT m.id,m.actor,m.body,m.created,m.state,
        GROUP_CONCAT(DISTINCT r.reason) AS reasons, COUNT(*) AS count, MAX(r.reporter=?) AS held${nameProjection}${sourceProjection}
       FROM chat_reports r JOIN chat_messages m ON m.id=r.message_id
       WHERE r.state='open' AND ${scope} AND m.created>=?
       GROUP BY m.id ORDER BY MAX(r.created) DESC LIMIT 50`).bind(AI_REPORTER,room,cutoff).all()).results??[];
     result=jsonify({reports:rows.map(m=>({...hydrate(m,session,profanity),state:m.state,reasons:m.reasons,count:m.count,held:!!m.held&&m.state==="hidden"}))});
    }else{
     const {id,action,reason,durationMinutes}=await readJson(req);
     if(typeof id!=="string"||!ID.test(id)||!["dismiss","hide","mute","hide-mute","approve"].includes(action))throw err("Invalid moderation request.");
     const m=await db.prepare(`SELECT actor,state,EXISTS(SELECT 1 FROM chat_reports WHERE message_id=m.id AND state='open') AS reported,
      EXISTS(SELECT 1 FROM chat_reports WHERE message_id=m.id AND reporter=? AND state='open') AS held
      FROM chat_messages m WHERE id=? AND ${scope} AND created>=?`).bind(AI_REPORTER,id,room,cutoff).first();
     if(!m||(action==="dismiss"&&!m.reported)||(m.state==="deleted"&&!m.reported))throw err("Message or open report not found in this chat room.",404);
     if(action==="approve"&&(!m.held||m.state!=="hidden"))throw err("This message is not held for review.",409);
     if(m.held&&["dismiss","mute"].includes(action))throw err("Approve or reject the held message.",409);
     const queries=[];
     if(action==="approve"){queries.push(db.prepare(`UPDATE chat_messages SET state='visible' WHERE id=? AND state='hidden'
      AND EXISTS(SELECT 1 FROM chat_reports WHERE message_id=chat_messages.id AND reporter=? AND state='open')`).bind(id,AI_REPORTER));if(universal)queries.push(relay(id));}
     if(action==="hide-mute"||action==="mute"){
      if(m.actor===actor)throw err("You cannot mute yourself.");
      const explanation=typeof reason==="string"?reason.normalize("NFC").trim():"";
      if(!explanation||[...explanation].length>220||/[\p{Cc}\p{Bidi_Control}]/u.test(explanation)||!MUTE_MINUTES.has(durationMinutes))throw err("Enter a moderation reason and select a duration.");
      // Keep the visible reason and duration as a pair; a concurrent action must not shorten a longer mute.
      queries.push(db.prepare(`INSERT INTO chat_mutes(actor,expires,started,reason) VALUES(?,?,?,?)
       ON CONFLICT(actor) DO UPDATE SET expires=excluded.expires,started=excluded.started,reason=excluded.reason
       WHERE expires<=excluded.expires`).bind(m.actor,now+durationMinutes*60000,now,explanation));
     }
     if(action==="hide"||action==="hide-mute")queries.push(db.prepare("UPDATE chat_messages SET state='hidden' WHERE id=? AND state='visible'").bind(id));
     queries.push(db.prepare("UPDATE chat_reports SET state='resolved' WHERE message_id=? AND state='open'").bind(id));
     await db.batch(queries);
     result=jsonify({ok:true});
    }
   }else throw err("Not found.",404);
  }catch(e){result=jsonify({error:e.status?e.message:"Global Chat temporarily unavailable."},e.status||500);}
  const headers=new Headers(result.headers);
  for(const [k,v] of Object.entries(cors))headers.set(k,v);
  return new Response(result.body,{status:result.status,headers});
 },
 async scheduled(_event,env){
  if(!open(env)||!env.CHAT_DB)return;
  const now=clock();
  await env.CHAT_DB.batch([
   env.CHAT_DB.prepare("DELETE FROM chat_reports WHERE message_id IN (SELECT id FROM chat_messages WHERE created<?)").bind(now-RETENTION),
   env.CHAT_DB.prepare("DELETE FROM chat_messages WHERE created<?").bind(now-RETENTION),
   env.CHAT_DB.prepare("DELETE FROM chat_mutes WHERE expires<?").bind(now-DAY),
   env.CHAT_DB.prepare("DELETE FROM rpg_chat_names WHERE NOT EXISTS (SELECT 1 FROM chat_messages m WHERE m.actor=rpg_chat_names.actor AND m.room='axolotl-rpg' AND m.state='visible')"),
   env.CHAT_DB.prepare("DELETE FROM rpg_chat_portraits WHERE NOT EXISTS (SELECT 1 FROM chat_messages m WHERE m.actor=rpg_chat_portraits.actor AND m.room='axolotl-rpg' AND m.state='visible')")
  ]);
 }};
}
export default createChat();
