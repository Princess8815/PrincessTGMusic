import {verifyStaff,watchStaffRole} from "../../script/staff-auth.js";
import {db} from "../../script/firebase.js";
import {doc,setDoc,serverTimestamp} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {PRODUCTION_SKILLS,validRecipe,loadRecipeDefaults,readRecipeOverrides,mergeRecipes} from "./recipes.js";
const $=id=>document.getElementById(id),content=$("rpg-items-content"),status=$("rpg-items-status"),rows=$("rpg-item-rows"),search=$("rpg-item-search"),filter=$("rpg-item-status-filter"),tabs=$("rpg-item-tabs"),editor=$("rpg-recipe-editor");
let items={},recipes={},allowed=false,epoch=0,category="All",selected=null,busy=false;
function clear(message){allowed=false;epoch++;rows.replaceChildren();content.hidden=true;editor.hidden=true;status.textContent=message;selected=null;}
function button(text,action){const b=document.createElement("button");b.type="button";b.textContent=text;b.addEventListener("click",action);return b;}
function options(select,entries){select.replaceChildren(...entries.map(([value,label])=>{const o=document.createElement("option");o.value=value;o.textContent=label;return o;}));}
function renderTabs(){
 const cats=["All",...new Set(Object.values(items).map(i=>i.category))];
 tabs.replaceChildren(...cats.map(cat=>{const b=button(cat,()=>{category=cat;renderTabs();render();});b.setAttribute("aria-pressed",String(cat===category));return b;}));
}
function render(){
 if(!allowed)return;
 const query=search.value.trim().toLowerCase();
 const visible=Object.entries(items).filter(([id,i])=>(category==="All"||i.category===category)&&(!filter.value||i.status===filter.value)&&[id,i.name,i.category,i.source,i.status].join(" ").toLowerCase().includes(query)).sort((a,b)=>a[1].name.localeCompare(b[1].name));
 rows.replaceChildren(...visible.map(([id,i])=>{
  const tr=document.createElement("tr");for(const value of [i.name,id,i.category,i.source,i.status,recipes[id]?.skill??"None"]){const cell=document.createElement("td");cell.textContent=value;tr.append(cell);}
  const action=document.createElement("td");action.append(button("Edit recipe",()=>openEditor(id)));tr.append(action);return tr;
 }));$("rpg-item-count").textContent=visible.length+" of "+Object.keys(items).length+" items";
}
function itemSelect(value=""){const select=document.createElement("select");options(select,[["","Select item"],...Object.entries(items).filter(([id])=>id!==selected).sort((a,b)=>a[1].name.localeCompare(b[1].name)).map(([id,i])=>[id,i.name])]);select.value=value;return select;}
function ingredientRow(data={id:"",quantity:1}){const row=document.createElement("div");row.className="rpg-recipe-ingredient";const select=itemSelect(data.id);select.className="recipe-material";const qty=document.createElement("input");qty.type="number";qty.min="1";qty.max="999";qty.value=data.quantity;qty.className="recipe-quantity";qty.setAttribute("aria-label","Ingredient quantity");row.append(select,qty,button("Remove",()=>row.remove()));$("rpg-recipe-ingredients").append(row);}
function toolRow(id=""){const row=document.createElement("div");row.className="rpg-recipe-ingredient";const select=itemSelect(id);select.className="recipe-required";row.append(select,button("Remove",()=>row.remove()));$("rpg-recipe-tools").append(row);}
function openEditor(id){
 if(busy)return;selected=id;const r=recipes[id];$("rpg-recipe-title").textContent="Recipe: "+items[id].name;
 $("rpg-recipe-skill").value=r?.skill??"";$("rpg-recipe-level").value=r?.level??1;$("rpg-recipe-xp").value=r?.xp??10;$("rpg-recipe-output").value=r?.quantity??1;
 $("rpg-recipe-ingredients").replaceChildren();$("rpg-recipe-tools").replaceChildren();for(const i of r?.ingredients??[])ingredientRow(i);for(const i of r?.requires??[])toolRow(i);
 $("rpg-recipe-result").textContent="";editor.hidden=false;editor.scrollIntoView({block:"nearest"});$("rpg-recipe-skill").focus();
}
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
 try{if(!await verifyStaff()){if(run===epoch)clear("Administrator access required.");return;}const [res,base,overrides]=await Promise.all([fetch(new URL("../json/items.json",import.meta.url),{cache:"no-store"}),loadRecipeDefaults(),readRecipeOverrides()]);if(!res.ok)throw Error("Items unavailable");const data=await res.json();if(run!==epoch)return;items=data;recipes=mergeRecipes(base,overrides,items);category="All";selected=null;options(filter,[["","All statuses"],...[...new Set(Object.values(items).map(i=>i.status))].map(s=>[s,s])]);allowed=true;content.hidden=false;status.textContent="";renderTabs();render();}
 catch(err){if(run===epoch)clear("Could not load item recipes. Check Firestore rules.");console.error(err);}
}
watchStaffRole(role=>{if(role!==true)clear(role===null?"Verifying staff access…":"Administrator access required.");else if(!allowed)void load();});
$("admin-main-tab-rpg").addEventListener("click",()=>{if(!allowed)void load();});$("rpg-item-refresh").addEventListener("click",()=>{if(!busy)void load();});search.addEventListener("input",render);filter.addEventListener("change",render);
