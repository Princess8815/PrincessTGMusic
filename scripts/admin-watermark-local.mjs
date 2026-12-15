// Host is loopback-only. Takes a private temporary input and returns only a verified MP3.
import {createHash} from "node:crypto";
import {execFile} from "node:child_process";
import {mkdtemp,writeFile,readFile,rm,stat} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {promisify} from "node:util";
const run=promisify(execFile);
const PILOT=fileURLToPath(new URL("../tools/member_music_watermark.py",import.meta.url));
const ORIGIN=/^http:\/\/(127\.0\.0\.1|localhost):\d{1,5}$/;
const VERSION="princesstg-signal-v1";
export const MAX_WATERMARK_INPUT=64*1024*1024;
const response=(error,status)=>Response.json({error},{status,headers:{"Cache-Control":"no-store"}});
export function makeAdminWatermark({
 narration=process.env.ADMIN_WATERMARK_NARRATION,
 python=process.env.ADMIN_WATERMARK_PYTHON,
 origin=process.env.ADMIN_WATERMARK_ORIGIN,
 verifyAccount,
 stamp=async(input,output)=>JSON.parse((await run(python,[PILOT,input,narration,output],{timeout:12*60_000,maxBuffer:128*1024,windowsHide:true})).stdout)
}={}){
 let busy=false;
 return async req=>{
  if(!python||!narration||!ORIGIN.test(origin??""))return response("Start the local admin watermark service before saving audio.",503);
  if(req.method!=="POST"||req.headers.get("Origin")!==origin)return response("Use the matching local Admin address.",403);
  const token=req.headers.get("Authorization")?.match(/^Bearer ([^\s]{1,12000})$/)?.[1];
  if(!token||token.split(".").length!==3)return response("Sign in to the site as an administrator.",401);
  let account;
  try{account=await verifyAccount(token,{skipAge:true});}catch{return response("Couldn’t verify administrator access.",403);}
  if(!account?.staff||account.mode!=="site")return response("Administrator access is required.",403);
  if(busy)return response("Another audio watermark is being checked.",409);
  busy=true;let directory;
  try{
   const mime=req.headers.get("Content-Type")?.split(";")[0],wav=mime==="audio/wav";
   if(!wav&&mime!=="audio/mpeg")return response("Choose an MP3 or WAV file.",415);
   const data=Buffer.from(await req.arrayBuffer());
   if(data.length<16||data.length>MAX_WATERMARK_INPUT)return response("Audio must be under 64 MB.",413);
   if(wav?(data.toString("ascii",0,4)!=="RIFF"||data.toString("ascii",8,12)!=="WAVE"):(data.toString("ascii",0,3)!=="ID3"&&!(data[0]===255&&(data[1]&224)===224)))return response("The file doesn’t match the selected audio format.",415);
   directory=await mkdtemp(join(tmpdir(),"ptg-admin-watermark-"));
   const input=join(directory,wav?"source.wav":"source.mp3"),output=join(directory,"verified.mp3");
   await writeFile(input,data,{flag:"wx"});
   const report=await stamp(input,output);
   if(report?.signalTestPassed!==true||report.watermarkVersion!==VERSION||(await stat(output)).size>24*1024*1024)return response("The watermark didn’t pass verification. Nothing was uploaded.",422);
   const stamped=await readFile(output),sha=createHash("sha256").update(stamped).digest("hex");
   if(!stamped.length||sha!==report.sha256)return response("The verified watermark output couldn’t be matched. Nothing was uploaded.",422);
   return new Response(stamped,{headers:{"Content-Type":"audio/mpeg","Cache-Control":"no-store","X-Watermark-Version":VERSION,"X-Watermark-SHA256":sha}});
  }catch{return response("The watermark check failed. Nothing was uploaded. Check the local service and try again.",422);}
  finally{busy=false;if(directory)await rm(directory,{recursive:true,force:true}).catch(()=>{});}
 };
}
