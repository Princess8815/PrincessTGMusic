export function renderRpgChatAlert(doc,{unread,mentions},accessibleName){
 const kind=mentions>0?"mention":unread>0?"unread":"none";
 const hud=doc.getElementById("rpg-chat-hud-alert");
 if(hud){
  hud.hidden=kind==="none";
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
