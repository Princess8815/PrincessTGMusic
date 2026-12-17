import {characterSkillUnlocked,skillUnlockMessage} from "./character-modes.js";
// Craftable processing furniture; tanning jobs persist with the character.
export const TANNING_MINUTES=1440;
export function registerTextileItems(items,stock){
 const mat=(name,icon)=>({name,icon,category:"Material",maxStack:99,source:"Livestock / crafting"});
 Object.assign(items,{wool:mat("Wool","🐑"),bow_string:mat("Bow String","🧶"),cow_hide:mat("Cow Hide","▧"),shears:{name:"Shears",icon:"✂️",category:"Tool",maxStack:1,source:"General Store"}});
 items.thread={...items.thread,source:"Spinning Wheel / General Store"};
 items.leather={...items.leather,source:"Tannery / General Store"};
 stock.shears={stock:10,price:35};
 for(const [id,n] of Object.entries({leather_boots:1,leather_gloves:1,leather_helmet:2,leather_leggings:3,leather_chestplate:4})){
  if(items[id])Object.assign(items[id],{armorType:"ranged",rangedAttack:n,rangedDefense:n,defenseLevel:1,source:"Crafting",description:"Level 1 ranged armour"});
 }
}
export function textileRecipes(base){
 const recipe=(level,xp,ingredients)=>({skill:"crafting",level,xp,quantity:1,requires:[],ingredients:Object.entries(ingredients).map(([id,quantity])=>({id,quantity}))});
 for(const [id,level] of Object.entries({leather_boots:1,leather_gloves:3,leather_helmet:5,leather_leggings:7,leather_chestplate:10})){
  if(base[id])base[id]={...base[id],level,xp:8+level*3};
 }
 for(const [id,r] of Object.entries(base))if(id.endsWith("_bow")&&r.skill==="fletching")base[id]={...r,ingredients:r.ingredients.map(i=>i.id==="thread"?{...i,id:"bow_string"}:i)};
 base.furniture_spinning_wheel=recipe(3,30,{plank:6,iron_nails:10});
 base.furniture_tannery=recipe(5,40,{plank:8,stone:6,iron_nails:15});
 return base;
}
export function nearbyTextileWorkshop(g){
 if(!g.player||!g.world||g.player.mount||g.combat?.hostile?.())return null;
 const t=g.world.tileSize,x=g.player.x/t,z=g.player.y/t;
 return (g.scene.estateObjects??[]).filter(o=>["spinning_wheel","tannery"].includes(o.furniture?.kind))
  .find(o=>Math.hypot(Math.max(o.x-x,0,x-o.x-(o.w??1)),Math.max(o.y-z,0,z-o.y-(o.h??1)))<=1.15)?.furniture??null;
}
export function tanningState(g){
 const now=g.clock.minutes,raw=g.featureState.tanning;
 if(!raw||typeof raw!=="object"||!Array.isArray(raw.jobs))g.featureState.tanning={jobs:[]};
 const st=g.featureState.tanning;st.jobs=st.jobs.filter(j=>Number.isSafeInteger(j?.ready)&&j.ready>=0&&j.ready<=Math.ceil(now)+TANNING_MINUTES&&Number.isInteger(j.quantity)&&j.quantity>0&&j.quantity<=100).slice(0,100);return st;
}
export function interactTextileWorkshop(g){
 const f=nearbyTextileWorkshop(g);if(!f)return false;
 const spin=f.kind==="spinning_wheel",name=spin?"Spinning Wheel":"Tannery";
 if(!characterSkillUnlocked(g,"crafting")){g.notify(skillUnlockMessage("crafting"));return true;}
 if(!g.servicesHUD.open({name,heading:spin?"Spin wool into bow string, or bow string into thread.":"Tan cow hides for one full in-game day.",empty:""},"textile-workshop"))return true;
 const root=g.servicesHUD.content,inv=g.inventory;
 const node=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
 const button=(text,disabled,fn)=>{const b=node("button",text);b.type="button";b.disabled=disabled;b.onclick=()=>{if(g.inventory.isBusy?.()||nearbyTextileWorkshop(g)?.id!==f.id)return;fn();draw();};return b;};
 function draw(){
  root.replaceChildren();
  if(spin){
   for(const [input,output,xp] of [["wool","bow_string",8],["bow_string","thread",5]]){
    const n=inv.count(input),label=g.world.items[input].name+" → "+g.world.items[output].name;
    root.append(node("p",label+" · "+n+" available"));
    for(const count of [...new Set([1,Math.min(99,n)])].filter(n=>n>0))root.append(button(label+" ×"+count,!inv.canExchange([{id:input,quantity:count}],[{id:output,quantity:count}]),()=>{if(inv.exchange([{id:input,quantity:count}],[{id:output,quantity:count}]))g.gainXp("crafting",xp*count);}));
   }
  }else{
   const st=tanningState(g),now=g.clock.minutes,queued=st.jobs.reduce((n,j)=>n+j.quantity,0),ready=st.jobs.filter(j=>j.ready<=now).reduce((n,j)=>n+j.quantity,0);
   root.append(node("p",queued+" hides in processing/storage · "+ready+" leather ready."));
   const next=st.jobs.filter(j=>j.ready>now).sort((a,b)=>a.ready-b.ready)[0];if(next)root.append(node("p","Next batch in "+(next.ready-now)+" in-game minutes."));
   const amount=Math.min(100-queued,inv.count("cow_hide"));
   for(const n of [...new Set([1,amount])].filter(n=>n>0))root.append(button("Tan "+n+" hide"+(n===1?"":"s"),n>amount,()=>{if(n<=100-st.jobs.reduce((a,j)=>a+j.quantity,0)&&inv.exchange([{id:"cow_hide",quantity:n}],[]))st.jobs.push({quantity:n,ready:Math.ceil(g.clock.minutes)+TANNING_MINUTES});}));
   root.append(button("Collect ready leather",!ready||!inv.capacityFor("leather"),()=>{let n=Math.min(ready,inv.capacityFor("leather"));if(n<=0||!inv.add("leather",n))return;g.gainXp("crafting",n*6);for(const j of st.jobs){if(j.ready>now||!n)continue;const used=Math.min(j.quantity,n);j.quantity-=used;n-=used;}st.jobs=st.jobs.filter(j=>j.quantity>0);}));
  }
 }draw();return true;
}
