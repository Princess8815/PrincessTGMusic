"use strict";
const {initializeApp}=require("firebase-admin/app");
const {getStorage}=require("firebase-admin/storage");
const {onObjectFinalized,onObjectDeleted}=require("firebase-functions/v2/storage");
const {BUCKET,valid,refFor,indexFile}=require("./catalog");
initializeApp({storageBucket:BUCKET});
exports.indexMusicUpload=onObjectFinalized({bucket:BUCKET,retry:true},async event=>{
  const {name}=event.data;
  if(!valid(name))return;
  try{await indexFile(name);}catch(error){if(Number(error.code)!==404)throw error;}
});
exports.removeMusicIndex=onObjectDeleted({bucket:BUCKET,retry:true},async event=>{
  const {name}=event.data;
  if(!valid(name))return;
  const [exists]=await getStorage().bucket(BUCKET).file(name).exists();
  if(exists){await indexFile(name);return;}
  const ref=refFor(name);
  await ref.firestore.runTransaction(async tx=>{
    const snapshot=await tx.get(ref);
    if(snapshot.exists&&String(snapshot.data().generation)===String(event.data.generation))tx.delete(ref);
  });
});
