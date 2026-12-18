import {COMPUTER_SHOP_NAME,COMPUTER_PARTS,COMPUTER_FURNITURE,buyComputerPart,assembleComputer} from "./computer-store.js";

const node=(tag,label)=>{const e=document.createElement(tag);if(label)e.textContent=label;return e;};
function button(label,action){const b=node("button",label);b.type="button";b.onclick=action;return b;}
function report(g,status,text){status.textContent=text;g.notify?.(text);}
export function openComputerStore(g){
 const hud=g.servicesHUD;
 if(!hud.open({name:COMPUTER_SHOP_NAME,heading:"PC parts and assembly bench",empty:""},"computer-store"))return false;
 g.clearKeys?.();
 const content=hud.content,parts=node("section"),balance=node("p"),message=node("p");
 message.setAttribute("role","status");content.setAttribute("role","group");
 const rows=COMPUTER_PARTS.map(p=>{
  const r=node("div"),caption=node("span");r.className="production-row";
  const buy=button("Buy "+p.name,()=>{
   if(buyComputerPart(g.inventory,p.id))report(g,message,p.name+" added to inventory.");
   else report(g,message,"You need enough Village Coins and inventory space.");
   refresh();
  });
  r.append(caption,buy);parts.append(r);return {p,caption,buy};
 });
 const build=button("Assemble Willowfin Desktop",()=>{
  if(assembleComputer(g.inventory))report(g,message,"Desktop built. Select it in your hotbar and place it as furniture.");
  else report(g,message,"Bring one of each part and leave inventory space for the desktop.");
  refresh();
 });
 const refresh=()=>{
  balance.textContent="Village Coins: "+g.inventory.count("coin");
  for(const {p,caption,buy} of rows){const owned=g.inventory.count(p.id);caption.textContent=p.name+" · "+p.price+" coins · owned "+owned;buy.disabled=g.inventory.count("coin")<p.price;}
  build.disabled=COMPUTER_PARTS.some(p=>g.inventory.count(p.id)<1);
 };
 content.replaceChildren(balance,parts,node("h3","Assembly bench"),node("p","One of each part builds a desktop PC. Try the display computer to test both apps without buying parts."),build,message);
 refresh();return true;
}
export function openComputerDesktop(g,{demo=false}={}){
 if(document.querySelector("dialog[open]")||g.developer?.active||g.player?.mount||g.combat?.hostile?.())return false;
 g.clearKeys?.();
 g.desktopMouse?.release?.();
 const dialog=node("dialog");dialog.id="rpg-computer-dialog";dialog.className="game-dialog standalone-dialog rpg-computer-desktop";
 dialog.setAttribute("aria-label","Willowfin Desktop");
 dialog.style.cssText="width:min(94vw,960px);max-width:960px;max-height:90vh;background:#172c35;color:#ffefd0;border:2px solid #80aab0;border-radius:12px;padding:16px;overflow:auto";
 const header=node("header"),title=node("h2",demo?"Willowfin Desktop · Shop demo":"Willowfin Desktop"),app=node("main"),details=node("p");
 header.style.cssText="display:flex;gap:10px;justify-content:space-between;align-items:center;flex-wrap:wrap";
 title.style.margin="0";details.textContent="Select an app. Use the D-pad and A / Cross, or your keyboard and mouse.";
 let cleanup=null,version=0;
 const pauseControls=active=>{if(active)dialog.dataset.retroOwnsPad="1";else delete dialog.dataset.retroOwnsPad;};
 const back=button("Back to desktop",()=>showHome());
 const close=button("Shut down",()=>dialog.close());
 header.append(title,back,close);
 function clear(){version++;cleanup?.();cleanup=null;pauseControls(false);header.hidden=false;header.style.display="flex";app.replaceChildren();}
 function showHome(){
  clear();back.hidden=true;
  const browser=button("Internet browser",()=>void openApp("web"));
  const retro=button("Axolotl RPG Classic",()=>void openApp("retro"));
  app.append(details,browser,retro);browser.focus();
 }
 async function openApp(kind){
  clear();back.hidden=false;const job=version;
  app.append(node("p","Starting app…"));
  try{
   const mod=kind==="web"?await import("./computer-web-browser.js"):await import("./retro-computer-rpg.js");
   if(!dialog.open||version!==job)return;
   app.replaceChildren();
   if(kind==="web"){cleanup=mod.mountComputerWebBrowser(app,{game:g});back.focus();}
   else{
    pauseControls(true);
    cleanup=mod.mountRetroComputerRpg(app,{onExit:showHome,saveKey:"ptg:willowfin-desktop:classic:"+(g.saves?.uid??"offline")});
   }
  }catch(e){if(dialog.open&&version===job){pauseControls(false);app.replaceChildren(node("p","This app could not start. Return to the desktop and try again."));console.warn("Willowfin Desktop app",e);}}
 }
 dialog.addEventListener("close",()=>{clear();dialog.remove();g.clearKeys?.();g.canvas?.focus?.();},{once:true});
 dialog.append(header,app);document.body.append(dialog);dialog.showModal();showHome();return true;
}
export function isWillowfinDesktop(furniture){return furniture?.kind===COMPUTER_FURNITURE;}
