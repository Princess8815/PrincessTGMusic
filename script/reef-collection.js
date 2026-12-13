import {publicError} from "./site-errors.js";
import {reefClue,attachReefClue} from "./reef-clues.mjs";
// Original PrincessTG reef collection. Discoveries are cosmetic, not entitlements.
import {auth,db} from "./firebase.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import {collection,doc,runTransaction,serverTimestamp,onSnapshot,getDocsFromServer,writeBatch,getDocFromServer} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";

import {HOME_REEF,homeReefPortrait} from "./reef-home-art.js";

import {CHESS_AXOLOTLS} from "./chess-core.mjs";
import {GAME_AXOLOTLS} from "./hanggirl-collectibles.js";
import {REEF_REWARDS} from "./apple-catcher-core.mjs";
import {CHERRY_AXOLOTLS} from "./cherry-empire-core.mjs";
import {PEACH_AXOLOTLS} from "./peach-panic-core.mjs";
import {PEAR_AXOLOTLS} from "./giving-tree-core.mjs";
import {ORANGE_AXOLOTLS} from "./orange-knock-down-core.mjs";
import {SHINY_AXOLOTLS} from "./shiny-light-core.mjs";
const reef=[
 ...GAME_AXOLOTLS,
 ...CHESS_AXOLOTLS,
 ...REEF_REWARDS,
 ...CHERRY_AXOLOTLS,
 ...PEACH_AXOLOTLS,
 ...PEAR_AXOLOTLS,
 ...ORANGE_AXOLOTLS,
 ...SHINY_AXOLOTLS,
 ...HOME_REEF,
 ["marina","Marina","#ffa9c3","#fa76a2","bow"],
 ["luna","Luna","#c3b0ff","#9879e8","star"],
 ["sprout","Sprout","#89dfb7","#55bb9b","leaf"],
 ["sunny","Sunny","#ffc77c","#f39583","crown"],
 ["pearl","Pearl","#93cfff","#74a7e7","shell"],
 ["bubbles","Bubbles","#ffd0e5","#eb75b2","heart"],
 ["pebble","Pebble","#9ce6c8","#ff8b82","scarf"],
 ["nori","Nori","#6860a7","#ffd28b","lantern"],
 ["shelly","Shelly","#f4b77f","#d86e79","shell"],
 ["bowlotl","Bowlotl","#ffa1c3","#d75190","heart"],
 ["tide","Tide","#f9a8d4","#c4b5fd","star"]
];
const ids=new Set(reef.map(f=>f[0]));
// Trusted-only rewards cannot be requested by the public discovery function.
const purchaseOnly=new Set(["bowlotl","tide",...GAME_AXOLOTLS.map(x=>x[0]),...CHESS_AXOLOTLS.map(x=>x[0]),...REEF_REWARDS.map(x=>x[0]),...CHERRY_AXOLOTLS.map(x=>x[0]),...PEACH_AXOLOTLS.map(x=>x[0]),...PEAR_AXOLOTLS.map(x=>x[0]),...ORANGE_AXOLOTLS.map(x=>x[0]),...SHINY_AXOLOTLS.map(x=>x[0])]);
const encounterIds=[...ids].filter(id=>!purchaseOnly.has(id));
const prefix="ptg-reef-pending-v1:";
const pathFor=uid=>collection(db,"users",uid,"axolotls");
const pendingKey=(id,uid=null)=>prefix+id+(uid?":"+uid:"");
const current=uid=>auth.currentUser?.uid===uid;
const volatile=new Set(),confirmed=new Set();
let queue=Promise.resolve(),retryTimer,attempts=0;
const claimErrors=new Map();
const pendingFor=uid=>encounterIds.filter(id=>hasPending(id,uid));
function hasPending(id,uid=null){
 const key=pendingKey(id,uid);
 try{return localStorage.getItem(key)!==null||volatile.has(key);}catch{return volatile.has(key);}
}
function writePending(id,uid=null){
 const key=pendingKey(id,uid);
 try{localStorage.setItem(key,"1");volatile.delete(key);}catch{volatile.add(key);}
}
function removePending(id,uid=null){
 const key=pendingKey(id,uid);
 volatile.delete(key);try{localStorage.removeItem(key);}catch{}
}
function notify(){window.dispatchEvent(new Event("princesstg:reef-change"));}
function bindPending(uid){
 if(!current(uid))return;
 for(const id of encounterIds){
  if(hasPending(id)){
   writePending(id,uid);removePending(id);
  }
 }
}
async function syncPending(uid){
 if(!current(uid))return;
 bindPending(uid);
 if(!pendingFor(uid).length)return;
 let retry=false;
 // Auth can finish before the user-data module creates the member document.
 // The rules require that document before any new collection item can be saved.
 try{
  const account=await getDocFromServer(doc(db,"users",uid));
  if(!current(uid))return;
  if(!account.exists())throw Error("Your account record is still initializing.");
 }catch(e){
  if(current(uid)){claimErrors.set(uid,publicError(e,"PTG-212"));notify();scheduleRetry(uid);}
  return;
 }
 for(const id of encounterIds){
  if(!current(uid))return;
  if(!hasPending(id,uid))continue;
  if(confirmed.has(uid+":"+id)){removePending(id,uid);continue;}
  try{
   const ref=doc(pathFor(uid),id);
   await runTransaction(db,async tx=>{
    if(!current(uid))throw Error("Account changed");
    const snap=await tx.get(ref);
    if(!current(uid))throw Error("Account changed");
    if(snap.exists())return false;
    tx.set(ref,{foundAt:serverTimestamp()});
    return true;
   });
   confirmed.add(uid+":"+id);removePending(id,uid);claimErrors.delete(uid);notify();
  }catch(e){
   retry=true;claimErrors.set(uid,publicError(e,"PTG-212"));
   notify();console.warn("Reef discovery kept for its account:",e.code||publicError(e,"PTG-212"));
  }
 }
 if(retry)scheduleRetry(uid);
 else if(current(uid)){claimErrors.delete(uid);notify();}
}
function scheduleRetry(uid){
 if(!current(uid)||attempts++>=5)return;
 clearTimeout(retryTimer);retryTimer=setTimeout(()=>void flush(uid),5000);
}
function flush(uid){
 if(!uid||!current(uid))return Promise.resolve();
 // Claim guest discoveries before network access. Failed saves remain tied to this UID.
 bindPending(uid);
 queue=queue.catch(()=>{}).then(()=>syncPending(uid));return queue;
}
// Explicitly called after successful sign-in/register and once the account record is ready.
export function claimPendingAxolotls(user=auth.currentUser){
 const uid=user?.uid;
 if(!uid||!current(uid))return Promise.resolve();
 clearTimeout(retryTimer);attempts=0;
 return flush(uid);
}
window.addEventListener("princesstg-user-ready",e=>{
 if(e.detail?.uid===auth.currentUser?.uid)void claimPendingAxolotls();
});
export function isAxolotlConfirmed(id){
 const uid=auth.currentUser?.uid;return !!uid&&confirmed.has(uid+":"+id);
}
export function discoverAxolotl(id){
 if(!ids.has(id)||purchaseOnly.has(id))return Promise.resolve("blocked");
 const uid=auth.currentUser?.uid||null;
 if(uid&&confirmed.has(uid+":"+id))return Promise.resolve("saved");
 // Persist immediately, before waiting for account initialization or any other discovery.
 writePending(id,uid);
 return auth.authStateReady().then(async()=>{
  const active=auth.currentUser?.uid;
  if(!active)return "guest";
  if(uid&&uid!==active)return "pending";
  await flush(active);
  return current(active)&&confirmed.has(active+":"+id)?"saved":"pending";
 }).catch(()=> "pending");
}
onAuthStateChanged(auth,user=>{
 clearTimeout(retryTimer);attempts=0;
 if(user)void flush(user.uid);
});
window.addEventListener("online",()=>{attempts=0;void flush(auth.currentUser?.uid);});
window.addEventListener("storage",e=>{if(e.key?.startsWith(prefix))void flush(auth.currentUser?.uid);});
function installStyles(){
 if(document.querySelector("link[data-reef-style]"))return;
 const link=document.createElement("link");link.rel="stylesheet";link.href=new URL("../styles/reef-collection.css",import.meta.url).href;link.dataset.reefStyle="1";document.head.append(link);
}

export function axolotlPortrait(id){return portrait(id);}
export function axolotlName(id){return reef.find(x=>x[0]===id)?.[1]||id;}
export function axolotlIds(){return [...ids];}
let tidePortraitSerial=0;
function portrait(id){
 if(id==="bubbles")return "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 220 166\" role=\"img\" aria-label=\"Bubbles, playful pastel pink axolotl\"><g stroke=\"#824564\" stroke-width=\"3\" stroke-linejoin=\"round\"><path d=\"M143 119Q190 110 202 76Q218 130 149 145Z\" fill=\"#eb75b2\"/><ellipse cx=\"110\" cy=\"119\" rx=\"44\" ry=\"34\" fill=\"#ffd0e5\"/><ellipse cx=\"110\" cy=\"131\" rx=\"23\" ry=\"17\" fill=\"#fff0f5\"/><g fill=\"#eb75b2\"><path d=\"M62 67Q25 18 41 16Q60 17 78 57L63 75Q18 62 14 83Q30 105 67 92Z\"/><path d=\"M158 67Q195 18 179 16Q160 17 142 57L157 75Q202 62 206 83Q190 105 153 92Z\"/></g><ellipse cx=\"110\" cy=\"76\" rx=\"57\" ry=\"41\" fill=\"#ffd0e5\"/><path d=\"M70 120Q41 119 49 138Q62 145 78 133M150 120Q179 119 171 138Q158 145 142 133\" fill=\"#ffd0e5\"/></g><g fill=\"#503047\"><circle cx=\"87\" cy=\"76\" r=\"6\"/><circle cx=\"133\" cy=\"76\" r=\"6\"/></g><g fill=\"white\"><circle cx=\"85\" cy=\"74\" r=\"2\"/><circle cx=\"131\" cy=\"74\" r=\"2\"/></g><g fill=\"#e67fa3\"><ellipse cx=\"72\" cy=\"91\" rx=\"9\" ry=\"5\"/><ellipse cx=\"148\" cy=\"91\" rx=\"9\" ry=\"5\"/></g><path d=\"M101 89Q110 106 119 89Z\" fill=\"#9e456f\" stroke=\"#824564\" stroke-width=\"2\"/><g stroke=\"#77c9dc\" stroke-width=\"2\" fill=\"#d9faff\" fill-opacity=\".7\"><circle cx=\"105\" cy=\"16\" r=\"10\"/><circle cx=\"131\" cy=\"8\" r=\"5\"/><circle cx=\"23\" cy=\"123\" r=\"8\"/><circle cx=\"191\" cy=\"52\" r=\"7\"/></g><path d=\"M110 141C86 127 103 119 110 129C117 119 134 127 110 141\" fill=\"#ed73ab\"/></svg>";
 if(id==="marina")return "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 220 166\" role=\"img\" aria-label=\"Marina, pink axolotl with bow and golden crown\"><g stroke=\"#824564\" stroke-width=\"3\" stroke-linejoin=\"round\"><path d=\"M143 119Q190 110 202 76Q218 130 149 145Z\" fill=\"#fa76a2\"/><ellipse cx=\"110\" cy=\"119\" rx=\"44\" ry=\"34\" fill=\"#ffa9c3\"/><ellipse cx=\"110\" cy=\"131\" rx=\"23\" ry=\"17\" fill=\"#fff0f5\"/><g fill=\"#fa76a2\"><path d=\"M62 67Q25 18 41 16Q60 17 78 57L63 75Q18 62 14 83Q30 105 67 92Z\"/><path d=\"M158 67Q195 18 179 16Q160 17 142 57L157 75Q202 62 206 83Q190 105 153 92Z\"/></g><ellipse cx=\"110\" cy=\"76\" rx=\"57\" ry=\"41\" fill=\"#ffa9c3\"/><path d=\"M70 120Q41 119 49 138Q62 145 78 133M150 120Q179 119 171 138Q158 145 142 133\" fill=\"#ffa9c3\"/></g><g fill=\"#503047\"><circle cx=\"87\" cy=\"76\" r=\"6\"/><circle cx=\"133\" cy=\"76\" r=\"6\"/></g><g fill=\"white\"><circle cx=\"85\" cy=\"74\" r=\"2\"/><circle cx=\"131\" cy=\"74\" r=\"2\"/></g><g fill=\"#e67fa3\"><ellipse cx=\"72\" cy=\"91\" rx=\"9\" ry=\"5\"/><ellipse cx=\"148\" cy=\"91\" rx=\"9\" ry=\"5\"/></g><path d=\"M103 90q7 9 14 0\" fill=\"none\" stroke=\"#824564\" stroke-width=\"3\" stroke-linecap=\"round\"/><g stroke=\"#a77731\" stroke-width=\"2\"><path d=\"M87 39L82 17L99 26L110 10L121 26L138 17L133 39Z\" fill=\"#f6d77d\"/><circle cx=\"110\" cy=\"29\" r=\"4\" fill=\"#ef79a4\"/></g><g stroke=\"#a64272\" stroke-width=\"2\" fill=\"#e95394\"><path d=\"M110 123Q80 102 87 132Q94 144 110 128Q126 144 133 132Q140 102 110 123Z\"/><circle cx=\"110\" cy=\"126\" r=\"6\" fill=\"#ffd98b\"/></g><g fill=\"#f9df92\"><path d=\"M31 111l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z\"/><path d=\"M184 24l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z\"/></g></svg>";
 const secret=homeReefPortrait(id);if(secret)return secret;
 const f=reef.find(x=>x[0]===id);
 if(!f)return "";
 const [,name,body,gill,decor]=f;
 if(id==="shelly")return '<svg viewBox="0 0 220 166" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Shelly, peach axolotl with a coral shell-shaped backpack"><g stroke="#784b59" stroke-width="3" stroke-linejoin="round"><path d="M145 117q53 1 55-47 18 61-52 78" fill="#efaa82"/><ellipse cx="116" cy="116" rx="50" ry="34" fill="#f4b77f"/><path d="M145 90q40-23 55 18l-18 27-32-4z" fill="#d86e79"/><path d="M156 101l23 29m-12-36 19 29m-5-26 10 19" stroke="#ffc2ae" fill="none"/><g fill="#d86e79"><path d="M65 65Q25 35 38 18Q62 26 76 55L65 78Q13 52 15 82Q38 105 70 90Z"/><path d="M151 65Q190 35 177 18Q153 26 140 55L151 78Q203 52 201 82Q178 105 146 90Z"/></g><ellipse cx="108" cy="79" rx="57" ry="43" fill="#f4b77f"/><path d="M81 118q-34 10-23 24 18 4 30-10M139 118q30 5 29 18-16 8-32-6" fill="#f4b77f"/></g><g fill="#5b3c4a"><circle cx="84" cy="76" r="7"/><circle cx="132" cy="76" r="7"/></g><g fill="#fff"><circle cx="82" cy="73" r="2.4"/><circle cx="130" cy="73" r="2.4"/></g><path d="M99 91q9 11 18 0" fill="none" stroke="#784b59" stroke-width="3"/><g fill="#e88a83"><ellipse cx="70" cy="91" rx="9" ry="5"/><ellipse cx="146" cy="91" rx="9" ry="5"/></g><g transform="translate(110 126)"><rect x="-23" y="-12" width="46" height="28" rx="4" fill="#f2e2bd" stroke="#a37869" stroke-width="2"/><circle cy="2" r="9" fill="#b1d8e4" stroke="#8f79af" stroke-width="2"/><circle cy="2" r="3" fill="#f8f5df"/></g></svg>';
 if(id==="tide"){
  const serial=++tidePortraitSerial,bodyId="ptg-tide-body-"+serial,gillId="ptg-tide-gills-"+serial;
  return `<svg viewBox="0 0 220 166" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Tide, rainbow axolotl with multicolored gills, a sailor hat and a starfish badge"><defs><linearGradient id="${bodyId}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#ff817f"/><stop offset="20%" stop-color="#ffd487"/><stop offset="40%" stop-color="#fff18a"/><stop offset="60%" stop-color="#85dfb2"/><stop offset="80%" stop-color="#80c4ff"/><stop offset="100%" stop-color="#c798ff"/></linearGradient><linearGradient id="${gillId}" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#ff6b9d"/><stop offset="28%" stop-color="#ffca69"/><stop offset="50%" stop-color="#f9f287"/><stop offset="70%" stop-color="#69dcca"/><stop offset="100%" stop-color="#a98afa"/></linearGradient></defs><g stroke="#294b64" stroke-width="3" stroke-linejoin="round"><path d="M144 120Q190 111 202 63Q220 118 182 143L142 144Z" fill="url(#${gillId})"/><ellipse cx="109" cy="117" rx="45" ry="34" fill="url(#${bodyId})"/><ellipse cx="109" cy="128" rx="25" ry="19" fill="#fff4c9"/><g fill="url(#${gillId})"><path d="M61 72Q19 34 36 18Q60 17 78 60L62 86Q9 65 17 94Q40 109 72 96Z"/><path d="M158 72Q200 34 183 18Q159 17 141 60L157 86Q210 65 202 94Q179 109 147 96Z"/></g><ellipse cx="110" cy="78" rx="57" ry="42" fill="url(#${bodyId})"/><path d="M73 118q-30 4-24 20 16 7 29-7M147 118q30 4 24 20-16 7-29-7" fill="url(#${bodyId})"/></g><g fill="#122e46"><circle cx="86" cy="77" r="7"/><circle cx="134" cy="77" r="7"/></g><g fill="#fff"><circle cx="84" cy="74" r="2.5"/><circle cx="132" cy="74" r="2.5"/></g><path d="M102 92q8 9 16 0" fill="none" stroke="#153b55" stroke-width="3"/><path d="M53 49Q110 4 167 49L154 59Q110 29 66 59Z" fill="#e6f4f1" stroke="#294b64" stroke-width="3"/><path d="m110 37 5 12 13 1-10 8 3 13-11-7-11 7 3-13-10-8 13-1Z" fill="#f6d47b" stroke="#a98550" stroke-width="2"/><path d="M107 114l12 5-1 12q-4 7-11 10-8-3-12-10l-1-12z" fill="#a5dce3" stroke="#294b64" stroke-width="2"/><path d="m101 127 4 4 8-9" fill="none" stroke="#286c82" stroke-width="3"/></svg>`;
 }
 if(id==="nori")return '<svg viewBox="0 0 220 166" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Nori, a sleepy indigo axolotl with amber gills and a glowing lantern"><g stroke="#292747" stroke-width="3" stroke-linejoin="round"><path d="M138 119Q204 127 202 73Q220 112 194 142Q171 160 138 141Z" fill="#8981ce"/><ellipse cx="114" cy="120" rx="48" ry="34" fill="#6860a7"/><ellipse cx="115" cy="129" rx="26" ry="20" fill="#aaa5e3"/><path d="M77 125q-23 0-29 15q10 11 29-2M143 126q23-4 29 9q-6 13-29 4" fill="#6860a7"/><g fill="#ffd28b"><path d="M63 67Q28 39 40 17Q59 27 76 58L67 79Q19 76 17 55Q32 45 63 67Z"/><path d="M154 67Q187 39 177 17Q157 27 143 58L152 79Q200 76 203 55Q188 45 154 67Z"/><path d="M65 82Q24 87 28 108Q50 117 74 92M153 82Q195 87 191 108Q169 117 145 92"/></g><rect x="59" y="42" width="102" height="69" rx="35" fill="#6860a7"/></g><g fill="#fff2b9"><circle cx="83" cy="56" r="3"/><circle cx="92" cy="51" r="2"/><circle cx="135" cy="57" r="3"/></g><g stroke="#27233c" stroke-width="3.5" fill="none" stroke-linecap="round"><path d="M77 80q8 7 16 0M127 80q8 7 16 0M103 91q7 6 14 0"/></g><g fill="#ce8db6" opacity=".8"><ellipse cx="73" cy="91" rx="9" ry="5"/><ellipse cx="147" cy="91" rx="9" ry="5"/></g><path d="M91 112Q110 128 132 112" stroke="#f2bb65" stroke-width="3" fill="none"/><g transform="translate(110 132)" stroke="#67472e" stroke-width="2"><rect x="-10" y="-12" width="20" height="23" rx="5" fill="#fff1a7"/><path d="M-12-12h24l-4-5H-8zM-11 11h22" fill="#e6a74e"/></g><circle cx="110" cy="133" r="20" fill="#ffdb70" opacity=".17"/></svg>';
 const accessory={orange:'<g stroke-width="2"><circle cx="110" cy="29" r="20" fill="#f9a142" stroke="#c56d30"/><ellipse cx="102" cy="22" rx="6" ry="9" fill="#ffd794" stroke="none"/><path d="M110 9Q111 1 121 -2" fill="none" stroke="#80542e"/><path d="M112 9Q126 -4 138 6Q129 18 112 9" fill="#77a950" stroke="#497641"/></g>',pear:'<g stroke-linejoin="round"><path d="M110 10Q105 2 113 -3" stroke="#845b3b" stroke-width="3" fill="none"/><path d="M111 8Q120 -2 134 3Q130 15 111 8Z" fill="#75aa57" stroke="#487740" stroke-width="2"/><path d="M110 10C97 10 100 23 91 31C78 47 98 53 110 51C123 53 139 44 129 31C120 23 123 10 110 10Z" fill="#c7df83" stroke="#83a747" stroke-width="2"/><ellipse cx="101" cy="31" rx="5" ry="10" fill="#f5f5c3" opacity=".75"/></g>',peach:'<g stroke-linejoin="round"><path d="M110 13Q106 6 113 1" stroke="#84563a" stroke-width="3" fill="none"/><path d="M111 13Q119 1 133 7Q129 17 111 13Z" fill="#78b96d" stroke="#477d46" stroke-width="2"/><path d="M110 15C94 4 83 20 90 33Q97 44 110 47Q127 42 132 30C139 16 123 5 110 15Z" fill="#ffb77d" stroke="#ce7a60" stroke-width="2"/><path d="M110 17Q103 28 110 40" fill="none" stroke="#df8a75" stroke-width="2"/><ellipse cx="99" cy="23" rx="5" ry="7" fill="#ffe5bd" opacity=".8"/></g>',cherries:'<g stroke="#487644" stroke-width="2.5"><path d="M94 25Q108 18 110 6Q113 20 126 26" fill="none"/><path d="M110 12Q124 1 134 10Q120 19 110 12" fill="#7abb63"/></g><g fill="#c93955" stroke="#8c2846" stroke-width="2"><circle cx="94" cy="30" r="10"/><circle cx="126" cy="31" r="10"/></g><g fill="#ffbecb"><circle cx="91" cy="27" r="3"/><circle cx="123" cy="28" r="3"/></g>',bow:'<path d="M95 31l-25-15v25zm0 0 25-15v25z" fill="#b56ed7"/>',star:'<path d="m110 15 5 12 14 1-11 9 4 13-12-7-12 7 4-13-11-9 14-1z" fill="#ffdf70"/>',leaf:'<path d="M110 39Q81 9 130 9Q137 31 110 39" fill="#64bb6c"/>',crown:'<path d="m84 37-4-25 17 13 13-20 13 20 17-13-4 25z" fill="#ffd56f"/>',shell:'<path d="M89 39Q78 10 110 10Q142 10 131 39Z" fill="#ead7ff"/>',heart:'<path d="M110 40Q83 20 100 15Q110 12 110 22Q110 12 120 15Q137 20 110 40" fill="#efc358"/>',scarf:'<path d="M72 105q38 22 76 0l-6 15-10 18-12-18q-23 8-48-5z" fill="#f0a66b"/>'}[decor]||"";
 return '<svg viewBox="0 0 220 166" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+name+'"><g stroke="#40536a" stroke-width="3" stroke-linejoin="round"><path d="M140 118Q194 106 203 144Q176 145 151 138Z" fill="'+gill+'"/><ellipse cx="110" cy="119" rx="45" ry="34" fill="'+body+'"/><ellipse cx="110" cy="130" rx="24" ry="18" fill="#fff" opacity=".45"/><g fill="'+gill+'"><path d="M62 65Q25 18 41 16Q60 17 78 57L63 75Q18 62 14 83Q30 105 67 92Z"/><path d="M158 65Q195 18 179 16Q160 17 142 57L157 75Q202 62 206 83Q190 105 153 92Z"/></g><ellipse cx="110" cy="76" rx="57" ry="41" fill="'+body+'"/><path d="M69 122q-26 3-20 17q12 8 27-5M151 122q26 3 20 17q-12 8-27-5" fill="'+body+'"/></g><g fill="#283447"><circle cx="87" cy="77" r="5"/><circle cx="133" cy="77" r="5"/></g><path d="M103 90q7 8 14 0" stroke="#704e70" fill="none" stroke-width="3" stroke-linecap="round"/><g fill="#e480a0" opacity=".6"><ellipse cx="72" cy="90" rx="9" ry="5"/><ellipse cx="148" cy="90" rx="9" ry="5"/></g>'+accessory+'</svg>';
}
export async function showGuestReef(){
 await auth.authStateReady();
 if(auth.currentUser)return false;
 installStyles();
 discoverAxolotl("nori");
 let modal=document.getElementById("reef-guest-dialog");
 if(!modal){
  modal=document.createElement("dialog");modal.id="reef-guest-dialog";modal.setAttribute("aria-labelledby","reef-guest-title");
  modal.innerHTML='<div class="reef-guest-art">'+portrait("nori")+'</div><p class="reef-guest-name">Nori · Reef gatekeeper</p><h2 id="reef-guest-title">Sorry, these waters require users!</h2><p>Why not log in or register here? I found a little spot in your future collection, too.</p><div class="reef-actions"><button type="button" data-reef-login>Log in</button><button type="button" data-reef-register>Register</button><button type="button" data-reef-close>Maybe later</button></div>';
  document.body.append(modal);
  modal.querySelector("[data-reef-close]").onclick=()=>modal.close();
  function open(mode){
   // Persist the encounter again at the actual sign-in handoff, not just when shown.
   writePending("nori");
   modal.close();
   const button=document.getElementById("auth-open");
   if(button&&!button.hidden){
    button.click();if(mode==="register")document.getElementById("auth-register-tab")?.click();
   }else{
    const url=new URL("../pages/profile.html",import.meta.url);url.searchParams.set("reefSignIn",mode);url.searchParams.set("reefEncounter","nori");url.hash="tab-collections";location.assign(url.href);
   }
  }
  modal.querySelector("[data-reef-login]").onclick=()=>open("login");
  modal.querySelector("[data-reef-register]").onclick=()=>open("register");
 }
 if(!modal.open)modal.showModal();
 return true;
}
export function mountReefCollection(){
 const grid=document.getElementById("reef-collection-grid");
 const status=document.getElementById("reef-collection-status");
 if(!grid||!status)return;
 installStyles();
 let stop=null,token=0,lastFound=new Set(),loadNotice="";
 const retry=document.createElement("button");retry.type="button";retry.textContent="Retry saving discoveries";retry.hidden=true;status.after(retry);
 retry.onclick=()=>void claimPendingAxolotls();
 function refreshStatus(){
  const uid=auth.currentUser?.uid;
  const pending=uid?pendingFor(uid).length:0;
  const error=uid?claimErrors.get(uid):"";
  status.textContent=(loadNotice||lastFound.size+" / "+reef.length+" axolotls discovered")+
   (pending?" · "+pending+" pending"+(error?" — "+error:"; saving…"):"");
  retry.hidden=!uid||!pending;
 }
 window.addEventListener("princesstg:reef-change",refreshStatus);
 function render(found,notice){
  lastFound=found;loadNotice=notice||"";refreshStatus();
  grid.replaceChildren();
  for(const [id,name] of reef){
   const card=document.createElement("article");card.className="reef-card";card.dataset.axolotlId=id;
   const art=document.createElement("div");art.className="reef-card-art";
   if(found.has(id))art.innerHTML=portrait(id);
   else{art.classList.add("reef-mystery");art.textContent="?";}
   const heading=document.createElement("h3");heading.textContent=found.has(id)?name:"???";
   const caption=document.createElement("p");caption.textContent=found.has(id)?"Discovered":"Not yet discovered";
   card.append(art,heading,caption);if(!found.has(id))attachReefClue(card,reefClue(id));grid.append(card);
  }
 }
 render(new Set(),"Loading your collection…");
 onAuthStateChanged(auth,user=>{
  const epoch=++token;stop?.();stop=null;
  render(new Set(),user?"Loading your collection…":"Sign in to view your collection.");
  if(!user)return;
  stop=onSnapshot(pathFor(user.uid),{includeMetadataChanges:true},snap=>{
   if(epoch!==token||!current(user.uid)||snap.metadata.hasPendingWrites||snap.metadata.fromCache)return;
   const found=new Set(snap.docs.map(s=>s.id).filter(id=>ids.has(id)));
   for(const id of found)confirmed.add(user.uid+":"+id);
   render(found);
  },e=>{if(epoch===token)render(new Set(),"Collection unavailable: "+publicError(e,"PTG-212"));});
 });
}
export async function deleteReefCollection(uid){
 if(!current(uid))throw Error("Account changed");
 const snap=await getDocsFromServer(pathFor(uid));
 if(!current(uid))throw Error("Account changed");
 if(!snap.empty){const batch=writeBatch(db);for(const item of snap.docs)batch.delete(item.ref);await batch.commit();}
 for(const id of ids){removePending(id,uid);confirmed.delete(uid+":"+id);}
}
