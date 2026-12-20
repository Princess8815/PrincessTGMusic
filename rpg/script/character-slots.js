// Slot 1 keeps the original document and localStorage key. Slots 2 and 3 never
// copy or migrate that data, so upgrading cannot overwrite the first character.
import {canPlayRpg,requireRpgEmail} from "./email-access.mjs";
export const RPG_SLOT_IDS=Object.freeze(["character","character2","character3"]);
const GUEST_KEY="axolotl-rpg:guest-save-v1";
const LAUNCH_KEY="axolotl-rpg:character-launch-v1";
const SELECTED_KEY="axolotl-rpg:character-selected-v1:";
export function rpgSlotId(value){return RPG_SLOT_IDS.includes(value)?value:"character";}
export function guestSaveKey(slot){const id=rpgSlotId(slot);return id==="character"?GUEST_KEY:GUEST_KEY+":"+id;}
export function readGuestSlot(slot,storage=globalThis.localStorage){return JSON.parse(storage.getItem(guestSaveKey(slot))||"null");}
export function slotSummary(record,slot){
 const state=record?.state,features=state?.features??{},retired=Boolean(features.hardcoreDeath?.at);
 return {id:rpgSlotId(slot),used:Boolean(state),name:state?.character?.name??"",mode:features.characterMode??null,retired,memorial:retired&&features.hardcoreDeath?.memorial===true,level:retired?features.hardcoreDeath?.totalLevel:null,...(retired&&features.hardcoreDeath?.memorial===true?{memorialRecord:{...features.hardcoreDeath}}:{})};
}
export function selectedSlot(uid,session=globalThis.sessionStorage){
 try{return rpgSlotId(session.getItem(SELECTED_KEY+(uid??"guest")));}catch{return "character";}
}
export function setSelectedSlot(uid,id,session=globalThis.sessionStorage){
 try{session.setItem(SELECTED_KEY+(uid??"guest"),rpgSlotId(id));}catch{}
}
export function writeSlotLaunch(choice,session=globalThis.sessionStorage){session.setItem(LAUNCH_KEY,JSON.stringify(choice));}
export function readSlotLaunch(session=globalThis.sessionStorage){
 try{const choice=JSON.parse(session.getItem(LAUNCH_KEY)||"null");session.removeItem(LAUNCH_KEY);return choice&&RPG_SLOT_IDS.includes(choice.slotId)?choice:null;}catch{return null;}
}
export async function readRpgRoster(){
 const [{auth,db},sdk]=await Promise.all([import("../../script/firebase.js"),import("https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js")]);
 const {uid}=await requireRpgEmail(auth);
 const slots=await Promise.all(RPG_SLOT_IDS.map(async id=>{
  try{
   const snapshot=await sdk.getDocFromServer(sdk.doc(db,"users",uid,"rpgSaves",id));
   return slotSummary(snapshot.exists()?snapshot.data():null,id);
  }catch(e){
   if(id!=="character"&&String(e.code).endsWith("permission-denied"))return {...slotSummary(null,id),unavailable:true};
   throw e;
  }
 }));
 if(!canPlayRpg(auth.currentUser)||auth.currentUser.uid!==uid)throw Error("Your account changed. Reopen Characters to continue.");
 return {uid,slots,modeSupport:slots.slice(1).every(s=>!s.unavailable)};
}
