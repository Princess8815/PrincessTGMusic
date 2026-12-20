import {encodeSoloFile,decodeSoloFile} from "./axolotl-civilisation-solo-files.mjs?v=auto-dungeon-reports-1";

const LENGTH=125_000, MAX_PARTS=80;
const format="axolotl-solo-cloud-1";
const marker="ptg:civ:solo-cloud-binding";
export const SOLO_NEW_BACKUP="ptg:civ:solo-new-backup";
export const soloCloudHost=hostname=>["localhost","127.0.0.1","princesstg-creations.com","www.princesstg-creations.com"].includes(hostname);
const idOk=id=>typeof id==="string"&&/^[A-Za-z0-9-]{1,80}$/.test(id);
const positive=n=>Number.isSafeInteger(n)&&n>0;
export const canUseSoloCloud=user=>!!user?.uid&&user.emailVerified===true&&!user.isAnonymous;
export const soloCloudConflict=()=>Object.assign(new Error("A newer cloud save exists. Open it first, or explicitly replace it."),{code:"solo-cloud-conflict"});
const corrupt=()=>new Error("That account save is incomplete or unreadable. Your local save was not changed.");

function split(text){
  const result=[];
  for(let start=0;start<text.length;){
    let end=Math.min(text.length,start+LENGTH);
    if(end<text.length&&/[\uD800-\uDBFF]/.test(text[end-1]))end--;
    result.push(text.slice(start,end));start=end;
  }
  if(!result.length||result.length>MAX_PARTS)throw Error("This save is too large for the account slot.");
  return result;
}
function headerOf(doc){
  if(!doc.exists())return null;
  const row=doc.data();
  if(row.format!==format||!idOk(row.campaignId)||!positive(row.revision)||!positive(row.parts)||row.parts>MAX_PARTS)throw corrupt();
  return {campaignId:row.campaignId,revision:row.revision,parts:row.parts,savedAt:row.updatedAt?.toMillis?.()??null};
}
export function soloCloudBinding(storage,uid,campaignId){
  try{
    const meta=JSON.parse(storage.getItem(marker));
    return meta?.uid===uid&&meta?.campaignId===campaignId&&positive(meta.revision)?meta.revision:null;
  }catch{return null;}
}
export function bindSoloCloud(storage,uid,campaignId,revision){
  try{
    if(!uid||!idOk(campaignId)||!positive(revision)){storage.removeItem(marker);return false;}
    storage.setItem(marker,JSON.stringify({uid,campaignId,revision}));return true;
  }catch{return false;}
}
/** Opaque private snapshots. This store is intentionally not an authoritative game engine. */
export function firestoreSoloBackup(sdk,db,slot="continue"){
  if(!["continue","previous"].includes(slot))throw Error("Invalid Solo account slot.");
  const headerRef=(uid,key=slot)=>sdk.doc(db,"users",uid,"civilisationSoloBackups",key);
  const partRef=(uid,i,key=slot)=>sdk.doc(db,"users",uid,"civilisationSoloBackups",key,"parts",String(i).padStart(2,"0"));
  const checkUid=uid=>{
    if(typeof uid!=="string"||!uid||uid.length>128||uid.includes("/"))throw Error("Sign in with a verified account.");
  };
  const head=async uid=>{checkUid(uid);return headerOf(await sdk.getDocFromServer(headerRef(uid)));};
  const put=(tx,uid,key,snapshot,parts,expected)=>{
    const revision=expected+1;
    tx.set(headerRef(uid,key),{format,campaignId:snapshot.id,revision,parts:parts.length,updatedAt:sdk.serverTimestamp()});
    for(const [i,text] of parts.entries())tx.set(partRef(uid,i,key),{revision,text});
    return {campaignId:snapshot.id,revision,parts:parts.length};
  };
  async function replace(uid,active,next,knownPrevious){
    checkUid(uid);
    if(slot!=="continue"||!idOk(active?.snapshot?.id)||!idOk(next?.id)||!positive(active.manifest?.revision))throw Error("The account save needs to be refreshed.");
    const front=split(encodeSoloFile(next)),archive=split(encodeSoloFile(active.snapshot));
    return sdk.runTransaction(db,async tx=>{
      const current=headerOf(await tx.get(headerRef(uid,"continue"))), prior=headerOf(await tx.get(headerRef(uid,"previous")));
      if(current?.revision!==active.manifest.revision||(knownPrevious!==undefined&&prior?.revision!==knownPrevious))throw soloCloudConflict();
      put(tx,uid,"previous",active.snapshot,archive,prior?.revision??0);
      return put(tx,uid,"continue",next,front,current.revision);
    });
  }
  return {
    head,replace,swap:(uid,active,previous)=>replace(uid,active,previous.snapshot,previous.manifest.revision),
    async load(uid){
      checkUid(uid);
      for(let attempt=0;attempt<2;attempt++){
        const manifest=await head(uid);
        if(!manifest)return null;
        const rows=await Promise.all(Array.from({length:manifest.parts},(_,i)=>sdk.getDocFromServer(partRef(uid,i))));
        if(rows.some(doc=>!doc.exists()||doc.data().revision!==manifest.revision||typeof doc.data().text!=="string"))continue;
        const snapshot=decodeSoloFile(rows.map(doc=>doc.data().text).join(""));
        if(snapshot.id!==manifest.campaignId)throw corrupt();
        return {snapshot,manifest};
      }
      throw corrupt();
    },
    async save(uid,snapshot,expectedRevision){
      checkUid(uid);
      if(!idOk(snapshot?.id)||!(expectedRevision===0||positive(expectedRevision)))throw Error("The account save needs to be refreshed.");
      const parts=split(encodeSoloFile(snapshot)), doc=headerRef(uid);
      return sdk.runTransaction(db,async tx=>{
        const current=headerOf(await tx.get(doc));
        if((current?.revision??0)!==expectedRevision)throw soloCloudConflict();
        return put(tx,uid,slot,snapshot,parts,expectedRevision);
      });
    },
  };
}
