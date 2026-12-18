import {showConsoleKeyboard} from "./console-keyboard.js?v=chat-keyboard-4";

const PTG_HOST="princesstg-creations.com";
const HOME="https://"+PTG_HOST+"/";
const BOOKMARKS=[
 ["PrincessTG Creations",HOME],
 ["Axolotl field guide","https://en.wikipedia.org/wiki/Axolotl"],
 ["Wikimedia Commons","https://commons.wikimedia.org/"],
 ["Project Gutenberg","https://www.gutenberg.org/"],
 ["Internet Archive","https://archive.org/"]
];
const badHost=/(?:^|\.)(?:localhost|local|lan|internal|test|invalid|example|onion|home|corp|arpa)$/i;

export function computerWebAddress(input){
 const raw=String(input??"").trim();
 if(!raw||raw.length>2048||/[\x00-\x1f\x7f\\]/.test(raw))return null;
 const scheme=/^[a-z][a-z0-9+.-]*:/i.test(raw);
 const looksLikeHost=/^(?:\/\/)?[^\s/]+\.[^\s/]+(?:\/|\?|#|$)/.test(raw);
 const isSearch=!scheme&&!looksLikeHost&&!raw.startsWith("/")&&!/^(?:localhost|\[|\d+\s*$)/i.test(raw);
 if(isSearch)return {url:"https://duckduckgo.com/?q="+encodeURIComponent(raw),search:true};
 // Do not load malformed protocol-relative values, local hosts, literal IPs,
 // unofficial schemes, login-in-URL strings, or nonstandard service ports.
 const candidate=scheme?raw:raw.startsWith("//")?"https:"+raw:"https://"+raw;
 if(!/^https?:\/\/[^/]/i.test(candidate))return null;
 try{
  const address=new URL(candidate),host=address.hostname.replace(/\.$/,"");
  if(address.username||address.password||address.port||badHost.test(host)||!/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]+)$/i.test(host))return null;
  if(host===PTG_HOST||host==="www."+PTG_HOST){address.hostname=PTG_HOST;address.protocol="https:";}
  return {url:address.href,search:false};
 }catch{return null;}
}

const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
const button=(title,fn,key)=>{const b=el("button",title);b.type="button";b.addEventListener("click",fn);if(key)b.dataset.controllerKey="computer-web-"+key;return b;};
const setupFocus=(game,picker)=>{
 const pad=game?.gamepad;if(!pad?.active||!picker)return;
 pad.clearFocus();pad.scope=picker.dialog;pad.navKey="";
 if(pad.help&&pad.cursorEl)picker.dialog.append(pad.help,pad.cursorEl);
 pad.setFocus(picker.first);
};

export function mountComputerWebBrowser(root,{game=null,homeUrl=HOME}={}){
 const app=el("section"),form=el("form"),input=el("input"),bookmarks=el("div"),status=el("p"),panel=el("div"),note=el("p");
 app.className="rpg-computer-web";
 app.setAttribute("aria-label","Internet browser");
 app.style.cssText="display:grid;gap:8px;min-width:0;text-align:left";
 form.style.cssText="display:flex;flex-wrap:wrap;align-items:center;gap:6px";
 input.type="text";input.autocapitalize="none";input.spellcheck=false;input.autocomplete="off";
 input.maxLength=2048;input.placeholder="Enter a website or search";input.setAttribute("aria-label","Website or search");
 input.dataset.controllerKeyboard="computer-address";input.dataset.controllerKey="computer-web-address";input.style.cssText="flex:1 1 180px;min-width:0";
 const open=el("a","Open in a new tab");
 open.target="_blank";open.rel="noopener noreferrer";open.referrerPolicy="no-referrer";open.hidden=true;open.dataset.controllerKey="computer-web-external";
 status.setAttribute("role","status");status.style.margin="0";panel.style.minWidth="0";
 const iframe=el("iframe");iframe.title="Isolated website preview";iframe.hidden=true;iframe.tabIndex=-1;
 iframe.setAttribute("sandbox","allow-scripts");iframe.referrerPolicy="no-referrer";
 iframe.setAttribute("allow","camera 'none'; microphone 'none'; geolocation 'none'; clipboard-read 'none'; clipboard-write 'none'; fullscreen 'none'; payment 'none'; gamepad 'none'");
 iframe.style.cssText="display:none;width:100%;height:max(220px,calc(100dvh - 260px));box-sizing:border-box;border:1px solid #80938d;border-radius:6px;background:white";
 const stack=[];let cursor=-1,picker=null,closed=false,previewing=false;
 let keyButton;
 const hideFrame=()=>{previewing=false;iframe.hidden=true;iframe.style.display="none";iframe.removeAttribute("src");};
 const goPreview=()=>{
  const item=stack[cursor];if(!item||item.search||!item.url.startsWith("https:"))return;
  if(previewing){hideFrame();preview.textContent="Preview in game";return;}
  previewing=true;iframe.hidden=false;iframe.style.display="block";iframe.src=item.url;preview.textContent="Hide preview";
  status.textContent="Preview requested for "+new URL(item.url).hostname+". If it refuses to display, use Open in a new tab.";
 };
 const preview=button("Preview in game",goPreview,"preview");
 const display=()=>{
  const item=stack[cursor];hideFrame();
  previous.disabled=cursor<=0;next.disabled=cursor>=stack.length-1;
  if(!item){open.removeAttribute("href");open.hidden=true;preview.disabled=true;return;}
  input.value=item.search?item.original:item.url;
  open.href=item.url;open.hidden=false;preview.disabled=item.search||!item.url.startsWith("https:");
  preview.textContent="Preview in game";
  status.textContent=item.search?"Search is ready. Select Open in a new tab for results.":preview.disabled?"This HTTP page opens in a new tab.":"Ready to visit "+new URL(item.url).hostname+". Open a new tab or preview it in game.";
 };
 const go=(value,{embed=false}={})=>{
  const item=computerWebAddress(value);
  if(!item){status.textContent="Enter a public HTTP or HTTPS website, or enter search words.";return false;}
  stack.splice(cursor+1);stack.push({...item,original:value});
  if(stack.length>64)stack.shift();
  cursor=stack.length-1;display();if(embed&&!preview.disabled)goPreview();return true;
 };
 const previous=button("Back",()=>{if(cursor>0){cursor--;display();}},"back");
 const next=button("Forward",()=>{if(cursor<stack.length-1){cursor++;display();}},"forward");
 const home=button("Home",()=>go(homeUrl,{embed:true}),"home");
 const type=()=>{
  if(picker?.dialog?.open)return;
  picker=showConsoleKeyboard(input,result=>{
   picker=null;if(closed)return;
   if(game?.gamepad?.active){game.gamepad.clearFocus();game.gamepad.scope=app.closest("dialog");game.gamepad.setFocus(result==="apply"?submit:keyButton);}
   else if(result==="apply")input.focus();
  });
  setupFocus(game,picker);
 };
 keyButton=button("Type with controller",type,"keyboard");
 input.addEventListener("computer-keyboard",type);
 // The explicit button also works with the existing, unmodified gamepad dialog.
 const submit=el("button","Go");submit.type="submit";submit.dataset.controllerKey="computer-web-go";
 form.addEventListener("submit",event=>{event.preventDefault();go(input.value,{embed:true});});
 form.append(previous,next,home,input,submit,keyButton);
 bookmarks.style.cssText="display:flex;flex-wrap:wrap;gap:6px";
 for(const [label,url] of BOOKMARKS)bookmarks.append(button(label,()=>go(url,{embed:true}),label.toLowerCase().replaceAll(" ","-")));
 const actions=el("div");actions.style.cssText="display:flex;flex-wrap:wrap;align-items:center;gap:10px";
 actions.append(preview,open);
 note.textContent="Player-selected websites are external to Axolotl RPG. Some sites block embedded previews. Use a new tab for sign-in, search results, or full website controls.";
 note.style.cssText="font-size:.85em;margin:0;opacity:.9";
 panel.append(status,iframe);
 app.append(form,bookmarks,actions,panel,note);root.append(app);
 if(!go(homeUrl,{embed:homeUrl===HOME}))go(HOME,{embed:true});
 return ()=>{if(closed)return;closed=true;picker?.dialog?.close("cancel");hideFrame();app.remove();};
}
