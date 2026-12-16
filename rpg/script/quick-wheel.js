import {nextWheelChoice,wheelChoice} from "./quick-wheel-input.js";

const sections=[
 ["spellbook","📜","Spellbook","Browse spells and assign auto and manual casts."],
 ["loadouts","⚔","Combat Loadouts","Save and equip one preset per combat style."],
 ["settings","🎛","Combat Settings","Change spells, food, auto-eat, and training."],
 ["wiki","📖","Wiki","Monsters and what they drop."],
 ["calculator","🧮","Combat Calc","Compare accuracy, damage and gear."],
 ["chat","💬","Chat","Open Axolotl RPG Chat."],
 ["admin","⚙","Admin","Manage item balance and requirements."],
 ["close","×","Close","Return to the game."]
];

export function openRpgWheelChat(doc=document){
 const launcher=doc.querySelector(".ptg-global-chat:not([hidden]) .gc-toggle");
 if(!launcher)return false;
 launcher.click();return doc.querySelector("#ptg-global-chat-panel")?.open===true;
}

export function installQuickWheel(game,{openWiki,openCombat,openAdmin,openChat=()=>openRpgWheelChat(),isStaff=()=>game.adminTest?.allowed===true}={}){
 const element=document.getElementById("rpg-quick-wheel"),launcher=document.getElementById("open-rpg-quick-wheel");
 const ring=element.querySelector(".quick-wheel-ring"),caption=element.querySelector(".quick-wheel-caption"),hint=element.querySelector(".quick-wheel-hint");
 const buttons=new Map();
 let staff=false,leftOpening=false,choice="wiki",replacing=false,dpadNavigating=false;
 function select(id,{focus=true}={}){
  const button=buttons.get(id);if(!button||button.hidden)return;
  choice=id;
  for(const [key,option] of buttons)option.classList.toggle("wheel-selected",id===key);
  caption.textContent=sections.find(([key])=>key===id)[3];
  if(focus)button.focus({preventScroll:true});
 }
 function choose(id){
  if(!element.open||id==="admin"&&!staff)return;
  const unavailable=(id==="wiki"||id==="calculator")&&!openWiki || ["spellbook","loadouts"].includes(id)&&!game.combatLoadoutUI || id==="settings"&&!openCombat || id==="admin"&&!openAdmin;
  if(unavailable){select(id);caption.textContent="This shortcut is not available in this build.";return;}
  if(id==="close"){element.close();return;}
  replacing=true;element.close();
  if(id==="chat"){
   if(!openChat())game.notify("Chat is unavailable. Sign in on the site or try reopening the game.");
  }else if(id==="admin"){
   void Promise.resolve(openAdmin(game,{openBestiary:()=>openWiki?.("wiki")})).catch(err=>{
    console.warn("RPG management could not open:",err);
    if(game.active&&!document.querySelector("dialog[open]"))game.notify("Could not open this menu. Try again.",true);
   });
  }else if(id==="spellbook"||id==="loadouts"||id==="settings")void openCombat?.(id);
  else void openWiki(id);
 }
 for(const [id,icon,label,description] of sections){
  const button=document.createElement("button");button.type="button";button.id="quick-wheel-"+id;
  button.className="quick-wheel-option";button.dataset.wheelChoice=id;button.hidden=id==="admin";
  const picture=document.createElement("span");picture.setAttribute("aria-hidden","true");picture.textContent=icon;
  const title=document.createElement("strong");title.textContent=label;button.append(picture,title);
  button.onclick=()=>choose(id);button.onfocus=()=>select(id,{focus:false});ring.append(button);buttons.set(id,button);
 }
 function refreshAccess(){
  staff=isStaff();buttons.get("admin").hidden=!staff;element.classList.toggle("has-admin",staff);
  const chat=buttons.get("chat"),bubble=document.querySelector(".ptg-global-chat:not([hidden]) .gc-toggle");
  chat.dataset.chatAlert=bubble?.dataset.alert??"none";
  chat.setAttribute("aria-label",bubble?.getAttribute("aria-label")||"Chat");
 }
 function open({leftHeld=false}={}){
  if(!game.active||game.developer?.active||game.developer?.busy||game.paused()||element.open)return false;
  game.clearKeys();game.mobile?.setMenu(false);game.desktopMouse?.release();leftOpening=leftHeld;dpadNavigating=false;
  const labels=game.gamepad?.active&&game.gamepad.labels();
  hint.textContent=labels?`D-pad or stick · ${labels.a} open · ${labels.b} back`:"Arrow keys or touch · Enter open · Esc back";
  refreshAccess();element.showModal();select("wiki");return true;
 }
 launcher.onclick=()=>open();
 element.addEventListener("keydown",event=>{
  const vectors={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
  if(!vectors[event.key])return;
  event.preventDefault();select(nextWheelChoice(choice,...vectors[event.key],staff));
 });
 element.addEventListener("close",()=>{
  leftOpening=false;game.clearKeys();
  if(!replacing&&game.active&&!document.querySelector("dialog[open]"))game.canvas.focus({preventScroll:true});
  replacing=false;
 });
 return {element,open,controller({x,y,edge,leftHeld}){
  if(edge(1)||edge(9)){element.close();return;}
  if(leftOpening&&!leftHeld)leftOpening=false;
  if(!leftOpening){
   const dx=Number(edge(15))-Number(edge(14)),dy=Number(edge(13))-Number(edge(12));
   if(dx||dy){dpadNavigating=true;select(nextWheelChoice(choice,dx,dy,staff));}
   else if(Math.hypot(x,y)<.38)dpadNavigating=false;
   else if(!dpadNavigating){const id=wheelChoice(x,y,staff);if(id&&choice!==id)select(id);}
  }
  if(edge(0))choose(choice);
 }};
}
