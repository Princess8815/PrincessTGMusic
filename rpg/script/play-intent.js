// An early click can arrive while the home module and its dependencies are still loading.
// Record exactly one request and dispatch it to the normal character roster when ready.
(()=>{
 let queued=false,failed=false;
 const button=()=>document.getElementById("play-button");
 const status=()=>document.getElementById("rpg-play-status");
 function label(value,busy,message=""){
  const el=button(),note=status();
  if(el){el.textContent=value;if(busy)el.setAttribute("aria-busy","true");else el.removeAttribute("aria-busy");}
  if(note){note.textContent=message;note.hidden=!message;}
 }
 function capture(event){
  if(!event.target?.closest?.("#play-button"))return;
  event.preventDefault();event.stopImmediatePropagation();
  if(failed){location.reload();return;}
  if(queued)return;
  queued=true;label("Starting…",true,"Loading the game. One click is enough.");
 }
 function bootFailed(event){
  if(event.target?.id!=="rpg-home-module")return;
  failed=true;label("Retry Play",false,"The game couldn’t load. Select Retry Play to reload.");
 }
 document.addEventListener("click",capture,true);
 window.addEventListener("error",bootFailed,true);
 window.rpgPlayReady=launch=>{
  document.removeEventListener("click",capture,true);window.removeEventListener("error",bootFailed,true);
  delete window.rpgPlayReady;
  const el=button();if(!el)return;
  el.addEventListener("click",launch);label("Play Now",false);
  if(queued&&!failed){queued=false;launch();}
 };
})();
