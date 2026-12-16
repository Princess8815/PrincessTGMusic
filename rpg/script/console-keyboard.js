const lower="1234567890qwertyuiopasdfghjkl-zxcvbnm.,@";
const symbols="!@#$%^&*()_-+=[]{}|\\;:'\"<>,.?/~` ";
const masked=(text,secret)=>secret?"•".repeat(Array.from(text).length):text;
const element=(tag,text)=>{
 const e=document.createElement(tag);if(text)e.textContent=text;return e;
};
const button=(text,click)=>{
 const b=element("button",text);b.type="button";b.onclick=click;return b;
};
export function showConsoleKeyboard(field,afterClose,{dock=false}={}){
 if(field.disabled||field.readOnly)return null;
 const secret=field.type==="password",dialog=element("dialog"),grid=element("div");
 const label=field.getAttribute("aria-label")||field.labels?.[0]?.textContent?.trim()||"Edit text";
 const view=element("output"),title=element("h2",label),actions=element("div");
 dialog.className="game-dialog standalone-dialog rpg-console-keyboard"+(dock?" rpg-chat-keyboard":"");
 dialog.setAttribute("aria-label","Edit "+label);
 grid.className="rpg-console-keys";actions.className="rpg-console-actions";
 view.setAttribute("aria-live",secret?"off":"polite");
 let draft=field.value,upper=false,punctuation=false;
 const max=field.maxLength>=0?field.maxLength:4000;
 const render=()=>{view.textContent=masked(draft,secret)||"Empty";};
 const add=c=>{if(draft.length+c.length<=max){draft+=c;render();}};
 const letters=Array.from(lower,(char,i)=>{
  const b=button(char,()=>{if(!b.disabled)add(b.textContent);});
  if(dock&&i<10)b.dataset.chatTopRow="true";
  grid.append(b);return b;
 });
 const redraw=()=>{
  const pool=Array.from(punctuation?symbols:upper?lower.toUpperCase():lower);
  for(const [i,b] of letters.entries()){b.disabled=!pool[i];b.textContent=pool[i]||" ";b.setAttribute("aria-label",pool[i]===" "?"Space":pool[i]||"Unavailable");}
 };
 actions.append(button("Shift",()=>{upper=!upper;punctuation=false;redraw();}),
  button("Symbols",()=>{punctuation=!punctuation;redraw();}),
  button("Space",()=>add(" ")),button("Backspace",()=>{draft=Array.from(draft).slice(0,-1).join("");render();}),
  button("Clear",()=>{draft="";render();}));
 if(field.tagName==="TEXTAREA")actions.append(button("New line",()=>add("\n")));
 const apply=(result="apply")=>{
  if(field.isConnected){
   field.value=draft;
   for(const name of ["input","change"])field.dispatchEvent(new Event(name,{bubbles:true}));
  }
  dialog.close(result);
 };
 actions.append(button(dock?"Done":"Apply",()=>apply()),button("Cancel",()=>dialog.close("cancel")));
 if(dock)actions.append(button("Chat settings",()=>apply("settings")),button("Gaming mode",()=>apply("game")));
 const suggested=element("div");suggested.className="rpg-console-actions";
 for(const option of Array.from(field.list?.options??[])){
  if(option.value.length>max)continue;
  suggested.append(button(option.value,()=>{draft=option.value;render();}));
 }
 dialog.append(title,view);
 if(suggested.childElementCount)dialog.append(suggested);
 dialog.append(grid,actions);document.body.append(dialog);
 let hotbar=null,observer=null;
 const align=()=>{if(hotbar){const top=hotbar.getBoundingClientRect().top;if(top>0)dialog.style.setProperty("--rpg-chat-keyboard-bottom",Math.max(8,Math.round(innerHeight-top+7))+"px");}};
 if(dock){
  hotbar=document.querySelector("#game-screen .game-bottom");
  if(hotbar&&typeof ResizeObserver==="function"){observer=new ResizeObserver(align);observer.observe(hotbar);}
  window.addEventListener("resize",align);
 }
 dialog.addEventListener("close",()=>{
  const result=dialog.returnValue;draft="";view.textContent="";observer?.disconnect();if(dock)window.removeEventListener("resize",align);dialog.remove();afterClose?.(result);
 },{once:true});
 redraw();render();align();dialog.showModal();
 return {dialog,first:suggested.firstElementChild??letters[dock?0:10],apply};
}
export function consoleConfirm(title,message,{confirmLabel="Confirm name",cancelLabel="Edit name"}={}){
 return new Promise(resolve=>{
  const d=element("dialog");d.className="game-dialog rpg-console-keyboard";d.setAttribute("aria-label",title);
  const actions=element("div");actions.className="rpg-console-actions";
  const cancel=button(cancelLabel,()=>d.close("no")),yes=button(confirmLabel,()=>d.close("yes"));
  cancel.autofocus=true;
  actions.append(cancel,yes);d.append(element("h2",title),element("p",message),actions);document.body.append(d);
  d.addEventListener("close",()=>{const accepted=d.returnValue==="yes";d.remove();resolve(accepted);},{once:true});
  d.showModal();cancel.focus();
 });
}

export function showConsoleColor(field,afterClose){
 if(field.disabled||field.readOnly)return null;
 const label=field.labels?.[0]?.textContent?.trim()||"Color",dialog=element("dialog"),sliders=element("div");
 dialog.className="game-dialog rpg-console-keyboard";dialog.setAttribute("aria-label",label+" color");
 sliders.className="rpg-console-colors";
 const value=element("output"),title=element("h2",label+" color");
 const hint=element("p","Use the D-pad to choose a slider. Left and right adjust the color.");
 const parts=(field.value.match(/[0-9a-f]{2}/gi)??[]).map(n=>Number.parseInt(n,16));
 const controls=["Red","Green","Blue"].map((text,i)=>{
  const row=element("label",text+" "),input=element("input");
  input.type="range";input.min=0;input.max=255;input.step=1;input.value=parts[i]??0;
  row.append(input);sliders.append(row);return input;
 });
 const read=()=>"#"+controls.map(el=>Number(el.value).toString(16).padStart(2,"0")).join("");
 const render=()=>{value.textContent=read();value.style.borderLeft="2rem solid "+value.textContent;};
 controls.forEach(input=>input.oninput=render);
 const actions=element("div");actions.className="rpg-console-actions";
 actions.append(button("Apply color",()=>{
  if(field.isConnected){field.value=read();for(const name of ["input","change"])field.dispatchEvent(new Event(name,{bubbles:true}));}
  dialog.close();
 }),button("Cancel",()=>dialog.close()));
 dialog.append(title,hint,value,sliders,actions);document.body.append(dialog);
 dialog.addEventListener("close",()=>{dialog.remove();afterClose?.();},{once:true});
 render();dialog.showModal();return {dialog,first:controls[0]};
}
