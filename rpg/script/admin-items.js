import {registerDeepConsumables} from "./deep-mine-content.js";
import {registerArcaneItems} from "./arcane-catalog.js";
import {ensureItemArt} from "./item-art.js";
import {registerTextileItems} from "./textile-workshops.js";
import {registerFishingGear,registerFoodItems} from "./food-catalog.js";
import {registerCropItems} from "./crop-catalog.js";
import {registerFurnitureItems} from "./construction.js";
import {lazyAdminPanel} from "./admin-lazy.js";
import {verifyStaff,watchStaffRole} from "../../script/staff-auth.js";
import {db} from "../../script/firebase.js";
import {doc,setDoc,serverTimestamp,writeBatch} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {STAT_LABELS,statKeys,statRange,defaultStats,validStats,mergeItemStats,readItemStatOverrides} from "./item-stats.js";
import {ITEM_TABS,itemCategory,materialArmor,bulkTargets,bulkPlan,ARMOR_WEIGHTS} from "./item-categories.js";
import {COMBAT_KEYS} from "./equipment-stats.js";
import {stackLimit,mergeStackSettings,isQuestItem} from "./item-stacking.js";
import {readRpgCollection} from "./monster-config.js";
import {PRODUCTION_SKILLS,validRecipe,loadRecipeDefaults,readRecipeOverrides,mergeRecipes} from "./recipes.js?v=bar-only-smithing";
const $=id=>document.getElementById(id),content=$("rpg-items-content"),status=$("rpg-items-status"),rows=$("rpg-item-rows"),search=$("rpg-item-search"),filter=$("rpg-item-status-filter"),tabs=$("rpg-item-tabs"),editor=$("rpg-recipe-editor");
let items={},baseItems={},recipes={},allowed=false,epoch=0,category="All",subCategory="All",selected=null,busy=false;
function clear(message){allowed=false;epoch++;rows.replaceChildren();content.hidden=true;editor.hidden=true;status.textContent=message;selected=null;}
function button(text,action){const b=document.createElement("button");b.type="button";b.textContent=text;b.addEventListener("click",action);return b;}
function options(select,entries){select.replaceChildren(...entries.map(([value,label])=>{const o=document.createElement("option");o.value=value;o.textContent=label;return o;}));}
function renderTabs(){
 tabs.replaceChildren(...["All",...Object.keys(ITEM_TABS)].map(cat=>{const b=button(cat,()=>{category=cat;subCategory="All";renderTabs();render();});b.setAttribute("aria-pressed",String(cat===category));return b;}));
 $("rpg-item-subtabs").replaceChildren(...(ITEM_TABS[category]??["All"]).map(cat=>{const b=button(cat,()=>{subCategory=cat;renderTabs();render();});b.setAttribute("aria-pressed",String(cat===subCategory));return b;}));
 $("rpg-bulk-stats").hidden=category!=="Equipment";
}
function bulkPreview(){
 const material=$("rpg-bulk-material").value,key=$("rpg-bulk-stat").value,total=$("rpg-bulk-total").valueAsNumber,scope=$("rpg-bulk-type").value;
 const result=bulkPlan(items,material,scope,key,total),preview=$("rpg-bulk-preview");preview.replaceChildren();
 for(const [id,value] of Object.entries(result)){const row=document.createElement("p");row.textContent=items[id].name+": "+(value>=0?"+":"")+value;preview.append(row);}
 $("rpg-bulk-save").disabled=!allowed||busy||!Object.keys(result).length||!Number.isInteger(total)||Object.entries(result).some(([id,value])=>{const [min,max]=statRange(key);return value<min||value>max;});return result;
}
function bulkFields(){
 const scope=$("rpg-bulk-type").value,material=$("rpg-bulk-material").value,select=$("rpg-bulk-stat"),previous=select.value;
 const keys=[...new Set(bulkTargets(items,material,scope).flatMap(([,item])=>statKeys(item)))];
 options(select,keys.map(k=>[k,STAT_LABELS[k]]));if(keys.includes(previous))select.value=previous;
 const range=scope==="armor"&&!select.value.endsWith("Level")?[-10000,10000]:statRange(select.value);
 $("rpg-bulk-total").min=range[0];$("rpg-bulk-total").max=range[1];
 $("rpg-bulk-value-label").textContent=scope==="armor"&&!select.value.endsWith("Level")?"Full set total":"Value per matching item";
 bulkPreview();
}
function initBulk(){
 const materials=Object.keys(items).filter(id=>id.endsWith("_bar")).map(id=>id.slice(0,-4)).filter(id=>materialArmor(items,id).length);
 if(materialArmor(items,"leather").length)materials.push("leather");
 options($("rpg-bulk-material"),materials.map(id=>[id,id.replaceAll("_"," ").replace(/\b\w/g,c=>c.toUpperCase())]));
 bulkFields();
}
for(const id of ["rpg-bulk-material","rpg-bulk-type","rpg-bulk-stat"])$(id).addEventListener("change",bulkFields);$("rpg-bulk-total").addEventListener("input",bulkPreview);
$("rpg-bulk-form").addEventListener("submit",async e=>{
 e.preventDefault();if(!allowed||busy)return;const plan=bulkPreview(),key=$("rpg-bulk-stat").value;if($("rpg-bulk-save").disabled)return;
 if(!confirm("Apply this stat to "+Object.keys(plan).length+" items? Other stats remain unchanged."))return;
 const run=epoch;busy=true;bulkPreview();const message=$("rpg-bulk-result");
 try{if(!await verifyStaff()||run!==epoch)throw Error("Access changed");const batch=writeBatch(db),updates={};for(const [id,value] of Object.entries(plan)){const stats=Object.fromEntries(statKeys(items[id]).map(k=>[k,k===key?value:items[id][k]]));if(!validStats(items[id],stats))throw Error("Invalid stats");updates[id]=stats;batch.set(doc(db,"rpgItemStats",id),{stats,updatedAt:serverTimestamp()});}await batch.commit();if(run!==epoch)return;for(const [id,stats] of Object.entries(updates))items[id]={...items[id],...stats};editor.hidden=true;selected=null;message.textContent="Saved "+Object.keys(updates).length+" pieces. Applies to new sessions.";render();}
 catch(err){message.textContent="Bulk save failed.";console.error(err);}finally{busy=false;bulkPreview();}
});
function render(){
 if(!allowed)return;
 const query=search.value.trim().toLowerCase();
 const visible=Object.entries(items).filter(([id,i])=>((category==="All"||itemCategory(id,i)[0]===category)&&(subCategory==="All"||itemCategory(id,i)[1]===subCategory))&&(!filter.value||i.status===filter.value)&&[id,i.name,i.category,i.source,i.status].join(" ").toLowerCase().includes(query)).sort((a,b)=>a[1].name.localeCompare(b[1].name));
 rows.replaceChildren(...visible.map(([id,i])=>{
  const tr=document.createElement("tr");for(const value of [i.name,id,i.category,i.source,i.status,recipes[id]?.skill??"None",id==="coin"?"Wallet":String(stackLimit(id,i))]){const cell=document.createElement("td");cell.textContent=value;tr.append(cell);}
  const action=document.createElement("td");action.append(button("Edit item",()=>openEditor(id)));tr.append(action);return tr;
 }));$("rpg-item-count").textContent=visible.length+" of "+Object.keys(items).length+" items";
}
function itemSelect(value=""){const select=document.createElement("select");options(select,[["","Select item"],...Object.entries(items).filter(([id])=>id!==selected).sort((a,b)=>a[1].name.localeCompare(b[1].name)).map(([id,i])=>[id,i.name])]);select.value=value;return select;}
function ingredientRow(data={id:"",quantity:1}){const row=document.createElement("div");row.className="rpg-recipe-ingredient";const select=itemSelect(data.id);select.className="recipe-material";const qty=document.createElement("input");qty.type="number";qty.min="1";qty.max="999";qty.value=data.quantity;qty.className="recipe-quantity";qty.setAttribute("aria-label","Ingredient quantity");row.append(select,qty,button("Remove",()=>row.remove()));$("rpg-recipe-ingredients").append(row);}
function toolRow(id=""){const row=document.createElement("div");row.className="rpg-recipe-ingredient";const select=itemSelect(id);select.className="recipe-required";row.append(select,button("Remove",()=>row.remove()));$("rpg-recipe-tools").append(row);}
function openEditor(id){
 if(busy)return;selected=id;const r=recipes[id];$("rpg-recipe-title").textContent="Edit: "+items[id].name;
 renderStats(id);renderStackEditor(id);
 $("rpg-recipe-skill").value=r?.skill??"";$("rpg-recipe-level").value=r?.level??1;$("rpg-recipe-xp").value=r?.xp??10;$("rpg-recipe-output").value=r?.quantity??1;
 $("rpg-recipe-ingredients").replaceChildren();$("rpg-recipe-tools").replaceChildren();for(const i of r?.ingredients??[])ingredientRow(i);for(const i of r?.requires??[])toolRow(i);
 $("rpg-recipe-result").textContent="";editor.hidden=false;editor.scrollIntoView({block:"nearest"});$("rpg-recipe-skill").focus();
}
function renderStackEditor(id){
 let panel=$("rpg-stack-editor");if(!panel){panel=document.createElement("section");panel.id="rpg-stack-editor";$("rpg-item-stat-panel").before(panel);}
 panel.replaceChildren();const item=items[id],locked=isQuestItem(id,item)||id==="coin";
 const title=document.createElement("h3");title.textContent="Inventory stacking";
 const label=document.createElement("label"),check=document.createElement("input");check.type="checkbox";check.checked=stackLimit(id,item)>1;check.disabled=Boolean(locked);label.append(check," Stackable");
 const qty=document.createElement("input");qty.type="number";qty.min=2;qty.max=9999;qty.step=1;qty.value=String(check.checked?stackLimit(id,item):99);qty.disabled=!check.checked||Boolean(locked);qty.setAttribute("aria-label","Maximum stack size");
 check.onchange=()=>qty.disabled=!check.checked;const result=document.createElement("p");
 const save=button("Save stacking",async()=>{if(!allowed||busy||selected!==id||locked)return;const limit=check.checked?qty.valueAsNumber:1;if(!Number.isInteger(limit)||limit<1||limit>9999||check.checked&&limit<2){result.textContent="Invalid stack size.";return;}busy=true;save.disabled=true;const run=epoch;try{if(!await verifyStaff()||run!==epoch)throw Error("Staff access changed");await setDoc(doc(db,"rpgItemStacking",id),{limit,updatedAt:serverTimestamp()});if(run!==epoch)return;items[id]={...items[id],stackLimit:limit};result.textContent="Saved. Applies to new game sessions.";render();}catch(e){result.textContent="Save failed; check deployed rules.";}finally{busy=false;save.disabled=false;}});
 save.disabled=Boolean(locked);panel.append(title,label,qty,save,result);if(locked)result.textContent=id==="coin"?"Currency uses the wallet, not inventory slots.":"Unique quest items remain single-slot.";
}
function renderStats(id,defaults=false){
 const panel=$("rpg-item-stat-panel"),fields=$("rpg-item-stat-fields"),item=items[id],keys=statKeys(item);panel.hidden=!keys.length;fields.replaceChildren();$("rpg-item-stat-result").textContent="";
 const values=defaults?defaultStats(baseItems[id]):item;
 for(const key of keys){const label=document.createElement("label"),input=document.createElement("input"),[min,max]=statRange(key);input.type="number";input.step="1";input.min=min;input.max=max;input.required=true;input.value=values[key];input.dataset.stat=key;label.append(STAT_LABELS[key],input);fields.append(label);}
}
$("rpg-item-stat-defaults").addEventListener("click",()=>{if(selected&&!busy)renderStats(selected,true);});
$("rpg-item-stat-form").addEventListener("submit",async e=>{
 e.preventDefault();if(!allowed||busy||!selected)return;
 const id=selected,stats=Object.fromEntries([...$("rpg-item-stat-fields").querySelectorAll("input")].map(input=>[input.dataset.stat,input.valueAsNumber]));
 const result=$("rpg-item-stat-result"),save=$("rpg-item-stat-save");
 if(!validStats(items[id],stats)){result.textContent="Invalid stat values.";return;}
 const run=epoch;busy=true;save.disabled=true;
 try{if(!await verifyStaff()||run!==epoch)throw Error("Staff access changed");await setDoc(doc(db,"rpgItemStats",id),{stats,updatedAt:serverTimestamp()});if(run!==epoch)return;items[id]={...items[id],...stats};result.textContent="Stats saved. Applies to new game sessions.";}
 catch(err){if(run===epoch)result.textContent="Save failed. Check Firestore rules.";console.error(err);}
 finally{busy=false;save.disabled=false;}
});
$("rpg-recipe-add-ingredient").addEventListener("click",()=>ingredientRow());$("rpg-recipe-add-tool").addEventListener("click",()=>toolRow());
$("rpg-recipe-cancel").addEventListener("click",()=>{if(!busy){selected=null;editor.hidden=true;}});
$("rpg-recipe-form").addEventListener("submit",async e=>{
 e.preventDefault();if(!allowed||busy||!selected)return;const id=selected,skill=$("rpg-recipe-skill").value;
 const recipe=skill?{skill,level:$("rpg-recipe-level").valueAsNumber,xp:$("rpg-recipe-xp").valueAsNumber,quantity:$("rpg-recipe-output").valueAsNumber,ingredients:[...$("rpg-recipe-ingredients").children].map(r=>({id:r.querySelector(".recipe-material").value,quantity:r.querySelector(".recipe-quantity").valueAsNumber})),requires:[...$("rpg-recipe-tools").querySelectorAll("select")].map(s=>s.value)}:null;
 if(!validRecipe(recipe,items,id)){$("rpg-recipe-result").textContent="Invalid recipe. Choose unique ingredients, valid quantities and reusable tools.";return;}
 // Precious metals remain bars only, and metal bars always use the furnace.
 if(recipe&&items[id].category==="Bar"&&recipe.skill!=="smelting"){$("rpg-recipe-result").textContent="Bars must be smelted.";return;}
 if(recipe&&items[id].category==="Tool"&&id!=="knife"&&recipe.skill!=="smithing"){$("rpg-recipe-result").textContent="Metal tools must be made at the anvil.";return;}
 const run=epoch;busy=true;$("rpg-recipe-save").disabled=true;
 try{if(!await verifyStaff()||run!==epoch)throw Error("Staff access changed");await setDoc(doc(db,"rpgRecipes",id),{recipe,updatedAt:serverTimestamp()});if(run!==epoch)return;if(recipe===null)delete recipes[id];else recipes[id]=recipe;$("rpg-recipe-result").textContent="Saved. Applies to new game sessions.";render();}
 catch(err){if(run===epoch)$("rpg-recipe-result").textContent="Save failed. Check permissions and deployed Firestore rules.";console.error(err);}
 finally{busy=false;$("rpg-recipe-save").disabled=false;}
});
async function load(){
 const run=++epoch;allowed=false;content.hidden=true;editor.hidden=true;status.textContent="Loading items and recipes…";
 try{if(!await verifyStaff()){if(run===epoch)clear("Administrator access required.");return;}const [res,base,overrides,statOverrides,stackOverrides]=await Promise.all([fetch(new URL("../json/items.json",import.meta.url),{cache:"no-store"}),loadRecipeDefaults(),readRecipeOverrides(),readItemStatOverrides(),readRpgCollection("rpgItemStacking").catch(()=>({}))]);if(!res.ok)throw Error("Items unavailable");const data=await res.json();if(run!==epoch)return;registerDeepConsumables(data);registerArcaneItems(data);registerCropItems(data);registerFoodItems(data);registerFishingGear(data,{});registerFurnitureItems(data,{});registerTextileItems(data,{});baseItems=ensureItemArt(data);items=mergeStackSettings(mergeItemStats(data,statOverrides),stackOverrides);recipes=mergeRecipes(base,overrides,items);category="All";subCategory="All";selected=null;options(filter,[["","All statuses"],...[...new Set(Object.values(items).map(i=>i.status))].map(s=>[s,s])]);allowed=true;content.hidden=false;status.textContent="";initBulk();renderTabs();render();}
 catch(err){if(run===epoch)clear("Could not load item recipes. Check Firestore rules.");console.error(err);}
}
watchStaffRole(lazyAdminPanel("items",load,role=>clear(role===null?"Verifying staff access…":"Administrator access required.")));
$("rpg-item-refresh").addEventListener("click",()=>{if(!busy)void load();});search.addEventListener("input",render);filter.addEventListener("change",render);
