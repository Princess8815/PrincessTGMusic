import {auth,usingLocalFirebaseEmulators} from "./firebase.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
const panel=document.getElementById("profile-panel-discord"),tab=document.getElementById("profile-tab-discord"),status=document.getElementById("discord-link-status"),actions=document.getElementById("discord-link-actions");
const endpoint="https://princesstg-cd-store-live.transgirl1991.workers.dev/discord/account-link";
let active=null,busy=false,revision=0;
const text=t=>{const p=document.createElement("p");p.textContent=t;return p;};
function button(name,callback){const b=document.createElement("button");b.type="button";b.textContent=name;b.addEventListener("click",callback);return b;}
const visible=()=>!panel.hidden&&!document.getElementById("profile-app")?.hidden;
async function post(user,action,extra){
 const idToken=await user.getIdToken(true);if(auth.currentUser?.uid!==user.uid)throw Error("Your signed-in account changed.");
 const response=await fetch(endpoint,{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify({idToken,action,...extra})});
 const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.error||"Discord linking is temporarily unavailable.");return data;
}
function render(data){
 actions.replaceChildren();
 if(data.link)actions.append(text("Linked to "+data.link.name+"."),button("Unlink Discord",()=>{if(confirm("Unlink this Discord account?"))void operate("unlink",{discordId:data.link.id});}));
 else if(data.pending)actions.append(text("Discord verified "+data.pending.name+". Confirm only your own Discord account."),button("Confirm Discord link",()=>void operate("confirm",{discordId:data.pending.id})),button("Cancel",()=>void operate("cancel")));
 else if(data.available)actions.append(button("Connect Discord account",()=>void operate("start")));
 else actions.append(text("Coming Soon · Discord identity verification is not yet open."));
}
async function operate(action="status",extra={}){
 const user=active;if(!user||!user.emailVerified||busy||!visible()||usingLocalFirebaseEmulators)return;
 busy=true;const request=++revision;actions.replaceChildren();status.textContent="Checking Discord account…";
 const current=()=>request===revision&&auth.currentUser?.uid===user.uid;
 try{const data=await post(user,action,extra);if(!current())return;
 if(action==="start"){const url=new URL(data.url);if(url.origin!=="https://discord.com"||url.pathname!=="/oauth2/authorize"||url.searchParams.get("scope")!=="identify"||!(/^[a-f0-9]{64}$/.test(data.state))||url.searchParams.get("state")!==data.state)throw Error("Authorization response unavailable.");
 sessionStorage.setItem("ptg-discord-oauth-state",data.state);sessionStorage.setItem("ptg-discord-oauth-uid",user.uid);location.assign(url.href);return;}
 status.textContent=action==="confirm"?"Your Discord account has been linked.":action==="unlink"?"Your Discord account has been unlinked.":"Only identity is requested. Your Discord password is never needed here.";render(data);
 }catch(e){if(current()){status.textContent=e.message;actions.replaceChildren(button("Refresh link status",()=>void operate()));}}finally{if(current())busy=false;}
}
function load(){
 if(!visible()||!active||busy)return;
 if(!active.emailVerified){status.textContent="Verify your website email before linking Discord.";return;}
 if(usingLocalFirebaseEmulators){status.textContent="Discord linking is disabled in local preview.";return;}
 const result=sessionStorage.getItem("ptg-discord-oauth-result"),expectedUid=sessionStorage.getItem("ptg-discord-oauth-uid"),notice=sessionStorage.getItem("ptg-discord-oauth-notice");
 sessionStorage.removeItem("ptg-discord-oauth-result");sessionStorage.removeItem("ptg-discord-oauth-uid");sessionStorage.removeItem("ptg-discord-oauth-notice");
 if(result&&expectedUid===active.uid){try{const data=JSON.parse(result);void operate("finish",{code:data.code,state:data.state});return;}catch{}}
 if(notice)status.textContent=notice;void operate();
}
onAuthStateChanged(auth,user=>{active=user;revision++;busy=false;actions.replaceChildren();queueMicrotask(load);});
tab.addEventListener("click",()=>queueMicrotask(load));
const observer=new MutationObserver(load);observer.observe(panel,{attributes:true,attributeFilter:["hidden"]});observer.observe(document.getElementById("profile-app"),{attributes:true,attributeFilter:["hidden"]});

