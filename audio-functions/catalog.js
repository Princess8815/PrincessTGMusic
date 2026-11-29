"use strict";
const {createHash,randomUUID}=require("node:crypto");
const {getFirestore,FieldValue}=require("firebase-admin/firestore");
const {getStorage}=require("firebase-admin/storage");
const BUCKET="music-and-poetry.firebasestorage.app";
const valid=name=>typeof name==="string"&&/^audio\/[^/\\]+\.mp3$/i.test(name)&&!name.includes("..");
const idFor=name=>createHash("sha256").update(name).digest("hex");
const refFor=name=>getFirestore().collection("audioIndex").doc(idFor(name));
async function indexFile(name){
  if(!valid(name))return false;
  const file=getStorage().bucket(BUCKET).file(name);
  let [metadata]=await file.getMetadata();
  let token=String(metadata.metadata?.firebaseStorageDownloadTokens||"").split(",")[0].trim();
  if(!token){
    token=randomUUID();
    await file.setMetadata({metadata:{...metadata.metadata,firebaseStorageDownloadTokens:token}});
    [metadata]=await file.getMetadata();
    token=String(metadata.metadata?.firebaseStorageDownloadTokens||"").split(",")[0].trim();
  }
  if(!token)throw Error("Missing download token: "+name);
  const url="https://firebasestorage.googleapis.com/v0/b/"+BUCKET+"/o/"+encodeURIComponent(name)+"?alt=media&token="+encodeURIComponent(token);
  await refFor(name).set({path:name,storagePath:name,url,size:Number(metadata.size),generation:String(metadata.generation),updatedAt:FieldValue.serverTimestamp()});
  return true;
}
module.exports={BUCKET,valid,refFor,indexFile};
