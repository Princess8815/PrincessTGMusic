import {isArcanePortableRecipe} from "./arcane-catalog.js";
import {verifyStaff,watchStaffRole} from "../../script/staff-auth.js";
import {db} from "../../script/firebase.js";
import {doc,runTransaction,serverTimestamp} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {STAT_LABELS,defaultStats,statKeys,statRange,validStats} from "./item-stats.js";
import {readItemRequirements,validItemRequirements,REQUIREMENT_SKILLS,REQUIREMENT_LIMIT} from "./item-requirements.js";
import {SKILLS,validSkillSettings,mergeSkillSettings} from "./skills.js";
import {loadRecipeDefaults,mergeRecipes,readRecipeOverrides,validRecipe} from "./recipes.js";
import {readSkillOverrides} from "./skill-config.js";
import {readItemStatOverrides} from "./item-stats.js";
import {loadRockDefaults,readRockOverrides} from "./rock-config.js";
import {loadTreeDefaults,readTreeOverrides} from "./tree-config.js";
import {applyRockOverrides} from "./rock-system.js";
import {applyHardnessOverrides} from "./tree-system.js";
import {archeryRecipe} from "./archery.js";
import {wikiSame} from "./wiki-admin-data.js";

const e=(tag,text)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;return el;};
const button=(caption,fn)=>{const el=e("button",caption);el.type="button";el.addEventListener("click",fn);return el;};
const label=(text,field)=>{const node=e("label",text);node.append(field);return node;};
function select(values,value){
 const el=e("select");
 for(const [id,n] of values){const opt=e("option",n);opt.value=id;el.append(opt);}
 el.value=value??values[0]?.[0]??"";return el;
}
function number(value,min,max){
 const input=e("input");input.type="number";input.value=String(value);input.min=min;input.max=max;input.step=1;input.required=true;return input;
}
const itemLabel=(a,b)=>a[1].name.localeCompare(b[1].name);
const kinds=[["xp","XP rewards"],["gear","Gear stats"],["levels","Equip / use requirements"],["skills","Skill progression"]];
let openPending=false;

export async function openGameAdmin(game,{openBestiary}={}){
 if(openPending||!game?.active||!game.world||document.querySelector("dialog[open]"))return false;
 openPending=true;
 try{
  if(!await verifyStaff()||!game.active||document.querySelector("dialog[open]"))return false;
  if(!document.getElementById("game-admin-css")){
   const link=e("link");link.id="game-admin-css";link.rel="stylesheet";link.href=new URL("../styles/game-admin.css",import.meta.url);document.head.append(link);
  }
  game.clearKeys();mount(game,openBestiary);
  return true;
 }finally{openPending=false;}
}

function requirementFields(requirements){
 const block=e("div"),groups=new Map();
 for(const [flag,name] of [["equip","To equip"],["use","To use"]]){
  const frame=e("fieldset"),rows=e("div"),legend=e("legend",name);
  frame.append(legend,rows);const values=new Map();groups.set(flag,values);
  const add=button("Add skill",()=>row(REQUIREMENT_SKILLS.find(s=>!Array.from(values.values()).some(v=>v.skill.value===s.id))?.id,1));
  function sync(){add.disabled=values.size>=REQUIREMENT_LIMIT;}
  function row(id,lvl){
   if(!id||values.size>=REQUIREMENT_LIMIT)return;
   const line=e("div");line.className="game-admin-req-row";
   const skill=select(REQUIREMENT_SKILLS.map(x=>[x.id,x.name]),id),level=number(lvl,1,1000);
   values.set(line,{skill,level});
   const remove=button("Remove",()=>{values.delete(line);line.remove();sync();add.focus();});
   line.append(label(name+" skill",skill),label("Required level",level),remove);rows.append(line);sync();
  }
  for(const [id,lvl] of Object.entries(requirements?.[flag]??{}))row(id,lvl);
  sync();frame.append(add);block.append(frame);
 }
 return {block,read(){
  const out={equip:{},use:{}};
  for(const [flag,rows] of groups)for(const {skill,level} of rows.values()){
   if(!skill.value||Object.hasOwn(out[flag],skill.value))throw Error("Choose each skill only once per list.");
   out[flag][skill.value]=level.valueAsNumber;
  }
  if(!validItemRequirements(out))throw Error("Use levels 1–1,000, with up to six skills per list.");
  return out;
 }};
}
function mount(game,openBestiary){
 const dialog=e("dialog"),heading=e("h2","Game management"),close=button("Close",()=>dialog.close()),head=e("header"),body=e("section");
 const menu=e("nav"),status=e("p","Loading settings…"),out=e("div");
 const search=e("input");search.type="search";search.placeholder="Filter by name";search.maxLength=80;
 const picker=select([]),catalogue=e("section"),controls=e("div"),source=select([["recipe","Crafting recipes"],["tree","Woodcutting"],["rock","Mining"]]),sourceLabel=label("XP reward type",source);
 dialog.id="game-admin-dialog";dialog.className="game-dialog game-admin-dialog";heading.id="game-admin-title";dialog.setAttribute("aria-labelledby",heading.id);close.dataset.close=dialog.id;
 menu.className="game-admin-menu";menu.dataset.rpgSubmenus="";status.setAttribute("role","status");body.className="game-admin-body";controls.className="game-admin-grid";close.className="inventory-close";
 head.append(heading,close);controls.append(sourceLabel,label("Find by name",search),label("Choose a record",picker));catalogue.append(controls,out);
 body.append(e("p","Saved changes affect the shared game catalog. Start a new game session to load them."),menu,status,catalogue);
 dialog.append(head,body);document.body.append(dialog);
 let kind="xp",open=true,busy=false,items={},stats={},requirements={},skillOverrides={},recipeOverrides={},recipes={},skillSettings={},loaded=false,requirementsReady=false,resources={};
 const sections=new Map(kinds.map(([id,name])=>[id,button(name,()=>changeTab(id))]));
 menu.append(...sections.values(),button("Monsters & loot",()=>{dialog.close();if(openBestiary)openBestiary();else document.getElementById("open-rpg-wiki")?.click();}));
 function notices(text){status.textContent=text;}
 function changeTab(id){if(busy)return;kind=id;search.value="";render(true);}
 function choices(){
  if(kind==="xp"&&source.value!=="recipe")return Object.entries(resources[source.value]?.merged??{}).sort(itemLabel);
  if(kind==="skills")return SKILLS.filter(s=>s.id!=="arcane_crafting").map(s=>[s.id,{name:s.name}]);
  return Object.entries(items).filter(([id,item])=>!item.temporary&&(kind==="gear"?statKeys(item).length>0&&["Weapon","Armor","Ammo","Tool"].includes(item.category):kind==="xp"?recipes[id]&&!archeryRecipe(id)&&!isArcanePortableRecipe(id,item)&&item.status!=="Legacy equipment":item.equipmentSlot||item.heal||item.restoreStamina||item.consumableCollectible||item.deepConsumable||item.furniture||item.category==="Tool")).sort(itemLabel);
 }
 function render(reset=false){
  sourceLabel.hidden=kind!=="xp";
  for(const [id,el] of sections)el.setAttribute("aria-pressed",String(kind===id));
  if(!loaded)return;
  const prior=reset?"":picker.value,needle=search.value.trim().toLowerCase();
  const matches=choices().filter(([id,item])=>!needle||item.name.toLowerCase().includes(needle)||id.includes(needle));
  picker.replaceChildren(...matches.map(([id,item])=>{const opt=e("option",item.name);opt.value=id;return opt;}));
  if(matches.some(([id])=>id===prior))picker.value=prior;
  draw();
 }
 function draw(){
  out.replaceChildren();
  if(!picker.value){out.append(e("p","No matches."));return;}
  if(kind==="levels"&&!requirementsReady){out.append(e("p","Extra skill requirements aren’t available on this backend yet. Gear stats, recipe XP, and skill progression are still available."));return;}
  const id=picker.value,item=items[id],current=kind;
  const form=e("form"),fields=e("div"),map=new Map();
  fields.className="game-admin-grid";
  function field(key,caption,value,min,max){const input=number(value,min,max);map.set(key,input);fields.append(label(caption,input));}
  let collect,collection,expected,accept,projection;
  if(current==="xp"&&source.value!=="recipe"){
   const src=resources[source.value],resource=src.merged[id];collection=src.collection;
   const pick=value=>value?Object.fromEntries(Object.entries(value).filter(([k])=>k!=="updatedAt")):null;
   projection=pick;expected=pick(src.raw[id]);
   field(src.xp,"XP per completed harvest",resource[src.xp],0,1000000);
   field("requiredLevel","Required level to harvest",resource.requiredLevel??1,1,1000);
   collect=()=>{if([...map.values()].some(i=>!i.checkValidity()))throw Error("Check the reward or level.");return {hardness:resource.hardness,paidRequired:resource.paidRequired===true,...Object.fromEntries([...map].map(([key,input])=>[key,input.valueAsNumber]))};};
   accept=v=>{src.raw[id]=v;src.merged[id]={...resource,...v};};
  }else if(current==="xp"){
   const r=recipes[id];collection="rpgRecipes";expected=recipeOverrides[id]??null;
   fields.append(e("p","Skill: "+(SKILLS.find(s=>s.id===r.skill)?.name??r.skill)));
   field("xp","XP per successful make",r.xp,0,1000000);field("level","Required level to make",r.level,1,1000);
   collect=()=>{const recipe={...r,...Object.fromEntries([...map].map(([key,input])=>[key,input.valueAsNumber]))};if(!validRecipe(recipe,items,id))throw Error("Check the recipe values.");return {recipe};};
   accept=v=>{recipeOverrides[id]=recipes[id]=v.recipe;};
  }else if(current==="gear"){
   collection="rpgItemStats";expected=stats[id]??null;
   const use={...defaultStats(item),...stats[id]};
   for(const key of statKeys(item)){const [min,max]=statRange(key);field(key,STAT_LABELS[key],use[key],min,max);}
   collect=()=>{const values=Object.fromEntries([...map].map(([key,input])=>[key,input.valueAsNumber]));if(!validStats(item,values))throw Error("Check the stat values.");return {stats:values};};
   accept=v=>{stats[id]=v.stats;};
  }else if(current==="levels"){
   collection="rpgItemRequirements";expected=requirements[id]?{equip:requirements[id].equip,use:requirements[id].use}:null;
   const panel=requirementFields(requirements[id]);
   fields.append(e("p","All listed skills must meet their level. These are extra conditions; built-in requirements still apply."));
   fields.append(panel.block);collect=panel.read;accept=v=>{requirements[id]=v;};
  }else{
   collection="rpgSkillSettings";
   const values=skillSettings[id];expected=skillOverrides[id]??null;
   field("startLevel","Starting level",values.startLevel,1,30);field("baseXp","Base XP",values.baseXp,1,100000);field("growthPercent","XP growth (%)",values.growthPercent,1,100);
   collect=()=>{const settings=Object.fromEntries([...map].map(([key,input])=>[key,input.valueAsNumber]));if(!validSkillSettings(settings))throw Error("Check the skill values.");return settings;};
   accept=v=>{skillOverrides[id]=skillSettings[id]=v;};
  }
  const save=e("button","Save "+(kinds.find(k=>k[0]===current)?.[1]??"settings").toLowerCase());save.type="submit";
  form.append(fields,save);out.append(form);
  form.addEventListener("submit",async ev=>{
   ev.preventDefault();if(busy||!open)return;
   let data;try{data=collect();}catch(error){notices(error.message);return;}
   if(wikiSame(projection?data:current==="xp"?data.recipe:current==="gear"?data.stats:data,expected)){notices("No changes to save.");return;}
   busy=true;save.disabled=true;picker.disabled=true;search.disabled=true;source.disabled=true;notices("Checking permissions…");
   try{
    if(!await verifyStaff()||!open||!game.active)throw Error("Staff access changed.");
    const reference=doc(db,collection,id);
    await runTransaction(db,async tx=>{
     if(!open||!game.active)throw Error("Editor closed.");
     const snapshot=await tx.get(reference);
     if(!open||!game.active)throw Error("Editor closed.");
     const value=snapshot.exists()?snapshot.data():null;
     const actual=value===null?null:projection?projection(value):current==="xp"?value.recipe:current==="gear"?value.stats:current==="levels"?{equip:value.equip,use:value.use}:{startLevel:value.startLevel,baseXp:value.baseXp,growthPercent:value.growthPercent};
     if(!wikiSame(actual,expected))throw Error("Someone changed this record. Reopen the editor before saving.");
     tx.set(reference,{...data,updatedAt:serverTimestamp()});
    });
    if(open){accept(data);draw();out.querySelector("button[type=submit]")?.focus();notices("Saved. New game sessions use these settings.");}
   }catch(error){if(open)notices(error.code==="permission-denied"?"Save denied by the backend. Check staff access and deployed rules.":error.message||"Could not save.");}
   finally{busy=false;picker.disabled=false;search.disabled=false;source.disabled=false;save.disabled=false;}
  });
 }
 search.addEventListener("input",()=>render());picker.addEventListener("change",draw);source.addEventListener("change",()=>{search.value="";render(true);});
 let stop=()=>{};
 dialog.addEventListener("close",()=>{open=false;stop();dialog.remove();game.clearKeys();},{once:true});
 dialog.showModal();close.focus();render();
 stop=watchStaffRole(allowed=>{if(allowed===false&&dialog.open)dialog.close();});
 void (async()=>{
  try{
   items=game.world.items;
   const [base,recipeData,rawStats,rawSkills,rawRequirements,treeBase,rockBase,treeRaw,rockRaw]=await Promise.all([
    loadRecipeDefaults(items),readRecipeOverrides(),readItemStatOverrides(),readSkillOverrides(),readItemRequirements().catch(()=>null),loadTreeDefaults(),loadRockDefaults(),readTreeOverrides(),readRockOverrides()
   ]);
   if(!open||!game.active)return;
   recipeOverrides=recipeData;recipes=mergeRecipes(base,recipeData,items);stats=rawStats;skillOverrides=rawSkills;skillSettings=mergeSkillSettings(rawSkills);
   resources={tree:{raw:treeRaw,merged:applyHardnessOverrides(treeBase,treeRaw),collection:"rpgTreeTypes",xp:"woodcuttingXp"},rock:{raw:rockRaw,merged:applyRockOverrides(rockBase,rockRaw),collection:"rpgRockTypes",xp:"miningXp"}};
   requirements=rawRequirements??{};requirementsReady=rawRequirements!==null;loaded=true;notices("");render(true);sections.get("xp").focus();
  }catch{if(open)notices("Could not load settings. Close and reopen to retry.");}
 })();
}
