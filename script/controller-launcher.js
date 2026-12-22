// Shared controller game launcher for the public site and RPG title screen.
// Add games only after their gameplay has native controller support.
export const CONTROLLER_GAMES=Object.freeze([
 {title:"Axolotl RPG",path:"rpg/index.html",description:"Adventure, combat, farming, bowling, arcade and lounge minigames.",badge:"Alpha"}
]);
const root=new URL("../",import.meta.url);
export function menuDirection(x,y,previous=""){
 const magnitude=Math.max(Math.abs(x),Math.abs(y));
 if(magnitude<.30)return "";
 if(magnitude<.58)return previous;
 return Math.abs(x)>Math.abs(y)?(x>0?"right":"left"):(y>0?"down":"up");
}
export function installControllerLauncher({canOpen=()=>!document.querySelector("#game-screen:not([hidden]),dialog[open]"),playCurrent=null}={}){
 // The RPG has its own controller navigation. Never compete with its title menu or loading screen.
 const rpgPath=new URL("rpg/index.html",root).pathname;
 // Civilization title, city, shop and verified views bind their own native gamepad
 // handlers. The site's launcher must not consume the first input there.
 const civBase=new URL("pages/axolotl-civilisation",root).pathname;
 if(["","-city","-shop","-verified"].some(suffix=>location.pathname.replace(/\.html$/,"")===civBase+suffix))return;

 if([rpgPath,rpgPath.replace(/index\.html$/,""),rpgPath.replace(/\/index\.html$/,"")].includes(location.pathname))return;
 if(window.__ptgControllerLauncher){if(playCurrent)window.__ptgControllerLauncher({canOpen,playCurrent});return;}
 if(!navigator.getGamepads)return;
 window.__ptgControllerLauncher=options=>{canOpen=options.canOpen;playCurrent=options.playCurrent;};
 let dialog=null,rows=[],selected=0,prior=[],stick="",repeatAt=0,armed=true,lastPad=null,previousFocus=null,frame=0;
 const pressed=(pad,i)=>Boolean(pad.buttons[i]?.pressed);
 function highlight(){
  rows.forEach((b,i)=>{b.setAttribute("aria-current",String(i===selected));b.style.outline=i===selected?"3px solid #f4ce81":"none";b.style.background=i===selected?"#35516b":"#1e3448";});
  rows[selected]?.focus({preventScroll:true});rows[selected]?.scrollIntoView({block:"nearest"});
 }
 function move(delta){selected=(selected+delta+rows.length)%rows.length;highlight();}
 function close(){if(!dialog)return;const old=dialog;dialog=null;old.close();old.remove();rows=[];previousFocus?.focus?.();armed=false;stick="";repeatAt=0;}
 function select(){
  const entry=CONTROLLER_GAMES[selected];if(!entry)return;
  const url=new URL(entry.path,root);close();
  if(playCurrent&&location.pathname.replace(/\/$/,"/index.html")===url.pathname)playCurrent();
  else location.assign(url.href);
 }
 function open(){
  if(dialog||!document.body||!canOpen())return;
  previousFocus=document.activeElement;selected=0;stick="";repeatAt=0;armed=false;
  dialog=document.createElement("dialog");dialog.setAttribute("aria-label","Controller games");dialog.id="ptg-controller-launcher";
  dialog.style.cssText="width:min(540px,90vw);max-height:85vh;overflow:auto;border:1px solid #91a9c0;border-radius:18px;padding:24px;background:#122334;color:#f5f2ed;box-shadow:0 20px 80px #000a;font:16px system-ui";
  const style=document.createElement("style");style.textContent="#ptg-controller-launcher::backdrop{background:rgba(7,15,28,.78);backdrop-filter:blur(4px)}";
  const title=document.createElement("h2");title.textContent="Controller games";title.style.margin="0 0 8px";
  const intro=document.createElement("p");intro.textContent="Choose a controller-ready game.";
  const list=document.createElement("div");list.style.cssText="display:grid;gap:12px;margin:20px 0";
  rows=CONTROLLER_GAMES.map((entry,i)=>{const b=document.createElement("button");b.type="button";b.style.cssText="display:block;text-align:left;width:100%;padding:16px;border:1px solid #607b92;border-radius:10px;color:#fff;font:inherit";const name=document.createElement("strong");name.textContent=entry.title+" · "+entry.badge;const desc=document.createElement("div");desc.style.cssText="font-size:14px;margin-top:6px;color:#c7d7e5";desc.textContent=entry.description;b.append(name,desc);b.onclick=()=>{selected=i;select();};list.append(b);return b;});
  const help=document.createElement("p");help.textContent="Left stick / D-pad: select · A / Cross: play · B / Circle: close";help.style.cssText="font-size:13px;color:#c7d7e5";
  const dismiss=document.createElement("button");dismiss.type="button";dismiss.textContent="Close";dismiss.onclick=close;
  dialog.append(style,title,intro,list,help,dismiss);document.body.append(dialog);
  dialog.addEventListener("cancel",e=>{e.preventDefault();close();});
  dialog.addEventListener("keydown",e=>{if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();move(["ArrowUp","ArrowLeft"].includes(e.key)?-1:1);}else if(e.key==="Escape"){e.preventDefault();close();}});
  dialog.showModal();highlight();
 }
 function poll(now){
  const pad=Array.from(navigator.getGamepads?.()??[]).find(Boolean);
  if(!pad){prior=[];lastPad=null;armed=true;if(dialog)close();frame=requestAnimationFrame(poll);return;}
  if(lastPad!==pad.index){lastPad=pad.index;prior=[];stick="";}
  const a=Array.from(pad.buttons,b=>!!b.pressed),x=pad.axes[0]||0,y=pad.axes[1]||0,dir=menuDirection(x,y,stick);
  const edge=i=>a[i]&&!prior[i],neutral=!a.some(Boolean)&&!dir;
  if(neutral)armed=true;
  if(!dialog){if(armed&&a.some((v,i)=>v&&!prior[i])&&canOpen())open();}
  else if(armed){
   if(edge(1)){close();}
   else if(edge(0)){select();}
   else{const dpad=edge(12)||edge(14)?-1:edge(13)||edge(15)?1:0;
    if(dpad)move(dpad);
    if(!dir){stick="";repeatAt=0;}else if(!dpad&&(dir!==stick||now>=repeatAt)){const first=dir!==stick;stick=dir;repeatAt=now+(first?350:160);move(dir==="up"||dir==="left"?-1:1);}
   }
  }
  prior=a;frame=requestAnimationFrame(poll);
 }
 frame=requestAnimationFrame(poll);
}

// Direct module loading also covers standalone published pages.
installControllerLauncher();
