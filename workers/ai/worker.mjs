import {publicImages} from "./public-images.mjs";
import {balance,creativeIdentity,requireTier,reserve,settle,spendingCaps,requireCreativeLedgerMode,fail} from "./creative-access.mjs";
import {imageTier} from "../../script/creative-image-core.mjs";
import {CREATIVE_IMAGE_MODEL,IMAGE_SIZE,imageBilled,imageEditQuote,imageInput,imageLimits,promptBytes} from "./creative-pricing.mjs";
export default {async fetch(req,env){
const origin=req.headers.get("Origin"),allowed=(env.ALLOWED_ORIGINS||"").split(",").includes(origin);
const headers={"Access-Control-Allow-Origin":allowed?origin:"null","Access-Control-Allow-Headers":"Authorization, Content-Type","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Expose-Headers":"X-Creative-Credits","Vary":"Origin","Cache-Control":"no-store"};
const json=(v,status=200)=>Response.json(v,{status,headers});
try{
if(origin&&!allowed)fail("Origin denied",403);
if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
const path=new URL(req.url).pathname;
if(path.startsWith("/creative/"))return await publicImages(req,env,path,headers);
if(env.CREATIVE_MODE==="test")fail("Not found",404);
const account=await creativeIdentity(req,env);
if(!account.staff)fail("Staff access required",403);
const canEdit=env.STAFF_CREATIVE_EDITS_ENABLED==="yes"&&!!env.OPENAI_API_KEY&&!!env.DB;
if(req.method==="GET"&&path==="/health"){
 let ready=false,purchasedCredits=0;
 try{await requireCreativeLedgerMode(env.DB,env.CREATIVE_MODE??"live");purchasedCredits=(await balance(env.DB,account)).purchasedRemaining;ready=canEdit;}catch{}
 return json({ready,model:CREATIVE_IMAGE_MODEL,purchasedCredits});
}
if(req.method!=="POST"||path!=="/images")fail("Not found",404);
if(!canEdit)fail("Metered staff image editing is not enabled yet",503);
await requireCreativeLedgerMode(env.DB,env.CREATIVE_MODE??"live");
const caps=spendingCaps(env);
if(Number(req.headers.get("Content-Length"))>12000000)fail("Request too large",413);
const form=await req.formData(),image=form.get("image"),{prompt,quality}=imageInput({prompt:form.get("prompt"),quality:form.get("quality")});
if(!(image instanceof File)||!["image/png","image/jpeg","image/webp"].includes(image.type)||!image.size||image.size>10000000)fail("Invalid image request");
requireTier(account,imageTier(quality));
const units=imageEditQuote(quality,imageLimits(env),promptBytes(prompt),Number(env.CREATIVE_EDIT_INPUT_IMAGE_TOKENS));
const reservation=await reserve(env.DB,account,{units,requestId:form.get("requestId"),kind:"image",caps});
const body=new FormData();body.set("model",CREATIVE_IMAGE_MODEL);body.set("image",image,image.name);body.set("prompt",prompt);body.set("quality",quality);body.set("size",IMAGE_SIZE);body.set("n","1");
let r;
try{r=await fetch("https://api.openai.com/v1/images/edits",{method:"POST",signal:AbortSignal.timeout(115000),headers:{Authorization:"Bearer "+env.OPENAI_API_KEY},body});}
catch{await settle(env.DB,reservation,units,"needs_review");fail("Image result unconfirmed. Check your Creative Credit history before retrying.",502);}
const data=await r.json().catch(()=>null);
if(!r.ok){
 const rejected=[401,403,404,429].includes(r.status)||r.status===400&&data?.error?.code!=="moderation_blocked";
 if(rejected&&!data?.usage)await settle(env.DB,reservation,0,"released");
 else await settle(env.DB,reservation,units,"needs_review");
 fail("Image edit failed. Check your Creative Credit history.",502);
}
const billed=imageBilled(data?.usage);
if(billed===null||billed>units)await settle(env.DB,reservation,units,"needs_review",billed??units);
else await settle(env.DB,reservation,billed);
let bytes;try{bytes=Uint8Array.from(atob(data?.data?.[0]?.b64_json||""),c=>c.charCodeAt(0));}catch{}
if(!bytes?.length)fail("No image returned. Check your Creative Credit history.",502);
return new Response(bytes,{headers:{...headers,"Content-Type":"image/png","X-Creative-Credits":String(billed===null||billed>units?units:billed)}});
}catch(e){return json({error:e.status?e.message:"AI service request failed"},e.status||500)}
}};