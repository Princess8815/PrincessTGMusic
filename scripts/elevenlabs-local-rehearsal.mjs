// Imported only by the loopback Node service. Never bundle this into a public Worker.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const LOOPBACK=/^http:\/\/(?:127\.0\.0\.1|localhost):\d{1,5}$/;
const DEFAULT_VOICE="JBFqnCBsd6RMkjVDRZzb";
const MAX_CHARS=200, MAX_ATTEMPTS=3, MAX_AUDIO=1_000_000;
const reply=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export function makeElevenLabsRehearsal({
 enabled=process.env.VOICE_ELEVENLABS_LOCAL_TEST==="yes",
 key=process.env.VOICE_ELEVENLABS_TEST_KEY,
 origin=process.env.VOICE_ELEVENLABS_TEST_ORIGIN,
 uid=process.env.VOICE_ELEVENLABS_TEST_UID,
 voiceId=process.env.VOICE_ELEVENLABS_TEST_VOICE_ID||DEFAULT_VOICE,
 verifyAccount, fetchProvider=fetch
}={}){
 const valid=enabled&&LOOPBACK.test(origin||"")&&/^[a-zA-Z0-9_-]{20,200}$/.test(key||"")&&!/^(sk-|sk_(?:test|live)_)/.test(key||"")&&/^[a-zA-Z0-9_-]{1,80}$/.test(voiceId);
 let attempts=0, pending=false;
 const used=new Set();
 return async function handle(req){
  if(!enabled)return reply({error:"The local ElevenLabs test is off."},404);
  if(!valid)return reply({error:"Set the test key and exact Live Server origin in the local server terminal."},503);
  if(req.headers.get("Origin")!==origin)return reply({error:"Open the test from the configured Live Server address."},403);
  const token=req.headers.get("Authorization")?.match(/^Bearer ([^\s]{1,12000})$/)?.[1];
  if(!token||token.split(".").length!==3)return reply({error:"Sign in with your real PrincessTG site account first."},401);
  let account;
  try{account=await verifyAccount(token,{skipAge:true});}
  catch(e){return reply({error:"Your PrincessTG sign-in could not be verified."},[401,403,503].includes(e?.status)?e.status:503);}
  if(!account?.uid||account.mode!=="site"||(uid?account.uid!==uid:!account.owner))return reply({error:"This account isn’t approved for the local test."},403);
  const path=new URL(req.url).pathname;
  if(path==="/elevenlabs-rehearsal/status"&&req.method==="GET")
    return reply({remaining:MAX_ATTEMPTS-attempts,maxCharacters:MAX_CHARS});
  if(path!=="/elevenlabs-rehearsal/generate"||req.method!=="POST")return reply({error:"Not found."},404);
  if(req.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase()!=="application/json")return reply({error:"Expected JSON."},415);
  let input;
  try{input=await req.json();}catch{return reply({error:"Invalid request."},400);}
  const script=typeof input?.script==="string"?input.script.trim():"",id=input?.requestId;
  if(!input||Object.keys(input).some(k=>!["script","requestId"].includes(k))||!UUID.test(id||"")||!script||[...script].length>MAX_CHARS)
   return reply({error:"Enter a line of 200 characters or less."},400);
  if(used.has(id)||pending)return reply({error:"That request was already sent, or another recording is still running."},409);
  if(attempts>=MAX_ATTEMPTS)return reply({error:"This run used all three test attempts."},429);
  used.add(id);attempts++;pending=true;
  try{
   const r=await fetchProvider("https://api.elevenlabs.io/v1/text-to-speech/"+encodeURIComponent(voiceId)+"?output_format=mp3_44100_128",{
    method:"POST",redirect:"error",signal:AbortSignal.timeout(18000),
    headers:{"xi-api-key":key,"Content-Type":"application/json","Accept":"audio/mpeg"},
    body:JSON.stringify({text:script,model_id:"eleven_flash_v2_5"})
   });
   if(!r.ok){
    void r.body?.cancel().catch(()=>{});
    if(r.status===401||r.status===403)return reply({error:"ElevenLabs rejected the key, its permissions, or the workspace quota. Check the key in ElevenLabs."},422);
    if(r.status===429)return reply({error:"ElevenLabs limited this request. Check workspace usage before trying again."},429);
    if([400,404,422].includes(r.status))return reply({error:"ElevenLabs rejected the voice or model. Check your test voice settings."},422);
    return reply({error:"ElevenLabs didn’t confirm delivery. Check workspace usage before retrying."},502);
   }
   if(r.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase()!=="audio/mpeg"||!r.body)throw Error();
   const reader=r.body.getReader(),chunks=[];let size=0;
   try{
    for(;;){
     const {done,value}=await reader.read();if(done)break;
     size+=value.length;if(size>MAX_AUDIO){void reader.cancel().catch(()=>{});throw Error();}
     chunks.push(value);
    }
   }finally{reader.releaseLock();}
   if(size===0)throw Error();
   return new Response(new Blob(chunks,{type:"audio/mpeg"}),{headers:{"Content-Type":"audio/mpeg","Cache-Control":"no-store","X-Voice-Billing":"isolated-elevenlabs-test-workspace"}});
  }catch{return reply({error:"Audio delivery wasn’t confirmed. Check the test workspace before retrying."},502);}
  finally{pending=false;}
 };
}
