
import {RADIO_STORES,readStoreStations} from "../rpg/script/radio-store-stations.js";

export function mountStoreStations(root,{save}){
 const status=root.querySelector("[data-store-radio-status]"),grid=root.querySelector("[data-store-radio-rows]"),button=root.querySelector("button");
 let stations=[],saved=new Map(),ready=false,busy=false;
 const drafts=new Map(),selects=new Map();
 const sync=()=>{
  button.disabled=!ready||busy||!drafts.size;
  for(const select of selects.values())select.disabled=!ready||busy;
 };
 function setData(items,preferences){
  stations=items;saved=readStoreStations(preferences);ready=true;
  let reset=false;
  for(const [key,draft] of drafts)if((saved.get(key)??"")!==draft.expected||
   (draft.value&&!stations.some(s=>s.id===draft.value))){drafts.delete(key);reset=true;}
  if(reset)status.textContent="The lineup changed. Conflicting unsaved selections were reset.";
  render();
 }
 function render(){
  for(const [key,select] of selects){
   const value=drafts.get(key)?.value??saved.get(key)??"";
   select.replaceChildren(new Option("Automatic (shuffled)",""),...stations.map(s=>new Option(s.label+(s.count===0?" (no songs on air)":""),
    s.id)));
   if(value&&![...select.options].some(o=>o.value===value))select.add(new Option("Unavailable station",value));
   select.value=value;
  }
  sync();
 }
 for(const [id,name] of RADIO_STORES){
  const label=document.createElement("label"),select=document.createElement("select"),title=document.createElement("span");
  title.textContent=name;select.id="store-radio-"+id;label.htmlFor=select.id;
  label.append(title,select);grid.append(label);selects.set(id,select);
  select.onchange=()=>{
   const expected=drafts.get(id)?.expected??saved.get(id)??"";
   if(select.value===expected)drafts.delete(id);else drafts.set(id,{expected,value:select.value});
   status.textContent=drafts.size?"Unsaved store assignments.":"";
   sync();
  };
 }
 button.onclick=async()=>{
  if(button.disabled)return;
  busy=true;sync();status.textContent="Saving store stations…";
  try{
   const preferences=await save(new Map(drafts));
   drafts.clear();setData(stations,preferences);status.textContent="Store stations saved.";
  }catch(error){status.textContent=error.radioManagerIssue?error.message:"Couldn't verify the save. Refresh the lineup before trying again.";}
  finally{busy=false;sync();}
 };
 render();
 return {setData};
}
