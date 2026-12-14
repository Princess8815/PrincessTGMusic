import {verifyFirebaseIdentity,accessToken} from "../cd-store/rewards.js";
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const json=(v,status=200)=>Response.json(v,{status});
const validId=v=>typeof v==="string"&&/^[a-zA-Z0-9._-]{1,100}$/.test(v);
const validUid=uid=>typeof uid==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(uid);
const scopeRow=(db,uid)=>db.prepare("SELECT uid FROM voice_studio_access WHERE uid=?").bind(uid).first();
async function accountFields(env,uid){
 const access=await accessToken(env,env.FIREBASE_PROJECT);
 const url="https://firestore.googleapis.com/v1/projects/"+env.FIREBASE_PROJECT+"/databases/(default)/documents/users/"+encodeURIComponent(uid);
 const r=await fetch(url,{headers:{Authorization:"Bearer "+access}});
 return r.ok?(await r.json()).fields:null;
}
export async function studioIdentity(req,env){
 const token=req.headers.get("Authorization")?.match(/^Bearer (.+)$/)?.[1];
 if(!token)fail("Sign in required",401);
 const identity=await verifyFirebaseIdentity(env.FIREBASE_PROJECT,token,false,true);
 const fields=await accountFields(env,identity.uid);
 if(!fields)fail("Account verification failed",403);
 return {...identity,role:fields.role?.stringValue,status:fields.status?.stringValue||"active"};
}
export async function studioAccess(identity,env){
 const {uid,email,role,status}=identity;
 if(status!=="active")fail("Voice Studio access is not enabled",403);
 if(role==="owner")return {uid,kind:role};
 if(role==="user"&&email&&await scopeRow(env.DB,uid))return {uid,kind:"voice_studio"};
 fail("Voice Studio access is not enabled",403);
}
async function editScope(env,session,path,req,lookup){
 if(session.kind!=="owner")fail("Owner access required",403);
 const raw=await req.text();if(raw.length>1024)fail("Request too large",413);
 let uid;try{({uid}=JSON.parse(raw));}catch{fail("Invalid request");}
 if(!validUid(uid)||uid===session.uid)fail("Enter a separate account UID");
 if(path==="/access/revoke"){
  await env.DB.prepare("DELETE FROM voice_studio_access WHERE uid=?").bind(uid).run();
  return json({ok:true,uid,enabled:false});
 }
 const account=await lookup(env,uid);
 if(account?.role?.stringValue!=="user"||account?.status?.stringValue!=="active")fail("Use an existing, active regular account",409);
 await env.DB.prepare("INSERT INTO voice_studio_access(uid,granted_by,granted_at) VALUES (?,?,?) ON CONFLICT(uid) DO NOTHING").bind(uid,session.uid,Date.now()).run();
 return json({ok:true,uid,enabled:true});
}
async function eleven(env,path,options={}){
 if(!env.ELEVENLABS_API_KEY)fail("ElevenLabs secret not configured",503);
 const r=await fetch("https://api.elevenlabs.io/v1/"+path,{...options,headers:{"xi-api-key":env.ELEVENLABS_API_KEY,"Content-Type":"application/json"}});
 if(!r.ok)fail("ElevenLabs request failed ("+r.status+")",502);
 return r;
}
export function createVoiceStudioWorker({identify=studioIdentity,lookup=accountFields}={}){return {async fetch(req,env){
 const origin=req.headers.get("Origin"),allowed=(env.ALLOWED_ORIGINS||"").split(",").includes(origin);
 const cors={"Access-Control-Allow-Origin":allowed?origin:"null","Access-Control-Allow-Headers":"Authorization, Content-Type","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store"};
 let response;
 try{
 if(origin&&!allowed)fail("Origin denied",403);
 if(req.method==="OPTIONS")response=new Response(null,{status:204});
 else{
 const session=await studioAccess(await identify(req,env),env),{uid}=session,scoped=session.kind==="voice_studio",url=new URL(req.url),p=url.pathname;
 if(scoped&&!((req.method==="GET"&&(["/access","/voices","/models","/credits","/recordings"].includes(p)||p.startsWith("/audio/")))||(req.method==="POST"&&p==="/generate")))fail("This action requires owner access",403);
 if(req.method==="GET"&&p==="/access")response=json({kind:session.kind});
 else if(req.method==="POST"&&["/access/grant","/access/revoke"].includes(p))response=await editScope(env,session,p,req,lookup);
 else if(req.method==="GET"&&p==="/voices")response=json(await (await eleven(env,"voices")).json());
 else if(req.method==="GET"&&p==="/models")response=json(await (await eleven(env,"models")).json());
 else if(req.method==="GET"&&p==="/credits"){
 const data=await (await eleven(env,"user/subscription")).json();
 response=json(scoped?{character_count:data.character_count,character_limit:data.character_limit}:data);
 }
 else if(p==="/voice-aliases"){
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS voice_aliases (name TEXT PRIMARY KEY COLLATE NOCASE, voice_id TEXT NOT NULL);").run();
 if(req.method==="GET")response=json(await env.DB.prepare("SELECT name,voice_id FROM voice_aliases ORDER BY name").all());
 else if(req.method==="POST"){
 const raw=await req.text();if(raw.length>4096)fail("Request too large",413);
 const {name,voiceId,remove}=JSON.parse(raw);
 if(typeof name!=="string"||!name.trim()||name!==name.trim()||name.length>80||/[\[\]\r\n]/.test(name)||/^song:/i.test(name))fail("Invalid character name");
 if(remove===true)await env.DB.prepare("DELETE FROM voice_aliases WHERE name=?").bind(name).run();
 else {if(!validId(voiceId))fail("Invalid voice ID");await env.DB.prepare("INSERT INTO voice_aliases(name,voice_id) VALUES (?,?) ON CONFLICT(name) DO UPDATE SET voice_id=excluded.voice_id").bind(name,voiceId).run();}
 response=json({ok:true});
 }else fail("Method not allowed",405);
 }
 else if(req.method==="GET"&&p==="/song"){
 const source=new URL(url.searchParams.get("url")||"https://invalid.invalid");
 if(source.origin!=="https://firebasestorage.googleapis.com"||!source.pathname.startsWith("/v0/b/music-and-poetry.firebasestorage.app/o/")||!decodeURIComponent(source.pathname).toLowerCase().endsWith(".mp3")||source.searchParams.get("alt")!=="media")fail("Invalid song source");
 let upstream;try{upstream=await fetch(source.href,{redirect:"manual"});if([301,302,303,307,308].includes(upstream.status)){const target=new URL(upstream.headers.get("Location"),source);if(target.protocol!=="https:"||!["storage.googleapis.com","firebasestorage.googleapis.com","music-and-poetry.firebasestorage.app.storage.googleapis.com"].includes(target.hostname))fail("Unexpected storage redirect",502);upstream=await fetch(target.href,{redirect:"manual"});}}catch(e){if(e.status)throw e;fail("Firebase audio connection failed",502);}
 if(!upstream.ok)fail("Song storage returned "+upstream.status,502);
 response=new Response(upstream.body,{headers:{"Content-Type":"audio/mpeg"}});
 }
 else if(req.method==="GET"&&p==="/recordings"){
 const statement=env.DB.prepare("SELECT id,voice_id,model_id,script,created FROM recordings WHERE state='ready'"+(scoped?" AND actor=?":"")+" ORDER BY created DESC LIMIT 200");
 response=json(await (scoped?statement.bind(uid):statement).all());
 }
 else if(req.method==="POST"&&p==="/recordings/delete"){
 const raw=await req.text();if(raw.length>4096)fail("Request too large",413);
 const {id}=JSON.parse(raw);if(!validId(id))fail("Invalid ID");
 const row=await env.DB.prepare("SELECT id,state,created FROM recordings WHERE id=?").bind(id).first();
 if(!row)fail("Recording not found",404);if(row.state==="pending")fail("Recording is being generated",409);
 // Keep the rolling billing reservation until it expires, even if audio is deleted.
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS recording_deletion_usage (id TEXT PRIMARY KEY,created INTEGER NOT NULL,characters INTEGER NOT NULL)").run();
 await env.DB.batch([env.DB.prepare("INSERT INTO recording_deletion_usage(id,created,characters) SELECT id,created,length(script) FROM recordings WHERE id=? AND state!='pending' ON CONFLICT(id) DO UPDATE SET created=excluded.created,characters=recording_deletion_usage.characters+excluded.characters").bind(id),env.DB.prepare("UPDATE recordings SET state='failed' WHERE id=? AND state!='pending'").bind(id)]);
 await env.AUDIO.delete(id+".mp3");
 await env.DB.prepare("DELETE FROM recordings WHERE id=? AND state='failed'").bind(id).run();
 response=json({ok:true});
 }
 else if(req.method==="GET"&&p.startsWith("/audio/")){
 const id=p.slice(7);if(!validId(id))fail("Invalid ID");
 const statement=env.DB.prepare("SELECT id FROM recordings WHERE id=? AND state='ready'"+(scoped?" AND actor=?":""));
 const row=await (scoped?statement.bind(id,uid):statement.bind(id)).first();
 const obj=row&&await env.AUDIO.get(id+".mp3");if(!obj)fail("Recording not found",404);
 response=new Response(obj.body,{headers:{"Content-Type":"audio/mpeg"}});
 }else if(req.method==="POST"&&p==="/generate"){
 const raw=await req.text();if(raw.length>24000)fail("Request too large",413);
 const {id,voiceId,modelId,script}=JSON.parse(raw);
 if(!validId(id)||!validId(voiceId)||!validId(modelId)||typeof script!=="string"||!script.trim()||script.length>5000)fail("Invalid recording details");
 const existing=await env.DB.prepare("SELECT * FROM recordings WHERE id=?").bind(id).first();
 if(existing){if((!scoped||existing.actor===uid)&&existing.state==="ready"&&existing.script===script&&existing.voice_id===voiceId&&existing.model_id===modelId)response=json({id,cached:true});else fail("ID already reserved; choose a new ID",409);}
 else{
 const cap=Number(env.DAILY_CHARACTER_LIMIT||100000);
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS recording_deletion_usage (id TEXT PRIMARY KEY,created INTEGER NOT NULL,characters INTEGER NOT NULL)").run();
 await env.DB.prepare("DELETE FROM recording_deletion_usage WHERE created<?").bind(Date.now()-86400000).run();
 const now=Date.now(),cutoff=now-86400000;
 const scopedCap=10000;
 const enforceAccountCap=scoped&&uid!==env.VOICE_STUDIO_UNCAPPED_UID;
 // The exemption changes only the per-account limit, never the grant or shared budget.
 const scopeGuard=(scoped?" AND EXISTS (SELECT 1 FROM voice_studio_access WHERE uid=?)":"")+
  (enforceAccountCap?" AND (SELECT COALESCE(SUM(length(script)),0) FROM recordings WHERE actor=? AND created>=?) + ? <= ?":"");
 const args=[id,voiceId,modelId,script,now,uid,cutoff,cutoff,script.length,cap,
  ...(scoped?[uid]:[]),...(enforceAccountCap?[uid,cutoff,script.length,scopedCap]:[])];
 const reserve=await env.DB.prepare("INSERT OR IGNORE INTO recordings(id,voice_id,model_id,script,created,actor,state) SELECT ?,?,?,?,?,?,'pending' WHERE (SELECT COALESCE(SUM(length(script)),0) FROM recordings WHERE created>=?) + (SELECT COALESCE(SUM(characters),0) FROM recording_deletion_usage WHERE created>=?) + ? <= ?"+scopeGuard).bind(...args).run();
 if(reserve.meta.changes!==1)fail("Daily limit reached or ID already reserved",429);
 try{
 const audio=await eleven(env,"text-to-speech/"+encodeURIComponent(voiceId)+"?output_format=mp3_44100_128",{method:"POST",body:JSON.stringify({text:script,model_id:modelId})});
 await env.AUDIO.put(id+".mp3",await audio.arrayBuffer(),{httpMetadata:{contentType:"audio/mpeg"}});
 await env.DB.prepare("UPDATE recordings SET state='ready' WHERE id=?").bind(id).run();
 response=json({id,cached:false},201);
 }catch(e){await env.DB.prepare("UPDATE recordings SET state='failed' WHERE id=?").bind(id).run();throw e;}
 }
 }else fail("Not found",404);
 }
 }catch(e){response=json({error:e.status?e.message:"Studio request failed"},e.status||500);}
 const headers=new Headers(response.headers);for(const [k,v] of Object.entries(cors))headers.set(k,v);
 return new Response(response.body,{status:response.status,headers});
}};}
export default createVoiceStudioWorker();
