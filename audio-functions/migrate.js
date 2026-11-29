"use strict";
// Run from a trusted local checkout with Application Default Credentials.
// No service account key should ever be committed to GitHub.
const {initializeApp,applicationDefault}=require("firebase-admin/app");
const {getStorage}=require("firebase-admin/storage");
const {getFirestore,FieldValue}=require("firebase-admin/firestore");
const {readFile,stat}=require("node:fs/promises");
const path=require("node:path");
const {randomUUID}=require("node:crypto");
const {BUCKET,valid,indexFile,refFor}=require("./catalog");
const root=path.resolve(__dirname,"../audioPlayer");
const apply=process.argv.includes("--apply");
const complete=process.argv.includes("--complete");
async function main(){
  const entries=JSON.parse(await readFile(path.join(root,"audio/index.json"),"utf8"));
  if(!Array.isArray(entries)||!entries.length||entries.some(p=>!valid(p)))throw Error("Unexpected legacy index format");
  const files=[...new Set(entries)];
  for(const name of files){const info=await stat(path.join(root,name));if(!info.isFile()||!info.size)throw Error("Missing/empty audio: "+name);}
  console.log(files.length+" local MP3 files validated.");
  if(!apply){console.log("Dry run only. Use --apply to copy and index. --complete also switches the catalog after verification.");return;}
  initializeApp({credential:applicationDefault(),projectId:"music-and-poetry",storageBucket:BUCKET});
  const bucket=getStorage().bucket(BUCKET);
  for(const name of files){
    const local=path.join(root,name);
    const file=bucket.file(name);
    const [exists]=await file.exists();
    if(!exists){
      try{await bucket.upload(local,{destination:name,preconditionOpts:{ifGenerationMatch:0},metadata:{contentType:"audio/mpeg",cacheControl:"public,max-age=3600",metadata:{firebaseStorageDownloadTokens:randomUUID()}}});}
      catch(error){if(Number(error.code)!==412)throw error;}
    }
    const [metadata]=await file.getMetadata();
    if(Number(metadata.size)!==(await stat(local)).size)throw Error("Existing object size differs; inspect before proceeding: "+name);
    await indexFile(name);
    console.log("Indexed "+name);
  }
  if(complete){
    for(const name of files){
      const doc=await refFor(name).get();
      if(!doc.exists||!doc.data().url)throw Error("Index verification failed: "+name);
      const response=await fetch(doc.data().url,{headers:{Range:"bytes=0-0"}});
      if(response.status!==206){await response.body?.cancel();throw Error("Playback range verification failed: "+name+" "+response.status);}
      await response.body?.cancel();
    }
    await getFirestore().doc("audioCatalogConfig/migration").set({complete:true,updatedAt:FieldValue.serverTimestamp()});
    console.log("Cloud catalog marked complete. Keep local files until all players are tested.");
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
