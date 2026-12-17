const tiers=["bubbles","flowey","aqualily","marina"];
export const CHAT_COLORS=Object.freeze([["Sky","#82daf7"],["Lilac","#b592ef"],["Rose","#ed9ec8"],["Amber","#f4c579"],["Mint","#a2dabd"]].map(Object.freeze));
const EXTENDED=Object.freeze([["Coral","#f98282"],["Sunset","#fdab64"],["Forest","#72aa86"],["Lagoon","#46bec1"],["Ocean","#5796e0"],["Plum","#a781d7"],["Slate","#a8b2c7"],["Snow","#eeeeff"]].map(Object.freeze));
export const chatPresetColors=tier=>tiers.indexOf(tier)>=1?[...CHAT_COLORS,...EXTENDED]:CHAT_COLORS;
const def=()=>({mode:"preset",colors:[CHAT_COLORS[0][1]]});
const hex=x=>typeof x==="string"&&/^#[0-9a-f]{6}$/i.test(x)?x.toLowerCase():null;
export function allowedChatModes(tier){
 const r=Math.max(0,tiers.indexOf(tier));
 return ["preset",...(r>=2?["rgb"]:[]),...(r>=3?["linear","radial","multi-linear","multi-radial"]:[])];
}
export function validateChatAppearance(value,tier){
 if(!value||!allowedChatModes(tier).includes(value.mode)||!Array.isArray(value.colors))return def();
 const count=value.mode.startsWith("multi-")?3:value.mode==="linear"||value.mode==="radial"?2:1;
 if(value.colors.length!==count&&(count!==3||value.colors.length!==4))return def();
 const colors=value.colors.map(hex);
 if(colors.some(c=>!c)||value.mode==="preset"&&!chatPresetColors(tier).some(([,c])=>c===colors[0]))return def();
 return {mode:value.mode,colors};
}
function luminance(c){
 const v=i=>{const n=parseInt(c.slice(i,i+2),16)/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4;};
 return .2126*v(1)+.7152*v(3)+.0722*v(5);
}
export function chatAppearanceStyle(value,tier){
 const {mode,colors}=validateChatAppearance(value,tier),light=colors.map(luminance);
 const background=colors.length===1?colors[0]:mode.endsWith("radial")?"radial-gradient(circle at 34% 28%, "+colors.join(", ")+")":"linear-gradient(135deg, "+colors.join(", ")+")";
 return {background,foreground:(Math.min(...light)+.05)/.05>=1.05/(Math.max(...light)+.05)?"#000000":"#ffffff",gradient:colors.length>1};
}
export function mountChatAppearance(parent,{onChange=()=>{}}={}){
 const doc=parent.ownerDocument,el=(tag,text)=>{const n=doc.createElement(tag);if(text)n.textContent=text;return n;};
 const settings=el("details"),controls=el("div");
 settings.className="gc-appearance";controls.className="gc-appearance-controls";
 settings.append(el("summary","Bubble appearance"),controls,el("small","Unread messages and mentions always override your bubble color."));parent.append(settings);
 let uid,tier="bubbles",raw=null;
 const label=(text,node)=>{const n=el("label",text+" ");n.append(node);return n;};
 const key=()=> "ptg-chat-bubble-v1:"+uid;
 const modes={preset:"Basic colors",rgb:"Custom RGB",linear:"Linear gradient",radial:"Radial gradient","multi-linear":"Multicolor linear","multi-radial":"Multicolor radial"};
 const emit=()=>onChange(chatAppearanceStyle(raw,tier));
 const set=(value,rebuild=false)=>{raw=validateChatAppearance(value,tier);if(uid)try{localStorage.setItem(key(),JSON.stringify(raw));}catch{}emit();if(rebuild)render();};
 function render(){
  const theme=validateChatAppearance(raw,tier),mode=el("select");
  for(const m of allowedChatModes(tier)){const o=el("option",modes[m]);o.value=m;mode.append(o);}
  mode.value=theme.mode;
  mode.addEventListener("change",()=>{
   const m=mode.value,n=m.startsWith("multi-")?3:m==="radial"||m==="linear"?2:1;
   set({mode:m,colors:m==="preset"?def().colors:Array.from({length:n},(_,i)=>theme.colors[i]??CHAT_COLORS[i][1])},true);
   controls.querySelector("select")?.focus();
  });
  controls.replaceChildren(label("Style",mode));
  if(theme.mode==="preset"){
   const select=el("select");for(const [name,c] of chatPresetColors(tier)){const o=el("option",name);o.value=c;select.append(o);}
   select.value=theme.colors[0];select.addEventListener("change",()=>set({mode:"preset",colors:[select.value]}));controls.append(label("Color",select));
  }else{
   theme.colors.forEach((color,i)=>{
    const input=el("input");input.type="color";input.value=color;
    input.addEventListener("input",()=>{const colors=validateChatAppearance(raw,tier).colors;colors[i]=input.value;set({mode:theme.mode,colors});});
    controls.append(label(theme.colors.length===1?"Color":"Color "+(i+1),input));
   });
   if(theme.mode.startsWith("multi-")){
    const extra=el("button",theme.colors.length===3?"Add fourth color":"Remove fourth color");extra.type="button";
    extra.addEventListener("click",()=>{const colors=validateChatAppearance(raw,tier).colors;if(colors.length===3)colors.push(CHAT_COLORS[3][1]);else colors.pop();set({mode:theme.mode,colors},true);controls.querySelector("button")?.focus();});
    controls.append(extra);
   }
  }
 }
 function setAccount(nextUid,nextTier){
  const account=nextUid||null;if(uid===account&&tier===nextTier)return;
  if(uid!==account){uid=account;raw=null;settings.open=false;if(uid)try{raw=JSON.parse(localStorage.getItem(key()));}catch{}}
  tier=nextTier;settings.hidden=!uid;render();emit();
 }
 setAccount(null,"bubbles");return {setAccount};
}
