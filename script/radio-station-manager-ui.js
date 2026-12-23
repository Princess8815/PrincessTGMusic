
import {planRadioChanges} from "./radio-station-manager-model.js?v=streaming-date-metadata-1";

const element=(tag,attrs={})=>Object.assign(document.createElement(tag),attrs);
const button=(text,attrs={})=>element("button",{type:"button",textContent:text,...attrs});
const option=(label,value)=>new Option(label,value);

export function mountRadioManager(root,{load,save,editStation}){
 const stationList=element("div",{className:"radio-manager-stations",role:"group",ariaLabel:"Filter by station"});
 const reload=button("Refresh lineup",{className:"secondary"});
 const search=element("input",{id:"radio-manager-search",type:"search",placeholder:"Search by song title"});
 const heading=element("h3");
 const status=element("p",{className:"helper",role:"status"});
 const selectionInfo=element("p",{className:"helper",ariaLive:"polite"});
 const songs=element("div",{className:"radio-manager-songs",role:"group",ariaLabel:"Songs"});
 const selectPage=button("Select shown",{className:"secondary"});
 const clear=button("Clear selection",{className:"secondary"});
 const more=button("Show 50 more",{className:"secondary"});
 const action=element("select",{id:"radio-manager-action"});
 const destinations=element("fieldset",{className:"radio-manager-targets"});
 const apply=button("Save assignments");
 const manage=element("details",{className:"radio-manager-crud"});
 const createName=element("input",{id:"radio-new-station",type:"text",maxLength:60,placeholder:"New station name"});
 const createHint=element("input",{id:"radio-new-genre",type:"text",maxLength:180,placeholder:"Genre / hover text"});
 const createButton=button("Create station");
 const createLine=element("div",{className:"radio-manager-line"});
 const custom=element("select",{id:"radio-custom-station"});
 const newName=element("input",{id:"radio-rename-station",type:"text",maxLength:60,placeholder:"New name"});
 const newHint=element("input",{id:"radio-station-genre",type:"text",maxLength:180,placeholder:"Genre / hover text"});
 const renameButton=button("Save station details",{className:"secondary"});
 const removeButton=button("Delete station…",{className:"secondary"});
 const customLine=element("div",{className:"radio-manager-line"});
 const confirmation=element("div",{className:"radio-manager-line",hidden:true});
 const confirmDelete=button("Delete station only");
 const cancelDelete=button("Cancel",{className:"secondary"});
 const details=element("p",{className:"helper"});
 const nav=element("div",{className:"radio-manager-line"});
 const controls=element("div",{className:"radio-manager-line"});
 const editor=element("section",{className:"radio-manager-editor"});
 const label=(forId,text)=>element("label",{htmlFor:forId,textContent:text});
 nav.append(selectPage,clear,more);
 controls.append(label(action.id,"Action"),action);
 editor.append(controls,destinations,details,apply);
 createLine.append(label(createName.id,"Create a station"),createName,label(createHint.id,"Genre / hover text"),createHint,createButton);
 customLine.append(label(custom.id,"Manage station"),custom,label(newName.id,"Display name"),newName,label(newHint.id,"Genre / hover text"),newHint,renameButton,removeButton);
 confirmation.append(element("span",{textContent:"This removes the station and its assignments, not the songs."}),confirmDelete,cancelDelete);
 manage.append(element("summary",{textContent:"Manage station names and genres"}),createLine,customLine,confirmation);
 root.replaceChildren(reload,status,manage,stationList,heading,label(search.id,"Find songs"),search,selectionInfo,nav,songs,editor);
 let catalog=null,view="",mode="add",limit=50,busy=false,everLoaded=false,failed=false;
 const selected=new Set(),targets=new Set();
 const currentRows=()=>view?(catalog?.stations.find(s=>s.id===view)?.lineup??[]):catalog?.rows??[];
 const visible=()=>currentRows().filter(row=>row.title.toLowerCase().includes(search.value.trim().toLowerCase()));
 const shownRows=()=>visible().slice(0,view?Infinity:limit);
 function sync(){
  reload.disabled=busy;
  createHint.disabled=createName.disabled=custom.disabled=busy||!catalog||failed;
  createButton.disabled=createName.disabled||!createName.value.trim();
  newHint.disabled=newName.disabled=custom.disabled||!custom.value;removeButton.disabled=confirmDelete.disabled=cancelDelete.disabled=newName.disabled||!custom.value.startsWith("custom-");
  renameButton.disabled=newName.disabled||!newName.value.trim();
  search.disabled=busy||!catalog;
  action.disabled=busy||!catalog;
  destinations.disabled=busy||!catalog||mode==="remove";
  const shown=shownRows().filter(r=>r.editable);
  selectPage.disabled=busy||!shown.some(r=>!selected.has(r.id))||selected.size>=50;
  clear.disabled=busy||!selected.size;
  more.disabled=busy;
  apply.disabled=busy||failed||!selected.size||(mode!=="remove"&&!targets.size);
  selectionInfo.textContent="Showing "+shownRows().length+" of "+currentRows().length+" songs · "+selected.size+" selected · up to 50 per save";
  details.textContent=mode==="move"?"Moves songs out of "+catalog?.choices.get(view)+" and into the checked stations. Other assignments are kept."
   :mode==="remove"?"Removes only this station. Songs stay in PrincessTG Mix."
   :"Adds songs to the checked stations without removing their current assignments.";
  for(const id of ["radio-manager-station","radio-manager-song"])for(const control of root.querySelectorAll("."+id)){
   control.disabled=busy||(control.tagName==="INPUT"&&(control.dataset.readonly==="true"||(!control.checked&&selected.size>=50)));
  }
 }
 function renderSongs(){
  const rows=visible(),chosen=shownRows(),fragment=document.createDocumentFragment();
  more.hidden=chosen.length>=rows.length;
  if(!chosen.length)fragment.append(element("p",{textContent:"No songs found."}));
  for(const row of chosen){
   if(row.special){
    const line=element("div",{className:"radio-manager-row radio-manager-scheduled"}),info=element("span");
    info.append(element("strong",{textContent:row.title}),element("small",{textContent:row.reason}));
    line.append(info);fragment.append(line);continue;
   }
   const checkbox=element("input",{type:"checkbox",className:"radio-manager-song",checked:selected.has(row.id)});
   checkbox.dataset.readonly=String(!row.editable);
   checkbox.onchange=()=>{if(checkbox.checked)selected.add(row.id);else selected.delete(row.id);sync();};
   const name=element("strong",{textContent:row.title}),note=element("small",{textContent:row.reason||[
    row.future?"Website/radio availability scheduled":row.radio?.mode==="off"?"Off air":"",
    ...row.stations.filter(id=>id!=="mix").map(id=>catalog.choices.get(id))
   ].filter(Boolean).join(" · ")||"No genre station"});
   const line=element("label",{className:"radio-manager-row"});
   const info=element("span");info.append(name,note);line.append(checkbox,info);fragment.append(line);
  }
  songs.replaceChildren(fragment);sync();
 }
 function renderAction(){
  const canMove=view&&view!=="mix";
  if(!canMove)mode="add";
  action.replaceChildren(option("Add to stations","add"));
  if(canMove)action.append(option("Move to stations","move"),option("Remove from this station","remove"));
  action.value=mode;
  destinations.hidden=mode==="remove";
  const fields=document.createDocumentFragment();
  fields.append(element("legend",{textContent:"Destination stations"}));
  for(const station of catalog?.stations??[]){
   if(station.id==="mix"||(mode==="move"&&station.id===view))continue;
   const c=element("input",{type:"checkbox",checked:targets.has(station.id)});
   c.onchange=()=>{if(c.checked)targets.add(station.id);else targets.delete(station.id);sync();};
   const l=element("label",{title:station.genreHint});l.append(c,document.createTextNode(station.label),element("small",{textContent:station.genreHint,className:"helper"}));fields.append(l);
  }
  destinations.replaceChildren(fields);sync();
 }
 function render(){
  const tiles=[{id:"",label:"All songs",count:catalog?.rows.length??0},...(catalog?.stations??[])];
  stationList.replaceChildren(...tiles.map(s=>{
   const tile=button(s.label+" · "+s.count,{className:"secondary radio-manager-station"});
   tile.title=s.genreHint??"";tile.setAttribute("aria-pressed",String(s.id===view));
   tile.onclick=()=>{view=s.id;limit=50;mode="add";selected.clear();targets.clear();render();
    [...stationList.children].find(el=>el.getAttribute("aria-pressed")==="true")?.focus();};
   return tile;
  }));
  const station=catalog?.stations.find(s=>s.id===view);
  heading.textContent=station?station.label+" · "+station.count+" "+(station.count===1?"song":"songs"):"All songs";
  const managed=custom.value;
  custom.replaceChildren(option("Choose a station",""),...(catalog?.profileStations??catalog?.stations??[]).map(s=>{const o=option(s.label,s.id);o.title=s.genreHint;return o;}));
  if([...custom.options].some(o=>o.value===managed))custom.value=managed;
  renderAction();renderSongs();
 }
 async function refresh(){
  if(busy)return;
  busy=true;failed=false;status.textContent="Loading radio stations…";sync();
  try{
   catalog=await load();
   if(view&&!catalog.choices.has(view))view="";
   selected.clear();targets.clear();everLoaded=true;
   status.textContent="Counts reflect the current lineup. Explicit radio/web availability controls remain in effect; streaming dates are informational.";
  }catch(error){failed=true;status.textContent=error.radioManagerIssue?error.message:"Could not load the lineup. Try Refresh lineup.";}
  finally{busy=false;render();}
 }
 createName.oninput=newName.oninput=sync;
 custom.onchange=()=>{confirmation.hidden=true;newName.value=custom.selectedOptions[0]?.value?custom.selectedOptions[0].text:"";newHint.value=(catalog?.profileStations??catalog?.stations)?.find(s=>s.id===custom.value)?.genreHint??"";sync();};
 removeButton.onclick=()=>{confirmation.hidden=false;cancelDelete.focus();};
 cancelDelete.onclick=()=>{confirmation.hidden=true;removeButton.focus();};
 async function writeStation(action){
  if(busy||failed||!catalog)return;
  const id=custom.value,expected=catalog.choices.get(id);
  busy=true;confirmation.hidden=true;sync();
  status.textContent="Updating custom stations…";
  let written=false,updatedId;
  try{
   updatedId=await editStation({action,id:action==="create"?undefined:id,expected,name:action==="create"?createName.value:newName.value,genreHint:action==="create"?createHint.value:newHint.value});
   written=true;
   if(action==="create"){createName.value="";createHint.value="";}
   selected.clear();targets.clear();
   catalog=await load();
   if(action==="delete"&&view===id)view="";
   status.textContent=action==="create"?"Station created. Use Add to stations to fill it.":action==="rename"||action==="profile"?"Station updated. Its songs stayed in place.":"Station deleted. No songs were deleted.";
  }catch(error){
   failed=written||error.radioManagerStale===true;
   status.textContent=written?"Station updated. Use Refresh lineup to update the list.":error.radioManagerIssue?error.message:"Couldn't update that station. Refresh the lineup before trying again.";
  }finally{
   busy=false;render();
   if(written&&!failed){
    custom.value=action==="delete"?"":updatedId;
    newName.value=custom.value?(catalog.profileStations??catalog.stations).find(s=>s.id===custom.value)?.label??"":"";newHint.value=(catalog?.profileStations??catalog?.stations)?.find(s=>s.id===custom.value)?.genreHint??"";
    sync();custom.focus();
   }
  }
 }
 createButton.onclick=()=>void writeStation("create");
 createName.onkeydown=e=>{if(e.key==="Enter"&&!createButton.disabled)createButton.click();};
 renameButton.onclick=()=>void writeStation("profile");
 newName.onkeydown=e=>{if(e.key==="Enter"&&!renameButton.disabled)renameButton.click();};
 confirmDelete.onclick=()=>void writeStation("delete");
 reload.onclick=refresh;
 search.oninput=()=>{limit=50;renderSongs();};
 more.onclick=()=>{limit+=50;renderSongs();};
 clear.onclick=()=>{selected.clear();renderSongs();};
 selectPage.onclick=()=>{for(const row of shownRows())if(row.editable&&selected.size<50)selected.add(row.id);renderSongs();};
 action.onchange=()=>{mode=action.value;if(mode==="move")targets.delete(view);renderAction();};
 apply.onclick=async()=>{
  if(busy||failed)return;
  let updates;
  try{updates=planRadioChanges(catalog,catalog.rows.filter(r=>selected.has(r.id)),{action:mode,source:view,targets:[...targets]});}
  catch(error){status.textContent=error.message;return;}
  if(!updates.length){status.textContent="Those songs are already assigned to the selected stations.";return;}
  busy=true;sync();status.textContent="Saving station assignments…";
  let written=false;
  try{
   await save(updates);written=true;
   selected.clear();targets.clear();
   catalog=await load();
   status.textContent=updates.length+" "+(updates.length===1?"song updated.":"songs updated.")+" Station counts refreshed.";
  }catch(error){
   failed=written||error.radioManagerStale===true;
   status.textContent=written?"Assignments saved. Use Refresh lineup to update the counts.":error.radioManagerIssue?error.message:"Couldn't verify the save. Refresh the lineup before trying again.";
  }finally{busy=false;render();}
 };
 sync();
 return {open:()=>!everLoaded&&!busy?refresh():undefined};
}
