import {auth,db} from "./firebase.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import {doc,onSnapshot,deleteDoc,setDoc,serverTimestamp,Timestamp} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
const ref=uid=>doc(db,"users",uid,"gameAccess","current");
let active=false,pending=true,stop=()=>{},timer;
const overlay=document.createElement("section");overlay.hidden=true;overlay.setAttribute("role","alert");overlay.style.cssText="position:fixed;inset:0;z-index:2147483647;overflow:auto;padding:clamp(1rem,8vw,6rem);background:#211832;color:white;font:1.2rem/1.5 system-ui";
const heading=document.createElement("h1"),details=document.createElement("p"),effect=document.createElement("p"),back=document.createElement("a");
back.href="../index.html";back.textContent="Return home";back.style.color="#ffc9ed";
overlay.append(heading,details,effect,back);document.body.append(overlay);
function update(record=null,failed=false){
 clearTimeout(timer);
 const until=record?.until?.toMillis?.();
 active=Number.isFinite(until)&&until>Date.now();
 pending=failed;overlay.hidden=!active&&!failed;
 heading.textContent=active?"Game access restricted":"Checking game access";
 details.textContent=active?record.reason+" · Ends "+new Date(until).toLocaleString():failed?"Could not verify access. Reload to try again.":"";
 effect.textContent=active?"You can still use your account and chat. This restriction applies to covered games, not chat.":"";
 for(const node of [...document.body.children])if(node!==overlay&&node.tagName!=="SCRIPT")node.inert=active||failed;
 if(active)timer=setTimeout(()=>update(record),Math.min(until-Date.now()+10,2_147_000_000));
}
update(null,true);
onAuthStateChanged(auth,user=>{
 stop();update(null,!!user);
 if(user)stop=onSnapshot(ref(user.uid),{includeMetadataChanges:true},snap=>{
  if(auth.currentUser===user&&!snap.metadata.fromCache)update(snap.data());
 },()=>{if(auth.currentUser===user)update(null,true);});
});
export async function previewGameSanction(uid,{reason,days,remove=false}={}){
 const actor=auth.currentUser;if(!actor||actor.uid===uid||!/^[A-Za-z0-9_-]{1,128}$/.test(uid))throw Error("Enter a different regular account UID.");
 if(remove)return deleteDoc(ref(uid));
 if(!Number.isInteger(days)||days<1||days>364||typeof reason!=="string"||reason.trim().length<5||reason.trim().length>500)throw Error("Enter a reason and a duration from 1 to 364 days.");
 return setDoc(ref(uid),{reason:reason.trim(),until:Timestamp.fromMillis(Date.now()+days*86400000),issuedAt:serverTimestamp(),issuedBy:actor.uid});
}
