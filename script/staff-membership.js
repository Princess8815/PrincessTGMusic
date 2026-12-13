import {auth,db,usingLocalFirebaseEmulators} from "./firebase.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import {doc,onSnapshot,setDoc,serverTimestamp,getDocFromServer} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {digitalMode} from "./digital-packs-api.js";
import {currentTier} from "./membership-presentation.mjs";
import {membershipGrants} from "./membership-schedule.mjs";
import {activeMembershipStaff,membershipOverrideCollection,effectiveMembership,STAFF_MEMBERSHIP_MODES} from "./staff-membership-core.mjs";
export const previewMembership=()=>digitalMode()!=="live"&&!usingLocalFirebaseEmulators;
export const overrideCollection=()=>membershipOverrideCollection(digitalMode(),usingLocalFirebaseEmulators);
export function watchSelfMembership(callback){
 let stops=[],epoch=0,boundaryTimer;
 const stopAuth=onAuthStateChanged(auth,user=>{
  clearTimeout(boundaryTimer);stops.forEach(fn=>fn());stops=[];const generation=++epoch;
  callback({ready:false,uid:user?.uid||null});
  if(!user)return;
  const uid=user.uid,values={},seen=new Set();let failed=false;
  const valid=()=>generation===epoch&&auth.currentUser?.uid===uid;
  const publish=()=>{
   if(!valid())return;
   clearTimeout(boundaryTimer);
   const staff=seen.has("account")&&activeMembershipStaff(values.account);
   if(failed){callback({ready:false,uid,staff,error:failed.message,errorSource:failed.source,errorCode:failed.code});return;}
   if(seen.size!==3)return;
   const time=value=>value?.toMillis?.()??null,m=values.membership;
   const state={ready:true,uid,staff,active:!!values.account&&(values.account.status??"active")==="active"&&values.account.role!=="banned",
    tier:m?.tier,creditGrants:m?.creditGrants,legacyUntil:time(m?.legacyUntil),expiresAt:time(m?.expiresAt),override:values.override?.mode||"actual"};
   callback(state);
   if(!state.active||staff)return;
   // A paid term can turn over without a Firestore write. Re-publish at the next boundary.
   const now=Date.now(),next=Math.min(...[state.legacyUntil,state.expiresAt,...(membershipGrants(state.creditGrants)??[]).flatMap(g=>[g.start,g.end])].filter(t=>t>now));
   if(Number.isFinite(next))boundaryTimer=setTimeout(publish,Math.min(next-now+1,2147483647));
  };
  for(const [key,ref] of [["account",doc(db,"users",uid)],["membership",doc(db,"memberships",uid)],["override",doc(db,overrideCollection(),uid)]]){
   stops.push(onSnapshot(ref,{includeMetadataChanges:true},snap=>{if(!valid()||snap.metadata.fromCache||snap.metadata.hasPendingWrites)return;values[key]=snap.data();seen.add(key);publish();},err=>{if(!valid())return;failed={source:key==="override"?overrideCollection():key==="membership"?"memberships":"users",code:err.code||"",message:err.message||"Membership unavailable."};console.warn("Membership lookup failed",failed.source,failed.code,failed.message);publish();}));
  }
 });
 return ()=>{epoch++;clearTimeout(boundaryTimer);stops.forEach(fn=>fn());stopAuth();};
}
export async function setSelfMembership(mode,expectedUid){
 if(!STAFF_MEMBERSHIP_MODES.includes(mode))throw Error("Invalid membership mode.");
 const user=auth.currentUser;if(!user||user.uid!==expectedUid)throw Error("Account changed.");
 const account=await getDocFromServer(doc(db,"users",user.uid));
 if(auth.currentUser?.uid!==expectedUid||!activeMembershipStaff(account.data()))throw Error("Active administrator access required.");
 await setDoc(doc(db,overrideCollection(),user.uid),{mode,updatedAt:serverTimestamp()});
}
export function selfMembership(state){
 const current=effectiveMembership(state.expiresAt,state.override,state.staff),tier=currentTier(state);
 return {...current,tier,status:tier==="bubbles"?"free":"paid"};
}

export function membershipLookupError(state){if(state.errorCode==="permission-denied")return "Firestore denied access to "+state.errorSource+". Load the updated branch Firestore rules in your current Firebase environment, then reload.";return (state.errorSource?"Could not read "+state.errorSource+": ":"")+(state.error||"Membership unavailable. Reload to retry.");}
