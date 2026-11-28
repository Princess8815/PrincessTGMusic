import { verifyStaff,watchStaffRole } from "../../script/staff-auth.js";
import { db } from "../../script/firebase.js";
import { doc,writeBatch,serverTimestamp } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {loadRockDefaults,readRockOverrides} from "./rock-config.js";
import {applyRockOverrides} from "./rock-system.js";
import { loadTreeDefaults,readTreeOverrides } from "./tree-config.js";
import { validHardness,applyHardnessOverrides,HARDNESS_MAX,validTreeXp,TREE_XP_MAX,validTreeLevel } from "./tree-system.js";
const $=id=>document.getElementById(id);
const content=$("rpg-tree-content"),status=$("rpg-tree-status"),save=$("rpg-tree-save"),search=$("rpg-tree-search");
const resourceTabs=["tree","rock"].map(id=>({id,button:$("rpg-resource-tab-"+id),panel:$("rpg-resource-panel-"+id),rows:$(id==="tree"?"rpg-tree-rows":"rpg-rock-rows")}));
let activeKind="tree";
let allowed=false,generation=0,defaults={},baseline={},draft={},busy=false;
function deny(message){generation++;allowed=false;busy=false;content.hidden=true;for(const tab of resourceTabs)tab.rows.replaceChildren();save.disabled=true;status.textContent=message;}
const changed=(id)=>draft[id].hardness!==baseline[id].hardness||draft[id].xp!==baseline[id].xp||draft[id].requiredLevel!==baseline[id].requiredLevel||draft[id].paidRequired!==baseline[id].paidRequired;
const valid=()=>Object.values(draft).every(t=>validHardness(t.hardness)&&validTreeXp(t.xp)&&validTreeLevel(t.requiredLevel)&&typeof t.paidRequired==="boolean");
function updateSave(){
  const edits=Object.keys(draft).filter(changed);
  save.disabled=!allowed||busy||!edits.length||!valid();
  $("rpg-resource-dirty").textContent=edits.length?edits.length+" unsaved resource change(s) across both tabs."+(valid()?"":" Correct invalid values before saving."):"";
}
function render(){
  if(!allowed)return;
  const query=search.value.toLowerCase().trim();
  const rows=resourceTabs.find(t=>t.id===activeKind).rows;
  for(const tab of resourceTabs)if(tab.id!==activeKind)tab.rows.replaceChildren();
  rows.replaceChildren(...Object.entries(defaults).filter(([id,t])=>t.kind===activeKind&&(id+" "+t.name+" "+t.kind).toLowerCase().includes(query)).map(([id,t])=>{
    const tr=document.createElement("tr");
    const pic=document.createElement("td"),img=document.createElement("img");img.className="rpg-tree-preview";img.alt=t.name;img.src=new URL("../"+t.iconAsset,import.meta.url).href;pic.append(img);tr.append(pic);
    const name=document.createElement("td");name.textContent=t.name;tr.append(name);
    const kind=document.createElement("td");kind.textContent=t.kind==="rock"?"Mining":"Woodcutting";tr.append(kind);
    const cell=document.createElement("td"),input=document.createElement("input");input.type="number";input.min="1";input.max=String(HARDNESS_MAX);input.step="1";input.required=true;input.value=Number.isFinite(draft[id].hardness)?String(draft[id].hardness):"";input.className="rpg-tree-hardness";input.setAttribute("aria-label",t.name+" hardness");input.disabled=busy;input.addEventListener("input",()=>{draft[id].hardness=input.valueAsNumber;updateSave();});cell.append(input);tr.append(cell);
    const xpCell=document.createElement("td"),xp=document.createElement("input");xp.type="number";xp.min="0";xp.max=String(TREE_XP_MAX);xp.step="1";xp.required=true;xp.value=Number.isFinite(draft[id].xp)?String(draft[id].xp):"";xp.className="rpg-tree-hardness";xp.setAttribute("aria-label",t.name+" XP");xp.disabled=busy;xp.addEventListener("input",()=>{draft[id].xp=xp.valueAsNumber;updateSave();});xpCell.append(xp);tr.append(xpCell);
    const levelCell=document.createElement("td"),level=document.createElement("input");level.type="number";level.min="1";level.max="1000";level.step="1";level.required=true;level.value=Number.isFinite(draft[id].requiredLevel)?String(draft[id].requiredLevel):"";level.className="rpg-tree-hardness";level.setAttribute("aria-label",t.name+" required "+(t.kind==="rock"?"Mining":"Woodcutting")+" level");level.disabled=busy;level.addEventListener("input",()=>{draft[id].requiredLevel=level.valueAsNumber;updateSave();});levelCell.append(level);tr.append(levelCell);
    const paidCell=document.createElement("td"),paid=document.createElement("input");paid.type="checkbox";paid.checked=draft[id].paidRequired;paid.disabled=busy;paid.setAttribute("aria-label",t.name+" requires paid membership");paid.addEventListener("change",()=>{draft[id].paidRequired=paid.checked;updateSave();});paidCell.append(paid);tr.append(paidCell);
    for(const text of [String(t.hardness)+" / "+String(t.xp)+" / "+String(t.requiredLevel),t.dropItem==="wood"?"Wood":t.dropItem.replaceAll("_"," "),["tree:regular","tree:oak","tree:pine","rock:stone","rock:tin","rock:copper","rock:iron","rock:coal"].includes(id)?"On map":"Not on map"]){const td=document.createElement("td");td.textContent=text;tr.append(td);}
    return tr;
  }));
  updateSave();
}
async function load(){
  const run=++generation;allowed=false;busy=false;content.hidden=true;save.disabled=true;status.textContent="Verifying staff access…";
  try{
    if(!await verifyStaff()){if(run===generation)deny("Administrator access required.");return;}
    if(run!==generation)return;
    status.textContent="Loading resource settings…";
    const [base,overrides,rockBase,rockOverrides]=await Promise.all([loadTreeDefaults(),readTreeOverrides(),loadRockDefaults(),readRockOverrides()]);
    if(run!==generation)return;
    const combine=(trees,rocks)=>Object.fromEntries([...Object.entries(trees).map(([id,t])=>["tree:"+id,{...t,kind:"tree",xp:t.woodcuttingXp}]),...Object.entries(rocks).map(([id,t])=>["rock:"+id,{...t,kind:"rock",xp:t.miningXp}])]);
    defaults=combine(base,rockBase);baseline=Object.fromEntries(Object.entries(combine(applyHardnessOverrides(base,overrides),applyRockOverrides(rockBase,rockOverrides))).map(([id,t])=>[id,{hardness:t.hardness,xp:t.xp,requiredLevel:t.requiredLevel,paidRequired:t.paidRequired===true}]));draft=structuredClone(baseline);allowed=true;content.hidden=false;status.textContent="";render();
  }catch(e){if(run===generation)deny("Could not load server resource settings. Check Firestore rules or reopen the tab.");console.error(e);}
}
watchStaffRole(role=>{if(role!==true){deny(role===null?"Verifying staff access…":"Administrator access required.");return;}if(!allowed)void load();});
$("admin-main-tab-rpg").addEventListener("click",()=>{if(!allowed)void load();});
$("rpg-tree-refresh").addEventListener("click",()=>{if(!busy)void load();});
function selectResourceTab(id,focus=false){
  activeKind=id;
  for(const tab of resourceTabs){
    const selected=tab.id===id;
    tab.button.setAttribute("aria-selected",String(selected));
    tab.button.tabIndex=selected?0:-1;
    tab.panel.hidden=!selected;
    if(selected&&focus)tab.button.focus();
  }
  search.value="";render();
}
for(const [index,tab] of resourceTabs.entries()){
  tab.button.addEventListener("click",()=>selectResourceTab(tab.id));
  tab.button.addEventListener("keydown",e=>{
    if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
    e.preventDefault();const next=e.key==="Home"?0:e.key==="End"?resourceTabs.length-1:(index+1)%resourceTabs.length;
    selectResourceTab(resourceTabs[next].id,true);
  });
}
search.addEventListener("input",render);
$("rpg-tree-form").addEventListener("submit",async event=>{
  event.preventDefault();if(!allowed||busy||!valid())return;
  const changes=Object.entries(draft).filter(([id])=>changed(id));if(!changes.length)return;
  const run=generation;busy=true;render();status.textContent="Saving resource settings…";
  try{
    if(!await verifyStaff())throw Error("Administrator access required");
    if(run!==generation)return;
    const batch=writeBatch(db);for(const [key,values] of changes){const [kind,id]=key.split(":");const {xp,...rest}=values;batch.set(doc(db,kind==="rock"?"rpgRockTypes":"rpgTreeTypes",id),{...rest,[kind==="rock"?"miningXp":"woodcuttingXp"]:xp,updatedAt:serverTimestamp()});}
    await batch.commit();if(run!==generation)return;
    baseline=structuredClone(draft);status.textContent="Saved. New game sessions will use these hardness and XP values.";
  }catch(e){if(run===generation)status.textContent="Save failed. Check staff permissions and deployed Firestore rules.";console.error(e);}
  finally{if(run===generation){busy=false;render();}}
});
