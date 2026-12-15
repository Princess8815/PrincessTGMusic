// Optional local staging adapter for already approved watermarked copies only.
import {realpath,open} from "node:fs/promises";
import {resolve,sep} from "node:path";
import {createHash} from "node:crypto";

export function localApprovedMusic(directory=process.env.MEMBER_APPROVED_MUSIC_DIR){
 if(!directory)return undefined;
 return {async get(name){
  const matched=name.match(/^approved-watermarked\/[a-z0-9][a-z0-9-]{0,79}-([0-9a-f]{64})\.(mp3|wav|m4a)$/);
  if(name!=="approved-music.json"&&!matched)return null;
  try{
   const root=await realpath(resolve(directory)),want=resolve(root,name),absolute=await realpath(want);
   if(!absolute.startsWith(root+sep)||absolute!==want)return null;
   const file=await open(absolute,"r");
   try{
    const {size}=await file.stat();if(!size||size>(matched?24*1024*1024:1024*1024))return null;
    const data=Buffer.alloc(size);const {bytesRead}=await file.read(data,0,size,0);
    if(bytesRead!==size)return null;
    if(!matched)return {size,json:async()=>JSON.parse(data.toString("utf8"))};
    const expected=matched[1],hash=createHash("sha256").update(data).digest("hex");
    if(hash!==expected)return null;
    return {size,body:data,customMetadata:{sha256:hash,watermarkVersion:"princesstg-signal-v1"}};
   }finally{await file.close();}
  }catch{return null;}
 }};
}
