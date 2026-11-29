import {calendarAt} from "./calendar.js";
const dateText=n=>{const c=calendarAt(n);return c.weekday+", "+c.month+" "+c.date+", "+c.year;};
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export async function sleepTransition(game,previous,next,save){
 const layer=document.getElementById("rpg-day-transition"),old=document.getElementById("rpg-old-day"),fresh=document.getElementById("rpg-new-day"),status=document.getElementById("rpg-day-status");
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches||document.body.classList.contains("motion-off");
 layer.hidden=false;layer.classList.remove("dawn");old.textContent=dateText(previous%1440<360?Math.max(360,previous-1440):previous);fresh.textContent=dateText(next);status.textContent=save.reason==="exhaustion"?"Too exhausted to continue…":save.reason==="late"?"The village falls asleep…":"Resting…";
 // The actual day change happens after the fade-out; gameplay remains paused.
 try{await wait(reduced?0:450);save.advance();layer.classList.add("dawn");status.textContent="6:00 AM · Saving progress…";let ok=false;
  try{ok=await save.persist();}catch(error){console.error("Day checkpoint failed",error);}
  status.textContent=ok?"6:00 AM · Progress saved":"6:00 AM · Save failed; use Save now";
  await wait(reduced?150:1050);
  if(!ok)game.notify("Day changed, but the save failed. Use Save now or try again at the next autosave.",true);
 }finally{layer.hidden=true;layer.classList.remove("dawn");}
}
