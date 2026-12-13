import {meetsTier} from "./membership-tiers.mjs";
import {IMAGE_QUALITIES,imageTier} from "./creative-image-core.mjs";

export const canEditVideo=tier=>meetsTier(tier,"flowey");
export function exportSettings(tier,quality){
 if(quality==="Low"&&canEditVideo(tier))return {width:1280,height:720,bitrate:2500000};
 if(quality==="Medium"&&meetsTier(tier,"aqualily"))return {width:1920,height:1080,bitrate:6000000};
 if(quality==="High"&&meetsTier(tier,"aqualily"))return {width:1920,height:1080,bitrate:12000000};
 return null;
}
export function publicImagePlan({kind,quality,prompt,images},tier){
 if(!IMAGE_QUALITIES.includes(quality)||!meetsTier(tier,imageTier(quality)))throw Error("Upgrade to use this image quality");
 const brief=typeof prompt==="string"?prompt.trim():"";
 if(!brief)throw Error("Enter an image prompt");
 if(kind==="single"){
  if(brief.length>6000)throw Error("Image prompt is too long");
  return [{role:"background",label:"Generated image",prompt:brief}];
 }
 if(kind!=="batch"||!Number.isSafeInteger(images)||images<1||images>10)throw Error("Choose 1 to 10 background images");
 if(brief.length>5600)throw Error("For batches, the image prompt must be 5,600 characters or fewer");
 const tasks=[["title","Title artwork","An opening title image. Leave open space for a prominent title."],
  ...Array.from({length:images},(_,i)=>["background","Background "+(i+1),"Distinct background "+(i+1)+" of "+images+". Use a varied scene or camera angle while keeping the same visual theme."]),
  ["ending","End artwork","A distinct closing image. Leave open space for closing text."]];
 return tasks.map(([role,label,direction])=>({role,label,prompt:brief+"\n\n"+direction+" Compose for a 16:9 center crop. Do not render text or logos; they are added in the editor."}));
}
export function videoProjectKey(owner,key){
 if(typeof owner!=="string"||!owner)throw Error("Sign in required");
 return [owner,key];
}
