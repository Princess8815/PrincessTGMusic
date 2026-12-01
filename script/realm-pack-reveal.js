import {BY_ID} from "./realm-cards.js";
import {cardArt} from "./realm-art.js";
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
let active=null;
export function closePackReveal(){if(active){active.close();}}
export function showPackReveal(pack,ids){
 closePackReveal();
 const dialog=make("dialog","realm-pack-reveal ptg-theme-exempt");
 const title=make("h2","","Opening "+pack.name);title.id="realm-pack-reveal-title";dialog.setAttribute("aria-labelledby",title.id);
 const stage=make("div","realm-pack-stage");
 const wrapper=make("div","realm-pack-wrapper");
 const src="../assets/realm/pack-"+pack.id.replace(/^realm-/,"")+".svg";
 for(const part of ["bottom","top"]){const img=make("img","realm-pack-"+part);img.src=src;img.alt="";wrapper.append(img);}
 const burst=make("div","realm-pack-burst");burst.setAttribute("aria-hidden","true");
 const hand=make("div","realm-pack-hand");
 const cards=ids.map((id,i)=>{
 const c=BY_ID[id];const slot=make("div","realm-pack-slot");slot.style.setProperty("--i",i);
 const flip=make("div","realm-pack-flip");
 const back=make("div","realm-pack-back");back.append(make("span","","♜"),make("small","","Realm of Axolotls"));
 const face=make("div","realm-pack-face");face.dataset.rarity=c.rarity;
 const art=make("div","realm-pack-art");art.innerHTML=cardArt(c);
 face.append(make("strong","",c.name),art,make("small","realm-pack-rarity",c.rarity+" · "+c.type));
 if(c.type==="unit")face.append(make("small","","Food "+c.food+" · Upkeep "+c.upkeep),make("small","","HP "+c.hp+" · ATK "+c.attack+" · DEF "+c.defense+" · RNG "+c.range));
 if(c.type==="building")face.append(make("small","",c.effect+(c.resource?" · "+c.resource:"")),make("small","",Object.entries(c.levels[0].cost).filter(([,v])=>v).map(([k,v])=>k+" "+v).join(" · ")));
 if(c.type==="resource")face.append(make("small","",c.effect),make("small","",Object.entries(c.amounts).filter(([,v])=>v).map(([k,v])=>k+" +"+v).join(" · ")));
 flip.append(back,face);slot.append(flip);hand.append(slot);return slot;
 });
 stage.append(wrapper,burst,hand);
 const status=make("p","realm-pack-caption","Breaking the seal…");status.setAttribute("aria-live","polite");
 const actions=make("div","realm-pack-actions");
 const skip=make("button","ptg-theme-exempt","Reveal all");skip.type="button";
 const done=make("button","ptg-theme-exempt","Continue");done.type="button";done.hidden=true;
 actions.append(skip,done);dialog.append(title,stage,status,actions);
 let timers=[],finished=false;
 const later=(fn,ms)=>timers.push(setTimeout(fn,ms));
 const revealAll=()=>{if(finished)return;finished=true;timers.forEach(clearTimeout);dialog.classList.add("opened","complete");cards.forEach(c=>c.classList.add("dealt","revealed"));title.textContent=pack.name+" opened";status.textContent="All "+cards.length+" cards added to your collection.";skip.hidden=true;done.hidden=false;done.focus();};
 skip.onclick=revealAll;done.onclick=()=>dialog.close();
 dialog.addEventListener("close",()=>{timers.forEach(clearTimeout);if(active===dialog)active=null;dialog.remove();},{once:true});
 document.body.append(dialog);active=dialog;dialog.showModal();skip.focus();
 if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){revealAll();return;}
 later(()=>{dialog.classList.add("opened");status.textContent="Revealing your cards…";},850);
 cards.forEach((c,i)=>{later(()=>c.classList.add("dealt"),1250+i*180);later(()=>{c.classList.add("revealed");status.textContent="Card "+(i+1)+" of "+cards.length+": "+BY_ID[ids[i]].name+" ("+BY_ID[ids[i]].rarity+")";},2350+i*450);});
 later(revealAll,2350+cards.length*450);
}
