import {auth,usingLocalFirebaseEmulators} from "./firebase.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";

const panel=document.getElementById("profile-panel-minecraft");
const tab=document.getElementById("profile-tab-minecraft");
const cards=document.getElementById("minecraft-link-accounts");
const status=document.getElementById("minecraft-link-status");
const refresh=document.getElementById("minecraft-link-refresh");
const endpoint="https://princesstg-cd-store-live.transgirl1991.workers.dev/minecraft/account-link";
const bankEndpoint="https://princesstg-cd-store-live.transgirl1991.workers.dev/minecraft/bank-slots";
const labels={java:"Java Edition",bedrock:"Bedrock Edition"};
let active=null,revision=0,busy=false,state=null,issued={},bankRevision=0,bankBusy=false;
const el=(name,text)=>{const node=document.createElement(name);if(text!==undefined)node.textContent=text;return node;};
const bankCard=el("section");bankCard.className="minecraft-link-card";bankCard.setAttribute("aria-labelledby","minecraft-bank-heading");
cards.insertAdjacentElement("afterend",bankCard);
const bankHeading=el("h3","Minecraft bank upgrades");bankHeading.id="minecraft-bank-heading";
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
 bankRevision++;bankBusy=false;bankCard.replaceChildren(bankHeading,el("p","50 permanent extra slots • $5 + applicable tax per pack. Coming Soon."));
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
 void loadBank();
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


async function bankPost(user,action,extra={}){
 const idToken=await user.getIdToken(true);
 if(auth.currentUser?.uid!==user.uid)throw Error("Account changed.");
 const response=await fetch(bankEndpoint,{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify({idToken,action,...extra})});
 const result=await response.json().catch(()=>({}));
 if(!response.ok)throw Error(response.status===404?"Bank slot purchases are Coming Soon.":result.error||"Bank purchases temporarily unavailable.");
 return result;
}
async function loadBank(){
 const user=active;if(!user||!visible()||!user.emailVerified||usingLocalFirebaseEmulators||bankBusy)return;
 const req=++bankRevision;
 const currentBank=()=>bankRevision===req&&auth.currentUser?.uid===user.uid;
 bankCard.replaceChildren(bankHeading,el("p","50 permanent extra slots • $5 + applicable tax per pack."),el("p","Checking your bank allowance…"));
 try{
  const value=await bankPost(user,"status");if(!currentBank())return;
  const detail=el("p",Number.isSafeInteger(value.extraSlots)?"Purchased extra slots: "+value.extraSlots.toLocaleString():"Purchased extra slots unavailable.");
  const linked=value.linked||!!state?.links?.length;
  const link=el("p",linked?"Verified Minecraft account is linked.":"Link and verify your Minecraft account before buying slots.");
  bankCard.replaceChildren(bankHeading,el("p","50 permanent extra slots • $5 + applicable tax per pack. Added to your membership allowance."),detail,link);
  bankCard.append(el("p","Refunded or disputed purchases may reduce capacity. Existing stored items are never deleted."));
  if(new URLSearchParams(location.search).has("minecraftBank"))bankCard.append(el("p","Payment status updates after Stripe verification; refresh link status after payment."));
  if(!value.ready){bankCard.append(el("p","Coming Soon · Checkout is not available yet."));return;}
  if(!linked)return;
  const label=el("label","Number of 50-slot packs: ");const quantity=el("input");quantity.type="number";quantity.min="1";quantity.max=String(Math.min(20,value.maxUnits||20));quantity.step="1";quantity.value="1";label.append(quantity);
  const total=el("p","50 slots • $5.00 plus applicable tax");const note=el("p");note.setAttribute("role","status");
  const button=el("button","Continue to secure Stripe checkout");button.type="button";
  function valid(){const n=Number(quantity.value);return Number.isInteger(n)&&n>=1&&n<=Number(quantity.max);}
  quantity.addEventListener("input",()=>{const n=Number(quantity.value);button.disabled=!valid()||bankBusy;total.textContent=valid()?(n*50).toLocaleString()+" slots • $"+(n*5).toFixed(2)+" plus applicable tax":"Choose a valid number of packs.";});
  button.addEventListener("click",async()=>{
   if(bankBusy||!valid()||!currentBank())return;
   const units=Number(quantity.value),storageKey="ptg-bank-checkout:"+user.uid+":"+units;
   let orderId;try{orderId=sessionStorage.getItem(storageKey);}catch{}
   if(!orderId||!/^[0-9a-f-]{36}$/i.test(orderId)){orderId=crypto.randomUUID();try{sessionStorage.setItem(storageKey,orderId);}catch{}}
   bankBusy=true;button.disabled=true;quantity.disabled=true;note.textContent="Opening checkout…";
   try{
    const result=await bankPost(user,"start",{id:orderId,units});
    if(!currentBank())return;
    if(result.checkoutUrl){
     const destination=new URL(result.checkoutUrl);
     if(destination.origin!=="https://checkout.stripe.com")throw Error("Checkout link could not be verified.");
     window.location.assign(destination.href);return;
    }
    if(["paid","failed","revoked"].includes(result.orderStatus)){try{sessionStorage.removeItem(storageKey);}catch{}}
    note.textContent=result.orderStatus==="paid"?"Payment verified. Refresh to view the new allowance.":result.orderStatus==="processing"?"Payment is processing. Refresh later.":"Previous checkout is closed; try again.";
   }catch(e){if(currentBank())note.textContent=e.message||"Checkout unavailable.";}
   finally{if(currentBank()){bankBusy=false;quantity.disabled=false;button.disabled=!valid();}}
  });
  bankCard.append(label,total,button,note);
 }catch(e){if(currentBank())bankCard.replaceChildren(bankHeading,el("p","50 permanent extra slots • $5 + applicable tax per pack."),el("p",e.message||"Bank slot purchases are Coming Soon."));}
}
