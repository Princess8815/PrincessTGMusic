// Isolated BYOK rehearsal. This module deliberately cannot accept real API keys,
// connect to ElevenLabs, reserve site credits, or store member credentials.
const FIXTURE_TOKEN = "demo-elevenlabs-test-account";
const PREVIEW_ORIGIN = /^https:\/\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.princesstgcreations\.pages\.dev$/;
const TIERS = new Set(["flowey", "aqualily", "marina"]);
const VOICES = [{voice_id: "demo-narrator", name: "Preview narrator (fixture)"}];
const MODELS = [{model_id: "demo-preview", name: "Preview only"}];
const MAX_REQUEST = 16_384;
const HEADERS = {"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"};
const problem = (error,status=400) => Response.json({error},{status,headers:HEADERS});

export function memberByokCapability(req, env, session) {
  const origin = env.VOICE_STUDIO_BYOK_PREVIEW_ORIGIN;
  const uids = (env.VOICE_STUDIO_BYOK_PREVIEW_UIDS || "").split(",").map(s=>s.trim()).filter(Boolean);
  const tier = (session?.tier || "").toLowerCase();
  const available = !!(
    env.VOICE_STUDIO_BYOK_MODE === "fixture" &&
    PREVIEW_ORIGIN.test(origin || "") &&
    req.headers.get("Origin") === origin &&
    session?.status === "active" &&
    session?.uid && uids.includes(session.uid) &&
    (session.role === "owner" || TIERS.has(tier))
  );
  return {available, mode: available ? "fixture" : "disabled"};
}

async function boundedJson(req) {
  if (req.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") return {error:"Expected JSON",status:415};
  if (Number(req.headers.get("Content-Length")) > MAX_REQUEST) return {error:"Preview request too large",status:413};
  if (!req.body) return {error:"Test account details required",status:400};
  const reader = req.body.getReader();
  const buffer = new Uint8Array(MAX_REQUEST);
  let length = 0;
  try {
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      if (length + value.length > MAX_REQUEST) {
        // A malicious sender need not let cancellation finish.
        void reader.cancel().catch(()=>{});
        return {error:"Preview request too large",status:413};
      }
      buffer.set(value, length); length += value.length;
    }
    return {body:JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(buffer.subarray(0,length)))};
  } catch {
    return {error:"Invalid preview request",status:400};
  } finally { reader.releaseLock(); }
}

// A short WAV tone to exercise the actual audio export path without calling
// ElevenLabs. It is not speech and the controls must label it as a fixture.
function previewWav() {
  const rate=16_000, samples=4_000;
  const bytes=new Uint8Array(44+samples*2);
  const view=new DataView(bytes.buffer);
  const id=(at,s)=>{for(let i=0;i<s.length;i++) bytes[at+i]=s.charCodeAt(i);};
  const u16=(at,n)=>view.setUint16(at,n,true),u32=(at,n)=>view.setUint32(at,n,true);
  id(0,"RIFF");u32(4,bytes.length-8);id(8,"WAVE");
  id(12,"fmt ");u32(16,16);u16(20,1);u16(22,1);u32(24,rate);
  u32(28,rate*2);u16(32,2);u16(34,16);id(36,"data");u32(40,samples*2);
  for(let i=0;i<samples;i++){
    const envelope=Math.min(1,i/400,(samples-i-1)/400);
    view.setInt16(44+i*2, Math.round(1800*envelope*Math.sin(i*440*2*Math.PI/rate)),true);
  }
  return bytes;
}

export async function handleMemberByok(req, env, session) {
  if (!memberByokCapability(req,env,session).available) return problem("Personal ElevenLabs accounts are not enabled",403);
  const path = new URL(req.url).pathname;
  const isVoices = path === "/member/byok/voices", isGenerate = path === "/member/byok/generate";
  if (!isVoices && !isGenerate) return problem("Not found",404);
  if (req.method !== "POST") return problem("Method not allowed",405);
  const {body,error,status} = await boundedJson(req);
  if (error) return problem(error,status);
  if (!body || typeof body !== "object" || Array.isArray(body)) return problem("Invalid preview request");
  const fields = isVoices ? ["fixtureToken"] : ["fixtureToken","voiceId","modelId","script"];
  if (Object.keys(body).some(k=>!fields.includes(k))) return problem("This preview accepts test data only");
  if (body.fixtureToken !== FIXTURE_TOKEN) return problem("Test account unavailable. No credits were charged.",401);
  if (isVoices) return Response.json({voices:VOICES,models:MODELS,mode:"fixture"},{headers:HEADERS});
  if (body.voiceId !== VOICES[0].voice_id || body.modelId !== MODELS[0].model_id ||
    typeof body.script !== "string" || !body.script.trim() || body.script.length > 1000) return problem("Select the preview voice and model, then enter up to 1,000 characters.");
  return new Response(previewWav(),{headers:{...HEADERS,"Content-Type":"audio/wav","X-Voice-Billing":"fixture-none"}});
}
