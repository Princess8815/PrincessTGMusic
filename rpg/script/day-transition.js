import {calendarAt} from "./calendar.js";
const dateText=n=>{const c=calendarAt(n);return c.weekday+", "+c.month+" "+c.date+", "+c.year;};
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export async function sleepTransition(game,previous,next,save){
 const layer=document.getElementById("rpg-day-transition"),old=document.getElementById("rpg-old-day"),fresh=document.getElementById("rpg-new-day"),status=document.getElementById("rpg-day-status");
 const wakeLabel=calendarAt(next).time;
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches||document.body.classList.contains("motion-off");
 layer.hidden=false;layer.classList.remove("dawn");old.textContent=dateText(previous);fresh.textContent=dateText(next);status.textContent=save.reason==="exhaustion"?"Too exhausted to continue…":"Resting…";
 // The actual day change happens after the fade-out; gameplay remains paused.
 try{await wait(reduced?0:450);save.advance();layer.classList.add("dawn");status.textContent=wakeLabel+" · Saving progress…";let ok=false;
  try{ok=await save.persist();}catch(error){console.error("Day checkpoint failed",error);}
  status.textContent=ok?wakeLabel+" · Progress saved":wakeLabel+" · Save failed; use Save now";
  await wait(reduced?150:1050);
  if(!ok)game.notify("You woke up, but the save failed. Use Save now or try again at the next autosave.",true);
 }finally{layer.hidden=true;layer.classList.remove("dawn");}
}
