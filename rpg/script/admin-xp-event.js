import {verifyStaff,watchStaffRole} from "../../script/staff-auth.js";
import {db} from "../../script/firebase.js";
import {doc,setDoc,serverTimestamp} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {validEventSettings,eventLabel,watchGlobalXp,eventState} from "./xp-events.js";
const $=id=>document.getElementById(id);
const form=$("rpg-event-form"),status=$("rpg-event-status"),current=$("rpg-event-current"),start=$("rpg-event-start"),stop=$("rpg-event-stop");
let allowed=false,busy=false,generation=0,event=null,unsubscribe=null;
function render(){current.textContent=eventLabel(event);start.disabled=!allowed||busy;stop.disabled=!allowed||busy||!eventState(event).active;}
watchStaffRole(async role=>{
  const run=++generation;unsubscribe?.();unsubscribe=null;event=null;allowed=false;form.hidden=true;status.textContent="Verifying staff access…";
  if(role!==true){status.textContent=role===null?"Verifying staff access…":"Administrator access required.";return;}
  if(!await verifyStaff()||run!==generation)return;
  allowed=true;form.hidden=false;status.textContent="";render();
  try{const un=await watchGlobalXp(value=>{if(run===generation){event=value;render();}});if(run===generation)unsubscribe=un;else un();}catch(e){status.textContent="Could not subscribe to XP event.";console.error(e);}
});
async function change(active){
  if(!allowed||busy)return;
  const multiplierTenths=active?Math.round($("rpg-event-multiplier").valueAsNumber*10):10,durationMinutes=active?$("rpg-event-duration").valueAsNumber:1;
  if(!validEventSettings(multiplierTenths,durationMinutes)){status.textContent="Enter valid multiplier and duration.";return;}
  const run=generation;busy=true;render();status.textContent=active?"Starting XP event…":"Stopping XP event…";
  try{
    if(!await verifyStaff()||run!==generation)throw Error("Staff verification failed");
    await setDoc(doc(db,"rpgEvents","globalXp"),{active,multiplierTenths,durationMinutes,startedAt:serverTimestamp()});
    if(run===generation)status.textContent=active?"XP event started.":"XP event stopped.";
  }catch(e){if(run===generation)status.textContent="Could not save XP event. Check permissions and Firestore rules.";console.error(e);}
  finally{if(run===generation){busy=false;render();}}
}
form.addEventListener("submit",e=>{e.preventDefault();void change(true);});
stop.addEventListener("click",()=>void change(false));
setInterval(()=>{if(allowed)render();},1000);
