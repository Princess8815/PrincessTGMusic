import {chatMessageParts} from "./chat-message-parts.mjs";

export function rpgChatCornerState({enabled=true,inGame=false,signedIn=false,interactive=false}={}){
 if(!enabled||!inGame||!signedIn)return "hidden";
 return interactive?"chat":"game";
}

export function rpgChatArrival(previous,messages,ownCode){
 if(!previous)return null;
 const latest=Math.max(-Infinity,...previous.map(m=>m.created));
 const prior=new Set(previous.map(m=>m.id));
 const incoming=messages.filter(m=>!m.own&&m.created>=latest&&!prior.has(m.id));
 if(!incoming.length)return null;
 return {mentioned:!!ownCode&&incoming.some(m=>chatMessageParts(m.body).some(p=>p.type==="mention"&&p.code===ownCode))};
}

export function renderRpgChatAlert(doc,{unread,mentions},accessibleName,{showHud=true}={}){
 const kind=mentions>0?"mention":unread>0?"unread":"none";
 const hud=doc.getElementById("rpg-chat-hud-alert");
 if(hud){
  hud.hidden=!showHud||kind==="none";
  hud.dataset.chatAlert=kind;
  hud.querySelector(".rpg-chat-hud-label").textContent=kind==="mention"?"You were mentioned":kind==="unread"?"New chat":"";
  hud.querySelector(".rpg-chat-hud-badge").textContent=kind==="mention"?"@":kind==="unread"?(unread>9?"9+":String(unread)):"";
 }
 const slot=doc.getElementById("quick-wheel-chat");
 if(slot){
  slot.dataset.chatAlert=kind;
  slot.setAttribute("aria-label",accessibleName||"Chat");
 }
}
