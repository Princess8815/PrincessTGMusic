import {publicImages} from "./public-images.mjs";
import {staff} from "../voice-studio/worker.mjs";
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status})};
export default {async fetch(req,env){
const origin=req.headers.get("Origin"),allowed=(env.ALLOWED_ORIGINS||"").split(",").includes(origin);
const headers={"Access-Control-Allow-Origin":allowed?origin:"null","Access-Control-Allow-Headers":"Authorization, Content-Type","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Expose-Headers":"X-Creative-Credits","Vary":"Origin","Cache-Control":"no-store"};
const json=(v,status=200)=>Response.json(v,{status,headers});
try{
if(origin&&!allowed)fail("Origin denied",403);
if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
const path=new URL(req.url).pathname;
if(path.startsWith("/creative/"))return await publicImages(req,env,path,headers);
const uid=await staff(req,env);
if(req.method==="GET"&&path==="/health")return json({ready:!!env.OPENAI_API_KEY&&!!env.DB,model:env.IMAGE_MODEL});
if(req.method!=="POST"||path!=="/images")fail("Not found",404);
if(!env.OPENAI_API_KEY||!env.DB)fail("AI service not configured",503);
if(Number(req.headers.get("Content-Length"))>12000000)fail("Request too large",413);
const form=await req.formData(),image=form.get("image"),prompt=form.get("prompt"),quality=form.get("quality");
if(!(image instanceof File)||!["image/png","image/jpeg","image/webp"].includes(image.type)||image.size>10000000||typeof prompt!=="string"||!prompt.trim()||prompt.length>6000||!["low","medium","high"].includes(quality))fail("Invalid image request");
await env.DB.prepare("CREATE TABLE IF NOT EXISTS ai_image_usage (id TEXT PRIMARY KEY, actor TEXT NOT NULL, created INTEGER NOT NULL, units INTEGER NOT NULL)").run();
const units={low:1,medium:4,high:16}[quality],cap=Number(env.DAILY_IMAGE_UNITS||16);
const reservation=await env.DB.prepare("INSERT INTO ai_image_usage SELECT ?,?,?,? WHERE (SELECT COALESCE(SUM(units),0) FROM ai_image_usage WHERE created>=?)+?<=?").bind(crypto.randomUUID(),uid,Date.now(),units,Date.now()-86400000,units,cap).run();
if(reservation.meta.changes!==1)fail("Daily AI image allowance reached",429);
const body=new FormData();body.set("model",env.IMAGE_MODEL||"gpt-image-2.6-flare");body.set("image",image,image.name);body.set("prompt",prompt);body.set("quality",quality);body.set("size","1536x1024");body.set("n","1");
const r=await fetch("https://api.openai.com/v1/images/edits",{method:"POST",headers:{Authorization:"Bearer "+env.OPENAI_API_KEY},body});
if(!r.ok){const e=await r.json().catch(()=>({}));fail("OpenAI ("+r.status+"): "+String(e.error?.message||"Image request failed").slice(0,500),502)}
const data=await r.json(),b64=data.data?.[0]?.b64_json;if(!b64)fail("No image returned",502);
return new Response(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),{headers:{...headers,"Content-Type":"image/png"}});
}catch(e){return json({error:e.status?e.message:"AI service request failed"},e.status||500)}
}};