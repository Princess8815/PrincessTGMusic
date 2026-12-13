import {deepBonusLootAllowed} from "./deep-mine-content.js";
import {MONSTER_FIELDS,MONSTER_EQUIPMENT_FIELDS,combatLevel} from "./monster-config.js";
import {MAX_ENTRIES,MAX_ROLLS,validLootId} from "./loot-tables.js";
import {editableMonster,validateWikiLoot,wikiSame,uniqueMonsterLootId} from "./wiki-admin-data.js";

const el=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node;};
const button=(text,fn)=>{const b=el("button",text);b.type="button";b.onclick=fn;return b;};
const field=(parent,text,input)=>{const l=el("label",text);l.append(input);parent.append(l);return input;};
const number=(value,min,max,required=true)=>{const i=el("input");i.type="number";i.min=min;i.max=max;i.step=1;i.required=required;i.value=value??"";return i;};

async function api(){
 const [{db,auth},sdk,staff]=await Promise.all([import("../../script/firebase.js"),import("https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js"),import("../../script/staff-auth.js")]);
 return {db,auth,...sdk,verify:staff.verifyStaff};
}

export async function openWikiEditor(host,world,action,{canEdit,onSaved,isCurrent=()=>true}={}){
 const id=action.id,tableOnly=action.kind==="table",local=tableOnly?null:world.monsters[id];
 if(!isCurrent()||!canEdit?.()||!validLootId(id)||(tableOnly?!Object.hasOwn(world.lootTables??{},id):!local||local.wikiProcedural&&!local.wikiEditable))return;
 const status=el("p","Checking administrator access…");status.setAttribute("role","status");host.replaceChildren(status);
 const a=await api();
 const uid=a.auth.currentUser?.uid;
 const allowed=async()=>isCurrent()&&canEdit()&&uid&&await a.verify()&&a.auth.currentUser?.uid===uid;
 if(!await allowed()){if(isCurrent())status.textContent="Administrator access could not be verified.";return;}
 const ref=tableOnly?null:a.doc(a.db,"rpgMonsters",id),snap=ref?await a.getDocFromServer(ref):null,baseline=snap?.data()?.stats??null;
 if(!isCurrent())return;
 const stats=ref?editableMonster(id,{...local,...baseline}):null;
 const form=el("form");form.className="wiki-editor-form";
 const warning=el("p","Save updates the shared game catalogue for new sessions, including when opened from a preview. It does not edit player saves.");
 let busy=false;
 const submit=el("button",action.kind==="monster"?"Save monster stats":"Save loot table");submit.type="submit";
 host.replaceChildren(el("h3",(action.kind==="monster"?"Stat editor: ":"Loot editor: ")+(stats?.name??world.lootTables[id].name)),warning,status,form);
 status.textContent="";
 function failed(error){
  console.warn("RPG wiki editor:",error);
  status.textContent=error?.message==="catalogue changed"?"Someone changed this entry. Go back and reopen the editor before saving.":error?.name==="FirebaseError"?"Could not save. Check your connection and administrator access, then retry.":String(error?.message??"Could not save.");
 }
 async function commit(run,message){
  if(busy)return;
  busy=true;submit.disabled=true;status.textContent="Saving…";
  try{
   if(!await allowed())throw Error("Administrator access changed. Nothing was saved.");
   const result=await run();
   if(!isCurrent())return;
   onSaved?.(result);status.textContent=message;
  }catch(e){if(isCurrent())failed(e);}finally{busy=false;submit.disabled=false;}
 }
 if(action.kind==="monster"){
  const inputs={},grid=el("div"),preview=el("p");grid.className="wiki-editor-grid";
  for(const [key,[label,min,max]] of Object.entries(MONSTER_FIELDS))inputs[key]=field(grid,label,number(stats[key],min,max));
  for(const [key,label] of Object.entries(MONSTER_EQUIPMENT_FIELDS))inputs[key]=field(grid,label,number(stats[key],0,10000,false));
  const get=()=>editableMonster(id,stats,Object.fromEntries(Object.entries(inputs).map(([k,i])=>[k,i.value===""&&!i.required?undefined:i.valueAsNumber])));
  const update=()=>{try{preview.textContent="Calculated combat level: "+combatLevel(get());}catch{preview.textContent="Complete all required stats within their shown ranges.";}};
  form.addEventListener("input",update);update();
  form.append(grid,preview,submit);
  form.onsubmit=e=>{e.preventDefault();void commit(async()=>{
   const next=get();
   await a.runTransaction(a.db,async tx=>{
    const live=await tx.get(ref);if(!wikiSame(live.data()?.stats??null,baseline))throw Error("catalogue changed");
    tx.set(ref,{stats:next,updatedAt:a.serverTimestamp()});
   });
   submit.hidden=true;return {id,stats:next};
  },"Monster stats saved. Current encounters are unchanged.");};
  return;
 }
 const linkedId=tableOnly?id:stats.lootTable??"";
 if(linkedId&&!validLootId(linkedId))throw Error("Invalid loot table ID.");
 const tableId=linkedId||uniqueMonsterLootId(id,world.lootTables??{});
 const lootRef=a.doc(a.db,"rpgLootTables",tableId),lootSnap=await a.getDocFromServer(lootRef),tableBaseline=lootSnap.data()?.table??null;
 if(!isCurrent())return;
 if(!linkedId&&tableBaseline)throw Error("That new table ID is already in use. Reopen the wiki after refreshing.");
 const initial=tableBaseline??world.lootTables?.[tableId]??{name:(stats?.name??"Monster")+" drops",rolls:1,entries:[]};
 const draft=structuredClone(initial),meta=el("div"),list=el("div"),deepTable=Boolean(local?.wikiProcedural)||tableId.startsWith("deep_wiki_");
 meta.className="wiki-editor-grid";list.className="wiki-editor-loot";
 const sameTable=Object.entries(world.monsters).filter(([other,m])=>other!==id&&m.lootTable===tableId&&!m.wikiProcedural).map(([,m])=>m.name);
 if(sameTable.length)form.append(el("p","Shared table. Changes also affect: "+sameTable.join(", ")+"."));
 if(!linkedId)form.append(el("p","Saving will create a new table and assign it to this monster."));
 const title=el("input");title.type="text";title.required=true;title.maxLength=60;title.value=draft.name;
 const rolls=number(draft.rolls,0,MAX_ROLLS);field(meta,"Table name",title);field(meta,"Weighted rolls",rolls);
 const catalogue=el("datalist");catalogue.id="wiki-editor-items";
 for(const [key,item] of Object.entries(world.items??{}).sort((a,b)=>(a[1].name??a[0]).localeCompare(b[1].name??b[0]))){
  if(["broken_fishing_rod","repaired_fishing_rod"].includes(key)||item.status==="Legacy equipment"||deepTable&&!deepBonusLootAllowed(key,world.items))continue;
  const o=el("option");o.value=key;o.label=item.name;catalogue.append(o);
 }
 const add=button("Add loot item",()=>{if(busy||draft.entries.length>=MAX_ENTRIES)return;draft.entries.push({item:"",min:1,max:1,weight:1,guaranteed:false,conditions:[]});render();list.lastChild?.querySelector("input")?.focus();});
 function render(){
  list.replaceChildren();
  draft.entries.forEach((entry,index)=>{
   const row=el("section"),heading=el("div"),fields=el("div");
   row.className="wiki-editor-entry";heading.className="wiki-editor-entry-heading";fields.className="wiki-editor-grid";
   heading.append(el("strong","Drop "+(index+1)),button("Remove",()=>{if(busy)return;draft.entries.splice(index,1);render();}));
   const item=el("input");item.setAttribute("list",catalogue.id);item.value=entry.item;item.placeholder="Empty = no drop";item.oninput=()=>{entry.item=item.value.trim();if(!entry.item){entry.guaranteed=false;guaranteed.checked=false;weight.disabled=false;}guaranteed.disabled=!entry.item;};
   field(fields,"Item ID",item);
   for(const [key,label,max] of [["min","Minimum quantity",99],["max","Maximum quantity",99],["weight","Weight",1000000]]){
    const i=number(entry[key],1,max);i.dataset.lootField=key;i.oninput=()=>entry[key]=i.valueAsNumber;field(fields,label,i);
   }
   const weight=fields.querySelector('[data-loot-field="weight"]');weight.disabled=entry.guaranteed;
   const guaranteed=el("input");guaranteed.type="checkbox";guaranteed.checked=entry.guaranteed;guaranteed.disabled=!entry.item;guaranteed.onchange=()=>{entry.guaranteed=guaranteed.checked;weight.disabled=entry.guaranteed;};field(fields,"Guaranteed",guaranteed);
   row.append(heading,fields);
   if(entry.conditions.length)row.append(el("small","Existing requirements kept: "+entry.conditions.map(c=>c.kind==="quest"?"Quest "+c.id:c.id+" level "+c.level).join(" and ")));
   list.append(row);
  });
  add.disabled=draft.entries.length>=MAX_ENTRIES;
 }
 form.append(meta,catalogue,list,add,submit);render();
 form.onsubmit=e=>{e.preventDefault();void commit(async()=>{
  draft.name=title.value;draft.rolls=rolls.valueAsNumber;
  if(deepTable&&draft.entries.some(e=>!deepBonusLootAllowed(e.item,world.items)))throw Error("Deep Mine bonus tables cannot include quest items or reserved rewards.");
  const next=validateWikiLoot(tableId,draft,world.items),nextStats=ref?editableMonster(id,stats,{lootTable:tableId}):null;
  await a.runTransaction(a.db,async tx=>{
   const [liveMonster,liveTable]=await Promise.all([ref?tx.get(ref):null,tx.get(lootRef)]);
   if(!wikiSame(liveMonster?.data()?.stats??null,baseline)||!wikiSame(liveTable.data()?.table??null,tableBaseline))throw Error("catalogue changed");
   tx.set(lootRef,{table:next,updatedAt:a.serverTimestamp()});
   if(ref&&!linkedId)tx.set(ref,{stats:nextStats,updatedAt:a.serverTimestamp()});
  });
  submit.hidden=true;return {id:ref?id:null,stats:nextStats,tableId,table:next};
 },"Loot table saved. New game sessions will use it.");};
}
