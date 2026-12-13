import {creativeIdentity,requireTier,balance,history,reserve,setOwnerAllowance,settle,spendingCaps,requireCreativeLedgerMode,fail} from "./creative-access.mjs";
import {imageTier,IMAGE_QUALITIES} from "../../script/creative-image-core.mjs";
import {sandboxTextMatches} from "../../script/creative-sandbox-core.mjs";
import {TEXT_MODEL,CREATIVE_IMAGE_MODEL,IMAGE_SIZE,textInput,textQuote,textBilled,imageInput,imageLimits,imagePrice,imageBilled,promptBytes} from "./creative-pricing.mjs";

async function smallJson(req){
 if(Number(req.headers.get("Content-Length"))>45000)fail("Request too large",413);
 if(!req.body)fail("JSON body required");
 const reader=req.body.getReader(),decoder=new TextDecoder("utf-8",{fatal:true});
 let count=0,s="";
 try{
  for(;;){
   const {done,value}=await reader.read();
   if(done)break;
   count+=value.byteLength;
   if(count>45000){await reader.cancel();fail("Request too large",413);}
   s+=decoder.decode(value,{stream:true});
  }
  const value=JSON.parse(s+decoder.decode());
  if(!value||typeof value!=="object"||Array.isArray(value))fail("JSON object required");
  return value;
 }catch(error){if(error.status)throw error;fail("Invalid JSON request");}
}

async function safetyID(uid){
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("princesstg-creative:"+uid));
 return [...new Uint8Array(digest)].map(i=>i.toString(16).padStart(2,"0")).join("");
}

async function provider(env,r,route,body,fetchProvider){
 let response;
 try{
  response=await fetchProvider("https://api.openai.com/v1/"+route,{
   method:"POST",signal:AbortSignal.timeout(115000),
   headers:{Authorization:"Bearer "+env.OPENAI_API_KEY,"Content-Type":"application/json"},
   body:JSON.stringify(body)
  });
 }catch{
  await settle(env.DB,r,r.units,"needs_review");
  fail("OpenAI did not confirm the request. Check your credit history before retrying.",502);
 }
 const data=await response.json().catch(()=>null);
 if(!response.ok){
  const rejected=[401,403,404,429].includes(response.status)
   ||response.status===400&&data?.error?.code!=="moderation_blocked"
   ||response.status===400&&data?.error?.moderation_details?.moderation_stage==="input";
  if(rejected&&!data?.usage)await settle(env.DB,r,0,"released");
  else await settle(env.DB,r,r.units,"needs_review");
  fail(rejected?"OpenAI did not accept this generation.":"OpenAI could not confirm the result. Check your credit history.",502);
 }
 return data;
}
async function reconcile(env,r,billed,valid){
 if(billed===null||billed>r.units){
  // Unknown billable usage is not released or charged a second time.
  // Only a confirmed provider usage record can resolve this entry.
  await settle(env.DB,r,r.units,"needs_review",billed??r.units);
  if(!valid)fail("No result returned. Check your credit history.",502);
  return r.units;
 }
 await settle(env.DB,r,billed);
 if(!valid)fail("No usable result was returned. Check your credit history.",502);
 return billed;
}

export async function publicImages(req,env,path,headers,{identity=creativeIdentity,fetchProvider=fetch}={}){
 const mode=env.CREATIVE_MODE??"live",sandbox=mode==="test";
 const all=env.PUBLIC_CREATIVE_ENABLED==="yes";
 const textOnly=!all&&env.CREATIVE_MODE==="live"&&env.PUBLIC_CREATIVE_TEXT_ENABLED==="yes";
 if(req.method==="GET"&&path==="/creative/status"){
  let enabled=false,textEnabled=false;
  try{if((all||textOnly)&&env.DB&&env.OPENAI_API_KEY){spendingCaps(env,{publicGeneration:true});if(all&&!sandbox)imageLimits(env);await requireCreativeLedgerMode(env.DB,mode);enabled=all;textEnabled=true;}}catch{}
  return Response.json(sandbox?{enabled,mode}:{enabled,textEnabled,mode},{headers});
 }
 if(!all&&!textOnly)fail("Public AI is not enabled yet",503);
 if(textOnly&&!["/creative/balance","/creative/history","/creative/owner-allowance","/creative/text","/creative/text/quote"].includes(path))fail("Public image generation is not enabled yet",503);
 if(sandbox&&!["/creative/balance","/creative/text","/creative/text/quote"].includes(path))fail("Not found",404);
 await requireCreativeLedgerMode(env.DB,mode);
 const a=await identity(req,env),json=(v,status=200)=>Response.json(v,{status,headers});
 if(sandbox&&a.staff!==true)fail("Active staff access required for the AI sandbox.",403);
 if(req.method==="GET"&&path==="/creative/balance")return json({...await balance(env.DB,a),mode});
 if(req.method==="POST"&&path==="/creative/owner-allowance"){
  if(mode!=="live"||a.owner!==true)fail("Active owner access required.",403);
  const input=await smallJson(req);
  if(Object.keys(input).length!==1||!Object.hasOwn(input,"remaining"))fail("Set only your own remaining owner credits.");
  return json({...await setOwnerAllowance(env.DB,a,input.remaining),mode});
 }
 if(req.method==="GET"&&path==="/creative/history"){
  const params=new URL(req.url).searchParams,raw=params.get("before"),before=raw===null?Number.MAX_SAFE_INTEGER:Number(raw),beforeId=params.get("beforeId")??"";
  if(!Number.isSafeInteger(before)||before<0||beforeId.length>120)fail("Invalid history cursor");
  return json(await history(env.DB,a,{before,beforeId}));
 }
 const caps=spendingCaps(env,{publicGeneration:true});
 if(req.method==="GET"&&path==="/creative/image-prices"){
  requireTier(a,"flowey");
  const limits=imageLimits(env);
  return json({tier:a.tier,prices:Object.fromEntries(IMAGE_QUALITIES.map(q=>[q,imagePrice(q,limits)]))});
 }
 if(req.method!=="POST"||!["/creative/images","/creative/images/quote","/creative/text","/creative/text/quote"].includes(path))fail("Not found",404);
 requireTier(a,"flowey");
 const input=await smallJson(req),isImage=path.startsWith("/creative/images");
 if(sandbox&&!sandboxTextMatches(input))fail("Use the fixed Creative Credits sandbox test prompt.");
 const parsed=isImage?imageInput(input):textInput(input);
 if(isImage)requireTier(a,imageTier(parsed.quality));
 const credits=isImage?imagePrice(parsed.quality,imageLimits(env),promptBytes(parsed.prompt)):textQuote(parsed);
 if(path.endsWith("/quote"))return json({credits,model:isImage?CREATIVE_IMAGE_MODEL:TEXT_MODEL,estimated:true});
 if(!env.OPENAI_API_KEY)fail("AI service unavailable",503);
 if(input.maxCredits!==undefined&&(!Number.isSafeInteger(input.maxCredits)||credits>input.maxCredits))fail("The estimate changed. Request a new quote.",409);
 const safety_identifier=await safetyID(a.uid);
 const r=await reserve(env.DB,a,{units:credits,requestId:input.requestId,kind:isImage?"image":"text",caps});
 if(!isImage){
  const data=await provider(env,r,"responses",{model:TEXT_MODEL,input:parsed.prompt,max_output_tokens:parsed.maxOutputTokens,
   reasoning:{effort:"none"},service_tier:"default",store:false,safety_identifier},fetchProvider);
  const text=Array.isArray(data?.output)?data.output
   .filter(item=>item.type==="message"&&Array.isArray(item.content))
   .flatMap(item=>item.content.filter(c=>c.type==="output_text"&&typeof c.text==="string").map(c=>c.text)).join("\n"):"";
  const billed=await reconcile(env,r,textBilled(data?.usage),Boolean(text.trim()));
  return json({text,credits:billed,truncated:data?.status==="incomplete",requestId:r.id});
 }
 const data=await provider(env,r,"images/generations",{model:CREATIVE_IMAGE_MODEL,
  prompt:parsed.prompt,quality:parsed.quality,size:IMAGE_SIZE,n:1,output_format:"png",safety_identifier},fetchProvider);
 let bytes;
 try{bytes=Uint8Array.from(atob(data?.data?.[0]?.b64_json??""),c=>c.charCodeAt(0));}catch{}
 const billed=await reconcile(env,r,imageBilled(data?.usage),Boolean(bytes?.length));
 return new Response(bytes,{headers:{...headers,"Content-Type":"image/png","X-Creative-Credits":String(billed)}});
}
