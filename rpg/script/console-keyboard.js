const lower="1234567890qwertyuiopasdfghjkl-zxcvbnm.,@";
const symbols="!@#$%^&*()_-+=[]{}|\\;:'\"<>,.?/~` ";
const masked=(text,secret)=>secret?"•".repeat(Array.from(text).length):text;
const element=(tag,text)=>{
 const e=document.createElement(tag);if(text)e.textContent=text;return e;
};
const button=(text,click)=>{
 const b=element("button",text);b.type="button";b.onclick=click;return b;
};
export function showConsoleKeyboard(field,afterClose){
 if(field.disabled||field.readOnly)return null;
 const secret=field.type==="password",dialog=element("dialog"),grid=element("div");
 const label=field.getAttribute("aria-label")||field.labels?.[0]?.textContent?.trim()||"Edit text";
 const view=element("output"),title=element("h2",label),actions=element("div");
 dialog.className="game-dialog standalone-dialog rpg-console-keyboard";
 dialog.setAttribute("aria-label","Edit "+label);
 grid.className="rpg-console-keys";actions.className="rpg-console-actions";
 view.setAttribute("aria-live",secret?"off":"polite");
 let draft=field.value,upper=false,punctuation=false;
 const max=field.maxLength>=0?field.maxLength:4000;
 const render=()=>{view.textContent=masked(draft,secret)||"Empty";};
 const add=c=>{if(draft.length+c.length<=max){draft+=c;render();}};
 const letters=Array.from(lower,(char,i)=>{
  const b=button(char,()=>{if(!b.disabled)add(b.textContent);});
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
 actions.append(button("Apply",()=>{
  if(field.isConnected){
   field.value=draft;
   for(const name of ["input","change"])field.dispatchEvent(new Event(name,{bubbles:true}));
  }
  dialog.close();
 }),button("Cancel",()=>dialog.close()));
 dialog.append(title,view,grid,actions);document.body.append(dialog);
 dialog.addEventListener("close",()=>{draft="";view.textContent="";dialog.remove();afterClose?.();},{once:true});
 redraw();render();dialog.showModal();
 return {dialog,first:letters[10]};
}
export function consoleConfirm(title,message){
 return new Promise(resolve=>{
  const d=element("dialog");d.className="game-dialog standalone-dialog";d.setAttribute("aria-label",title);
  const actions=element("div");actions.className="rpg-console-actions";
  const cancel=button("Cancel",()=>d.close("no")),yes=button("Confirm",()=>d.close("yes"));
  actions.append(cancel,yes);d.append(element("h2",title),element("p",message),actions);document.body.append(d);
  d.addEventListener("close",()=>{const accepted=d.returnValue==="yes";d.remove();resolve(accepted);},{once:true});
  d.showModal();cancel.focus();
 });
}
