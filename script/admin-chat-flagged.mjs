import {auth} from "./firebase.js";
import {isLocalCommunity,localCommunityAPI} from "./community-local-auth.mjs";
const HOST="feat-axolotl-2-1-2-social-pr.princesstgcreations.pages.dev";
const API=isLocalCommunity?localCommunityAPI:"https://princesstg-site-chat-preview.transgirl1991.workers.dev";
const rooms=[["Global Chat","/chat"],["Axolotl RPG Chat","/rpg-chat"]];

export function mountAdminChatFlags(panel){
 if(!panel||(!isLocalCommunity&&location.hostname!==HOST))return;
 const el=(tag,value)=>{const node=document.createElement(tag);node.textContent=value;return node;};
 const status=el("p",""),refresh=el("button","Refresh flagged messages"),items=el("div","");
 status.setAttribute("role","status");refresh.type="button";
 panel.querySelector(".helper")?.remove();
 panel.append(refresh,status,items);
 let account=null,version=0;
 async function call(user,room,body){
  const token=await user.getIdToken();
  if(auth.currentUser!==user)throw Error("The account changed.");
  const response=await fetch(API+room+"/moderation?profanity=off",{
   cache:"no-store",headers:{Authorization:"Bearer "+token,...(body?{"Content-Type":"application/json"}:{})},
   ...(body?{method:"POST",body:JSON.stringify(body)}:{})
  });
  if(!response.ok)throw Error(response.status===403?"Flagged messages are staff-only.":"Couldn’t reach the preview chat server.");
  return response.json();
 }
 async function load(){
  const run=++version;
  await auth.authStateReady();
  if(run!==version)return;
  const user=auth.currentUser;account=user;items.replaceChildren();refresh.disabled=true;
  if(!user){status.textContent="Sign in as staff to review flagged messages.";refresh.disabled=false;return;}
  status.textContent="Loading flagged messages…";
  try{
   const reports=await Promise.all(rooms.map(([,route])=>call(user,route)));
   if(run!==version||auth.currentUser!==user)return;
   for(const [index,[title,route]] of rooms.entries()){
    const list=el("ul","");
    items.append(el("h4",title),list);
    for(const report of reports[index].reports){
     const row=el("li","");list.append(row);
     row.append(el("strong",report.name+(report.held?" · Held for review":"")),el("p",report.body),el("p",report.reasons));
     const actions=report.held?[["approve","Approve"],["hide","Reject"]]:[["dismiss","Dismiss report"],["hide","Hide message"]];
     for(const [action,label] of actions){
      const button=el("button",label);button.type="button";row.append(button);
      button.onclick=async()=>{
       if(auth.currentUser!==user)return;
       for(const b of row.querySelectorAll("button"))b.disabled=true;
       try{await call(user,route,{id:report.id,action});if(auth.currentUser===user)await load();}
       catch(error){if(auth.currentUser===user)status.textContent=error.message;for(const b of row.querySelectorAll("button"))b.disabled=false;}
      };
     }
    }
    if(!list.children.length)list.append(el("li","No open flags."));
   }
   status.textContent="";
  }catch(error){if(run===version)status.textContent=error.message;}
  finally{if(run===version)refresh.disabled=false;}
 }
 refresh.onclick=load;
 new MutationObserver(()=>{if(!panel.hidden)void load();}).observe(panel,{attributeFilter:["hidden"]});
 auth.onAuthStateChanged(user=>{
  if(user===account)return;
  version++;account=user;items.replaceChildren();status.textContent="";
  if(!panel.hidden)void load();
 });
 if(!panel.hidden)void load();
}
