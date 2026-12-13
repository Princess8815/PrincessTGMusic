import {auth} from "./firebase.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";

const endpoint="https://princesstg-ai.transgirl1991.workers.dev/creative/";
const panel=document.getElementById("profile-creative-credits");
const balance=document.getElementById("profile-creative-balance");
const status=document.getElementById("profile-creative-status");
const entries=document.getElementById("profile-creative-history");
const older=document.getElementById("profile-creative-older");
const refresh=document.getElementById("profile-creative-refresh");
const credits=new Intl.NumberFormat();
const labels={settled:"Used",reserved:"Pending",released:"Released",needs_review:"In review"};
let active=null,revision=0,next=null,busy=false;
const format=n=>credits.format(n);

async function read(user,path){
 const token=await user.getIdToken();
 if(auth.currentUser?.uid!==user.uid)throw Error("Account changed");
 const r=await fetch(endpoint+path,{headers:{Authorization:"Bearer "+token},cache:"no-store",signal:AbortSignal.timeout(15000)});
 if(r.status===503)throw Error("Creative Credits are not available yet.");
 if(!r.ok)throw Error("Creative Credits could not be loaded. Try again.");
 return r.json();
}
function reset(){
 revision++;next=null;busy=false;balance.textContent="";status.textContent="";entries.replaceChildren();older.hidden=true;refresh.disabled=false;
}
async function update(append=false){
 const user=active;
 if(busy||!user||!panel.open||append&&!next)return;
 const current=++revision,stillCurrent=()=>current===revision&&auth.currentUser?.uid===user.uid;
 busy=true;refresh.disabled=older.disabled=true;status.textContent="Loading Creative Credits…";
 const query=append?"?before="+encodeURIComponent(next.before)+"&beforeId="+encodeURIComponent(next.id):"";
 try{
  const [wallet,history]=await Promise.all([read(user,"balance"),read(user,"history"+query)]);
  if(!stillCurrent())return;
  const allowance=wallet.allowanceRemaining??wallet.remaining,purchased=wallet.purchasedRemaining??0;
  balance.textContent=format(allowance)+" of "+format(wallet.budget)+" included credits · "+format(purchased)+" purchased credits"
   +(wallet.refreshAt?" · Next period "+new Date(wallet.refreshAt).toLocaleDateString():"");
  if(!append)entries.replaceChildren();
  for(const row of history.transactions??[]){
   if(!Object.hasOwn(labels,row.state)||!Number.isFinite(row.created)||!Number.isSafeInteger(row.units))continue;
   const li=document.createElement("li");
   li.textContent=new Date(row.created).toLocaleString()+" · "+(row.kind==="image"?"Image":"Text")+" · "+labels[row.state]+" · "+format(row.units)+" credits";
   entries.append(li);
  }
  next=history.next??null;older.hidden=!next;
  status.textContent=entries.childElementCount?"":"No Creative Credit transactions yet.";
 }catch(e){if(stillCurrent())status.textContent=e.message;}
 finally{if(stillCurrent()){busy=false;refresh.disabled=older.disabled=false;}}
}
onAuthStateChanged(auth,user=>{
 reset();active=user?.emailVerified?user:null;panel.hidden=!active;
 if(active&&panel.open)void update();
});
panel.addEventListener("toggle",()=>{if(panel.open)void update();});
refresh.addEventListener("click",()=>void update());
older.addEventListener("click",()=>void update(true));
