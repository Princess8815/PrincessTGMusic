const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export function restAt(stats,initial,elapsedMs){
 const steps=Math.max(0,Math.floor(elapsedMs/1000));
 return {health:Math.min(stats.maxHealth,initial.health+steps),stamina:Math.min(stats.maxStamina,initial.stamina+steps)};
}
export const fullyRested=stats=>stats.health>=stats.maxHealth&&stats.stamina>=stats.maxStamina;
export async function restTransition(game,{persist,reason="sleep",now=()=>performance.now(),pause=wait}={}){
 const layer=document.getElementById("rpg-day-transition"),heading=document.getElementById("rpg-old-day"),meters=document.getElementById("rpg-new-day"),status=document.getElementById("rpg-day-status");
 const stats=game.player.stats,initial={health:stats.health,stamina:stats.stamina},started=now();
 if(fullyRested(stats))return true;
 layer.hidden=false;layer.classList.remove("dawn");heading.textContent=reason==="exhaustion"?"Recovering from exhaustion":"Resting";
 const update=()=>{const next=restAt(stats,initial,now()-started);Object.assign(stats,next);game.vitals.render(stats);meters.textContent="Health "+Math.ceil(stats.health)+"/"+stats.maxHealth+" · Stamina "+Math.ceil(stats.stamina)+"/"+stats.maxStamina;};
 try{
  status.textContent="+1 health and +1 stamina per second";update();
  while(game.active&&!fullyRested(stats)){const elapsed=Math.max(0,now()-started);await pause(1000-(elapsed%1000));if(game.active)update();}
  if(!game.active)return false;
  layer.classList.add("dawn");status.textContent="Fully rested. Saving progress…";
  let ok=false;try{ok=await persist();}catch(error){console.error("Rest checkpoint failed",error);}
  if(!ok)game.notify("Rest complete, but the save failed. Use Save now to try again.",true);
  return true;
 }finally{layer.hidden=true;layer.classList.remove("dawn");}
}
