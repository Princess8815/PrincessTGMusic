import {COMPUTER_SHOP_NAME,COMPUTER_PARTS,COMPUTER_FURNITURE,buyComputerPart,assembleComputer} from "./computer-store.js";

import {itemArtUrl} from "./item-art.js";

const node=(tag,label)=>{const e=document.createElement(tag);if(label)e.textContent=label;return e;};
function button(label,action){const b=node("button",label);b.type="button";b.onclick=action;return b;}
function report(g,status,text){status.textContent=text;g.notify?.(text);}
export function openComputerStore(g){
 const hud=g.servicesHUD;
 if(!hud.open({name:COMPUTER_SHOP_NAME,heading:"Computer parts",empty:""},"computer-store"))return false;
 g.clearKeys?.();
 const content=hud.content,parts=node("section"),balance=node("p"),message=node("p");
 message.setAttribute("role","status");content.setAttribute("role","group");
 const rows=COMPUTER_PARTS.map(p=>{
  const r=node("div"),label=node("span"),caption=node("span"),icon=node("img");r.className="production-row";
  label.style.cssText="display:inline-flex;align-items:center;gap:.5rem";
  icon.src=itemArtUrl(p,import.meta.url);icon.alt="";icon.width=28;icon.height=28;
  label.append(icon,caption);
  const buy=button("Buy "+p.name,()=>{
   if(buyComputerPart(g.inventory,p.id))report(g,message,p.name+" added to inventory.");
   else report(g,message,"You need enough Village Coins and inventory space.");
   refresh();
  });
  r.append(label,buy);parts.append(r);return {p,caption,buy};
 });
 const refresh=()=>{
  balance.textContent="Village Coins: "+g.inventory.count("coin");
  for(const {p,caption,buy} of rows){const owned=g.inventory.count(p.id);caption.textContent=p.name+" · "+p.price+" coins · owned "+owned;buy.disabled=g.inventory.count("coin")<p.price;}
 };
 content.replaceChildren(balance,parts,node("p","Take one of each part to the assembly bench."),message);
 refresh();return true;
}
export function openComputerBench(g){
 const hud=g.servicesHUD;
 if(!hud.open({name:"PC assembly bench",heading:"Build a Willowfin Desktop",empty:""},"computer-bench"))return false;
 g.clearKeys?.();
 const checklist=node("ul"),message=node("p");
 message.setAttribute("role","status");
 const build=button("Assemble Willowfin Desktop",()=>{
  if(assembleComputer(g.inventory))report(g,message,"Desktop built. Select it in your hotbar and place it as furniture.");
  else report(g,message,"Bring one of each part and leave inventory space for the desktop.");
  refresh();
 });
 const refresh=()=>{
  const ready=p=>g.inventory.count(p.id)>=1;
  checklist.replaceChildren(...COMPUTER_PARTS.map(p=>node("li",p.name+(ready(p)?" · Ready":" · Missing"))));
  build.disabled=!COMPUTER_PARTS.every(ready);
 };
 hud.content.replaceChildren(checklist,build,message);
 refresh();return true;
}
export function openComputerDesktop(g){
 if(document.querySelector("dialog[open]")||g.developer?.active||g.player?.mount||g.combat?.hostile?.())return false;
 g.clearKeys?.();
 g.desktopMouse?.release?.();
 const dialog=node("dialog");dialog.id="rpg-computer-dialog";dialog.className="game-dialog standalone-dialog rpg-computer-desktop";
 dialog.setAttribute("aria-label","Willowfin Desktop");
 dialog.style.cssText="position:fixed;inset:0;margin:0;box-sizing:border-box;width:100%;height:100%;max-width:none;max-height:none;background:radial-gradient(ellipse at 80% 15%,#345776,transparent 55%),linear-gradient(145deg,#203e51,#132537);color:#ffefd0;border:0;border-radius:0;padding:clamp(12px,3vw,28px);overflow:auto;text-align:left";
 const header=node("header"),title=node("h2","Willowfin Desktop"),app=node("main"),details=node("p");
 header.style.cssText="display:flex;gap:10px;justify-content:space-between;align-items:center;flex-wrap:wrap";
 title.style.cssText="margin:0;margin-inline-end:auto";details.textContent="Select an app. Use the D-pad and A / Cross, or your keyboard and mouse.";
 let cleanup=null,version=0;
 const pauseControls=active=>{if(active)dialog.dataset.retroOwnsPad="1";else delete dialog.dataset.retroOwnsPad;};
 const back=button("Back to desktop",()=>showHome());
 const close=button("Shut down",()=>dialog.close());
 header.append(title,back,close);
 function clear(){version++;delete dialog.dataset.pcInternetActive;close.textContent="Shut down";cleanup?.();cleanup=null;pauseControls(false);header.hidden=false;header.style.display="flex";app.replaceChildren();}
 function shortcut(name,key,asset){
  const launch=button("",()=>void openApp(key));
  launch.dataset.controllerKey="pc-desktop-"+key;
  launch.style.cssText="display:grid;justify-items:center;align-content:center;gap:8px;min-height:108px;padding:10px;border:1px solid #779baf;border-radius:12px;background:#19374fe8;color:#fff1da;text-align:center";
  const icon=node("img");icon.src=itemArtUrl({iconAsset:asset},import.meta.url);icon.alt="";icon.width=48;icon.height=48;
  launch.append(icon,node("span",name));return launch;
 }
 function showHome(){
  clear();back.hidden=true;
  const shortcuts=node("nav");shortcuts.setAttribute("aria-label","Desktop apps");
  shortcuts.style.cssText="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(115px,100%),135px));gap:12px;max-width:320px";
  const browser=shortcut("PTGInternet","web","assets/item-icons/pc-internet.svg");
  const retro=shortcut("Axolotl RPG","retro","assets/item-icons/pc-axolotl-rpg.svg");
  shortcuts.append(browser,retro);app.append(details,shortcuts);browser.focus();
 }
 async function openApp(kind){
  clear();back.hidden=false;const job=version;
  if(kind==="web"){dialog.dataset.pcInternetActive="1";close.textContent="Shut down (B / Circle)";}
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
