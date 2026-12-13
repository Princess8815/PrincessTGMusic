import {IMAGE_QUALITIES} from "../../script/creative-image-core.mjs";
import {fail} from "./creative-access.mjs";

// Standard-tier published provider rates in milli-USD per million tokens.
// https://developers.openai.com/api/docs/pricing
export const TEXT_MODEL="gpt-5.4-mini";
export const CREATIVE_IMAGE_MODEL="gpt-image-2.6-flare";
export const IMAGE_SIZE="1536x1024";
const charge=milli=>Math.ceil(milli*1150/1e9);
const tokens=n=>Number.isSafeInteger(n)&&n>=0;
export const promptBytes=prompt=>new TextEncoder().encode(prompt).byteLength;

export function textInput(input){
 const {prompt,maxOutputTokens}=input;
 if(typeof prompt!=="string"||!prompt.trim()||promptBytes(prompt)>32000||
    !Number.isSafeInteger(maxOutputTokens)||maxOutputTokens<64||maxOutputTokens>4096)fail("Invalid text request");
 return {prompt,maxOutputTokens};
}
export function textQuote({prompt,maxOutputTokens}){
 // A text-only request is bounded by UTF-8 bytes plus framing. No tools,
 // previous response, attachments or client-selected model enter the quote.
 return charge((promptBytes(prompt)+64)*750+maxOutputTokens*4500);
}
export function textBilled(usage){
 const input=usage?.input_tokens,output=usage?.output_tokens,cached=usage?.input_tokens_details?.cached_tokens??0;
 if(![input,output,cached].every(tokens)||cached>input||input+output<=0)return null;
 return charge((input-cached)*750+cached*75+output*4500);
}
export function imageInput(input){
 const {prompt,quality}=input;
 if(typeof prompt!=="string"||!prompt.trim()||promptBytes(prompt)>6000||!IMAGE_QUALITIES.includes(quality))fail("Invalid image request");
 return {prompt,quality};
}
export function imageLimits(env){
 let limits;
 try{limits=JSON.parse(env.CREATIVE_IMAGE_OUTPUT_TOKENS||"{}");}catch{}
 if(!IMAGE_QUALITIES.every(q=>Number.isSafeInteger(limits?.[q])&&limits[q]>0&&limits[q]<=100000)
    ||!(limits.low<limits.medium&&limits.medium<limits.high))fail("Verified image pricing is not configured",503);
 return limits;
}
export const imagePrice=(quality,limits,promptLength=6000)=>charge((promptLength+128)*5000+limits[quality]*30000);
export function imageEditQuote(quality,limits,promptLength,inputImageLimit){
 if(!Number.isSafeInteger(inputImageLimit)||inputImageLimit<1||inputImageLimit>100_000)fail("Verified image edit pricing is not configured",503);
 return charge((promptLength+128)*5000+inputImageLimit*8000+limits[quality]*30000);
}
export function imageBilled(usage){
 const text=usage?.input_tokens_details?.text_tokens??usage?.input_tokens;
 const image=usage?.input_tokens_details?.image_tokens??0,output=usage?.output_tokens;
 if(![text,image,output].every(tokens)||text+image+output<=0)return null;
 return charge(text*5000+image*8000+output*30000);
}
