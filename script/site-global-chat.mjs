import {CHAT_CHANNELS,parseChatChannels,filterChatChannels} from "./chat-channels.mjs";
import {rpgChatPortrait,enhanceRpgChatPortrait} from "./rpg-chat-portrait.mjs";
import {CHAT_MESSAGE_LIMIT,chatMessageLength} from "./chat-message-limit.mjs";
import {watchChatEvents} from "./chat-event-stream.mjs";
import {CHAT_TAGS,chatMessageParts,memberCode,chatSeen,chatUnread} from "./chat-message-parts.mjs";
import {mountChatAppearance} from "./chat-appearance.mjs";
import {mountBubblePosition} from "./chat-bubble-position.mjs";
import {chatRequestError,isLocalCommunity,localCommunityAPI,localCommunityAuth,onLocalCommunityAuth} from "./community-local-auth.mjs";
import {mountRpgChatDock} from "./rpg-chat-dock.mjs?v=map-gap-1";
import {renderRpgChatAlert,rpgChatArrival,rpgChatCornerState} from "./rpg-chat-alert.mjs?v=chat-corner-2";
const PREVIEW_HOST="feat-axolotl-2-1-2-social-pr.princesstgcreations.pages.dev";
const useDemoChat=isLocalCommunity&&new URLSearchParams(location.search).get("chatDemo")==="1";
const useLocalChat=useDemoChat||isLocalCommunity&&new URLSearchParams(location.search).get("chatLocal")==="1";

const rpgRoom=location.pathname.startsWith(new URL("../rpg/",import.meta.url).pathname);
const liveSiteChat=location.origin==="https://princesstg-creations.com";
const API=useLocalChat?localCommunityAPI:liveSiteChat?"https://princesstg-rpg-chat.transgirl1991.workers.dev":"https://princesstg-site-chat-preview.transgirl1991.workers.dev";
let roomTitle=rpgRoom?"Axolotl RPG Chat":"Global Chat";
const reasons=[["harassment","Harassment"],["hate","Hate or threats"],["sexual","Sexual content"],["personal-info","Personal information"],["spam","Spam"],["other","Other"]];
const el=(tag, text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
function button(text,action){const n=el("button",text);n.type="button";n.onclick=action;return n;}
function mount(auth,onAuthStateChanged,watchMembership=null){
 if(document.querySelector(".ptg-global-chat"))return;
 const style=el("link");style.rel="stylesheet";style.href=new URL("../styles/site-global-chat.css?v=universal-chat-1",import.meta.url);document.head.append(style);
 const gameScreen=rpgRoom?document.getElementById("game-screen"):null;
 const mobileChat=()=>document.body.classList.contains("touch-rpg")||matchMedia("(pointer: coarse)").matches;
 let overlayVisible=true,chatInteractive=false,arrivalFeed=null;
 const widget=el("aside");widget.className="ptg-global-chat";if(rpgRoom)widget.classList.add("gc-rpg");widget.setAttribute("aria-label",roomTitle);
 const panel=el(rpgRoom?"dialog":"section");panel.id="ptg-global-chat-panel";panel.hidden=true;panel.setAttribute("aria-labelledby","ptg-global-chat-name");
 const title=el("h2",roomTitle);title.id="ptg-global-chat-name";title.tabIndex=-1;
 const settingsToggle=button("",()=>{
  if(view==="action"){closeReport(false);closeDirect(false);}
  setView(view==="chat"?"settings":"chat");
 });
 settingsToggle.className="gc-settings-toggle ptg-theme-exempt";settingsToggle.title="Chat settings";
 settingsToggle.setAttribute("aria-label","Chat settings");settingsToggle.setAttribute("aria-controls","gc-settings-view");
 settingsToggle.setAttribute("aria-expanded","false");settingsToggle.disabled=true;
 settingsToggle.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true"><path d="M11 3h2l.6 2.6 1.9.8L17.8 5l1.4 1.4-1.4 2.3.8 1.9 2.6.6v2l-2.6.6-.8 1.9 1.4 2.3-1.4 1.4-2.3-1.4-1.9.8-.6 2.6h-2l-.6-2.6-1.9-.8-2.3 1.4-1.4-1.4 1.4-2.3-.8-1.9-2.6-.6v-2l2.6-.6.8-1.9-1.4-2.3L6.2 5l2.3 1.4 1.9-.8L11 3Z" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.5"/></svg>';
 const head=el("header");head.className="gc-head";head.append(title);
 const modeButton=rpgRoom?button("Chat mode",()=>setRpgMode(!chatInteractive)):null;
 if(modeButton){modeButton.className="gc-rpg-mode";head.append(modeButton);}
 head.append(settingsToggle);
 const state=el("p","Sign in to use Global Chat.");state.className="gc-status";state.setAttribute("role","status");
 const identity=el("p");identity.className="gc-identity";
 const signInLink=el("a","Sign in on the site");
 signInLink.href=new URL("../index.html",import.meta.url);signInLink.className="gc-signin";signInLink.hidden=true;
 if(rpgRoom){signInLink.target="_blank";signInLink.rel="noopener";}
 const list=el("ol");list.className="gc-list";list.setAttribute("aria-label","Messages");list.tabIndex=0;
 const report=el("form");report.className="gc-report";report.hidden=true;
 const reason=el("select");for(const [id,label] of reasons){const o=el("option",label);o.value=id;reason.append(o);}
 const reportLabel=el("label","Report reason");reportLabel.append(reason);
 const reportSend=button("Report message");reportSend.type="submit";
 const reportCancel=button("Cancel",()=>closeReport());
 report.append(reportLabel,reportSend,reportCancel);
 const rules=el("section");rules.className="gc-view gc-rules";rules.hidden=true;
 const rulesTitle=el("h3","Chat Rules");rulesTitle.tabIndex=-1;
 const rulesBack=button("Back to settings",()=>setView("settings"));
 const rulesList=el("ul");
 for(const text of [
  "No transphobia, identity-based hate, slurs, or targeting people over who they are. Deliberate misgendering or deadnaming to harass someone is not allowed.",
  "No threats, harassment, bullying or sexual content.",
  "Don’t post anyone’s private information or spam. External links are blocked; use #audio, #games, or #tools for approved site links.",
  "Report a message or block a member if needed. Chat mutes only prevent posting here; they do not restrict website or game access. Separate game bans are not issued from this chat panel."
 ])rulesList.append(el("li",text));
 if(rpgRoom)rulesList.append(el("li","When you post in RPG Chat, your saved character name and appearance can be shown to other players. Names are also screened before being shown. Don't put private information in your character name."));
 const accept=button("Accept Chat Rules");accept.disabled=true;
 const screeningRule=el("li","When screening is enabled, your message text is sent to OpenAI before posting. Flagged messages are held for staff review.");screeningRule.hidden=true;rulesList.append(screeningRule);
 const universalRule=el("li","When Universal Chat is enabled, your public posts and display name may be shown on the website, Axolotl RPG, Minecraft and the configured Discord channel. Do not share private information, commands, account-link codes or private messages. External platforms may retain copies after in-chat deletion. Choose which channels to see in Chat Settings.");
 universalRule.hidden=true;rulesList.append(universalRule);
 rules.append(rulesTitle,rulesList,accept,rulesBack);
 const draft=el("input");draft.maxLength=CHAT_MESSAGE_LIMIT*2;draft.placeholder="Write a message";draft.setAttribute("aria-label",`Message, maximum ${CHAT_MESSAGE_LIMIT} characters`);
 const overLimit=()=>chatMessageLength(draft.value)>CHAT_MESSAGE_LIMIT;
 draft.addEventListener("input",()=>{
  draft.setCustomValidity(overLimit()?`Keep your message to ${CHAT_MESSAGE_LIMIT} characters.`:"");
 });
 const send=button("Send");send.type="submit";
 const shortcuts=el("section");shortcuts.className="gc-view gc-shortcuts";shortcuts.hidden=true;
 const codesTitle=el("h3","Chat codes");codesTitle.tabIndex=-1;
 const tagButtons=el("div");tagButtons.className="gc-tags";
 for(const [key,tag] of Object.entries(CHAT_TAGS)){
  const add=button("#"+key,()=>insertToken("#"+key));add.title="Link to "+tag.label;tagButtons.append(add);
 }
 shortcuts.append(codesTitle,el("p","Select a code to add a site link. To tag someone, choose Mention from the menu on their message."),tagButtons,
  button("Back to settings",()=>setView("settings")));
 const toolsTop=el("div");toolsTop.className="gc-tools-top";
 const form=el("form");form.className="gc-form";form.hidden=true;form.append(draft,send);
 const muted=el("p");muted.className="gc-muted";muted.setAttribute("role","status");muted.hidden=true;
 const tools=el("div");tools.className="gc-tools";
 const blocked=el("details");const blockedLabel=el("summary","Blocked members"),blockedList=el("ul");blocked.append(blockedLabel,blockedList);blocked.hidden=true;
 const moderation=el("details");moderation.append(el("summary","Staff moderation"));const queue=el("ul");moderation.append(queue);moderation.hidden=true;
 moderation.ontoggle=()=>{if(moderation.open)loadReports().catch(show);};
 tools.append(blocked,moderation);
 const policy=el("p","Verified site accounts only for website and RPG posting. Don’t share private information. Messages are kept here for up to 14 days before scheduled cleanup.");policy.className="gc-policy";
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
 const chat=el("section");chat.className="gc-view gc-chat-view";chat.append(list,muted,form);
 if(rpgRoom){const nameNote=el("p","Posting may show your saved character name and appearance to other players.");nameNote.className="gc-policy";form.before(nameNote);}
 const settings=el("section");settings.id="gc-settings-view";settings.className="gc-view gc-settings-view";settings.hidden=true;
 const settingsTitle=el("h3","Chat settings");settingsTitle.tabIndex=-1;
 const filterKey=()=>`ptg-chat-profanity:${user?.uid}`;
 function prefersUnfiltered(){try{return localStorage.getItem(filterKey())==="off";}catch{return false;}}
 const filter=el("input");filter.type="checkbox";filter.checked=true;filter.disabled=true;
 const filterLabel=el("label");filterLabel.append(filter,document.createTextNode(" Filter profanity"));
 const filterNote=el("p");filterNote.className="gc-policy";
 filter.onchange=()=>{
  if(!user||filter.disabled)return;
  try{localStorage.setItem(filterKey(),filter.checked?"on":"off");}catch{}
  if(moderation.open)loadReports().catch(show);
  load(true).catch(show);
 };
 const channels=el("fieldset");channels.className="gc-channels";channels.hidden=true;
 channels.append(el("legend","Visible channels"),el("p","Choose which public channels appear in your feed. This does not change where your own public posts can be shared."));
 const checkboxes={};
 for(const [id,label] of Object.entries(CHAT_CHANNELS)){
  const checkbox=el("input");checkbox.type="checkbox";checkbox.checked=true;checkbox.dataset.controllerKey="chat-channel-"+id;
  const option=el("label");option.append(checkbox,document.createTextNode(" "+label));channels.append(option);checkboxes[id]=checkbox;
  checkbox.onchange=()=>{
   if(!user||!universalActive)return;
   selectedChannels=Object.keys(checkboxes).filter(key=>checkboxes[key].checked);
   try{localStorage.setItem(channelsKey(),JSON.stringify(selectedChannels));}catch{}
   lastMessages=filterChatChannels(lastMessages,selectedChannels,rpgRoom?"rpg":"website");
   arrivalFeed=null;lastFeed="";
   // Filter instantly; refresh from the server to fill the feed with the chosen channels.
   list.replaceChildren(...lastMessages.map(row));showUnread();
   load(true).catch(show);
  };
 }
 settings.append(settingsTitle,identity,filterLabel,filterNote,channels,button("View Chat Rules",()=>setView("rules")),button("Chat codes",()=>setView("codes")),toolsTop,tools,policy,
  button("Back to chat",()=>setView("chat")),button("Close chat",()=>setOpen(false)));
 const actionView=el("section");actionView.className="gc-view gc-action-view";actionView.hidden=true;actionView.append(report,direct);
 panel.append(head,state,signInLink,chat,settings,rules,shortcuts,actionView);
 const toggle=button("",()=>setOpen(panel.hidden));toggle.className="gc-toggle ptg-theme-exempt";
 toggle.setAttribute("aria-label","Open "+roomTitle);toggle.setAttribute("aria-expanded","false");toggle.setAttribute("aria-controls",panel.id);
 toggle.innerHTML='<svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true" fill="none"><path d="M20 11.3a7.7 7.7 0 0 1-8 7.3 9 9 0 0 1-3.1-.5L4 20l1.6-3.5a7 7 0 0 1-1.5-5.2A7.8 7.8 0 0 1 12 4a7.8 7.8 0 0 1 8 7.3Z" stroke="currentColor" stroke-width="1.7"/><path d="M8 11.4h.1m3.9 0h.1m3.9 0h.1" stroke="currentColor" stroke-linecap="round" stroke-width="2"/></svg>';
 const badge=el("span");badge.className="gc-badge";badge.hidden=true;badge.setAttribute("aria-hidden","true");toggle.append(badge);
 const announcement=el("span");announcement.className="gc-sr";announcement.setAttribute("aria-live","polite");
 toggle.title="Drag to move. Keyboard: Shift + arrow keys.";
 widget.append(panel,toggle,announcement);document.body.append(widget);
 const position=mountBubblePosition(widget,toggle,panel);
 const refreshDock=gameScreen?mountRpgChatDock(document,window,gameScreen,panel):()=>{};
 const appearance=mountChatAppearance(toolsTop,{onChange:style=>{
  toggle.style.setProperty("--gc-user-background",style.background);
  toggle.style.setProperty("--gc-user-foreground",style.foreground);
  toggle.classList.toggle("gc-gradient",style.gradient);
 }});
 toolsTop.append(button("Reset bubble position",()=>position.reset()));
 let universalActive=false,selectedChannels=parseChatChannels(null);
 const channelsKey=()=>`ptg-chat-channels-v1:${user?.uid}`;
 function readChannels(){try{return parseChatChannels(localStorage.getItem(channelsKey()));}catch{return parseChatChannels(null);}}
 function syncChannels(){for(const [id,checkbox] of Object.entries(checkboxes))checkbox.checked=selectedChannels.includes(id);channels.hidden=!universalActive;}
 let membership=null,lastMessages=[],ownCode=null,localSeen={},view="chat",stopStream=null,streamLive=false,pushTimer=null;
 let user=null, current=0, timer=null, busy=false, pendingReport=null, reportReturn=null, pendingDirect=null, directReturn=null, currentStaff=false, mute=null, rulesStatus=null, lastFeed="",lastBlocks="";
 watchMembership?.(tier=>{membership=tier;if(user&&user.uid===tier.uid)appearance.setAccount(user.uid,tier.tier);});
 function show(e){state.dataset.kind="error";state.textContent=e?.message||"Global Chat is temporarily unavailable.";}
 function notice(message=""){state.dataset.kind="quiet";state.textContent=message;}
 function setView(next,focus=true){
  const needsRules=rulesStatus?.accepted===false;
  view=needsRules?"rules":next;
  if(rpgRoom)panel.dataset.chatView=view;
  chat.hidden=view!=="chat"||!user;settings.hidden=view!=="settings";rules.hidden=view!=="rules";
  shortcuts.hidden=view!=="codes";actionView.hidden=view!=="action";
  settingsToggle.disabled=rulesStatus?.accepted!==true;
  settingsToggle.setAttribute("aria-expanded",String(["settings","codes","rules"].includes(view)&&!needsRules));
  rulesBack.hidden=needsRules;
  accept.hidden=!needsRules;
  if(view==="chat"){
   list.scrollTop=list.scrollHeight;
   if(focus)(draft.disabled?list:draft).focus();
   if(focus&&!panel.hidden)load().catch(show);
  }else if(focus){
   const target={settings:settingsTitle,codes:codesTitle,rules:rulesTitle}[view];
   target?.focus();
  }
 }

 const seenKey=()=>"ptg-chat-seen-v1:"+user?.uid+":"+(universalActive?"universal":rpgRoom?"rpg":"site");
 function readSeen(){
  try{const stored=JSON.parse(localStorage.getItem(seenKey()));if(stored&&stored.at>=((localSeen?.at)??-1))return stored;}catch{}
  return localSeen;
 }
 function showUnread(){
  const alert=user?chatUnread(lastMessages,ownCode,readSeen()):{unread:0,mentions:0};
  toggle.dataset.alert=alert.mentions?"mention":alert.unread?"unread":"none";
  badge.hidden=!alert.unread;
  badge.textContent=alert.mentions?"@":alert.unread>9?"9+":String(alert.unread);
  const suffix=alert.mentions?" · "+alert.mentions+(alert.mentions===1?" mention":" mentions"):alert.unread?" · "+alert.unread+" unread":"";
  toggle.setAttribute("aria-label",(panel.hidden?"Open ":"Close ")+roomTitle+suffix);
  if(rpgRoom)renderRpgChatAlert(document,alert,(overlayVisible?"Chat on":"Chat off")+suffix,{showHud:overlayVisible});
  const statusText=suffix?roomTitle+suffix:"";
  if(announcement.textContent!==statusText)announcement.textContent=statusText;
 }
 const atLatest=()=>list.scrollHeight-list.scrollTop-list.clientHeight<40;
 function recordSeen(){
  localSeen=chatSeen(lastMessages,readSeen());
  try{localStorage.setItem(seenKey(),JSON.stringify(localSeen));}catch{}
 }
 if(rpgRoom)list.addEventListener("scroll",()=>{
  if(user&&chatInteractive&&!panel.hidden&&!document.hidden&&view==="chat"&&rulesStatus?.accepted&&atLatest()&&lastFeed===JSON.stringify([currentStaff,lastMessages])){
   recordSeen();showUnread();
  }
 },{passive:true});
 const refresh=()=>{const u=user;if(u&&!busy&&!document.hidden)load().then(()=>{if(u===user&&!panel.hidden&&!moderation.hidden&&moderation.open)return loadReports();}).catch(error=>{if(u===user&&!panel.hidden)show(error);});};
 function queueLiveUpdate(u){
  clearTimeout(pushTimer);
  pushTimer=setTimeout(async()=>{
   if(u!==user||document.hidden)return;
   if(busy){queueLiveUpdate(u);return;}
   if(inFlight?.user===u)try{await inFlight.promise;}catch{}
   if(u!==user||document.hidden)return;
   if(busy){queueLiveUpdate(u);return;}
   refresh();
  },65);
 }

 function insertToken(text){
  if(draft.disabled||panel.hidden)return;
  const start=draft.selectionStart??draft.value.length,end=draft.selectionEnd??start;
  const left=draft.value.slice(0,start),right=draft.value.slice(end);
  const insert=(left&&!/\s$/.test(left)?" ":"")+text+" ";
  if(chatMessageLength(left+insert+right)>CHAT_MESSAGE_LIMIT)return;
  draft.setRangeText(insert,start,end,"end");draft.dispatchEvent(new Event("input"));if(view!=="chat")setView("chat",false);draft.focus();
 }
 window.addEventListener("storage",event=>{
  if(user&&event.key===seenKey())showUnread();
  if(user&&universalActive&&event.key===channelsKey()){
   selectedChannels=readChannels();syncChannels();lastMessages=filterChatChannels(lastMessages,selectedChannels,rpgRoom?"rpg":"website");arrivalFeed=null;lastFeed="";list.replaceChildren(...lastMessages.map(row));showUnread();load(true).catch(show);
  }
 });
 const overlayKey=()=>"ptg-rpg-chat-overlay:"+user?.uid;
 function setRpgOverlayVisible(visible){
  overlayVisible=visible;
  try{localStorage.setItem(overlayKey(),visible?"on":"off");}catch{}
 }
 function focusRpgComposer(){
  if(!chatInteractive||!panel.open)return;
  if(view==="rules"){rulesTitle.focus();return;}
  if(view!=="chat")return;
  if(rulesStatus?.accepted===true&&!draft.disabled){
   draft.focus();return;
  }
  if(rulesStatus){list.focus();return;}
  // First open may still be checking rules. Don't steal focus if the player
  // navigates away from the title or closes chat before that finishes.
  load().then(()=>{
   if(!chatInteractive||!panel.open||document.activeElement!==title)return;
   if(view==="rules"){rulesTitle.focus();return;}
   if(view==="chat"&&rulesStatus?.accepted===true)(draft.disabled?list:draft).focus();
  }).catch(show);
 }
 function setRpgMode(interactive,{fromMenu=false}={}){
  const mobile=mobileChat();
  const mode=rpgChatCornerState({enabled:overlayVisible||(fromMenu&&mobile),inGame:!!gameScreen&&!gameScreen.hidden,signedIn:!!user,interactive});
  if(interactive&&(mode!=="chat"||document.querySelector("dialog[open]:not(#ptg-global-chat-panel)")))return false;
  const wasInteractive=chatInteractive;
  chatInteractive=mode==="chat";
  panel.dataset.rpgMode=mode;
  panel.hidden=mode==="hidden";
  refreshDock();
  list.inert=!interactive;
  modeButton.textContent=interactive?(mobile?"Close":"Gaming mode"):"Chat mode";
  modeButton.title=mobile?"Back to the game":interactive?"D-pad Right: back to the game":"D-pad Right: type and browse chat";
  toggle.setAttribute("aria-expanded",String(!panel.hidden));
  closeReport(false);closeDirect(false);
  if(interactive){
   document.exitPointerLock?.();
   setView("chat",false);
   if(!panel.open)panel.showModal();
   title.focus();
  }else{
   if(panel.open)panel.close();
   view="chat";panel.dataset.chatView=view;chat.hidden=false;settings.hidden=rules.hidden=shortcuts.hidden=actionView.hidden=true;
   lastFeed="";
   if(wasInteractive&&!gameScreen?.hidden)document.getElementById("world-canvas")?.focus({preventScroll:true});
  }
  showUnread();
  if(user&&!panel.hidden)load().catch(show);
  return true;
 }
 function setOpen(open){
  if(rpgRoom){setRpgMode(open);return;}
  panel.hidden=!open;
  toggle.setAttribute("aria-expanded",String(open));position.resize();showUnread();
  if(open){setView("chat",false);title.focus();if(user)load().catch(show);}
  else{closeReport(false);closeDirect(false);toggle.focus();}
 }
 if(rpgRoom){
  panel.addEventListener("cancel",e=>{e.preventDefault();setRpgMode(false);});
  panel.addEventListener("click",e=>{
   if(!chatInteractive)return;
   const r=panel.getBoundingClientRect();
   if(e.target===panel&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))setRpgMode(false);
  });
  panel.addEventListener("close",()=>{if(chatInteractive&&!panel.open)setRpgMode(false);});
  panel.addEventListener("ptg-rpg-chat-visibility",e=>{
   if(!user||!gameScreen||gameScreen.hidden)return;
   setRpgOverlayVisible(!overlayVisible);
   setRpgMode(false);e.preventDefault();
  });
  panel.addEventListener("ptg-rpg-chat-mode",e=>{if(setRpgMode(!chatInteractive))e.preventDefault();});
  panel.addEventListener("ptg-rpg-chat-compose",e=>{
   if(!user||!gameScreen||gameScreen.hidden||document.querySelector("dialog[open]:not(#ptg-global-chat-panel)"))return;
   if(!overlayVisible)setRpgOverlayVisible(true);
   if(!setRpgMode(true))return;
   focusRpgComposer();e.preventDefault();
  });
  panel.addEventListener("ptg-rpg-chat-settings",e=>{
   if(!chatInteractive||!rulesStatus?.accepted||view!=="chat")return;
   setView("settings");e.preventDefault();
  });
  panel.addEventListener("ptg-rpg-chat-mobile-menu",e=>{if(mobileChat()&&setRpgMode(true,{fromMenu:true}))e.preventDefault();});
  if(gameScreen)new MutationObserver(()=>{
   setRpgMode(false);
  }).observe(gameScreen,{attributes:true,attributeFilter:["hidden"]});
  document.addEventListener("fullscreenchange",()=>{
   if(chatInteractive)setRpgMode(false);
   (document.fullscreenElement||document.body).append(widget);
  });
 }
 // Keep text input and focus navigation from also reaching gameplay listeners.
 for(const type of ["keydown","keyup"])widget.addEventListener(type,e=>{
  if(e.key==="Escape"&&!panel.hidden&&type==="keydown"){
   e.preventDefault();if(!direct.hidden)closeDirect();else if(!report.hidden)closeReport();else if(view!=="chat"&&rulesStatus?.accepted)setView("chat");else setOpen(false);
  }
  e.stopPropagation();
 });
 document.addEventListener("visibilitychange",refresh);
 if(rpgRoom)window.addEventListener("focus",refresh);
 function closeReport(refocus=true){
  const back=reportReturn;pendingReport=reportReturn=null;report.hidden=true;
  if(refocus){setView("chat",false);if(back?.isConnected)back.focus();else list.focus();}
 }
 function closeDirect(refocus=true){
  const back=directReturn;pendingDirect=directReturn=null;direct.hidden=true;directReason.value="";
  if(refocus){setView("chat",false);if(back?.isConnected)back.focus();else list.focus();}
 }
 async function call(path,body,expected=user){
  if(!expected)throw Error("Sign in to use Global Chat.");
  const token=await expected.getIdToken();
  if(expected!==user)throw Error("Sign in again.");
  const endpoint=rpgRoom?path.replace(/^\/chat(?=\/|$)/,"/rpg-chat"):path;
  let response;
  const query=new URLSearchParams();
  if(!body&&prefersUnfiltered())query.set("profanity","off");
  if(!body&&path==="/chat")query.set("sources",selectedChannels.join(","));
  try{response=await fetch(API+endpoint+(query.size?"?"+query:""),{cache:"no-store",headers:{Authorization:"Bearer "+token,...(body?{"Content-Type":"application/json"}:{})},...(body?{method:"POST",body:JSON.stringify(body)}:{})});}
  catch(error){if(useLocalChat)throw Error("Start the local service in VS Code: node scripts/community-local-server.mjs");throw Error("Could not connect to hosted chat. Try again shortly.");}
  const data=await response.json().catch(()=>null);
  if(expected!==user)throw Error("Sign in again.");
  if(!response.ok)throw Error(chatRequestError(response.status,data?.error,useLocalChat));
  return data;
 }
 function row(m){
  const li=el("li");if(m.source)li.dataset.chatSource=m.source;const meta=el("span",m.own?"You · "+m.name:m.name), time=el("time");
  time.dateTime=new Date(m.created).toISOString();time.textContent=new Date(m.created).toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"});
  const content=el("p");content.dir="auto";
  for(const part of chatMessageParts(m.body)){
   if(part.type==="tag"){
    const link=el("a",part.text);link.href=new URL("../"+part.path,import.meta.url);
    link.className="gc-tag";link.title=part.label;
    if(rpgRoom){link.target="_blank";link.rel="noopener";}
    content.append(link);
   }else if(part.type==="mention"){
    const mention=el("span",part.text);mention.className="gc-mention";
    if(part.code===ownCode)mention.classList.add("gc-mention-self");
    content.append(mention);
   }else content.append(document.createTextNode(part.text));
  }
  const details=el("details");details.className="gc-row-menu";
  const more=el("summary","⋯");more.setAttribute("role","button");more.setAttribute("aria-label","Message actions for "+m.name);
  if(rpgRoom)more.dataset.controllerKey="chat-message-"+m.id;
  const action=el("div");action.className="gc-actions";details.append(more,action);
  details.addEventListener("toggle",()=>{if(details.open)for(const other of list.querySelectorAll(".gc-row-menu[open]"))if(other!==details)other.open=false;});
  if(m.own){action.append(button("Delete",()=>mutate(async()=>{
   await call("/chat/delete",{id:m.id});notice("Message deleted.");if(list.contains(document.activeElement))list.focus();await load(true);
  })));}
  else{
   const openReport=button("Report",()=>{
    closeDirect(false);pendingReport=m.id;reportReturn=openReport;reason.selectedIndex=0;report.hidden=false;setView("action",false);reason.focus();
   });
   const code=m.mentionCode||memberCode(m.name);if(code)action.append(button("Mention",()=>{details.open=false;insertToken("@"+code);}));
   action.append(openReport,button("Block",()=>mutate(async()=>{
    await call("/chat/block",{target:m.actor});notice("Member blocked.");if(list.contains(document.activeElement))list.focus();await load(true);
   })));
   if(currentStaff){
    const muteButton=button("Mute",()=>{
     closeReport(false);pendingDirect=m.id;directReturn=muteButton;direct.hidden=false;
     directCaption.textContent="Chat mute for "+m.name+". They can still use the site and play games.";
     directReason.value="";directLength.selectedIndex=0;setView("action",false);directReason.focus();
    });
    action.append(muteButton);
   }
  }
  const top=el("div");top.className="gc-meta";if(rpgRoom){const portrait=rpgChatPortrait(document,m.portrait);top.append(portrait);void enhanceRpgChatPortrait(document,portrait,m.portrait);}if(m.source&&CHAT_CHANNELS[m.source]){const sourceTag=el("span","["+CHAT_CHANNELS[m.source]+"]");sourceTag.className="gc-source-tag";sourceTag.dataset.source=m.source;top.append(sourceTag);}top.append(meta,time,details);
  li.append(top,content);return li;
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
  for(const b of tagButtons.children)b.disabled=draft.disabled;
 }
 let inFlight=null;
 async function load(force=false){
  const u=user, ticket=current;
  if(inFlight?.user===u){if(!force)return inFlight.promise; await inFlight.promise; if(u!==user)return;}
  const work=(async()=>{
   const data=await call("/chat",null,u);
   if(u!==user||ticket!==current)return;
   const modeChanged=universalActive!==(data.universal===true);
   universalActive=data.universal===true;roomTitle=universalActive?"Universal Chat":rpgRoom?"Axolotl RPG Chat":"Global Chat";title.textContent=roomTitle;widget.setAttribute("aria-label",roomTitle);syncChannels();universalRule.hidden=!universalActive;
   if(modeChanged){lastFeed="";arrivalFeed=null;localSeen={};}
   if(universalActive)data.messages=filterChatChannels(data.messages,selectedChannels,rpgRoom?"rpg":"website");
   if(liveSiteChat&&!rpgRoom)widget.hidden=false;
   lastMessages=data.messages;ownCode=data.mentionCode||memberCode(data.name);
   if(rpgRoom){
    const arrival=rpgChatArrival(arrivalFeed,lastMessages,ownCode);arrivalFeed=lastMessages;
    if(arrival&&data.rules?.accepted&&!gameScreen?.hidden&&!document.hidden)document.dispatchEvent(new CustomEvent("ptg-rpg-chat-ping",{detail:arrival}));
    if(!panel.hidden&&!chatInteractive&&!document.hidden){
     const rows=data.rules?.accepted?lastMessages.slice(-8):[];
     const key=JSON.stringify(rows);
     if(lastFeed!==key){
      currentStaff=false;
      if(rows.length)list.replaceChildren(...rows.map(row));
      else{const empty=el("li",data.rules?.accepted?"No messages yet.":"Switch to Chat mode to read chat.");empty.className="gc-empty";list.replaceChildren(empty);}
      list.scrollTop=list.scrollHeight;lastFeed=key;
     }
    }
   }
   if(panel.hidden||document.hidden||rpgRoom&&!chatInteractive){showUnread();return;}
   currentStaff=data.staff===true;
   identity.textContent=(universalActive?"Posting from "+(rpgRoom?"Axolotl RPG":"Website")+" as ":"Posting as ")+data.name+(ownCode?" · @"+ownCode:"")+(useDemoChat?" (demo)":"");
   const previousAcceptance=rulesStatus?.accepted;
   form.hidden=false;mute=data.mute;rulesStatus=data.rules;filter.disabled=data.profanityLocked!==false;filter.checked=data.profanity!==false;filterNote.textContent=filter.disabled?"Always on for minors and accounts without a confirmed adult age.":"";screeningRule.hidden=data.screening!==true;
   if(rulesStatus?.accepted===false&&view!=="rules")setView("rules");
   else if(rulesStatus?.accepted&&previousAcceptance===false&&view==="rules")setView("chat",false);
   else if(previousAcceptance!==rulesStatus?.accepted)setView(view,false);
   const feed=JSON.stringify([currentStaff,data.messages]);
   if(lastFeed!==feed&&(force||!list.contains(document.activeElement)||list===document.activeElement)&&report.hidden&&direct.hidden){
    const keepBottom=atLatest();
    const rows=data.messages.map(row);
    if(!rows.length){const empty=el("li","No messages yet.");empty.className="gc-empty";rows.push(empty);}
    list.replaceChildren(...rows);
    if(keepBottom||!lastFeed)list.scrollTop=list.scrollHeight;
    lastFeed=feed;
   }
   if(lastFeed===feed&&view==="chat"&&rulesStatus?.accepted&&(!rpgRoom||atLatest()))recordSeen();
   showUnread();
   if(state.dataset.kind==="error"||state.dataset.kind==="loading")notice();
   updateComposer();
   blocked.hidden=false;moderation.hidden=!data.staff;
   const blockKey=JSON.stringify(data.blocks);
   if(blockKey!==lastBlocks){
    blockedList.replaceChildren(...data.blocks.map(b=>{
     const li=el("li",b.name+" ");li.append(button("Unblock",()=>mutate(async()=>{
      await call("/chat/block",{target:b.id,remove:true});notice("Member unblocked.");await load();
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
 accept.onclick=async()=>{
  let acceptedNow=false;
  await mutate(async()=>{
   if(!rulesStatus||rulesStatus.accepted)return;
   await call("/chat/rules",{version:rulesStatus.version,accept:true});
   notice("Chat Rules accepted.");await load(true);acceptedNow=true;
  });
  // mutate reenables the composer in its finally block.
  if(acceptedNow&&(!rpgRoom||chatInteractive)&&!panel.hidden&&view==="chat"&&!draft.disabled&&
     [document.body,accept,title,rulesTitle].includes(document.activeElement))draft.focus();
 };
 form.onsubmit=e=>{
  e.preventDefault();const body=draft.value.trim();if(!body||overLimit())return;
  mutate(async()=>{const result=await call("/chat",{id:crypto.randomUUID(),body});draft.value="";draft.setCustomValidity("");if(result.held){state.dataset.kind="info";state.textContent=result.autoMuted?"Message held. Repeated targeted harassment: chat posting paused for 15 minutes.":"Message held for moderator review. It hasn’t been posted.";}else notice("Message sent.");await load();draft.focus();});
 };
 direct.onsubmit=e=>{e.preventDefault();const id=pendingDirect,reason=directReason.value.trim();
  if(!id||!reason||!currentStaff)return;
  mutate(async()=>{
   await call("/chat/moderation",{id,action:"mute",reason,durationMinutes:Number(directLength.value)});
   closeDirect();notice("Chat mute applied.");await load(true);
   if(moderation.open)await loadReports();
  });
 };
 report.onsubmit=e=>{e.preventDefault();const id=pendingReport;if(!id)return;mutate(async()=>{
  await call("/chat/report",{id,reason:reason.value});closeReport();notice("Report sent privately to moderators.");
 });};
 async function loadReports(){
  const {reports}=await call("/chat/moderation");if(moderation.hidden||!moderation.open)return;
  queue.replaceChildren(...reports.map(r=>{
   const item=el("li"),author=el("strong",(r.source&&CHAT_CHANNELS[r.source]?"["+CHAT_CHANNELS[r.source]+"] ":"")+r.name+" · "+(r.held?"Held for review":r.count+" report"+(r.count===1?"":"s")));
   const body=el("p",r.body), labels=el("p",r.reasons);
   const modReason=el("input");modReason.maxLength=220;modReason.placeholder="Reason shown to this member";
   const duration=el("select");for(const [min,name] of [[15,"15 minutes"],[60,"1 hour"],[1440,"24 hours"],[10080,"7 days"]]){
    const opt=el("option",name);opt.value=String(min);duration.append(opt);
   }
   const why=el("label","Mute reason");why.append(modReason);
   const howLong=el("label","Mute duration");howLong.append(duration);
   const actionButtons=el("div");actionButtons.className="gc-actions";
   for(const [action,label] of (r.held?[["approve","Approve"],["hide","Reject"]]:[["dismiss","Dismiss"],["hide","Hide"],["mute","Mute"],["hide-mute","Hide and mute"]])){
    if(r.own&&(action==="mute"||action==="hide-mute"))continue;
    actionButtons.append(button(label,()=>mutate(async()=>{
     const data={id:r.id,action};if(action==="mute"||action==="hide-mute"){
      data.reason=modReason.value.trim();data.durationMinutes=Number(duration.value);
      if(!data.reason){modReason.focus();throw Error("Enter a reason that the member will see.");}
     }
     await call("/chat/moderation",data);notice("Moderation applied.");await loadReports();await load(true);
    })));
   }
   item.append(author,body,labels);
   if(!r.own&&!r.held)item.append(why,howLong);
   item.append(actionButtons);return item;
  }));
  if(!reports.length)queue.append(el("li","No open reports."));
 }
 onAuthStateChanged(auth,u=>{
  current++;user=u;universalActive=false;selectedChannels=readChannels();syncChannels();universalRule.hidden=true;lastFeed=lastBlocks="";lastMessages=[];ownCode=null;localSeen={};arrivalFeed=null;
  clearInterval(timer);timer=null;clearTimeout(pushTimer);stopStream?.();stopStream=null;streamLive=false;
  appearance.setAccount(u?.uid,useDemoChat?u?.tier||"bubbles":u&&membership?.uid===u.uid?membership.tier:"bubbles");
  showUnread();mute=rulesStatus=null;setView("chat",false);updateComposer();
  widget.hidden=liveSiteChat&&!rpgRoom||!u&&!isLocalCommunity;signInLink.hidden=!!u;chat.hidden=!u;
  if(!u&&!rpgRoom&&!panel.hidden)setOpen(false);
  if(rpgRoom){
   overlayVisible=true;
   try{if(u)overlayVisible=localStorage.getItem(overlayKey())!=="off";}catch{}
  }
  list.replaceChildren();blockedList.replaceChildren();queue.replaceChildren();identity.textContent="";
  currentStaff=false;closeReport(false);closeDirect(false);form.hidden=blocked.hidden=moderation.hidden=muted.hidden=true;draft.value="";draft.setCustomValidity("");screeningRule.hidden=true;filter.checked=true;filter.disabled=true;filterNote.textContent="";
  state.dataset.kind="loading";state.textContent=u?"Connecting…":"Sign in to use Global Chat.";
  if(rpgRoom)setRpgMode(false);
  position.resize();refresh();
  if(u)timer=setInterval(()=>{if(!streamLive)refresh();},rpgRoom?4500:9000);
  if(u&&useLocalChat)stopStream=watchChatEvents({
   url:API+(rpgRoom?"/rpg-chat/events":"/chat/events"),
   getToken:()=>u.getIdToken(),onChange:()=>queueLiveUpdate(u),
   onState:connected=>{if(user===u)streamLive=connected;}
  });
 });
 widget.hidden=true;
}
if(window.top!==window.self&&!rpgRoom){/* Chat is in the outer site, not its embedded content. */}
else if(useDemoChat){
 mount(localCommunityAuth,onLocalCommunityAuth);
}else if(liveSiteChat||isLocalCommunity||location.protocol==="https:"&&location.hostname===PREVIEW_HOST){
 Promise.all([import("./firebase.js"),import("https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js")]).then(([{auth},{onAuthStateChanged}])=>{
  mount(auth,onAuthStateChanged,apply=>{
   Promise.all([import("./staff-membership.js"),import("./membership-presentation.mjs")]).then(([{watchSelfMembership},{currentTier}])=>{
    watchSelfMembership(state=>apply({uid:state.uid,tier:state.ready&&state.active?currentTier(state):"bubbles"}));
   }).catch(()=>{});
  });
 }).catch(()=>{});
}
