import {auth,db} from "./firebase.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import {collection,doc,query,where,limit,onSnapshot,serverTimestamp,runTransaction,getDocFromServer} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {watchStaffRole} from "./staff-auth.js";
const root=new URL("../",import.meta.url);
const el=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
export function openFeedback(){
 if(!auth.currentUser){alert("Sign in to send feedback.");return;}
 if(document.getElementById("ptg-feedback-dialog"))return;
 const d=el("dialog");d.id="ptg-feedback-dialog";d.className="ptg-feedback-dialog";
 const form=el("form"),title=el("h2","Send feedback"),source=location.pathname.slice(0,500),field=el("textarea"),status=el("p"),send=el("button","Send feedback"),close=el("button","Cancel");
 field.required=true;field.minLength=10;field.maxLength=3000;field.rows=6;field.placeholder="Tell us what happened or what could be improved.";field.setAttribute("aria-label","Feedback message");
 status.setAttribute("role","status");close.type="button";close.onclick=()=>d.close();send.type="submit";
 form.append(title,el("p","From: "+source),el("p","Your account display name and email will be visible to authorized staff."),field,status,send,close);d.append(form);document.body.append(d);
 d.addEventListener("close",()=>d.remove(),{once:true});
 form.onsubmit=async e=>{e.preventDefault();const u=auth.currentUser,msg=field.value.trim();if(!u||msg.length<10)return;send.disabled=true;try{
 const ref=doc(collection(db,"siteFeedback")),rate=doc(db,"siteFeedbackRate",u.uid);
 await runTransaction(db,async tx=>{const prior=await tx.get(rate);if(prior.data()?.lastAt?.toMillis?.()>Date.now()-60000)throw Error("Please wait one minute between submissions.");tx.set(rate,{lastAt:serverTimestamp(),feedbackId:ref.id});tx.set(ref,{uid:u.uid,source,message:msg,createdAt:serverTimestamp(),readAt:null});});
 status.textContent="Feedback sent. Thank you!";field.disabled=true;close.textContent="Close";
 }catch(e){status.textContent=e.message||"Could not send feedback.";send.disabled=false;}};
 d.showModal();
}
export function attachNotifications(profile,admin,toggle){
 let stopMail,stopFeedback,stopAppeals,stopReads,uid=null,staff=false,feedback=[],appeals=[],reads=new Set(),mail=false,ready=false;
 const sync=()=>{const n=staff&&(feedback.some(x=>!x.readAt)||appeals.some(x=>!reads.has(x)));for(const e of [admin,document.getElementById("auth-admin")])e?.classList.toggle("ptg-unread-flash",!!n);for(const e of [profile,document.getElementById("auth-profile")])e?.classList.toggle("ptg-unread-flash",mail);toggle?.classList.toggle("ptg-unread-flash",!!n||mail);};
 async function banner(){let b=document.getElementById("ptg-feedback-banner");if(!staff||!feedback.some(x=>!x.readAt)){b?.remove();return;}if(!b){b=el("a");b.id="ptg-feedback-banner";b.className="ptg-feedback-banner";b.href=new URL("pages/admin.html#admin-mail",root).href;document.body.prepend(b);}const pending=feedback.filter(x=>!x.readAt).sort((a,b)=>(b.createdAt?.toMillis?.()??0)-(a.createdAt?.toMillis?.()??0)),latest=pending[0];b.textContent="New feedback ("+pending.length+") · "+latest.source+" · Open staff inbox";try{const s=await getDocFromServer(doc(db,"users",latest.uid));if(!staff||!b.isConnected||!feedback.includes(latest))return;const a=s.data()?.auth;b.textContent="New feedback ("+pending.length+") · "+latest.source+" · "+(a?.displayName||"Site member")+" · "+(a?.email||"Email unavailable")+" · Open staff inbox";}catch{}}
 function clearStaff(){stopFeedback?.();stopAppeals?.();stopReads?.();feedback=[];appeals=[];reads=new Set();banner();sync();}
 onAuthStateChanged(auth,u=>{stopMail?.();mail=false;uid=u?.uid??null;sync();if(uid){stopMail=onSnapshot(query(collection(db,"siteMailboxes",uid,"siteInbox"),where("readAt","==",null),limit(200)),s=>{mail=s.docs.some(d=>(d.data().expiresAt?.toMillis?.()??0)>Date.now());sync();},()=>{mail=false;sync();});}});
 watchStaffRole(ok=>{staff=ok===true;clearStaff();if(!staff||!auth.currentUser)return;const id=auth.currentUser.uid;
 stopFeedback=onSnapshot(query(collection(db,"siteFeedback"),where("readAt","==",null),limit(100)),s=>{feedback=s.docs.map(d=>d.data());banner();sync();},()=>{feedback=[];banner();sync();});
 import("https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js").then(({collectionGroup})=>{if(!staff||auth.currentUser?.uid!==id)return;stopAppeals=onSnapshot(collectionGroup(db,"banAppeals"),s=>{appeals=s.docs.map(d=>d.ref.parent.parent.id+"__"+d.id);sync();},()=>{});stopReads=onSnapshot(collection(db,"staffInboxReads",id,"appeals"),s=>{reads=new Set(s.docs.map(d=>d.id));sync();},()=>{});});
 });
}
