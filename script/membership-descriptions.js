import {auth,db,usingLocalFirebaseEmulators} from "./firebase.js";
import {doc,getDocFromServer,onSnapshot,serverTimestamp,setDoc} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {digitalMode} from "./digital-packs-api.js";
import {isActiveOwner} from "./owner-access.js";
import {defaultTierCopy,readTierCopy,validateTierCopy} from "./membership-presentation.mjs";

export const membershipCopyEnvironment=()=>usingLocalFirebaseEmulators?"preview":digitalMode()==="live"?"live":"preview";
const copyRef=()=>doc(db,"membershipPresentation",membershipCopyEnvironment());
export function watchMembershipCopy(onChange) {
 return onSnapshot(copyRef(),{includeMetadataChanges:true},snapshot=>{
  if(snapshot.metadata.fromCache||snapshot.metadata.hasPendingWrites)return;
  onChange({ready:true,descriptions:readTierCopy(snapshot.data())});
 },error=>onChange({ready:false,error,descriptions:defaultTierCopy()}));
}
export async function saveMembershipCopy(raw,uid) {
 const descriptions=validateTierCopy(raw);
 if(!uid||auth.currentUser?.uid!==uid)throw Error("Account changed. Try again.");
 const snapshot=await getDocFromServer(doc(db,"users",uid));
 if(auth.currentUser?.uid!==uid||!isActiveOwner(snapshot.data()))throw Error("Active owner access required.");
 await setDoc(copyRef(),{...descriptions,updatedAt:serverTimestamp()});
}
