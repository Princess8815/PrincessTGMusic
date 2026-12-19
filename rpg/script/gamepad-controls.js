import {l3Press} from "./quick-wheel-input.js";
import {endRpgChatMode,toggleRpgChatMode} from "./quick-wheel.js?v=chat-corner-2-chat-return-1";
import {showConsoleKeyboard,showConsoleColor} from "./console-keyboard.js?v=chat-keyboard-4";
import {rotateFurnitureHotbar} from "./construction.js";
// Standard Gamepad API layout: Xbox and DualShock/DualSense share these indices.
export const BUTTON=Object.freeze({a:0,b:1,x:2,y:3,lb:4,rb:5,lt:6,rt:7,view:8,start:9,ls:10,rs:11,up:12,down:13,left:14,right:15});
const CHAT_DIALOG="ptg-global-chat-panel",CHAT_COMPOSE=".gc-form input",CHAT_SEND=".gc-form button[type=submit]";
export function rpgChatKeyboardAction(edge){
 return edge(BUTTON.b)||edge(BUTTON.start)?"game":edge(BUTTON.y)?"send":null;
}
export function rpgChatPadAction(edge,{composer=false}={}){
 return edge(BUTTON.b)?"back":composer&&edge(BUTTON.up)?"settings":edge(BUTTON.x)||(composer&&edge(BUTTON.a))?"type":edge(BUTTON.y)?"send":null;
}
const rpgChatSettings=root=>!root.dispatchEvent(new Event("ptg-rpg-chat-settings",{cancelable:true}));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function stickVector(x=0,y=0,dead=.22){const len=Math.hypot(x,y);if(!Number.isFinite(len)||len<=dead)return [0,0];const strength=clamp((len-dead)/(1-dead),0,1);return [x/len*strength,y/len*strength];}
export function movementDirections(x,y,yaw=0){if(!Number.isFinite(x)||!Number.isFinite(y)||Math.hypot(x,y)<.001)return [];const c=Math.cos(yaw),s=Math.sin(yaw),angle=Math.atan2(x*s+y*c,x*c-y*s);const i=(Math.round(angle/(Math.PI/4))+8)%8;return [["d"],["d","s"],["s"],["a","s"],["a"],["a","w"],["w"],["d","w"]][i];}
export function navDirection(x,y){if(Math.hypot(x,y)<.38)return null;return Math.abs(x)>Math.abs(y)?[Math.sign(x),0]:[0,Math.sign(y)];}
export function nextSpatial(rects,index,dx,dy){const a=rects[index];if(!a)return 0;let best=-1,score=Infinity;for(let i=0;i<rects.length;i++){if(i===index)continue;const b=rects[i],x=b.x-a.x,y=b.y-a.y,forward=x*dx+y*dy,side=Math.abs(x*dy-y*dx);if(forward<3)continue;const n=forward+side*3+side*side/Math.max(forward,1);if(n<score){score=n;best=i;}}return best;}
// Move by rendered rows in menus with controls of different widths.
export function pauseGridStep(rects,index,dx,dy){
 const a=rects[index];if(!a)return -1;
 const x=r=>(r.left+r.right)/2,y=r=>(r.top+r.bottom)/2;
 const overlap=(a,b,c,d)=>Math.min(b,d)-Math.max(a,c);
 let best=-1,primary=Infinity,secondary=Infinity;
 for(let i=0;i<rects.length;i++){
  if(i===index)continue;
  const b=rects[i],sx=x(b)-x(a),sy=y(b)-y(a);
  const forward=dx?sx*dx:sy*dy;
  if(forward<3)continue;
  // A horizontal input never leaves the current row, even at its edges.
  if(dx&&overlap(a.top,a.bottom,b.top,b.bottom)<=0)continue;
  if(dy&&overlap(a.top,a.bottom,b.top,b.bottom)>0)continue;
  const cross=dx?Math.abs(sy):Math.abs(sx);
  if(forward<primary-2||(Math.abs(forward-primary)<=2&&cross<secondary)){
   best=i;primary=forward;secondary=cross;
  }
 }
 return best;
}
// Settings are forms, not spatial grids. Up/down follows the visible
// form controls in document order even when a checkbox sits far to one side.
export function settingsStep(controls,current,dy){
 const index=controls.indexOf(current);
 if(!dy||index<0)return null;
 return controls[index+Math.sign(dy)]??null;
}
export const MENU_TABS=[["map-dialog","open-map","Map"],["inventory-dialog","open-inventory","Inventory"],["skills-dialog","open-skills","Skills"],["quest-dialog","quest-open","Quests"],["achievements-dialog","open-achievements","Achievements"],["messages-dialog","open-messages","Messages"],["weather-dialog","weather-open","Forecast"],["service-dialog","open-production","Crafting"],["combat-settings-dialog","open-combat-settings","Combat"],["rpg-wiki-dialog","open-rpg-wiki","Wiki"],["options-dialog","game-options","Options"]];
export function nextMenuTab(id,direction){const i=MENU_TABS.findIndex(p=>p[0]===id);return MENU_TABS[((i<0?0:i+direction)+MENU_TABS.length)%MENU_TABS.length][0];}
const panels=MENU_TABS;
function tabPanel(d){return !!d&&panels.some(p=>p[0]===d.id)&&(d.id!=="service-dialog"||d.dataset.station==="portable");}
export function calcControllerScope(root){
 return root?.matches?.("[data-calc-pad-picker]")===true||
  root?.id==="rpg-wiki-dialog"&&!!root.querySelector("#rpg-wiki-calculator:not([hidden]) .combat-calc");
}
// The Wiki header and gamepad help are outside this scrollport. Use its
// actual geometry, including when the help changes height on a narrow screen.
function revealWikiControl(control){
 const scroller=control?.closest(".rpg-wiki-scroll");
 if(!scroller)return false;
 const view=scroller.getBoundingClientRect(),field=control.getBoundingClientRect(),pad=8;
 if(field.top<view.top+pad)scroller.scrollTop+=field.top-view.top-pad;
 else if(field.bottom>view.bottom-pad)scroller.scrollTop+=field.bottom-view.bottom+pad;
 return true;
}
function calcNumber(control){
 return control?.matches(".combat-calc input[type=number],.combat-calc input[type=range]")===true;
}
// Calculator movement follows rendered rows and columns, not the order of fields.
// Wide controls (e.g. selectors) keep the last horizontal lane for the next row.
export function calculatorDirection(rects,index,dx,dy,anchor){
 const from=rects[index];if(!from||(!dx&&!dy))return -1;
 const cx=r=>(r.left+r.right)/2,cy=r=>(r.top+r.bottom)/2;
 const lane=Number.isFinite(anchor)?anchor:cx(from);
 const candidates=[];
 for(const [i,to] of rects.entries()){
  if(i===index)continue;
  const verticalOverlap=Math.min(from.bottom,to.bottom)-Math.max(from.top,to.top);
  const minHeight=Math.min(from.bottom-from.top,to.bottom-to.top);
  if(dx){
   const forward=(cx(to)-cx(from))*Math.sign(dx);
   if(forward>2&&verticalOverlap>=Math.min(6,minHeight*.3)){
    candidates.push({i,score:forward+2*Math.abs(cy(to)-cy(from))});
   }
   continue;
  }
  // Slightly staggered controls in one row never count as vertical neighbors.
  const forward=(cy(to)-cy(from))*Math.sign(dy);
  if(forward<=2||verticalOverlap>Math.min(5,minHeight*.2))continue;
  const gap=Math.max(0,dy>0?to.top-from.bottom:from.top-to.bottom);
  const laneGap=Math.max(0,to.left-lane,lane-to.right);
  candidates.push({i,gap,laneGap,centerGap:Math.abs(cx(to)-lane)});
 }
 if(dx)return candidates.sort((a,b)=>a.score-b.score||a.i-b.i)[0]?.i??-1;
 if(!candidates.length)return -1;
 const nearest=Math.min(...candidates.map(r=>r.gap));
 return candidates.filter(r=>r.gap<=nearest+12).sort((a,b)=>
  a.laneGap-b.laneGap||a.centerGap-b.centerGap||a.gap-b.gap||a.i-b.i)[0].i;
}
function calculatorRect(control){
 const rect=control.getBoundingClientRect();
 // Work in the original content coordinates so the fixed header cannot
 // become a neighbor just because the list underneath it has scrolled.
 const offset=control.closest(".rpg-wiki-scroll")?.scrollTop??0;
 return {left:rect.left,right:rect.right,top:rect.top+offset,bottom:rect.bottom+offset};
}
export function clampControlNumber(value,min,max){
 return clamp(Number.isFinite(value)?value:0,min,max);
}
const focusable='button,select,input:not([type="hidden"]),textarea,a[href],.gc-row-menu > summary,[tabindex]:not([tabindex="-1"])';
const slots='.inventory-slot,.bank-slot,.trade-tile,[data-controller-slot]';
const menus='#rpg-item-context,#bank-item-context,[role="menu"]';
const visible=e=>e instanceof HTMLElement&&!e.disabled&&(e.getAttribute("aria-disabled")!=="true"||e.matches(".trade-tile,.bank-deposit-all"))&&!e.closest("[hidden],[inert]")&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=="hidden";
const center=e=>{const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};};
const voiceReplay=d=>d?.querySelector(".quest-voice-controls:not([hidden]) [data-quest-voice-replay]:not(:disabled)");
const activeDialog=()=>Array.from(document.querySelectorAll("dialog[open]")).at(-1)??null;
const press=id=>document.getElementById(id)?.click();
function closeDialog(d){if(!d?.open)return true;if(typeof d.requestClose==="function")d.requestClose();else if(d.dispatchEvent(new Event("cancel",{cancelable:true})))d.close();return !d.open;}
function context(e){const p=center(e);e.dispatchEvent(new MouseEvent("contextmenu",{bubbles:true,cancelable:true,clientX:p.x,clientY:p.y,button:2}));}
// Only actual sub-tabs qualify. Quantity buttons, camera toggles and item
// actions are deliberately excluded.
export const SUBMENU_GROUPS=".inventory-subtabs,.rpg-option-tabs,.rpg-map-tabs,.production-tabs,[data-rpg-submenus]";
export function nextSubmenuIndex(length,selected,direction){
 return length<2?-1:((selected<0?(direction>0?-1:0):selected)+direction+length)%length;
}
export function submenuButtons(root,visibleButton=visible){
 for(const group of root.querySelectorAll(SUBMENU_GROUPS)){
  const buttons=[...group.querySelectorAll("button[aria-pressed],button[aria-selected]")].filter(visibleButton);
  if(buttons.length>1)return buttons;
 }
 return [];
}
export class GamepadControls{
 constructor(game){
  this.game=game;this.keys=new Set();this.l3Since=null;this.previous=[];this.index=null;this.active=false;this.last=0;this.nextNav=0;this.navKey="";this.focus=null;this.scope=null;this.focusKey=null;this.contextKey=null;this.cursor=null;this.fishingKey=null;this.ps=false;
  try{const stamp=Number(sessionStorage.getItem("ptg:rpg-controller-launch"));this.launchHandoff=stamp>0&&Date.now()-stamp<15000;sessionStorage.removeItem("ptg:rpg-controller-launch");}catch{}
  this.status=document.createElement("div");this.status.className="rpg-controller-status";this.status.hidden=true;this.status.setAttribute("role","status");(game.screen.querySelector(".game-bottom")??game.screen).append(this.status);
  this.help=document.createElement("div");this.help.className="rpg-controller-menu-help";this.help.hidden=true;document.body.append(this.help);
  this.cursorEl=document.createElement("div");this.cursorEl.className="rpg-controller-cursor";this.cursorEl.hidden=true;document.body.append(this.cursorEl);
  window.addEventListener("gamepadconnected",()=>this.detect());window.addEventListener("gamepaddisconnected",e=>{if(e.gamepad.index===this.index)this.disconnect();});
  window.addEventListener("blur",()=>this.suspend());document.addEventListener("visibilitychange",()=>{if(document.hidden)this.suspend();});
  for(const event of ["pointerdown","keydown"])document.addEventListener(event,e=>{if(e.isTrusted&&!(event==="keydown"&&["F7","PrintScreen"].includes(e.key))){this.active=false;this.keys.clear();this.clearFocus();this.help.hidden=true;this.status.hidden=true;document.body.classList.remove("rpg-controller-active");}},true);
  this.installMenuTabs();requestAnimationFrame(t=>this.poll(t));
 }
 installMenuTabs(){for(const [id] of panels){const d=document.getElementById(id);if(!d)continue;const nav=document.createElement("nav");nav.className="rpg-menu-tabs";nav.setAttribute("aria-label","Game menu tabs");nav.hidden=true;const left=document.createElement("span"),right=document.createElement("span");left.className=right.className="rpg-menu-bumper";left.textContent="LB / L1";right.textContent="RB / R1";nav.append(left);for(const [target,,label] of panels){const b=document.createElement("button");b.type="button";b.textContent=label;b.dataset.menuTab=target;if(id===target)b.setAttribute("aria-current","page");b.onclick=()=>this.openPanel(target);nav.append(b);}nav.append(right);d.prepend(nav);const sync=()=>{nav.hidden=!this.game.active||!d.open||!tabPanel(d);d.classList.toggle("rpg-tabbed-menu",!nav.hidden);if(id==="rpg-wiki-dialog"&&!nav.hidden){const active=nav.querySelector("[aria-current=page]"),outer=nav.getBoundingClientRect(),inner=active?.getBoundingClientRect();if(inner&&(inner.left<outer.left||inner.right>outer.right))nav.scrollLeft+=(inner.left+inner.right-outer.left-outer.right)/2;}};new MutationObserver(sync).observe(d,{attributes:true,attributeFilter:["open","data-station"]});sync();}}
 detect(){let pads=[];try{pads=Array.from(navigator.getGamepads?.()??[]).filter(p=>p?.connected&&p.mapping==="standard");}catch{}return pads.find(p=>p.index===this.index)??pads[0]??null;}
 suspend(){this.l3Since=null;this.game.combat?.cancelBowDraw();this.keys.clear();if(this.game.developer)this.game.developer.pad=null;this.releaseFishing();this.resumeInput=true;this.navKey="";this.clearFocus();}
 disconnect(){this.suspend();this.index=null;this.active=false;this.status.hidden=true;this.help.hidden=true;document.body.classList.remove("rpg-controller-active");}
 activate(pad){this.active=true;this.ps=/dualshock|dualsense|playstation|sony|054c/i.test(pad.id);document.body.classList.add("rpg-controller-active");this.status.hidden=true;this.game.mobile?.setInput(this.ps?"playstation":"xbox");}
 labels(){return this.ps?{a:"Cross",b:"Circle",x:"Square",y:"Triangle",lb:"L1",rb:"R1",lt:"L2",rt:"R2"}:{a:"A",b:"B",x:"X",y:"Y",lb:"LB",rb:"RB",lt:"LT",rt:"RT"};}
 clearFocus(){this.calcAnchorFocus=null;this.calcAnchorX=undefined;this.focus?.classList.remove("rpg-pad-focus");this.focus=null;this.focusKey=null;this.contextKey=null;this.cursor=null;this.cursorEl.hidden=true;}
 restoreGameplayFocus(doc=document){
  this.clearFocus();this.scope=null;this.navKey="";this.nextNav=0;this.l3Since=null;
  this.keys.clear();this.releaseFishing();this.help.hidden=true;
  doc.body.append(this.help,this.cursorEl);
 }
 primeMenu(root,id){
  if(!this.active||!root||root.hidden)return;
  this.l3Since=null;this.game.desktopMouse?.resumeController();this.clearFocus();this.scope=root;this.navKey="";this.nextNav=0;
  document.body.append(this.help,this.cursorEl);this.help.hidden=true;
  this.setFocus(document.getElementById(id));
 }
 focusTitle(){this.primeMenu(document.querySelector(".home"),"play-button");}
 focusPause(){this.primeMenu(this.game.mobile.actions,"rpg-resume-game");}
 releaseFishing(){if(this.fishingKey){this.game.life?.keys.delete(this.fishingKey);this.fishingKey=null;}if(this.game.life)this.game.life.netPad={x:0,y:0};}
 poll(now){requestAnimationFrame(t=>this.poll(t));const dt=Math.min(.05,Math.max(0,(now-this.last)/1000));this.last=now;const pad=this.detect();
  if(!pad){this.game.tutorial?.openingPadInput?.(null,now);if(this.index!==null)this.disconnect();return;}
  if(this.index!==pad.index){
   const home=document.querySelector(".home"),atTitle=!this.game.active&&!this.game.entering&&home&&!home.hidden&&!activeDialog();
   // Some browsers expose the pad only on its first press. The title may use
   // that press, but a button carried over from the site launcher cannot.
   this.index=pad.index;this.previous=[];this.neutral=Boolean(!atTitle||this.launchHandoff);this.launchHandoff=false;this.resumeInput=false;
   if(atTitle&&!document.hidden&&document.hasFocus()){this.activate(pad);this.focusTitle();}
  }
  const down=pad.buttons.map((b,i)=>i===BUTTON.lt||i===BUTTON.rt?(this.previous[i]?b.value>.30:b.value>.70):!!b.pressed||b.value>.55),edge=i=>down[i]&&!this.previous[i],lx=pad.axes[0]??0,ly=pad.axes[1]??0,rx=pad.axes[2]??0,ry=pad.axes[3]??0;
  const [x,y]=stickVector(lx,ly),[cx,cy]=stickVector(rx,ry,.18);const dpadX=Number(!!down[15])-Number(!!down[14]),dpadY=Number(!!down[13])-Number(!!down[12]);
  // PTGInternet owns B before dialog navigation, including its on-screen keyboard.
  // Keep this escape route even when an embedded page is the active element.
  if(!document.hidden&&edge(BUTTON.b)){
   const internet=document.querySelector("#rpg-computer-dialog[open][data-pc-internet-active]");
   const focus=document.activeElement;
   if(internet&&(document.hasFocus()||(focus?.tagName==="IFRAME"&&internet.contains(focus)))){
    this.previous=down;this.keys.clear();this.clearFocus();this.help.hidden=true;internet.close();return;
   }
  }
  const tvFrameFocus=document.activeElement?.tagName==="IFRAME"&&document.querySelector("#rpg-tv-dialog[open]")?.contains(document.activeElement);
  if(document.hidden||(!document.hasFocus()&&!tvFrameFocus)){if(!this.resumeInput)this.suspend();this.previous=down;return;}
  // An OS capture overlay can steal focus while a stick is held. On return
  // suppress held button edges, but let the sticks move immediately.
  const used=down.some(Boolean)||x||y||cx||cy;if(used&&this.game.idleLogout?.activity?.()===false){this.previous=down;this.keys.clear();return;}
  if(this.neutral){
   // Show prompts for the pad even when its first press is suppressed.
   if(used&&activeDialog()?.id==="willow-tutorial")this.activate(pad);
   this.previous=down;if(!used)this.neutral=false;return;
  }
  if(this.resumeInput){this.previous=down;this.resumeInput=false;}
  if(used&&(!this.active||!["xbox","playstation"].includes(this.game.mobile?.inputKind)))this.activate(pad);
  this.keys.clear();this.releaseFishing();
  if(this.active){try{this.update(now,dt,edge,down,x,y,cx,cy,dpadX,dpadY);}catch(e){console.warn("RPG gamepad input",e);this.keys.clear();}}
  this.previous=down;
 }
 update(now,dt,edge,down,x,y,cx,cy,dpadX=0,dpadY=0){
  const g=this.game,kb=this.chatKeyboard,d=kb?.dialog.open?kb.dialog:activeDialog();
  if(kb?.dialog.open&&!this.chatComposerPanel?.open){kb.apply("game");return;}
  if(d?.televisionInput){this.keys.clear();this.clearFocus();this.help.hidden=true;
   if(edge(BUTTON.b))d.televisionInput.close();else{if(edge(BUTTON.a))d.televisionInput.togglePower();if(edge(BUTTON.y))d.televisionInput.toggleRemote();if(edge(BUTTON.x))d.televisionInput.resumeSound?.();if(edge(BUTTON.rs))d.televisionInput.toggleCaptions?.();if(edge(BUTTON.up))d.televisionInput.tune(1);if(edge(BUTTON.down))d.televisionInput.tune(-1);}return;
  }
  if(d?.dataset?.retroOwnsPad==="1"){this.keys.clear();this.clearFocus();this.help.hidden=true;return;}
 if(d?.id==="willow-tutorial"&&g.tutorial?.demo==="intro"){
   this.clearFocus();this.help.hidden=true;g.tutorial.openingPadInput?.(down[BUTTON.a],now);return;
  }
  if(d?.id==="willow-tutorial"&&(edge(1)||edge(9))){g.tutorial?.advance?.();return;}
  if(d?.dataset?.runeFocusMaze){this.keys.clear();this.clearFocus();this.help.hidden=true;return;}if(g.themeParkGame&&!d){this.keys.clear();this.clearFocus();this.help.hidden=true;g.themeParkGame.controller({x:dpadX||x,y:dpadY||y,edge,down});return;}if(d||!g.active||g.mobile?.menuOpen||g.developer?.active||g.developer?.busy||g.paused())this.l3Since=null;if(g.arcadeRun||d?.id==="ptg-controller-launcher"){this.keys.clear();return;}const stickX=x,stickY=y;if(d||!g.active||g.mobile?.menuOpen||g.developer?.active){x=dpadX||x;y=dpadY||y;}this.status.hidden=!g.active||!!d;const l=this.labels();
  if(d?.id!==CHAT_DIALOG&&d!==this.chatKeyboard?.dialog)this.chatComposerPanel=null;
  if(d&&g.quickWheel?.element===d){this.help.hidden=true;this.clearFocus();g.quickWheel.controller({x:stickX,y:stickY,edge,leftHeld:down[BUTTON.left]});return;}
  if(d?.id==="willow-tutorial"&&g.tutorial?.demo==="intro"){
   this.clearFocus();this.help.hidden=true;g.tutorial.openingPadInput?.(down[BUTTON.a],now);return;
  }
  if(d?.id==="willow-tutorial"&&(edge(1)||edge(9))){g.tutorial.advance?.();return;}
  if(d?.libraryBookInput){
   this.keys.clear();this.clearFocus();this.help.hidden=true;
   if(edge(BUTTON.b))d.libraryBookInput.close();
   else if(edge(BUTTON.lb)||edge(BUTTON.left))d.libraryBookInput.previous();
   else if(edge(BUTTON.rb)||edge(BUTTON.right)||edge(BUTTON.a))d.libraryBookInput.next();
   return;
  }
  if(d?.questTurnInput){
   if(edge(BUTTON.y)){voiceReplay(d)?.click();return;}
   if(edge(1)){this.clearFocus();d.questTurnInput.back();return;}
   if(d.dataset.questTurns==="dialogue"){
    this.keys.clear();this.clearFocus();this.help.hidden=true;
    if(edge(0))d.questTurnInput.forward();
    return;
   }
  }
  if(d?.dataset.puzzleComplete||g.player?.deepGateSequence){this.clearFocus();this.help.hidden=true;return;}
  if(d||!g.active){
   const root=d??document.querySelector(".home");if(!root)return;
   if(this.scope!==root){this.clearFocus();this.scope=root;this.navKey="";this.nextNav=0;if(d){const slot=d.querySelector(d.querySelector(".trade-layout")?"#store-controller-help":"#lodestone-controller-help");(slot??d).append(this.help);d.append(this.cursorEl);}else{document.body.append(this.help,this.cursorEl);}}
   if(d?.spellbookController?.({edge,focus:button=>{if(this.setFocus)this.setFocus(button,false);else button.focus({preventScroll:true});}})){this.help.hidden=true;return;}
   if(d?.id===CHAT_DIALOG&&(edge(BUTTON.right)||edge(BUTTON.start))){this.returnFromRpgChat();return;}
   if(d?.id===CHAT_DIALOG&&this.chatControllerShortcut(d,edge,cy,dt,l))return;
   if(d&&d===this.chatKeyboard?.dialog){

    const action=rpgChatKeyboardAction(edge);
    if(action){this.chatKeyboard.apply(action);return;}
    if(edge(BUTTON.up)&&this.focus?.dataset.chatTopRow==="true"){this.chatKeyboard.apply("settings");return;}
   }
   if(d?.id==="achievements-dialog"&&cy){const progress=d.querySelector("#achievement-content");if(progress)progress.scrollTop+=cy*dt*720;}
   if(d?.id==="map-dialog"){this.mapControls(root,l,now,dt,edge,down,x,y,cx,cy,dpadX,dpadY);return;}
   if(d?.id==="fishing-dialog"){if(edge(9)){closeDialog(d);g.mobile.setMenu(true);return;}if(g.life.method==="net"){g.life.netPad={x,y};if(edge(1))closeDialog(d);return;}if(x){this.fishingKey=x<0?"ArrowLeft":"ArrowRight";g.life.keys.add(this.fishingKey);}if(edge(0)||edge(7))g.life.strike?.();if(edge(1))closeDialog(d);return;}
   if(edge(1)){const contextMenu=this.contextRoot(root);if(contextMenu){const key=this.contextKey??this.focusKey;const owner=this.game.inventory?.contextMenu;if(owner?.menu===contextMenu)owner.close(true);else {contextMenu.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true,cancelable:true}));}this.focusKey=key;this.contextKey=null;this.focusFirst(root);return;}if(this.focus?.tagName==="CANVAS"&&this.cursor){this.cursor=null;this.cursorEl.hidden=true;this.focus.classList.remove("rpg-pad-focus");this.focus=null;this.focusFirst(root,true);return;}const back=d?.id==="service-dialog"&&d.querySelector("[data-production-back]");if(back&&visible(back)){back.click();this.clearFocus();this.setFocus(d.querySelector("[data-production-focus]"));this.focusFirst(root);return;}if(d){closeDialog(d);this.clearFocus();}return;}
   if(d&&edge(9)){if(closeDialog(d)&&g.active)g.mobile.setMenu(true);return;}
   if(d&&edge(8)&&tabPanel(d)){this.openPanel("map-dialog");return;}
   if(d&&tabPanel(d)&&(edge(4)||edge(5))){this.openPanel(nextMenuTab(d.id,edge(5)?1:-1));return;}
   if(d?.dataset.calcPadPicker==="select"&&(edge(4)||edge(5))){d.querySelector('[data-calc-picker-page="'+(edge(5)?"next":"previous")+'"]')?.click();return;}
   if(d&&(edge(4)||edge(5))&&!tabPanel(d)){const candidates=this.candidates(root),groups=[...new Set(candidates.map(e=>e.closest(".bank-grid,.bank-inventory-grid,.trade-grid,#inventory-grid")??null))];if(groups.length>1){const current=this.focus?.closest(".bank-grid,.bank-inventory-grid,.trade-grid,#inventory-grid")??null;const next=groups[(groups.indexOf(current)+(edge(5)?1:-1)+groups.length)%groups.length];this.setFocus(candidates.find(e=>(e.closest(".bank-grid,.bank-inventory-grid,.trade-grid,#inventory-grid")??null)===next));}else this.focusFirst(root,true);return;}
   if(d&&!this.contextRoot(root)&&(edge(BUTTON.lt)||edge(BUTTON.rt))&&this.cycleSubmenu(root,edge(BUTTON.rt)?1:-1)){this.menuHelp(root,l);return;}
   this.focusFirst(root);
   const dir=navDirection(x,y),key=dir?.join(",")??"";
   if(key&&(key!==this.navKey||now>=this.nextNav)){this.navigate(root,...dir);this.nextNav=now+(key!==this.navKey?280:105);}
   this.navKey=key;
   if(this.focus?.tagName==="CANVAS"&&this.cursor){if(cx||cy)this.moveCursor(cx*dt*1.7,cy*dt*1.7);if(edge(2))this.canvasAction("contextmenu");}
   if(edge(0))this.confirm(root);
   if(edge(2)&&this.focus?.tagName!=="CANVAS"&&this.focus?.matches(slots)){this.contextKey=this.focusKey;context(this.focus);if(this.contextRoot(root))this.focusFirst(root);else this.contextKey=null;}
   if(edge(BUTTON.y)){const replay=voiceReplay(d);if(replay)replay.click();else this.all(root);}
   this.menuHelp(root,l);return;
  }
  if(g.mobile?.menuOpen){const root=g.mobile.actions;if(this.scope!==root)this.focusPause();if(edge(1)||edge(9)){g.mobile.setMenu(false);this.clearFocus();return;}this.focusFirst(root);const dir=navDirection(x,y),key=dir?.join(",")??"";if(key&&(key!==this.navKey||now>=this.nextNav)){this.navigate(root,...dir);this.nextNav=now+(key!==this.navKey?330:175);}this.navKey=key;if(edge(4)||edge(5)){const items=this.candidates(root),i=items.indexOf(this.focus);if(items.length)this.setFocus(items[(Math.max(0,i)+(edge(5)?1:-1)+items.length)%items.length]);}if(edge(0))this.confirm(root);return;}
  this.scope=null;this.clearFocus();this.help.hidden=true;this.navKey="";
  if(!g.paused()&&!g.developer?.active&&(down.some((_,i)=>edge(i))||x||y||cx||cy))g.desktopMouse?.resumeController();
  if(!g.world||!g.player||g.player.bossCinematic||g.sleeping||g.dying||g.leaving||g.saves?.deathPending||g.saves?.bankPending||g.adminTest?.busy)return;
  if(g.developer?.controller(now,dt,edge,down,x,y,cx,cy)){const hint="Developer mode · "+l.lb+"/"+l.rb+" browse · "+l.y+" select · L3 / View categories · "+l.rt+" pick · "+l.lt+" place · R3 rotate · D-pad up settings · D-pad right mine travel · D-pad down lock menu · "+l.lb+" + Menu exit";if(this.status.textContent!==hint)this.status.textContent=hint;return;}
  if(g.developer?.busy)return;
  if(g.developer?.allowed&&down[4]&&edge(9)){void g.developer.switch();return;}
  if(edge(9)){g.mobile.setMenu(true);return;}if(edge(8)){press("open-map");return;}if(g.paused())return;
  if(edge(BUTTON.y)&&g.completeTrialPuzzle?.())return;
  if(edge(0)&&!g.player.mount)g.jump();
  if(edge(1)){if(g.player.mount)g.mountButton.click();else{press("open-inventory");return;}}
  if(edge(11)&&!down[10])g.renderer.cycleMode();
  if(cx||cy)g.renderer.look(cx,cy,dt);if(g.renderer.firstPersonActive&&(cx||cy||edge(7)||edge(6))){const a=g.renderer.yaw;g.player.facing=Math.abs(Math.sin(a))>Math.abs(Math.cos(a))?Math.sin(a)>0?"right":"left":Math.cos(a)>0?"up":"down";}
  if(edge(4)&&!g.combatLoadouts?.stepHotbar?.(-1))g.inventory.select((g.inventory.selected+9)%10);
  if(edge(5)&&!g.combatLoadouts?.stepHotbar?.(1))g.inventory.select((g.inventory.selected+1)%10);
  if(edge(BUTTON.x)){g.openProduction();return;}
  if(edge(BUTTON.y)&&!rotateFurnitureHotbar(g))g.tools.cycle();
  if(edge(BUTTON.left)&&g.quickWheel?.open({leftHeld:true})){this.l3Since=null;return;}
  if(edge(BUTTON.up)&&!g.combatLoadouts?.cycleBar?.(-1))g.cycleHotbar();if(edge(BUTTON.down)&&!g.combatLoadouts?.cycleBar?.(1))g.cycleCombatXP();if(edge(BUTTON.right)){if(!toggleRpgChatMode())g.quickEat();}
  const combo=down[BUTTON.ls]&&down[BUTTON.rs];
  if(edge(BUTTON.ls)&&combo)g.combat.cycleTarget();
  const leftStick=l3Press(this.l3Since,now,down[BUTTON.ls],edge(BUTTON.ls),combo);
  this.l3Since=leftStick.since;
  if(leftStick.sheath)g.toggleWeaponSheath();
  if(edge(7))g.beginInteraction("controller");if(!down[7]&&this.previous[7])g.combat.releaseBow("controller");if(!g.paused()&&edge(6))g.useHotbar();if(g.paused())return;
  // Reserved D-pad directions never leak into character movement.
  x=stickX;y=stickY;
  this.bowlingAnalog={x,y};const dirs=movementDirections(x,y,g.renderer.movementYaw??0);if(dirs.length&&g.workQueue.job)g.workQueue.cancel("Production stopped: you moved.");this.keys=new Set([...dirs,...(dirs.length?["climb-input"]:[]),...(y<-.25?["climb-up"]:y>.25?["climb-down"]:[]),...(leftStick.sprint?["sprint"]:[])]);
 }
 mapControls(root,l,now,dt,edge,down,x,y,cx,cy,dpadX,dpadY){
  const hud=this.game.mapHUD,c=hud.canvas;
  this.help.hidden=true;hud.hint.hidden=false;
  const settings=!hud.markerPanel.hidden,fit=hud.detail?.fitsViewport(),editing=!settings&&hud.adminTileMode;
  const bumper=edge(BUTTON.rb)?1:edge(BUTTON.lb)?-1:0,tabs=l.lb+"/"+l.rb+" Menu tabs";
  const hint=settings?[l.a+" Select",tabs,l.b+"/"+l.x+" Back to map"]:[l.a+(hud.adminTileMode?" Select tile / corner":" Details"),...(editing?[l.rb+" Mark safe",l.lb+" Clear custom"]:[tabs]),l.x+" Map settings",l.y+" Waypoint",l.lt+" Zoom out",l.rt+" Zoom in",fit?"Either stick / D-pad: cursor":"Left stick: pan / Right stick or D-pad: cursor",l.b+" Back"];
  const text=hint.join(" · ");if(hud.hint.textContent!==text)hud.hint.textContent=text;
  if(edge(BUTTON.x)||settings&&edge(BUTTON.b)){
   hud.setMarkerSettings(!settings);this.navKey="";
   this.setFocus(settings?c:hud.markerPanel.querySelector("#world-map-minus"),false);return;
  }
  if(bumper&&!editing){this.openPanel(nextMenuTab("map-dialog",bumper));return;}
  if(settings){
   const items=[...hud.markerPanel.querySelectorAll("input,button")].filter(visible);
   if(!items.includes(this.focus))this.setFocus(items[0],false);
   const dir=navDirection(x,y),key=dir?.join(",")??"";
   if(key&&(key!==this.navKey||now>=this.nextNav)){
    // A checkbox occupies its full label cell, not the small square at its left edge.
    const i=items.indexOf(this.focus),rects=items.map(el=>(el.closest("label")??el).getBoundingClientRect());
    const j=pauseGridStep(rects,i,...dir);
    if(j>=0)this.setFocus(items[j]);
    this.nextNav=now+(key!==this.navKey?320:145);
   }
   this.navKey=key;
   if(edge(BUTTON.a))this.focus?.click();
   return;
  }
  if(edge(BUTTON.b)||edge(8)||edge(9)){
   hud.hint.hidden=true;
   if(closeDialog(root)&&edge(9))this.game.mobile.setMenu(true);
   this.clearFocus();return;
  }
  if(this.focus!==c){this.setFocus(c,false);}
  const src=hud.controllerAim??{x:.5,y:.5},rect=c.getBoundingClientRect();
  // There is nothing to pan while the whole atlas fits. Let the left stick aim there.
  const [aimX,aimY]=dpadX||dpadY?[dpadX,dpadY]:cx||cy?[cx,cy]:fit?[x,y]:[0,0];
  hud.controllerAim={x:clamp(src.x+aimX*dt*330/Math.max(1,rect.width),.015,.985),y:clamp(src.y+aimY*dt*330/Math.max(1,rect.height),.015,.985)};
  if(!fit&&!dpadX&&!dpadY&&(x||y))hud.panMap(x*dt*550*c.width/Math.max(1,rect.width),y*dt*550*c.height/Math.max(1,rect.height));
  const aim=hud.pointFor(hud.controllerAim),zin=down[BUTTON.rt],zout=down[BUTTON.lt];
  if(Boolean(zin)!==Boolean(zout)&&(edge(BUTTON.rt)||edge(BUTTON.lt)||now>=(this.nextMapZoom??0))){
   hud.zoomMap(zin?1.28:1/1.28,aim);this.nextMapZoom=now+120;
  }else if(!zin&&!zout)this.nextMapZoom=0;
  if(editing&&bumper)hud.stageSafeArea(bumper>0);
  else if(edge(BUTTON.y))hud.dropWaypoint(aim);
  else if(edge(BUTTON.a))hud.inspectPoint(aim);
  hud.refreshMapAim();
 }
 movement(keys){const yaw=this.game.renderer.movementYaw??0;const x=Number(keys.has("d")||keys.has("arrowright"))-Number(keys.has("a")||keys.has("arrowleft")),y=Number(keys.has("s")||keys.has("arrowdown"))-Number(keys.has("w")||keys.has("arrowup"));const result=new Set([...movementDirections(x,y,yaw),...(x||y?["climb-input"]:[]),...(y<0?["climb-up"]:y>0?["climb-down"]:[]),...(keys.has("sprint")?["sprint"]:[]),...this.keys]);if(this.active&&this.game.hallBowling?.holding&&this.bowlingAnalog&&!x&&!y){const v=this.bowlingAnalog,c=Math.cos(yaw),s=Math.sin(yaw);result.touchVector={x:v.x*c-v.y*s,y:v.x*s+v.y*c,speed:1};}else if(keys.touchVector&&!this.active){const v=keys.touchVector,c=Math.cos(yaw),s=Math.sin(yaw);result.touchVector={x:v.x*c-v.y*s,y:v.x*s+v.y*c,speed:v.speed};}return result;}
 openPanel(id){const d=activeDialog();if(!this.game.active||d?.id===id)return;const target=panels.find(p=>p[0]===id);if(!target)return;if(id==="service-dialog"&&this.game.player?.mount){this.game.notify("Dismount to craft.");return;}if(d?.id==="skills-dialog")this.game.skillsHUD?.guide?.close(false);if(d&&!closeDialog(d))return;this.clearFocus();this.scope=null;press(target[1]);}
 cycleSubmenu(root,direction){
  const buttons=submenuButtons(root),index=nextSubmenuIndex(buttons.length,buttons.findIndex(b=>b.getAttribute("aria-pressed")==="true"||b.getAttribute("aria-selected")==="true"),direction);
  if(index<0)return false;
  buttons[index].click();
  // Some screens rebuild their tabs when clicked; re-query instead of
  // retaining a detached button or an item in a now-hidden panel.
  const refreshed=submenuButtons(root),selected=refreshed.find(b=>b.getAttribute("aria-pressed")==="true"||b.getAttribute("aria-selected")==="true");
  this.clearFocus();this.setFocus(selected??refreshed[index]);return true;
 }
 contextRoot(root){return Array.from(root.querySelectorAll(menus)).find(e=>!e.hidden&&e.getClientRects().length&&e.querySelector("button"))??null;}
 candidates(root){const context=this.contextRoot(root);return Array.from((context??root).querySelectorAll(focusable)).filter(visible);}
 focusIdentity(e){if(!e)return null;if(e.dataset.controllerKey)return "key:"+e.dataset.controllerKey;if(e.id)return "id:"+e.id;if(e.dataset.slotIndex!==undefined)return "inventory:"+e.dataset.slotIndex;if(e.dataset.menuTab)return "tab:"+e.dataset.menuTab;return null;}
 findIdentity(candidates,key){return key?candidates.find(e=>this.focusIdentity(e)===key):null;}
 focusFirst(root,force=false){const candidates=this.candidates(root);if(!candidates.length){this.clearFocus();return;}
  if(!force&&candidates.includes(this.focus)&&!(this.contextKey&&!this.contextRoot(root))){if(document.activeElement!==this.focus)this.focus.focus({preventScroll:true});return;}
  const hasContext=this.contextRoot(root);if(!hasContext&&this.contextKey){this.focusKey=this.contextKey;this.contextKey=null;}const remembered=!force&&!hasContext&&this.findIdentity(candidates,this.focusKey);if(remembered){this.setFocus(remembered,false);return;}if(hasContext&&!this.contextKey)this.contextKey=this.focusKey;
  const focused=document.activeElement,content=candidates.filter(e=>!e.closest(".rpg-menu-tabs")),preferred=content.find(e=>e.matches("[data-rpg-camera][aria-pressed=true],.rpg-map-tabs [aria-pressed=true]"));const first=hasContext?candidates[0]:root.id==="wardrobe-dialog"&&candidates.includes(focused)?focused:root.matches(".home")&&candidates.some(e=>e.id==="play-button")?candidates.find(e=>e.id==="play-button"):force?content.find(e=>!e.matches(slots))??candidates[0]:content.find(e=>e.matches(".inventory-slot.selected"))??content.find(e=>e.matches(slots))??preferred??content.find(e=>!e.id.startsWith("close-")&&!e.id.endsWith("-close")&&!e.matches("[data-close]"))??(candidates.includes(focused)?focused:candidates[0]);this.setFocus(first);
 }
 setFocus(e,scroll=true){if(!e||!visible(e))return;this.focus?.classList.remove("rpg-pad-focus");this.cursor=null;this.cursorEl.hidden=true;this.focus=e;this.focusKey=this.focusIdentity(e);e.classList.add("rpg-pad-focus");if(scroll&&e.closest(".rpg-wiki-scroll")){e.focus({preventScroll:true});revealWikiControl(e);return;}if(scroll)e.scrollIntoView({block:"nearest",inline:"nearest",behavior:"instant"});e.focus({preventScroll:true});}
 navigate(root,dx,dy){const e=this.focus;if(!e)return this.focusFirst(root);
  if(calcControllerScope(root)){
   const items=this.candidates(root).filter(control=>!control.closest(".rpg-menu-tabs"));
   const index=items.indexOf(e),rects=items.map(calculatorRect);
   if(index<0){this.setFocus(dy<0?items.at(-1):items[0]);return;}
   const anchor=!dx&&this.calcAnchorFocus===e?this.calcAnchorX:undefined;
   const next=calculatorDirection(rects,index,dx,dy,anchor);
   if(next>=0){
    const middle=i=>(rects[i].left+rects[i].right)/2;
    this.calcAnchorX=dx?middle(next):anchor??middle(index);
    this.calcAnchorFocus=items[next];this.setFocus(items[next]);
   }
   return;
  }
  if(e.tagName==="CANVAS"&&this.cursor){this.moveCursor(dx*.035,dy*.035);return;}
  if(e.id==="achievement-content"&&(dy>0||(dy<0&&e.scrollTop>0))){e.scrollTop+=dy*90;return;}
  // A opens the dropdown picker. Left/right navigate without changing the selected value.
  if(e.tagName==="INPUT"&&["range","number"].includes(e.type)&&dx){const step=Number(e.step)||1,min=e.min===""?-Infinity:Number(e.min),max=e.max===""?Infinity:Number(e.max);e.value=String(clamp((Number(e.value)||0)+dx*step,min,max));e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}));return;}
  const items=this.candidates(root);
  if(root.id==="rpg-game-actions"){
   const next=pauseGridStep(items.map(item=>item.getBoundingClientRect()),items.indexOf(e),dx,dy);
   if(next>=0)this.setFocus(items[next]);
   return;
  }
  if(dy&&root.matches(".rpg-settings-screen")){
   const controls=items.filter(b=>!b.closest(".rpg-menu-tabs,.rpg-option-tabs"));
   const next=settingsStep(controls,e,dy);
   if(next){this.setFocus(next);return;}
   if(controls.includes(e))return;
   if(dy>0&&controls.length){this.setFocus(controls[0]);return;}
  }
  if(dy<0&&root.id==="service-dialog"&&root.dataset.station==="portable"&&e.matches("[data-controller-key^='production-recipe:']")){
   const recipes=items.filter(b=>b.matches("[data-controller-key^='production-recipe:']"));
   const above=pauseGridStep(recipes.map(b=>b.getBoundingClientRect()),recipes.indexOf(e),0,-1);
   const target=above>=0?recipes[above]:items.find(b=>b.dataset.controllerKey==="production-tab:fletching");
   if(target){this.setFocus(target);return;}
  }
  const grid=e.closest('.bank-grid,.bank-inventory-grid,.trade-grid,#inventory-grid');const local=grid?items.filter(b=>grid.contains(b)):items;const localIndex=nextSpatial(local.map(center),local.indexOf(e),dx,dy);if(localIndex>=0){this.setFocus(local[localIndex]);return;}const j=nextSpatial(items.map(center),items.indexOf(e),dx,dy);if(j>=0)this.setFocus(items[j]);
 }
 confirm(root){const e=this.focus;if(!e||!visible(e))return;const id=e.id,slot=e.dataset.slotIndex,aria=e.getAttribute("aria-label"),index=this.candidates(root).indexOf(e);
  if(e.tagName==="CANVAS"){if(!this.cursor){this.cursor={x:.5,y:.5};this.moveCursor(0,0);}else this.canvasAction("click");return;}
   if(e.dataset.controllerKeyboard==="computer-address"){e.dispatchEvent(new Event("computer-keyboard"));return;}
 if(e.tagName==="SELECT"){this.openSelectPicker(e);return;}
  if(root.id===CHAT_DIALOG&&(e.matches(CHAT_COMPOSE)||e.matches('.gc-report input:not([type=hidden])'))){this.openRpgChatKeyboard(root,e);return;}
  if(root.id==="wardrobe-dialog"&&(e.id==="wardrobe-name"||e.id==="wardrobe-pronouns"||e.matches("input[type=color]"))){
   const picker=(e.type==="color"?showConsoleColor:showConsoleKeyboard)(e,()=>this.restoreWardrobeFocus(root,e));
   if(picker){this.clearFocus();this.scope=picker.dialog;this.navKey="";picker.dialog.append(this.help,this.cursorEl);this.setFocus(picker.first);}
   return;
  }
  if(calcNumber(e)){this.openCalcNumberPicker(e);return;}
  if(e.matches('input[type="checkbox"],input[type="radio"]')){e.click();this.restore(root,id,slot,aria,index);return;}
  if(e.tagName==="TEXTAREA"||e.tagName==="INPUT"&&!["checkbox","radio","button","submit"].includes(e.type)){e.focus();return;}
  if(root.id==="inventory-dialog"&&e.matches(".inventory-slot")&&this.game.inventory.slots[Number(slot)]){this.contextKey=this.focusKey;e.click();const target=this.findIdentity(this.candidates(root),this.contextKey)??e;context(target);this.focusFirst(root,true);return;}
  e.click();if(root.id==="service-dialog"&&!e.isConnected){const next=root.querySelector("[data-production-focus]");if(next&&visible(next)){this.setFocus(next);return;}}this.restore(root,id,slot,aria,index);
 }
 chatControllerShortcut(root,edge,scrollY,dt,labels){
  const list=root.querySelector(".gc-list");
  if(scrollY&&visible(list))list.scrollTop+=scrollY*dt*720;
  const composer=root.dataset.chatView==="chat";
  const field=root.querySelector(CHAT_COMPOSE);
  const action=rpgChatPadAction(edge,{composer});
  if(action==="back"){
   const menu=root.querySelector(".gc-row-menu[open]");
   if(menu&&visible(menu)){menu.open=false;this.setFocus(menu.querySelector("summary"));return true;}
   root.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true,cancelable:true}));
   if(!root.open)this.returnFromRpgChat();else this.clearFocus();
   return true;
  }
  if(!composer)return false;
  if(action==="settings"){this.clearFocus();rpgChatSettings(root);return true;}
  if(action==="send"){const button=root.querySelector(CHAT_SEND);if(visible(button))button.click();return true;}
  if(visible(field)){
   if(action==="type"||this.chatComposerPanel!==root){
    this.chatComposerPanel=root;this.openRpgChatKeyboard(root,field);return true;
   }
   if(this.focus!==field||document.activeElement!==field)this.setFocus(field,false);
  }
  this.menuHelp(root,labels);return true;
 }
 returnFromRpgChat(){
  this.chatComposerPanel=null;
  endRpgChatMode();
  this.restoreGameplayFocus();
  if(this.game.active&&!this.game.paused()){
   document.getElementById("world-canvas")?.focus({preventScroll:true});
   this.game.desktopMouse?.resumeController();
  }
 }
 openRpgChatKeyboard(root,field){
  const dock=field.matches(CHAT_COMPOSE);
  const picker=showConsoleKeyboard(field,result=>{
   if(dock)this.chatKeyboard=null;
   if(result==="game"){this.returnFromRpgChat();return;}
   if(!root.open)return;
   if(result==="settings"){this.scope=null;this.clearFocus();rpgChatSettings(root);return;}
   this.restoreWardrobeFocus(root,field);
   if(result==="send"){
    const send=root.querySelector(CHAT_SEND);
    if(visible(send))send.click();
   }
  },{dock});
  if(picker){
   if(dock){this.chatKeyboard=picker;this.chatComposerPanel=root;}
   this.clearFocus();this.scope=picker.dialog;this.navKey="";
   picker.dialog.append(this.help,this.cursorEl);this.setFocus(picker.first);
  }
 }
 restoreWardrobeFocus(root,field){
  this.clearFocus();this.scope=null;this.navKey="";this.nextNav=0;
  if(!root.open||!field.isConnected)return;
  this.scope=root;root.append(this.help,this.cursorEl);
  if(this.active)this.setFocus(field);else field.focus({preventScroll:true});
 }
 restorePickerFocus(field){
  this.clearFocus();
  const owner=field.closest("dialog");
  if(field.isConnected&&owner?.open){
   this.scope=owner;owner.append(this.help,this.cursorEl);this.setFocus(field);
  }else this.scope=null;
 }
 openCalcNumberPicker(input){
  if(this.selectPicker?.open)return;
  const dialog=document.createElement("dialog"),title=document.createElement("h3"),value=document.createElement("output");
  const choices=document.createElement("div"),actions=document.createElement("div");
  const label=input.getAttribute("aria-label")??input.labels?.[0]?.textContent?.trim()??"Value";
  const min=input.min===""?-Infinity:Number(input.min),max=input.max===""?Infinity:Number(input.max),step=Number(input.step)||1;
  let draft=clampControlNumber(input.valueAsNumber,min,max);
  dialog.className="game-dialog rpg-calc-pad-number";dialog.dataset.calcPadPicker="number";
  dialog.setAttribute("aria-label","Adjust "+label);title.textContent=label;
  value.setAttribute("aria-live","polite");choices.className="rpg-calc-pad-steps";actions.className="calc-pad-actions";
  const button=(text,fn)=>{const b=document.createElement("button");b.type="button";b.textContent=text;b.onclick=fn;return b;};
  const draw=()=>{value.textContent=String(draft);};
  for(const n of [-1,1,-10,10,-100,100]){
   const amount=n*step;choices.append(button((amount>0?"+":"")+amount,()=>{
    draft=clampControlNumber(draft+amount,min,max);draw();
   }));
  }
  actions.append(button("Apply",()=>{
   input.value=String(draft);
   for(const type of ["input","change"])input.dispatchEvent(new Event(type,{bubbles:true}));
   dialog.close();
  }),button("Cancel",()=>dialog.close()));
  dialog.append(title,value,choices,actions);document.body.append(dialog);this.selectPicker=dialog;
  dialog.addEventListener("close",()=>{dialog.remove();this.selectPicker=null;this.restorePickerFocus(input);},{once:true});
  draw();dialog.showModal();this.clearFocus();this.scope=dialog;dialog.append(this.help,this.cursorEl);
  this.setFocus(choices.children[1]);
 }
 openSelectPicker(select){
  if(this.selectPicker?.open)return;
  const dialog=document.createElement("dialog");dialog.className="game-dialog";dialog.setAttribute("aria-label","Choose "+(select.getAttribute("aria-label")??select.labels?.[0]?.textContent??"item"));if(select.closest(".combat-calc"))dialog.dataset.calcPadPicker="select";dialog.style.cssText="width:min(580px,92vw);max-height:85dvh;overflow:auto;";
  const title=document.createElement("h3");title.textContent="Select an item";const list=document.createElement("div"),nav=document.createElement("div");nav.className="recorder-actions";list.style.cssText="display:grid;gap:5px;";
  const options=Array.from(select.options),pageSize=20;let page=Math.max(0,Math.floor(select.selectedIndex/pageSize));
  const btn=(label,fn)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=fn;return b;};
  const draw=()=>{list.replaceChildren();nav.replaceChildren();const total=Math.max(1,Math.ceil(options.length/pageSize));page=clamp(page,0,total-1);title.textContent="Select an item · "+(page+1)+"/"+total;
   for(let i=page*pageSize;i<Math.min(options.length,(page+1)*pageSize);i++){const o=options[i],b=btn(o.textContent,()=>{select.selectedIndex=i;select.dispatchEvent(new Event("input",{bubbles:true}));select.dispatchEvent(new Event("change",{bubbles:true}));dialog.close();});b.disabled=o.disabled;b.setAttribute("aria-pressed",String(i===select.selectedIndex));list.append(b);}
   const previous=btn("Previous page",()=>{page--;draw();this.focusFirst(dialog,true);}),next=btn("Next page",()=>{page++;draw();this.focusFirst(dialog,true);});previous.dataset.calcPickerPage="previous";next.dataset.calcPickerPage="next";previous.disabled=page===0;next.disabled=page>=total-1;nav.append(previous,next,btn("Cancel",()=>dialog.close()));
  };
  dialog.append(title,list,nav);document.body.append(dialog);this.selectPicker=dialog;dialog.addEventListener("close",()=>{dialog.remove();this.selectPicker=null;this.restorePickerFocus(select);},{once:true});draw();dialog.showModal();this.clearFocus();
  if(dialog.dataset.calcPadPicker){this.scope=dialog;dialog.append(this.help,this.cursorEl);this.setFocus(list.querySelector("button[aria-pressed=true]:not(:disabled)")??list.querySelector("button:not(:disabled)")??nav.lastElementChild);}
  else{this.scope=null;this.focusFirst(dialog,true);}
 }
 restore(root,id,slot,aria,index){if(!root.isConnected||root.tagName==="DIALOG"&&!root.open)return;const c=this.candidates(root);if(this.contextKey&&!this.contextRoot(root)){this.focusKey=this.contextKey;this.contextKey=null;}if(c.includes(this.focus))return;const match=this.findIdentity(c,this.focusKey)??c.find(e=>id&&e.id===id||slot!==undefined&&e.dataset.slotIndex===slot||aria&&e.getAttribute("aria-label")===aria);if(match){this.setFocus(match,false);return;}if(this.focusKey)return;this.setFocus(c[clamp(index,0,c.length-1)]??c[0],false);}
 all(root){const e=this.focus;if(!e||!visible(e))return;const index=this.candidates(root).indexOf(e);
  if(root.id==="inventory-dialog"&&e.matches(".inventory-slot")){const inv=this.game.inventory;if(inv.moveHotbar(Number(e.dataset.slotIndex)))this.restore(root,e.id,e.dataset.slotIndex,e.getAttribute("aria-label"),index);return;}
  if(e.matches(".bank-slot,.trade-tile,[data-controller-slot]")){e.dispatchEvent(new Event("rpg-transfer-all",{bubbles:false}));this.restore(root,e.id,e.dataset.slotIndex,e.getAttribute("aria-label"),index);return;}
  if(e.matches(".inventory-slot"))context(e);
 }
 menuHelp(root,l){if(!root.matches("dialog")){this.help.hidden=true;return;}this.help.hidden=false;if(root===this.chatKeyboard?.dialog){const text=l.a+" Type · "+l.y+" Send · "+l.b+" Save draft & return to game";if(this.help.textContent!==text)this.help.textContent=text;return;}if(document.querySelector("#rpg-computer-dialog[open][data-pc-internet-active]")){const text=l.a+" Select · D-pad Move · "+l.b+" Shut down computer";if(this.help.textContent!==text)this.help.textContent=text;return;}if(root.id==="achievements-dialog"){const text="Right stick scroll · "+l.lb+"/"+l.rb+" Tabs · "+l.b+" Back";if(this.help.textContent!==text)this.help.textContent=text;return;}if(root.id===CHAT_DIALOG){const text=l.a+" Select · "+l.x+" Type · "+l.y+" Send · Right stick scroll · D-pad Up settings · Right game mode · "+l.b+" Back";if(this.help.textContent!==text)this.help.textContent=text;return;}if(calcControllerScope(root)){
  const picker=root.dataset.calcPadPicker,focused=this.focus,num=calcNumber(focused),select=focused?.tagName==="SELECT";
  const label=focused?.getAttribute("aria-label")??focused?.labels?.[0]?.textContent?.trim()??"";
  const text=picker==="number"?"D-pad Move · "+l.a+" Select · "+l.b+" Cancel"
   :picker==="select"?"D-pad Move · "+l.a+" Select · "+l.b+" Back · "+l.lb+"/"+l.rb+" Pages"
   :"D-pad Move · "+l.a+(num?" Edit value":select?" Choose":" Select")+" · "+l.b+" Back"+(label?" | "+label.slice(0,100):"");
  if(this.help.textContent!==text){this.help.textContent=text;revealWikiControl(this.focus);}return;
 }const store=root.querySelector(".trade-layout");if(store){const slot=root.querySelector("#store-controller-help");if(slot&&this.help.parentElement!==slot)slot.append(this.help);const text=l.a+" Select · "+l.b+" Back · "+l.lb+"/"+l.rb+" Switch lists · "+l.y+" Trade all";if(this.help.textContent!==text)this.help.textContent=text;return;}if(root.id==="lodestone-dialog"){const text=l.a+" Travel · "+l.b+" Back";if(this.help.textContent!==text)this.help.textContent=text;return;}const e=this.focus,description=e?.getAttribute("aria-label")||e?.title||e?.textContent?.trim()||"";if(root.id==="wardrobe-dialog"){const action=e?.id==="wardrobe-name"||e?.id==="wardrobe-pronouns"?"Type":e?.type==="color"?"Pick color":"Select";const text=l.a+" "+action+" · D-pad Move · "+l.b+" Back";if(this.help.textContent!==text)this.help.textContent=text;return;}if(root.classList.contains("rpg-chat-keyboard")){const text=l.a+" Type · "+l.y+" Send · D-pad Up from top row: Settings · Done, then Right: Game";if(this.help.textContent!==text)this.help.textContent=text;return;}if(root.classList.contains("rpg-console-keyboard")){const text=l.a+" Select · D-pad Move / Adjust · "+l.b+" Cancel";if(this.help.textContent!==text)this.help.textContent=text;return;}const note=e?.matches("[data-production-focus][type=number]")?" · Left/right adjust quantity":e?.tagName==="SELECT"?" · "+l.a+" open choices":e?.matches('input[type="checkbox"]')?" · "+l.a+" toggle":e?.matches(slots)?" · "+l.y+" all / move · "+l.x+" actions":e?.tagName==="CANVAS"?" · "+l.a+" cursor/select · "+l.x+" rotate":"";const text=l.a+" Select · "+l.b+" Back · "+l.lb+"/"+l.rb+" Tabs"+(submenuButtons(root).length>1?" · "+l.lt+"/"+l.rt+" Sub-tabs":"")+(voiceReplay(root)?" · "+l.y+" Replay voice":"")+note+(description?" | "+description.slice(0,145):"");if(this.help.textContent!==text)this.help.textContent=text;}
 moveCursor(dx,dy){if(!this.cursor||!this.focus)return;this.cursor.x=clamp(this.cursor.x+dx,.005,.995);this.cursor.y=clamp(this.cursor.y+dy,.005,.995);const r=this.focus.getBoundingClientRect();this.cursorEl.hidden=false;this.cursorEl.style.left=r.left+r.width*this.cursor.x+"px";this.cursorEl.style.top=r.top+r.height*this.cursor.y+"px";this.canvasAction("pointermove");}
 canvasAction(type){const e=this.focus;if(!e||!this.cursor)return;const r=e.getBoundingClientRect(),opts={bubbles:true,cancelable:true,clientX:r.left+r.width*this.cursor.x,clientY:r.top+r.height*this.cursor.y};if(type==="click"&&e.id==="rpg-map-canvas"&&this.game.mapHUD.mode==="world"){this.game.mapHUD.detail.select(this.game.mapHUD.detail.point(opts));return;}e.dispatchEvent(type==="pointermove"?new PointerEvent(type,opts):new MouseEvent(type,{...opts,button:type==="contextmenu"?2:0}));if(!e.isConnected){this.cursor=null;this.cursorEl.hidden=true;this.focus=null;}}
}
