import {isLocalCommunity,localCommunityAPI,localCommunityAuth,onLocalCommunityAuth} from "./community-local-auth.mjs";
const PREVIEW_HOST="feat-axolotl-2-1-2-social-pr.princesstgcreations.pages.dev";
const API=isLocalCommunity?localCommunityAPI:"https://princesstg-site-chat-preview.transgirl1991.workers.dev";
const rpgRoom=location.pathname.startsWith(new URL("../rpg/",import.meta.url).pathname);
const roomTitle=rpgRoom?"Axolotl RPG Chat":"Global Chat";
const reasons=[["harassment","Harassment"],["hate","Hate or threats"],["sexual","Sexual content"],["personal-info","Personal information"],["spam","Spam"],["other","Other"]];
const el=(tag, text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
function button(text,action){const n=el("button",text);n.type="button";n.onclick=action;return n;}
function mount(auth,onAuthStateChanged){
 const style=el("link");style.rel="stylesheet";style.href=new URL("../styles/site-global-chat.css",import.meta.url);document.head.append(style);
 const widget=el("aside");widget.className="ptg-global-chat";widget.setAttribute("aria-label",roomTitle);
 const panel=el(rpgRoom?"dialog":"section");panel.id="ptg-global-chat-panel";panel.hidden=true;panel.setAttribute("aria-labelledby","ptg-global-chat-name");
 const title=el("h2",roomTitle);title.id="ptg-global-chat-name";title.tabIndex=-1;
 const close=button("Close",()=>setOpen(false));close.setAttribute("aria-label","Close chat panel");
 const head=el("div");head.className="gc-head";head.append(title,close);
 const state=el("p","Sign in to use Global Chat.");state.className="gc-status";state.setAttribute("role","status");
 const identity=el("p");identity.className="gc-identity";
 const list=el("ol");list.className="gc-list";list.setAttribute("aria-label","Messages");list.tabIndex=0;
 const report=el("form");report.className="gc-report";report.hidden=true;
 const reason=el("select");for(const [id,label] of reasons){const o=el("option",label);o.value=id;reason.append(o);}
 const reportLabel=el("label","Report reason");reportLabel.append(reason);
 const reportSend=button("Report message");reportSend.type="submit";
 const reportCancel=button("Cancel",()=>closeReport());
 report.append(reportLabel,reportSend,reportCancel);
 const rules=el("details");rules.className="gc-rules";
 const rulesTitle=el("summary","Chat Rules");
 const rulesList=el("ul");
 for(const text of [
  "No transphobia, identity-based hate, slurs, or targeting people over who they are. Deliberate misgendering or deadnaming to harass someone is not allowed.",
  "No threats, harassment, bullying or sexual content.",
  "Don’t post anyone’s private information. No spam or links.",
  "Report a message or block a member if needed. Chat mutes only prevent posting here; they do not restrict website or game access. Separate game bans are not issued from this chat panel."
 ])rulesList.append(el("li",text));
 const accept=button("Accept Chat Rules");accept.disabled=true;
 rules.append(rulesTitle,rulesList,accept);
 const draft=el("input");draft.maxLength=400;draft.placeholder="Write a message";draft.setAttribute("aria-label","Message, maximum 400 characters");
 const send=button("Send");send.type="submit";
 const form=el("form");form.className="gc-form";form.hidden=true;form.append(draft,send);
 const muted=el("p");muted.className="gc-muted";muted.setAttribute("role","status");muted.hidden=true;
 const tools=el("div");tools.className="gc-tools";
 const blocked=el("details");const blockedLabel=el("summary","Blocked members"),blockedList=el("ul");blocked.append(blockedLabel,blockedList);blocked.hidden=true;
 const moderation=el("details");moderation.append(el("summary","Staff moderation"));const queue=el("ul");moderation.append(queue);moderation.hidden=true;
 moderation.ontoggle=()=>{if(moderation.open)loadReports().catch(show);};
 tools.append(blocked,moderation);
 const policy=el("p","Preview members only. Don’t share private information. Messages are kept for up to 14 days before scheduled cleanup.");policy.className="gc-policy";
 const direct=el("form");direct.className="gc-report";direct.hidden=true;
 const directCaption=el("p");const directReason=el("input");directReason.maxLength=220;directReason.required=true;
 const directWhy=el("label","Mute reason");directWhy.append(directReason);
 const directLength=el("select");const directDuration=el("label","Mute duration");directDuration.append(directLength);
 for(const [min,name] of [[15,"15 minutes"],[60,"1 hour"],[1440,"24 hours"],[10080,"7 days"]]){
  const opt=el("option",name);opt.value=String(min);directLength.append(opt);
 }
 const directSubmit=button("Confirm chat mute");directSubmit.type="submit";
 const directCancel=button("Cancel",()=>closeDirect());
 direct.append(directCaption,directWhy,directDuration,directSubmit,directCancel);
 panel.append(head,state,identity,rules,list,report,direct,muted,form,tools,policy);
 const toggle=button("",()=>setOpen(panel.hidden));toggle.className="gc-toggle";
 toggle.setAttribute("aria-label","Open "+roomTitle);toggle.setAttribute("aria-expanded","false");toggle.setAttribute("aria-controls",panel.id);
 toggle.innerHTML='<svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true" fill="none"><path d="M20 11.3a7.7 7.7 0 0 1-8 7.3 9 9 0 0 1-3.1-.5L4 20l1.6-3.5a7 7 0 0 1-1.5-5.2A7.8 7.8 0 0 1 12 4a7.8 7.8 0 0 1 8 7.3Z" stroke="currentColor" stroke-width="1.7"/><path d="M8 11.4h.1m3.9 0h.1m3.9 0h.1" stroke="currentColor" stroke-linecap="round" stroke-width="2"/></svg>';
 widget.append(panel,toggle);document.body.append(widget);
 let user=null, current=0, timer=null, busy=false, pendingReport=null, reportReturn=null, pendingDirect=null, directReturn=null, currentStaff=false, mute=null, rulesStatus=null, lastFeed="",lastBlocks="";
 function show(e){state.textContent=e?.message||"Global Chat is temporarily unavailable.";}
 const refresh=()=>{if(!panel.hidden&&user&&!busy&&!document.hidden)load().catch(show);};
 function setOpen(open){
  if(open&&rpgRoom){
   // Let the game's normal native-dialog pause/input path take over.
   if(document.querySelector("dialog[open]:not(#ptg-global-chat-panel)"))return;
   document.exitPointerLock?.();
   panel.hidden=false;
   if(!panel.open)panel.showModal();
  }else{
   if(rpgRoom&&panel.open)panel.close();
   panel.hidden=!open;
  }
  toggle.setAttribute("aria-expanded",String(open));toggle.setAttribute("aria-label",open?"Close "+roomTitle:"Open "+roomTitle);
  clearInterval(timer);timer=null;
  if(open){title.focus();refresh();timer=setInterval(refresh,12000);}
  else {closeReport(false);closeDirect(false);toggle.focus();}
 }
 if(rpgRoom){
  panel.addEventListener("cancel",e=>{e.preventDefault();setOpen(false);});
  panel.addEventListener("close",()=>{if(!panel.hidden)setOpen(false);});
  document.addEventListener("fullscreenchange",()=>{
   if(!panel.hidden)setOpen(false);
   (document.fullscreenElement||document.body).append(widget);
  });
 }
 // Keep text input and focus navigation from also reaching gameplay listeners.
 for(const type of ["keydown","keyup"])widget.addEventListener(type,e=>{
  if(e.key==="Escape"&&!panel.hidden&&type==="keydown"){
   e.preventDefault();if(!direct.hidden)closeDirect();else if(!report.hidden)closeReport();else setOpen(false);
  }
  e.stopPropagation();
 });
 document.addEventListener("visibilitychange",refresh);
 function closeReport(refocus=true){
  const back=reportReturn;pendingReport=reportReturn=null;report.hidden=true;
  if(refocus&&back?.isConnected)back.focus();
 }
 function closeDirect(refocus=true){
  const back=directReturn;pendingDirect=directReturn=null;direct.hidden=true;directReason.value="";
  if(refocus&&back?.isConnected)back.focus();
 }
 async function call(path,body,expected=user){
  if(!expected)throw Error("Sign in to use Global Chat.");
  const token=await expected.getIdToken();
  if(expected!==user)throw Error("Sign in again.");
  const endpoint=rpgRoom?path.replace(/^\/chat(?=\/|$)/,"/rpg-chat"):path;
  const response=await fetch(API+endpoint,{cache:"no-store",headers:{Authorization:"Bearer "+token,...(body?{"Content-Type":"application/json"}:{})},...(body?{method:"POST",body:JSON.stringify(body)}:{})});
  const data=await response.json().catch(()=>null);
  if(expected!==user)throw Error("Sign in again.");
  if(!response.ok)throw Error(data?.error||"Global Chat preview is not available.");
  return data;
 }
 function row(m){
  const li=el("li"),meta=el("span",m.own?"You · "+m.name:m.name), time=el("time");
  time.dateTime=new Date(m.created).toISOString();time.textContent=new Date(m.created).toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"});
  const content=el("p",m.body);content.dir="auto";
  const action=el("div");action.className="gc-actions";
  if(m.own){action.append(button("Delete",()=>mutate(async()=>{
   await call("/chat/delete",{id:m.id});state.textContent="Message deleted.";if(list.contains(document.activeElement))list.focus();await load(true);
  })));}
  else{
   const openReport=button("Report",()=>{
    closeDirect(false);pendingReport=m.id;reportReturn=openReport;reason.selectedIndex=0;report.hidden=false;reason.focus();
   });
   action.append(openReport,button("Block",()=>mutate(async()=>{
    await call("/chat/block",{target:m.actor});state.textContent="Member blocked.";if(list.contains(document.activeElement))list.focus();await load(true);
   })));
   if(currentStaff){
    const muteButton=button("Mute",()=>{
     closeReport(false);pendingDirect=m.id;directReturn=muteButton;direct.hidden=false;
     directCaption.textContent="Chat mute for "+m.name+". They can still use the site and play games.";
     directReason.value="";directLength.selectedIndex=0;directReason.focus();
    });
    action.append(muteButton);
   }
  }
  const top=el("div");top.className="gc-meta";top.append(meta,time);
  li.append(top,content,action);return li;
 }
 function updateComposer(){
  const active=!!mute&&mute.expires>Date.now(), accepted=rulesStatus?.accepted===true;
  muted.hidden=!active;
  const minutes=active?Math.round((mute.expires-mute.started)/60000):0;
  const duration=minutes>=1440?minutes/1440+" day"+(minutes===1440?"":"s"):minutes>=60?minutes/60+" hour"+(minutes===60?"":"s"):minutes+" minutes";
  muted.textContent=active?"Muted for "+duration+" (until "+new Date(mute.expires).toLocaleString()+"). Reason: "+mute.reason+" "+mute.effect:"";
  draft.disabled=active||busy||!accepted;send.disabled=active||busy||!accepted;
  accept.disabled=busy||accepted||!rulesStatus;
  accept.textContent=accepted?"Chat Rules accepted":"Accept Chat Rules";
 }
 let inFlight=null;
 async function load(force=false){
  const u=user, ticket=current;
  if(inFlight?.user===u){if(!force)return inFlight.promise; await inFlight.promise; if(u!==user)return;}
  const work=(async()=>{
   const data=await call("/chat",null,u);
   if(u!==user||ticket!==current||panel.hidden)return;
   currentStaff=data.staff===true;
   const feed=JSON.stringify([currentStaff,data.messages]);
   if(lastFeed!==feed&&(force||!list.contains(document.activeElement)||list===document.activeElement)&&report.hidden&&direct.hidden){
    const scroll=list.scrollHeight-list.scrollTop-list.clientHeight<40;
    list.replaceChildren(...data.messages.map(row));
    if(scroll||!lastFeed)list.scrollTop=list.scrollHeight;
    lastFeed=feed;
   }
   if(state.textContent==="Checking preview access…"||state.textContent==="Sign in to use Global Chat.")state.textContent=data.messages.length?"":"No messages yet.";
   if(state.textContent==="No messages yet."&&data.messages.length)state.textContent="";
   identity.textContent="Posting as "+data.name;
   form.hidden=false;mute=data.mute;rulesStatus=data.rules;
   if(rulesStatus&&!rulesStatus.accepted&&!rules.dataset.prompted){rules.open=true;rules.dataset.prompted="yes";}
   if(!rulesStatus?.accepted&&!state.textContent)state.textContent="Accept the Chat Rules to post.";
   updateComposer();
   blocked.hidden=false;moderation.hidden=!data.staff;
   const blockKey=JSON.stringify(data.blocks);
   if(blockKey!==lastBlocks){
    blockedList.replaceChildren(...data.blocks.map(b=>{
     const li=el("li",b.name+" ");li.append(button("Unblock",()=>mutate(async()=>{
      await call("/chat/block",{target:b.id,remove:true});state.textContent="Member unblocked.";await load();
     })));return li;
    }));
    if(!data.blocks.length)blockedList.append(el("li","No blocked members."));
    lastBlocks=blockKey;
   }
  })();
  inFlight={user:u,promise:work};
  try{await work;}finally{if(inFlight?.promise===work)inFlight=null;}
 }
 async function mutate(fn){
  if(busy)return;busy=true;updateComposer();
  try{await fn();}catch(e){show(e);}finally{busy=false;updateComposer();}
 }
 accept.onclick=()=>mutate(async()=>{
  if(!rulesStatus||rulesStatus.accepted)return;
  await call("/chat/rules",{version:rulesStatus.version,accept:true});
  state.textContent="Chat Rules accepted.";await load(true);if(!draft.disabled)draft.focus();
 });
 form.onsubmit=e=>{
  e.preventDefault();const body=draft.value.trim();if(!body)return;
  mutate(async()=>{await call("/chat",{id:crypto.randomUUID(),body});draft.value="";state.textContent="Message sent.";await load();draft.focus();});
 };
 direct.onsubmit=e=>{e.preventDefault();const id=pendingDirect,reason=directReason.value.trim();
  if(!id||!reason||!currentStaff)return;
  mutate(async()=>{
   await call("/chat/moderation",{id,action:"mute",reason,durationMinutes:Number(directLength.value)});
   closeDirect();state.textContent="Chat mute applied.";await load(true);
   if(moderation.open)await loadReports();
  });
 };
 report.onsubmit=e=>{e.preventDefault();const id=pendingReport;if(!id)return;mutate(async()=>{
  await call("/chat/report",{id,reason:reason.value});closeReport();state.textContent="Report sent privately to moderators.";
 });};
 async function loadReports(){
  const {reports}=await call("/chat/moderation");if(moderation.hidden||!moderation.open)return;
  queue.replaceChildren(...reports.map(r=>{
   const item=el("li"),author=el("strong",r.name+" · "+r.count+" report"+(r.count===1?"":"s"));
   const body=el("p",r.body), labels=el("p",r.reasons);
   const modReason=el("input");modReason.maxLength=220;modReason.placeholder="Reason shown to this member";
   const duration=el("select");for(const [min,name] of [[15,"15 minutes"],[60,"1 hour"],[1440,"24 hours"],[10080,"7 days"]]){
    const opt=el("option",name);opt.value=String(min);duration.append(opt);
   }
   const why=el("label","Mute reason");why.append(modReason);
   const howLong=el("label","Mute duration");howLong.append(duration);
   const actionButtons=el("div");actionButtons.className="gc-actions";
   for(const [action,label] of [["dismiss","Dismiss"],["hide","Hide"],["mute","Mute"],["hide-mute","Hide and mute"]]){
    if(r.own&&(action==="mute"||action==="hide-mute"))continue;
    actionButtons.append(button(label,()=>mutate(async()=>{
     const data={id:r.id,action};if(action==="mute"||action==="hide-mute"){
      data.reason=modReason.value.trim();data.durationMinutes=Number(duration.value);
      if(!data.reason){modReason.focus();throw Error("Enter a reason that the member will see.");}
     }
     await call("/chat/moderation",data);state.textContent="Moderation applied.";await loadReports();await load(true);
    })));
   }
   item.append(author,body,labels);
   if(!r.own)item.append(why,howLong);
   item.append(actionButtons);return item;
  }));
  if(!reports.length)queue.append(el("li","No open reports."));
 }
 onAuthStateChanged(auth,u=>{
  current++;user=u;lastFeed=lastBlocks="";mute=rulesStatus=null;delete rules.dataset.prompted;rules.open=false;updateComposer();
  widget.hidden=!u;if(!u&&panel.hidden===false)setOpen(false);
  list.replaceChildren();blockedList.replaceChildren();queue.replaceChildren();identity.textContent="";
  currentStaff=false;closeReport(false);closeDirect(false);form.hidden=blocked.hidden=moderation.hidden=muted.hidden=true;draft.value="";
  state.textContent=u?"Checking preview access…":"Sign in to use Global Chat.";
  refresh();
 });
 widget.hidden=true;
}
if(isLocalCommunity){
 const note=document.getElementById("community-chat-note");
 if(note)note.textContent="Open the chat bubble at the bottom of the page. This uses your local test account, not your live one.";
 mount(localCommunityAuth,onLocalCommunityAuth);
}
else if(location.protocol==="https:"&&location.hostname===PREVIEW_HOST){
 Promise.all([import("./firebase.js"),import("https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js")]).then(([{auth},{onAuthStateChanged}])=>mount(auth,onAuthStateChanged)).catch(()=>{});
}
