import {verifyStaff,watchStaffRole} from "../../script/staff-auth.js";
import {db} from "../../script/firebase.js";
import {collection,getDocsFromServer,doc,writeBatch,serverTimestamp} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {BUILDINGS,defaultHours,mergeHours,validHours} from "./building-hours.js";
const $=id=>document.getElementById(id),form=$("rpg-building-form"),rows=$("rpg-building-rows"),status=$("rpg-building-status"),save=$("rpg-building-save");
let allowed=false,busy=false,epoch=0,draft={},baseline={};
const timeString=n=>String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
const fromTime=s=>/^\d\d:\d\d$/.test(s)?Number(s.slice(0,2))*60+Number(s.slice(3)):NaN;
function changed(id){return JSON.stringify(draft[id])!==JSON.stringify(baseline[id]);}
function update(){save.disabled=!allowed||busy||!BUILDINGS.every(b=>validHours(draft[b.id]))||!BUILDINGS.some(b=>changed(b.id));}
function render(){
 rows.replaceChildren(...BUILDINGS.map(b=>{
  const s=draft[b.id],tr=document.createElement("tr"),name=document.createElement("td");name.textContent=b.name;tr.append(name);
  const modeCell=document.createElement("td"),mode=document.createElement("select");mode.setAttribute("aria-label",b.name+" access");
  for(const [value,label] of [["always","Always open"],["scheduled","Scheduled hours"],["locked","Locked"]]){const o=document.createElement("option");o.value=value;o.textContent=label;mode.append(o);}
  mode.value=s.mode;mode.disabled=busy;modeCell.append(mode);tr.append(modeCell);
  const times=[];
  for(const [key,label] of [["opens","Opening time"],["closes","Closing time"]]){
   const td=document.createElement("td"),input=document.createElement("input");input.type="time";input.required=true;input.value=Number.isFinite(s[key])?timeString(s[key]):"";input.disabled=busy||s.mode!=="scheduled";input.setAttribute("aria-label",b.name+" "+label);input.addEventListener("input",()=>{s[key]=fromTime(input.value);update();});td.append(input);tr.append(td);times.push(input);
  }
  mode.addEventListener("change",()=>{s.mode=mode.value;for(const input of times)input.disabled=s.mode!=="scheduled";update();});
  return tr;
 }));update();
}
function deny(message){epoch++;allowed=false;busy=false;form.hidden=true;rows.replaceChildren();save.disabled=true;status.textContent=message;}
async function load(){
 const run=++epoch;allowed=false;busy=false;form.hidden=true;status.textContent="Loading building hours…";
 try{if(!await verifyStaff()){if(run===epoch)deny("Administrator access required.");return;}const snap=await getDocsFromServer(collection(db,"rpgBuildingHours"));if(run!==epoch)return;baseline=mergeHours(Object.fromEntries(snap.docs.map(d=>[d.id,d.data()])));draft=structuredClone(baseline);allowed=true;form.hidden=false;status.textContent="";render();}
 catch(e){if(run===epoch)deny("Could not load building hours. Check Firestore rules.");console.error(e);}
}
watchStaffRole(role=>{if(role!==true)deny(role===null?"Verifying staff access…":"Administrator access required.");else if(!allowed)void load();});
$("rpg-admin-tab-buildings").addEventListener("click",()=>{if(!allowed)void load();});
$("rpg-building-refresh").addEventListener("click",()=>{if(!busy)void load();});
$("rpg-building-defaults").addEventListener("click",()=>{if(allowed&&!busy){draft=defaultHours();render();}});
form.addEventListener("submit",async e=>{
 e.preventDefault();if(!allowed||busy||!BUILDINGS.every(b=>validHours(draft[b.id])))return;
 const changes=BUILDINGS.filter(b=>changed(b.id));if(!changes.length)return;
 const run=epoch;busy=true;render();status.textContent="Saving…";
 try{if(!await verifyStaff()||run!==epoch)throw Error("Staff access changed");const batch=writeBatch(db);for(const b of changes)batch.set(doc(db,"rpgBuildingHours",b.id),{...draft[b.id],updatedAt:serverTimestamp()});await batch.commit();if(run===epoch){baseline=structuredClone(draft);status.textContent="Saved. Online players receive the new schedules.";}}
 catch(e){if(run===epoch)status.textContent="Save failed. Check permissions and Firestore rules.";console.error(e);}
 finally{if(run===epoch){busy=false;render();}}
});
