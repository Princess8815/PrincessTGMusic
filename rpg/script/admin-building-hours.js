import {verifyStaff,watchStaffRole} from "../../script/staff-auth.js";
import {db} from "../../script/firebase.js";
import {collection,getDocsFromServer,doc,writeBatch,serverTimestamp} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {HOLIDAYS,WEEKDAYS,validCustomDate} from "./holidays.js";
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
  const days=document.createElement("td"),dayList=document.createElement("div");dayList.className="rpg-closed-days";
  function check(parent,label,checked,change){const l=document.createElement("label"),i=document.createElement("input");i.type="checkbox";i.checked=checked;i.disabled=busy;i.addEventListener("change",()=>{change(i.checked);update();});l.append(i,document.createTextNode(" "+label));parent.append(l);}
  function toggle(key,value,on){s[key]=on?[...s[key],value]:s[key].filter(v=>v!==value);}
  for(const [i,day] of WEEKDAYS.entries())check(dayList,day.slice(0,3),s.closedDays.includes(i),on=>toggle("closedDays",i,on));days.append(dayList);tr.append(days);
  const holidays=document.createElement("td"),details=document.createElement("details"),summary=document.createElement("summary"),choices=document.createElement("div");summary.textContent="Select holidays ("+s.closedHolidays.length+")";choices.className="rpg-holiday-list";
  for(const h of HOLIDAYS)check(choices,h.name,s.closedHolidays.includes(h.id),on=>{toggle("closedHolidays",h.id,on);summary.textContent="Select holidays ("+s.closedHolidays.length+")";});
  details.append(summary,choices);check(details,"Also close on federal observed dates",s.observed,on=>{s.observed=on;});holidays.append(details);
  const custom=document.createElement("input");custom.type="text";custom.placeholder="MM-DD, MM-DD";custom.value=s.customDates.join(", ");custom.disabled=busy;custom.setAttribute("aria-label",b.name+" custom annual closure dates");
  custom.addEventListener("input",()=>{const a=custom.value.split(",").map(x=>x.trim()).filter(Boolean);s.customDates=a;custom.setCustomValidity(a.every(validCustomDate)?"":"Use valid MM-DD dates.");update();});
  const label=document.createElement("label");label.textContent="Custom dates ";label.append(custom);holidays.append(label);tr.append(holidays);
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
