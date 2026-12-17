const loc=globalThis.location;
export const isLocalCommunity=loc?.protocol==="http:"&&["localhost","127.0.0.1","[::1]"].includes(loc.hostname);
export const localCommunityAPI="http://127.0.0.1:8787";
const roles=["aqualily","flowey","marina","bubbles","moderator"];
const key="ptg-local-community-role";
let role="aqualily";
if(isLocalCommunity)try{
 const params=new URLSearchParams(loc.search);
 const next=params.get("tester");
 if(roles.includes(next))sessionStorage.setItem(key,next);
 const chosen=sessionStorage.getItem(key);
 if(roles.includes(chosen))role=chosen;
}catch{}
export const localCommunityRole=role;
export const localCommunityUser=isLocalCommunity?Object.freeze({
 uid:"ptg-local-"+role,tier:role==="moderator"?"marina":role,
 async getIdToken(){
  let r;
  try{r=await fetch(localCommunityAPI+"/session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({role}),cache:"no-store"});}
  catch{throw Error("In VS Code, run node scripts/community-local-server.mjs and leave that terminal open. Then try again.");}
  if(!r.ok)throw Error("The local preview service did not accept this session.");
  return (await r.json()).token;
 }
}):null;
export const localCommunityAuth=Object.freeze({currentUser:localCommunityUser});
export function onLocalCommunityAuth(_auth,observe){queueMicrotask(()=>observe(localCommunityUser));return ()=>{};}

// Older local servers answer every real site token with this demo-only error.
export function chatRequestError(status,message,local=isLocalCommunity){
 if(local&&status===401&&message==="Sign in to use Global Chat."){
  return "An older chat server is running. Stop it in VS Code (Ctrl+C), run node scripts/community-local-server.mjs from the updated branch, then reopen chat. Stay signed in.";
 }
 return message||"Global Chat preview is not available.";
}
