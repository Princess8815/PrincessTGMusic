import {auth,usingLocalFirebaseEmulators} from "./firebase.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";

const panel=document.getElementById("profile-panel-minecraft");
const tab=document.getElementById("profile-tab-minecraft");
const cards=document.getElementById("minecraft-link-accounts");
const status=document.getElementById("minecraft-link-status");
const refresh=document.getElementById("minecraft-link-refresh");
const endpoint="https://princesstg-cd-store-live.transgirl1991.workers.dev/minecraft/account-link";
const labels={java:"Java Edition",bedrock:"Bedrock Edition"};
let active=null,revision=0,busy=false,state=null,issued={};
const el=(name,text)=>{const node=document.createElement(name);if(text!==undefined)node.textContent=text;return node;};
const visible=()=>!panel.hidden&&!document.getElementById("profile-app")?.hidden;
const current=(user,request)=>request===revision&&auth.currentUser?.uid===user?.uid;
const post=async (user,action,extra={})=>{
 const idToken=await user.getIdToken(true);
 if(auth.currentUser?.uid!==user.uid)throw Error("Your signed-in account changed.");
 const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",body:JSON.stringify({idToken,action,...extra})});
 const value=await response.json().catch(()=>({}));
 if(!response.ok)throw Object.assign(Error(value.error||"Minecraft linking is temporarily unavailable."),{status:response.status});
 return value;
};
const empty=()=>({available:{java:false,bedrock:false},links:[],pending:[]});
function reset(user){
 revision++;busy=false;active=user;issued={};state=null;cards.replaceChildren();refresh.hidden=true;
 status.textContent=user?"Minecraft linking is coming soon.":"Sign in to manage Minecraft accounts.";
}
function actionButton(text,fn){
 const button=el("button",text);button.type="button";button.disabled=busy;
 button.addEventListener("click",fn);return button;
}
function render(value){
 state=value;
 const available=value.available||{},links=value.links||[],pending=value.pending||[];
 cards.replaceChildren();
 for(const [edition,label] of Object.entries(labels)){
  const card=el("div");card.className="minecraft-link-card";card.append(el("h3",label));
  const link=links.find(row=>row.edition===edition),proof=pending.find(row=>row.edition===edition);
  const actions=el("div");actions.className="minecraft-link-actions";
  if(link){
   card.append(el("p","Linked to "+link.name+"."));
   card.append(el("p","Verified game account · "+new Date(link.linkedAt).toLocaleDateString()));
   actions.append(actionButton("Unlink "+label,()=>{if(window.confirm("Unlink "+link.name+" from your PrincessTG account?"))void operate("unlink",{edition,minecraftId:link.minecraftId});}));
  }else if(proof?.verified&&available[edition]){
   delete issued[edition];
   card.append(el("p","The server verified "+proof.name+". Confirm this is your Minecraft account."));
   actions.append(actionButton("Confirm link",()=>void operate("confirm",{edition,minecraftId:proof.minecraftId})),actionButton("Cancel",()=>void operate("cancel",{edition})));
  }else if(available[edition]){
   const code=issued[edition];
   if(code&&Date.now()<code.expiresAt){
    card.append(el("p","In Minecraft, enter this private command on our server. Never share this code or use one sent by somebody else."));
    const command=el("code","/ptglink "+code.code);command.className="minecraft-link-command";card.append(command);
    card.append(el("p","Expires "+new Date(code.expiresAt).toLocaleTimeString()+". After running it, refresh here and confirm your own game account."));
    if(navigator.clipboard?.writeText)actions.append(actionButton("Copy command",()=>navigator.clipboard.writeText(command.textContent).catch(()=>{status.textContent="Copy the command manually.";})));
   }else{
    delete issued[edition];
    card.append(el("p",proof?"A linking code is pending. Generate a new code if you no longer have it.":"Not linked."));
    actions.append(actionButton(proof?"Generate new code":"Generate linking code",()=>void operate("issue",{edition})));
   }
   if(proof||issued[edition])actions.append(actionButton("Cancel code",()=>void operate("cancel",{edition})));
  }else{
   delete issued[edition];card.append(el("p","Coming Soon · Verification is not open for this edition yet."));
   if(proof)actions.append(actionButton("Cancel pending code",()=>void operate("cancel",{edition})));
  }
  card.append(actions);cards.append(card);
 }
 refresh.hidden=!active||!active.emailVerified||usingLocalFirebaseEmulators;
 refresh.disabled=busy;
}
async function operate(action="status",extra={}){
 const user=active;if(!user||busy||!visible()||!user.emailVerified||usingLocalFirebaseEmulators)return;
 busy=true;refresh.disabled=true;const request=++revision;
 for(const button of cards.querySelectorAll("button"))button.disabled=true;
 status.textContent="Checking Minecraft account…";
 try{
  const value=await post(user,action,extra);
  if(!current(user,request))return;
  if(action==="issue"){
   if(typeof value.code!=="string"||!/^[0-9a-f]{32}$/.test(value.code)||value.edition!==extra.edition)throw Error("Linking code response unavailable.");
   issued[extra.edition]={code:value.code,expiresAt:value.expiresAt};
   const latest=await post(user,"status");if(!current(user,request))return;state=latest;
  }else{
   if(action==="cancel"||action==="unlink"||action==="confirm")delete issued[extra.edition];
   state=value;
  }
  const open=Object.values(state.available||{}).some(Boolean);
  status.textContent=action==="confirm"?"Your Minecraft account has been linked.":action==="unlink"?"Your Minecraft account is unlinked.":open?"Only link an account you own. Your Minecraft password is never needed.":"Minecraft account linking is Coming Soon.";
 }catch(error){
  if(!current(user,request))return;
  if(action==="status"){state=empty();issued={};}
  status.textContent=error.status===404?"Minecraft account linking is Coming Soon.":error.message||"Minecraft linking unavailable; please try later.";
 }finally{
  if(current(user,request)){busy=false;render(state||empty());}
 }
}
function maybeLoad(){
 if(!visible()||!active)return;
 if(!active.emailVerified){status.textContent="Verify your website email address before linking Minecraft.";render(empty());return;}
 if(usingLocalFirebaseEmulators){status.textContent="Minecraft linking is disabled in local preview.";render(empty());return;}
 void operate();
}
onAuthStateChanged(auth,user=>{reset(user);queueMicrotask(maybeLoad);});
tab.addEventListener("click",()=>queueMicrotask(maybeLoad));
const watcher=new MutationObserver(()=>maybeLoad());watcher.observe(panel,{attributes:true,attributeFilter:["hidden"]});watcher.observe(document.getElementById("profile-app"),{attributes:true,attributeFilter:["hidden"]});
refresh.addEventListener("click",()=>void operate());
window.addEventListener("princesstg:email-verified",()=>{active=auth.currentUser;maybeLoad();});
window.addEventListener("pagehide",()=>{issued={};cards.replaceChildren();});
