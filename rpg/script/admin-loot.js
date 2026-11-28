import {verifyStaff,watchStaffRole} from "../../script/staff-auth.js";
import {db} from "../../script/firebase.js";
import {doc,runTransaction,serverTimestamp} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {SKILLS} from "./skills.js";
import {MAX_ENTRIES,MAX_CONDITIONS,MAX_ROLLS,validLootId,validLootTable,loadLootTables,loadQuestKeys,readLootDefaults} from "./loot-tables.js";
import {readRpgCollection} from "./monster-config.js";
const $=id=>document.getElementById(id),get=k=>$("rpg-loot-"+k),form=get("form"),status=get("status");
let items={},tables={},quests={},baseline={},draft=null,selected="",creating=false,allowed=false,busy=false,epoch=0,clean="";
const copy=v=>structuredClone(v);
const node=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
const opts=(el,entries,selected)=>{el.replaceChildren(...entries.map(([id,name])=>{const o=node("option",name);o.value=id;return o;}));if(selected!==undefined)el.value=selected;};
const btn=(label,action)=>{const b=node("button",label);b.type="button";b.onclick=action;return b;};
const field=(parent,label,input)=>{const l=node("label",label);l.append(input);parent.append(l);return input;};
const numeric=(value,min,max,change)=>{const i=node("input");i.type="number";i.min=min;i.max=max;i.step=1;i.required=true;i.value=Number.isFinite(value)?value:"";i.oninput=()=>{change(i.valueAsNumber);preview();};return i;};
const select=(entries,value,change)=>{const s=node("select");opts(s,entries,value);s.onchange=()=>{change(s.value);preview();};return s;};
const isDirty=()=>draft&&JSON.stringify([get("id").value,draft])!==clean;
function confirmDiscard(){return !isDirty()||confirm("Discard unsaved loot table edits?");}
function preview(){
 if(!draft)return;const total=draft.entries.filter(e=>!e.guaranteed).reduce((n,e)=>n+(Number.isFinite(e.weight)&&e.weight>0?e.weight:0),0);
 for(const [i,row] of [...get("entries").children].entries()){const e=draft.entries[i];row.querySelector(".loot-chance").textContent=e.guaranteed?"Guaranteed if eligible":total&&Number.isFinite(e.weight)?(e.weight/total*100).toFixed(2)+"% per roll if all eligible":"—";}
 get("preview").textContent=draft.entries.length+" / "+MAX_ENTRIES+" entries · "+draft.rolls+" weighted rolls · "+(isDirty()?"Unsaved changes":"Saved");
 get("save").disabled=!allowed||busy||!validLootTable(get("id").value,draft,items,quests);
}
function render(){
 const list=get("entries");list.replaceChildren();const allItems=[["","No drop"],...Object.entries(items).sort((a,b)=>a[1].name.localeCompare(b[1].name)).map(([id,v])=>[id,v.name])];
 draft.entries.forEach((e,index)=>{
  const row=node("section");row.className="rpg-loot-entry";const top=node("div");top.className="rpg-loot-entry-header";top.append(node("strong","Drop "+(index+1)),btn("Remove",()=>{draft.entries.splice(index,1);render();}));row.append(top);
  const fields=node("div");fields.className="rpg-stat-fields";
  field(fields,"Item",select(allItems,e.item,v=>{e.item=v;if(!v)e.guaranteed=false;render();}));
  field(fields,"Minimum quantity",numeric(e.min,1,99,v=>e.min=v));field(fields,"Maximum quantity",numeric(e.max,1,99,v=>e.max=v));
  const weight=field(fields,"Weight",numeric(e.weight,1,1000000,v=>e.weight=v));weight.disabled=e.guaranteed;
  const guarantee=node("input");guarantee.type="checkbox";guarantee.checked=e.guaranteed;guarantee.disabled=!e.item;guarantee.onchange=()=>{e.guaranteed=guarantee.checked;render();};field(fields,"Guaranteed",guarantee);
  const chance=node("p");chance.className="loot-chance";fields.append(chance);row.append(fields);
  const conditions=node("div");conditions.className="rpg-loot-conditions";conditions.append(node("strong","Conditions (all required)"));
  e.conditions.forEach((c,i)=>{const line=node("div");line.className="rpg-stat-fields";field(line,"Condition",select([["skill","Skill level"],["quest","Quest complete"]],c.kind,v=>{e.conditions[i]=v==="skill"?{kind:"skill",id:SKILLS[0].id,level:1}:{kind:"quest",id:Object.keys(quests)[0]??""};render();}));
   if(c.kind==="skill"){field(line,"Skill",select(SKILLS.map(s=>[s.id,s.name]),c.id,v=>c.id=v));field(line,"Minimum level",numeric(c.level,1,1000,v=>c.level=v));}
   else {const keys=[["","Choose a registered quest"],...Object.entries(quests)];if(c.id&&!Object.hasOwn(quests,c.id))keys.push([c.id,"Unregistered: "+c.id]);field(line,"Completed quest",select(keys,c.id,v=>c.id=v));}
   line.append(btn("Remove condition",()=>{e.conditions.splice(i,1);render();}));conditions.append(line);
  });
  const add=btn("Add condition",()=>{e.conditions.push({kind:"skill",id:SKILLS[0].id,level:1});render();});add.disabled=e.conditions.length>=MAX_CONDITIONS;conditions.append(add);row.append(conditions);list.append(row);
 });
 get("add").disabled=draft.entries.length>=MAX_ENTRIES;preview();
}
function selectTable(id,newTable=false){
 selected=id;creating=newTable;draft=newTable?{name:"",rolls:1,entries:[]}:copy(tables[id]);if(!draft)return;
 get("id").value=newTable?"":id;get("id").readOnly=!newTable;get("name").value=draft.name;get("rolls").value=draft.rolls;get("select").value=id;clean=JSON.stringify([get("id").value,draft]);render();
}
function showQuestKeys(){ $("rpg-quest-key-list").textContent=Object.entries(quests).map(([id,name])=>name+" ("+id+")").join(" · ")||"No registered quest keys."; }
function tableOptions(){opts(get("select"),Object.entries(tables).sort((a,b)=>a[1].name.localeCompare(b[1].name)).map(([id,t])=>[id,t.name]));}
async function load(){
 if(busy)return;const run=++epoch;status.textContent="Loading loot tables…";
 try{if(!await verifyStaff())throw Error("Staff required");const res=await fetch(new URL("../json/items.json",import.meta.url));if(!res.ok)throw Error("Item catalogue unavailable");const catalog=await res.json();const [defs,docs,keys]=await Promise.all([readLootDefaults(),readRpgCollection("rpgLootTables"),loadQuestKeys()]);if(run!==epoch)return;
 items=catalog;baseline=docs;quests=keys;tables={...defs};for(const [id,d] of Object.entries(docs))if(validLootTable(id,d.table,items))tables[id]=d.table;allowed=true;tableOptions();selectTable(get("select").value);showQuestKeys();get("content").hidden=false;status.textContent="Create tables here, then assign them in Monsters. Applies to new game sessions.";
 }catch(e){if(run===epoch){allowed=false;get("content").hidden=true;status.textContent="Cannot load loot tables. Check access and rules.";console.error(e);}}
}
get("select").onchange=()=>{if(busy){get("select").value=selected;return;}const id=get("select").value;if(confirmDiscard())selectTable(id);else get("select").value=selected;};
get("new").onclick=()=>{if(!busy&&confirmDiscard())selectTable("",true);};
get("reload").onclick=()=>{if(confirmDiscard())void load();};
get("id").oninput=preview;get("name").oninput=()=>{draft.name=get("name").value;preview();};get("rolls").oninput=()=>{draft.rolls=get("rolls").valueAsNumber;preview();};
get("add").onclick=()=>{if(!allowed||busy||draft.entries.length>=MAX_ENTRIES)return;draft.entries.push({item:"coin",min:1,max:1,weight:1,guaranteed:false,conditions:[]});render();};
form.onsubmit=async e=>{
 e.preventDefault();if(!allowed||busy)return;const id=get("id").value,t=copy(draft);t.name=t.name.trim();if(!validLootTable(id,t,items,quests)||(creating&&Object.hasOwn(tables,id))){status.textContent="Invalid table or duplicate ID.";return;}
 busy=true;const run=epoch;preview();const fields=[...form.querySelectorAll("input,select,button")].map(el=>[el,el.disabled]);for(const [el] of fields)el.disabled=true;
 try{if(!await verifyStaff()||run!==epoch)throw Error("Access changed");const ref=doc(db,"rpgLootTables",id),old=baseline[id];await runTransaction(db,async tx=>{const snap=await tx.get(ref);if(JSON.stringify(snap.data()?.table??null)!==JSON.stringify(old?.table??null))throw Error("Table changed; reload.");tx.set(ref,{table:t,updatedAt:serverTimestamp()});});if(run!==epoch)return;tables[id]=t;baseline[id]={table:t};tableOptions();selectTable(id);status.textContent="Loot table saved. Assign it to any monster.";
 }catch(e){status.textContent="Save failed. Reload if another administrator changed this table.";console.error(e);}finally{busy=false;for(const [el,disabled] of fields)el.disabled=disabled;preview();}
};
$("rpg-quest-key-form").onsubmit=async e=>{
 e.preventDefault();if(!allowed||busy)return;const id=$("rpg-quest-key-id").value,name=$("rpg-quest-key-name").value.trim();if(!validLootId(id)||!name||name.length>60){status.textContent="Invalid quest key.";return;}busy=true;const run=epoch;
 try{if(!await verifyStaff()||run!==epoch)throw Error("Access changed");const ref=doc(db,"rpgQuestKeys",id);await runTransaction(db,async tx=>{const snap=await tx.get(ref);if(snap.exists())throw Error("Quest key already registered.");tx.set(ref,{name,updatedAt:serverTimestamp()});});if(run!==epoch)return;quests[id]=name;showQuestKeys();render();e.target.reset();status.textContent="Quest key registered.";}catch(err){status.textContent="Quest registration failed (possibly duplicate key).";console.error(err);}finally{busy=false;preview();}
};
$("rpg-admin-tab-loot").addEventListener("click",()=>{if(!allowed)void load();});
watchStaffRole(access=>{if(access===null)return;if(!access){allowed=false;epoch++;get("content").hidden=true;return;}if(!allowed&&!$("rpg-admin-panel-loot").hidden)void load();});
