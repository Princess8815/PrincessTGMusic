import {loadFixedRadioStations,refreshRadioSongRows,radioStationChoices} from "../rpg/script/radio-catalog.js?v=radio-year-album-1";
import {customStationId,stationName,readRadioSetting,isRadioDuration,christianGenre,MAX_STATION_LABEL} from "./radio-song-settings.js";

const elem=(tag,props={})=>Object.assign(document.createElement(tag),props);
const norm=v=>String(v??"").normalize("NFKC").trim().toLowerCase();
const pathFor=v=>{const p=String(v??"").replace(/^\.\.\//,"");return /^audio\/[^/\\\p{Cc}]+\.mp3$/iu.test(p)&&!p.includes("..")?p:"";};

// Used in the same transaction as the song so a station can't be created by
// an incomplete song save. Store names separately so empty stations survive.
export function stationWrite(id,radio,FieldPath){
 const data={songs:{[id]:radio}};
 const fields=[new FieldPath("songs",id)];
 if(radio.mode==="station"&&radio.id==="custom"){
  const key=customStationId(radio.name);
  data.names={[key]:radio.name};fields.push(new FieldPath("names",key));
 }
 return [data,{mergeFields:fields}];
}
function radioError(message){return Object.assign(Error(message),{songRadioIssue:true});}
export function mountSongRadio(form,anchor,{loadFixed=()=>loadFixedRadioStations({today:"9999-12-31"}),loadRows=refreshRadioSongRows}={}){
 const panel=elem("fieldset",{className:"form-field full-width"});
 panel.style.gridColumn="1 / -1";
 const select=elem("select",{disabled:true}),name=elem("input",{type:"text",maxLength:MAX_STATION_LABEL,placeholder:"e.g. Willowfin After Dark"});
 const label=(text,node)=>{const l=elem("label",{textContent:text+" "});l.append(node);return l;};
 const nameLabel=label("New station name",name),status=elem("p",{className:"helper",role:"status"});
 const refresh=elem("button",{type:"button",textContent:"Refresh stations"});
 panel.append(elem("legend",{textContent:"RPG radio"}),label("Station",select),nameLabel,refresh,
  elem("p",{className:"helper",textContent:"Choose a station or start one with this song. Assigned songs also play on PrincessTG Mix. The radio needs public audio. A future release date delays airplay; TBD does not."}),status);
 (anchor.closest(".form-field")||anchor.parentElement).after(panel);
 let baseline=[],choices=new Map(),settings=new Map(),current=null,previous=null,loaded=false,touched=false;
 const saved=()=>previous?.mode==="off"?"off":previous?.mode==="station"?(previous.id==="custom"?customStationId(previous.name):previous.id):"auto";
 function render(value=saved()){
  select.replaceChildren(new Option("Automatic (by genre)","auto"),new Option("Do not play on radio","off"));
  const options=new Map(choices);
  if(previous?.mode==="station"&&!options.has(saved()))options.set(saved(),previous.name??previous.id);
  for(const [id,title] of options)select.add(new Option(title,id));
  select.add(new Option("Create a new station...","new"));
  select.value=Array.from(select.options).some(o=>o.value===value)?value:saved();
  nameLabel.hidden=select.value!=="new";name.disabled=nameLabel.hidden||!loaded;
 }
 async function reload(force=false){
  status.textContent="Loading radio stations...";refresh.disabled=true;
  try{
   const [fixed,songs]=await Promise.all([loadFixed(),loadRows({refresh:force})]);
   baseline=fixed;settings=new Map(songs.map(s=>[s.id,s.radio]));if(!touched)previous=readRadioSetting(settings.get(current?.pageId));choices=new Map(radioStationChoices(fixed,songs));loaded=true;
   render(touched?select.value:saved());select.disabled=false;status.textContent="";
  }catch{status.textContent="Could not load stations. Refresh to try again.";}
  finally{refresh.disabled=false;}
 }
 refresh.onclick=()=>void reload(true);
 select.onchange=()=>{touched=true;render(select.value);if(!nameLabel.hidden)name.focus();};
 function reset(song=null){
  current=song;previous=readRadioSetting(settings.get(song?.pageId));touched=false;name.value="";render();
 }
 form.addEventListener("reset",()=>queueMicrotask(()=>reset()));
 reset();void reload();
 function intent(genre){
  const pick=select.value;
  if(!touched&&!previous)return null;
  if(pick==="auto"||pick==="off")return {mode:pick};
  if(pick==="new"){
   const title=stationName(name.value);
   if(!title)throw radioError("Enter a valid radio station name (up to 60 characters).");
   if([...choices.values(),"Starlight Radio"].some(s=>norm(s)===norm(title)))throw radioError("That station already exists. Choose it from the list.");
   return {mode:"station",id:"custom",name:title};
  }
  if(pick==="faith"&&!christianGenre(genre))throw radioError("PTG Christian Radio only plays songs with Christian in the genre.");
  if(pick.startsWith("custom-"))return {mode:"station",id:"custom",name:choices.get(pick)??previous?.name};
  return {mode:"station",id:pick};
 }
 async function prepare(setting,audioFields,songAudio,title){
  if(!setting)return {};
  if(setting.mode==="auto")return {radio:setting};
  const fixed=baseline.find(s=>s.id==="mix")?.tracks??[];
  const matches=fixed.filter(t=>norm(t.title)===norm(current?.title||title));
  const file=pathFor(audioFields.file)||pathFor(current?.file)||(matches.length===1?matches[0].path:"");
  if(!file)throw radioError("Attach the MP3 or choose existing audio before setting its radio station.");
  if(setting.mode==="off")return {file,radio:setting};
  const duration=songAudio.hasNewUpload()?await songAudio.radioDuration(file)
   :fixed.find(t=>t.path===file)?.durationSeconds??(pathFor(current?.file)===file?previous?.durationSeconds:undefined)??await songAudio.radioDuration(file);
  if(!isRadioDuration(duration))throw radioError("Radio needs a playable track between 2 seconds and 1 hour.");
  return {file,radio:{...setting,durationSeconds:Math.round(duration*1000)/1000}};
 }
 document.addEventListener("rpg-radio-setting-saved",({detail:{id,radio}})=>{
  settings.set(id,radio);
  if(radio.mode==="station"&&radio.id==="custom"){
   choices.set(customStationId(radio.name),radio.name);
   render(touched?select.value:saved());
  }
 });
 function savedSong(song,radio){
  if(radio)document.dispatchEvent(new CustomEvent("rpg-radio-setting-saved",{detail:{id:song.pageId,radio}}));
  reset(song);
 }
 return {reset,intent,prepare,savedSong};
}
