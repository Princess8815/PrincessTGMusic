import {radioProfile,RADIO_BRANDS} from "../rpg/script/radio-branding.js";
import {loadFixedRadioStations,refreshRadioSongRows,radioStationChoices,currentRadioProfiles} from "../rpg/script/radio-catalog.js?v=streaming-date-metadata-1";
import {customStationId,stationName,readRadioSetting,isRadioDuration,christianGenre,MAX_STATION_LABEL,radioStationRefs,radioStationKey} from "./radio-song-settings.js?v=streaming-date-metadata-1";

const elem=(tag,props={})=>Object.assign(document.createElement(tag),props);
const norm=v=>String(v??"").normalize("NFKC").trim().toLowerCase();
const pathFor=v=>{const p=String(v??"").replace(/^\.\.\//,"");return /^audio\/[^/\\\p{Cc}]+\.mp3$/iu.test(p)&&!p.includes("..")?p:"";};

// Used in the same transaction as the song so a station can't be created by
// an incomplete song save. Store names separately so empty stations survive.
export function stationWrite(id,radio,FieldPath){
 const data={songs:{[id]:radio}};
 const fields=[new FieldPath("songs",id)];
 for(const ref of radioStationRefs(radio))if(ref.id==="custom"){
  const key=radioStationKey(ref);
  (data.names??={})[key]=ref.name;fields.push(new FieldPath("names",key));
  if(radio.newStationProfile?.key===key&&ref.genreHint){(data.profiles??={})[key]={name:ref.name,genreHint:ref.genreHint};fields.push(new FieldPath("profiles",key));}
 }
 return [data,{mergeFields:fields}];
}
function radioError(message){return Object.assign(Error(message),{songRadioIssue:true});}
export function mountSongRadio(form,anchor,{loadFixed=()=>loadFixedRadioStations({today:"9999-12-31"}),loadRows=refreshRadioSongRows}={}){
 const panel=elem("fieldset",{className:"form-field full-width"});
 panel.style.gridColumn="1 / -1";
 const select=elem("select",{disabled:true}),name=elem("input",{type:"text",maxLength:MAX_STATION_LABEL,placeholder:"e.g. Willowfin After Dark"});
 const label=(text,node)=>{const l=elem("label",{textContent:text+" "});l.append(node);return l;};
 const hint=elem("input",{type:"text",maxLength:180,placeholder:"e.g. Industrial metal and hard rock"});
 const nameLabel=label("New station name",name),hintLabel=label("Genre / hover text",hint),genreNote=elem("small",{className:"helper",role:"status"}),status=elem("p",{className:"helper",role:"status"});
 const refresh=elem("button",{type:"button",textContent:"Refresh stations"});
 panel.append(elem("legend",{textContent:"RPG radio"}),label("Station",select),genreNote,nameLabel,hintLabel,refresh,
  elem("p",{className:"helper",textContent:"Choose a station or start one with this song. For multiple stations, use Music → Radio Stations. Assigned songs also play on PrincessTG Mix. The radio needs public audio. The external streaming release date, including TBD, does not delay website playback or radio. Explicit publication restrictions still apply."}),status);
 (anchor.closest(".form-field")||anchor.parentElement).after(panel);
 let baseline=[],choices=new Map(),settings=new Map(),localHints=new Map(),current=null,previous=null,loaded=false,touched=false;
 const profile=(id,title)=>radioProfile(id,title,{...Object.fromEntries(localHints),...currentRadioProfiles()});
 const saved=()=>previous?.mode==="off"?"off":previous?.mode==="station"?(radioStationKey(previous)):"auto";
 function render(value=saved()){
  select.replaceChildren(new Option("Automatic (by genre)","auto"),new Option("Do not play on radio","off"));
  const options=new Map(choices);
  if(previous?.mode==="station"&&!options.has(saved()))options.set(saved(),previous.name??previous.id);
  for(const [id,title] of options){const o=new Option(title,id);o.title=profile(id,title).genreHint;select.add(o);}
  select.add(new Option("Create a new station...","new"));
  select.value=Array.from(select.options).some(o=>o.value===value)?value:saved();
  nameLabel.hidden=hintLabel.hidden=select.value!=="new";name.disabled=hint.disabled=nameLabel.hidden||!loaded;genreNote.textContent=options.has(select.value)?profile(select.value,options.get(select.value)).genreHint:"";
 }
 async function reload(force=false){
  status.textContent="Loading radio stations...";refresh.disabled=true;
  try{
   const [fixed,songs]=await Promise.all([loadFixed(),loadRows({refresh:force})]);
   baseline=fixed;settings=new Map(songs.map(s=>[s.id,s.radio]));if(!touched)previous=readRadioSetting(settings.get(current?.pageId));choices=new Map(radioStationChoices(fixed,songs,currentRadioProfiles()));loaded=true;
   render(touched?select.value:saved());select.disabled=false;status.textContent="";
  }catch{status.textContent="Could not load stations. Refresh to try again.";}
  finally{refresh.disabled=false;}
 }
 refresh.onclick=()=>void reload(true);
 document.addEventListener("rpg-radio-registry-changed",()=>void reload(true));
 select.onchange=()=>{touched=true;render(select.value);if(!nameLabel.hidden)name.focus();};
 function reset(song=null){
  current=song;previous=readRadioSetting(settings.get(song?.pageId));touched=false;name.value="";hint.value="";render();
 }
 form.addEventListener("reset",()=>queueMicrotask(()=>reset()));
 reset();void reload();
 function intent(genre,{audioChanged=false}={}){
  const pick=select.value;
  if(!touched&&!audioChanged){
   if(radioStationRefs(previous).some(ref=>ref.id==="faith")&&!christianGenre(genre))throw radioError("Remove PTG Christian Radio in Music → Radio Stations before changing this genre.");
   return null;
  }
  if(!touched&&!previous)return null;
  if(pick==="auto"||pick==="off")return {mode:pick};
  const keepExtras=primary=>{
   const old=radioStationRefs(previous).slice(1).filter(ref=>radioStationKey(ref)!==radioStationKey(primary));
   if((primary.id==="faith"||old.some(ref=>ref.id==="faith"))&&!christianGenre(genre))throw radioError("PTG Christian Radio only plays songs with Christian in the genre. Remove that station in Music → Radio Stations first.");
   return {mode:"station",...primary,...(old.length?{additionalStations:old}:{})};
  };
  if(pick==="new"){
   const title=stationName(name.value);
   if(!title)throw radioError("Enter a valid radio station name (up to 60 characters).");
   if([...choices.values(),...Object.values(RADIO_BRANDS).map(v=>v[0]),"Starlight Radio"].some(s=>norm(s)===norm(title)))throw radioError("That station already exists. Choose it from the list.");
   const genreHint=hint.value.trim();if(genreHint.length>180||/[\p{Cc}\p{Cf}]/u.test(genreHint))throw radioError("Enter valid genre hover text.");
   const result=keepExtras({id:"custom",name:title,...(genreHint?{genreHint}:{})});if(genreHint)result.newStationProfile={key:customStationId(title)};return result;
  }
  if(pick.startsWith("custom-"))return keepExtras({id:"custom",key:pick,name:choices.get(pick)??previous?.name});
  return keepExtras({id:pick});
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
  if(radioStationRefs(radio).some(ref=>ref.id==="custom")){
   for(const ref of radioStationRefs(radio))if(ref.id==="custom"){const id=radioStationKey(ref);choices.set(id,ref.name);if(ref.genreHint)localHints.set(id,{name:ref.name,genreHint:ref.genreHint});}
   render(touched?select.value:saved());
  }
 });
 function savedSong(song,radio){
  if(radio)document.dispatchEvent(new CustomEvent("rpg-radio-setting-saved",{detail:{id:song.pageId,radio}}));
  reset(song);
 }
 return {reset,intent,prepare,savedSong};
}
