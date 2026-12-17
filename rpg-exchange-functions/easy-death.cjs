"use strict";
const SAVE_SLOTS=new Set(["character","character2","character3"]);
const FIVE_MINUTES=300000;
const idFormat=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const sceneFormat=/^[a-z0-9_-]{1,120}$/i;
function parseDeathSpot(raw){
 if(!raw||typeof raw.sceneId!=="string"||!sceneFormat.test(raw.sceneId)||!Number.isInteger(raw.x)||!Number.isInteger(raw.y)||Math.abs(raw.x)>100000||Math.abs(raw.y)>100000)return null;
 return {sceneId:raw.sceneId,x:raw.x,y:raw.y};
}
const validBalance=n=>Number.isSafeInteger(n)&&n>=0;
const lossAmount=balance=>validBalance(balance)?Math.floor(balance/100):0;
const validClaims=(snap)=>snap.exists&&snap.get("state.features.characterMode.difficulty")==="easy"&&!snap.get("state.features.hardcoreDeath");
const open=(r,now)=>r&&validBalance(r.coins)&&r.coins>0&&r.expiresAt>now&&!r.claimedAt;

function build({db,onCall,FieldValue,fail,clock=Date.now}){
 const options={region:"us-central1",maxInstances:8};
 const ctx=(req,needsId=true)=>{
  const uid=req.auth?.uid,d=req.data;
  if(!uid)fail("unauthenticated","Sign in to use Star Coin recovery.");
  if(!SAVE_SLOTS.has(d?.slot))fail("invalid-argument","Invalid RPG character slot.");
  if(needsId&&(typeof d.id!=="string"||!idFormat.test(d.id)))fail("invalid-argument","Invalid death recovery ticket.");
  const root=db.collection("users").doc(uid);
  const save=root.collection("rpgSaves").doc(d.slot);
  const receipts=save.collection("easyDeathEscrow");
  return {d,save,receipts,wallet:root.collection("wallets").doc("starCoins"),receipt:needsId?receipts.doc(d.id):null};
 };
 const publicRecord=(id,r)=>({id,sceneId:r.sceneId,x:r.x,y:r.y,expiresAt:r.expiresAt,coins:r.coins,items:[]});
 const dropRpgEasyDeathCoins=onCall(options,async req=>{
  const {d,save,wallet,receipt,receipts}=ctx(req),spot=parseDeathSpot(d),now=clock();
  if(!spot)fail("invalid-argument","Invalid death location.");
  return db.runTransaction(async tx=>{
   const [saveSnap,walletSnap,old,gate]=await Promise.all([tx.get(save),tx.get(wallet),tx.get(receipt),tx.get(receipts.doc("_rate"))]);
   if(!validClaims(saveSnap))fail("failed-precondition","This character isn't in Easy mode.");
   const nameKey=saveSnap.get("state.character.nameKey")??saveSnap.get("state.character.name");
   if(typeof nameKey!=="string"||!nameKey)fail("failed-precondition","Save a named character before playing.");
   if(old.exists){const prior=old.data();if(prior.character!==nameKey)fail("failed-precondition","Recovery ticket belongs to a different character.");return {grave:open(prior,now)?publicRecord(d.id,prior):null};}
   if(gate.exists&&now-gate.get("at")<4000)fail("resource-exhausted","Another death was just recorded.");
   const balance=walletSnap.exists?walletSnap.get("balance"):0;
   if(!validBalance(balance))fail("failed-precondition","Star Coin wallet unavailable.");
   const coins=lossAmount(balance),record={...spot,character:nameKey,coins,expiresAt:now+FIVE_MINUTES,createdAt:FieldValue.serverTimestamp()};
   tx.create(receipt,record);tx.set(receipts.doc("_rate"),{at:now});
   if(coins)tx.update(wallet,{balance:balance-coins});
   return {grave:coins?publicRecord(d.id,record):null};
  });
 });
 const reclaimRpgEasyDeathCoins=onCall(options,async req=>{
  const {save,wallet,receipt}=ctx(req),now=clock();
  return db.runTransaction(async tx=>{
   const [saveSnap,walletSnap,snap]=await Promise.all([tx.get(save),tx.get(wallet),tx.get(receipt)]);
   if(!validClaims(saveSnap))fail("failed-precondition","This character isn't in Easy mode.");
   if(!snap.exists)return {ok:false};
   const r=snap.data(),nameKey=saveSnap.get("state.character.nameKey")??saveSnap.get("state.character.name");
   if(r.character!==nameKey)return {ok:false};
   if(r.claimedAt)return {ok:true};
   if(!open(r,now))return {ok:false};
   const balance=walletSnap.get("balance");
   if(!walletSnap.exists||!validBalance(balance)||!Number.isSafeInteger(balance+r.coins))fail("failed-precondition","Star Coin wallet unavailable.");
   tx.update(wallet,{balance:balance+r.coins});tx.update(receipt,{claimedAt:now});
   return {ok:true};
  });
 });
 const listRpgEasyDeathGraves=onCall(options,async req=>{
  const {save,receipts}=ctx(req,false),now=clock();
  const [s,set]=await Promise.all([save.get(),receipts.where("expiresAt",">",now).limit(100).get()]);
  if(!validClaims(s))return {graves:[]};
  const key=s.get("state.character.nameKey")??s.get("state.character.name");
  return {graves:set.docs.filter(x=>x.get("character")===key&&open(x.data(),now)).map(x=>publicRecord(x.id,x.data()))};
 });
 return {dropRpgEasyDeathCoins,reclaimRpgEasyDeathCoins,listRpgEasyDeathGraves};
}
module.exports=build;
module.exports.lossAmount=lossAmount;
module.exports.parseDeathSpot=parseDeathSpot;
