import {isLocalCommunity,localCommunityAPI,localCommunityAuth,onLocalCommunityAuth} from "./community-local-auth.mjs";
const auth=isLocalCommunity?localCommunityAuth:(await import("./firebase.js")).auth;
const onAuthStateChanged=isLocalCommunity?onLocalCommunityAuth:(await import("https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js")).onAuthStateChanged;
const $=id=>document.getElementById(id);
const endpoint=isLocalCommunity?localCommunityAPI+"/friends":"https://princesstg-friends-preview.transgirl1991.workers.dev/friends";
let user,code,busy=false;
function msg(s){$("status").textContent=s;}
async function call(expected,data){
 const token=await expected.getIdToken();
 if(expected!==user)throw Error("Account changed.");
 const r=await fetch(endpoint,{cache:"no-store",headers:{Authorization:"Bearer "+token,...(data?{"Content-Type":"application/json"}:{})},...(data?{method:"POST",body:JSON.stringify(data)}:{})});
 const body=await r.json();
 if(expected!==user)throw Error("Account changed.");
 if(!r.ok)throw Error(body.error||"Friends preview unavailable.");
 return body;
}
const labels={accept:"Accept",decline:"Decline",cancel:"Cancel",remove:"Remove"};
async function render(expected){
 const data=await call(expected);if(expected!==user)return;
 code=data.profile?.code||"";$("label").value=data.profile?.label||"";
 $("your-code").textContent=code||"Discovery is off.";
 $("copy").hidden=$("disable").hidden=!code;
 for(const id of ["incoming","outgoing","accepted"])$(id).replaceChildren();
 for(const item of data.connections){
  const bucket=item.status==="accepted"?"accepted":item.outgoing?"outgoing":"incoming";
  const li=document.createElement("li");li.textContent=item.label;
  for(const action of bucket==="accepted"?["remove"]:bucket==="outgoing"?["cancel"]:["accept","decline"]){
   const b=document.createElement("button");b.textContent=labels[action];b.addEventListener("click",()=>change({action,id:item.id}));li.append(b);
  }
  $(bucket).append(li);
 }
 for(const id of ["incoming","outgoing","accepted"])if(!$(id).children.length){const li=document.createElement("li");li.textContent="None yet.";$(id).append(li);}
 $("friends").hidden=false;
}
async function change(data){
 if(!user||busy)return;const expected=user;
 busy=true;try{await call(expected,data);await render(expected);if(expected===user)msg("Updated.");}catch(e){if(expected===user)msg(e.message);}finally{busy=false;}
}
onAuthStateChanged(auth,expected=>{
 user=expected;code="";$("friends").hidden=true;
 for(const id of ["incoming","outgoing","accepted","your-code"])$(id).replaceChildren();
 $("label").value=$("code").value="";
 if(!expected){msg("Sign in from My Profile, then come back to Friends.");return;}
 render(expected).then(()=>{if(expected===user)msg("Friends preview ready.");}).catch(e=>{if(expected===user)msg(e.message==="Failed to fetch"?"The Friends preview server is not deployed or reachable.":e.message);});
});
$("enable").onsubmit=e=>{e.preventDefault();change({action:"enable",label:$("label").value});};
$("add").onsubmit=e=>{e.preventDefault();change({action:"request",code:$("code").value});};
$("disable").onclick=()=>change({action:"disable"});
$("copy").onclick=async()=>{try{if(code)await navigator.clipboard.writeText(code);msg("Friend code copied.");}catch{msg("Select and copy your friend code above.");}};
