import {creativeIdentity,requireTier,balance,reserve,settle,fail} from "./creative-access.mjs";
import {imageQuote,imageTier,IMAGE_QUALITIES} from "../../script/creative-image-core.mjs";
export async function publicImages(req,env,path,headers){
 if(env.PUBLIC_CREATIVE_ENABLED!=="yes")fail("Public AI is not enabled yet",503);
 const a=await creativeIdentity(req,env);requireTier(a,"flowey");
 let prices;try{prices=JSON.parse(env.IMAGE_PRICE_USD||"{}")}catch{fail("Image pricing unavailable",503)}
 const json=(v,status=200)=>Response.json(v,{status,headers});
 if(req.method==="GET"&&path==="/creative/balance")return json(await balance(env.DB,a));
 if(req.method==="GET"&&path==="/creative/image-prices")return json({tier:a.tier,prices:Object.fromEntries(IMAGE_QUALITIES.map(q=>[q,imageQuote(q,prices)]))});
 if(req.method!=="POST"||path!=="/creative/images")fail("Not found",404);
 if(!env.OPENAI_API_KEY||!env.IMAGE_MODEL||!env.DB)fail("AI service unavailable",503);
 const raw=await req.text();if(raw.length>16000)fail("Request too large",413);
 const {prompt,quality}=JSON.parse(raw);if(typeof prompt!=="string"||!prompt.trim()||prompt.length>6000||!IMAGE_QUALITIES.includes(quality))fail("Invalid image request");
 requireTier(a,imageTier(quality));const units=imageQuote(quality,prices),r=await reserve(env.DB,a,units);
 const response=await fetch("https://api.openai.com/v1/images/generations",{method:"POST",headers:{Authorization:"Bearer "+env.OPENAI_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({model:env.IMAGE_MODEL,prompt,quality,size:"1536x1024",n:1})});
 if(!response.ok){if([400,401,403,429].includes(response.status))await settle(env.DB,r,0);fail("Image provider rejected request ("+response.status+")",502)}
 const data=await response.json(),b64=data.data?.[0]?.b64_json;if(!b64)fail("No image returned",502);
 await settle(env.DB,r,units);
 return new Response(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),{headers:{...headers,"Content-Type":"image/png","X-Creative-Credits":String(units)}});
}
