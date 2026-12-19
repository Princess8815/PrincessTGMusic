import {app,auth,db,usingLocalFirebaseEmulators} from "./firebase.js";
import {getStorage,connectStorageEmulator,ref,uploadBytes,deleteObject} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-storage.js";
import {runTransaction,getDocFromServer} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {RADIO_MEDIA_LIMIT,radioAssetKey,radioDuration,radioEditTitle,applyStationEditorial} from "../rpg/script/radio-station-editorial.js";
const mediaBucket=usingLocalFirebaseEmulators?'demo-princesstg.appspot.com':app.options.storageBucket;
const storage=getStorage(app,'gs://'+mediaBucket);
if(usingLocalFirebaseEmulators)connectStorageEmulator(storage,"127.0.0.1",9199);

const el=(tag,attrs)=>Object.assign(document.createElement(tag),attrs);
const btn=(textContent)=>el("button",{type:"button",className:"secondary",textContent});
const field=(label,control)=>{const l=el("label",{textContent:label+" "});l.append(control);return l;};
const requireText=(name,max)=>{const text=name.trim();if(!text||text.length>max)throw Error("Enter a name up to "+max+" characters.");return text;};
const current=(registry,id,path)=>registry.editorTracks?.[id]?.[path]??null;
const stamp=data=>JSON.stringify(Object.entries(data??{}).sort(([a],[b])=>a.localeCompare(b)));
const start=(path)=>path?.startsWith("radio-station-media/");
const filename=(value)=>value.replace(/\.mp3$/i,"");
function mediaInfo(file,program=false){
 if(!file||!file.name.toLowerCase().endsWith(".mp3")||file.size<1||file.size>RADIO_MEDIA_LIMIT)throw Error("Choose a non-empty MP3 file of up to 100 MB.");
 const url=URL.createObjectURL(file),audio=new Audio();
 audio.preload="metadata";
 return new Promise((resolve,reject)=>{
  const ready=()=>{
   const duration=Math.round(audio.duration*1000)/1000;
   finish(radioDuration(duration,program)?null:Error("Choose an MP3 between 2 seconds and "+(program?"4 hours.":"1 hour.")),duration);
  };
  const failure=()=>finish(Error("Couldn't read that MP3. Try another file."));
  const timer=setTimeout(failure,10000);
  function finish(error,duration){
   clearTimeout(timer);audio.onloadedmetadata=audio.onerror=null;audio.removeAttribute("src");audio.load();URL.revokeObjectURL(url);
   if(error)reject(error);else resolve(duration);
  }
  audio.onloadedmetadata=ready;audio.onerror=failure;audio.src=url;
 });
}

export function mountRadioEditorial(root,{registryRef,staff,assertUser,reload}){
 let latest={},catalog=[],savedStation="",savedTrack="",busy=false;
 if(!root)return {setData(){}};
 const details=el("details",{className:"radio-manager-crud"});
 const station=el("select"),name=el("input",{maxLength:60}),rename=btn("Save station name"),drop=btn("Remove station from radio");
 const track=el("select"),title=el("input",{maxLength:120}),file=el("input",{type:"file",accept:".mp3,audio/mpeg"});
 const save=btn("Add MP3"),remove=btn("Remove track"),listen=el("audio",{controls:true,preload:"none",hidden:true}),preview=btn("Preview track");
 const status=el("p",{className:"helper",role:"status"});
 const confirm=el("div",{className:"radio-manager-line",hidden:true}),confirmText=el("span"),yes=btn("Confirm removal"),cancel=btn("Cancel");
 let pendingDelete;
 confirm.append(confirmText,yes,cancel);
 const stationLine=el("div",{className:"radio-manager-line"}),trackLine=el("div",{className:"radio-manager-line"});
 stationLine.append(field("Station",station),field("Display name",name),rename,drop);
 trackLine.append(field("Track",track),field("Title",title),field("MP3 file",file),save,preview,remove);
 details.append(el("summary",{textContent:"Station and MP3 editor"}),el("p",{className:"helper",textContent:"Add radio-only MP3s, or rename, replace, or remove a track on this station. This never adds to or deletes from the song catalog."}),stationLine,trackLine,listen,confirm,status);
 root.replaceChildren(details);
 const selection=()=>catalog.find(s=>s.id===station.value);
 const activeTrack=()=>{const s=selection();return [...(s?.tracks??[]),...(s?.yearAlbum??[])].find(t=>t.path===track.value);};
 const sync=()=>{
  station.disabled=busy||!catalog.length;
  name.disabled=rename.disabled=drop.disabled=track.disabled=title.disabled=file.disabled=save.disabled=busy||!selection();
  preview.disabled=remove.disabled=busy||!activeTrack();
  save.textContent=track.value?"Save track":"Add MP3";
  yes.disabled=cancel.disabled=busy;
 };
 function refreshTracks(){
  const s=selection();
  listen.pause();listen.removeAttribute("src");listen.hidden=true;
  confirm.hidden=true;file.value="";
  track.replaceChildren(new Option("Add a new MP3",""),...new Map([...(s?.tracks??[]),...(s?.yearAlbum??[])].map(t=>[t.path,new Option(t.title,t.path)])).values());
  track.value=[...track.options].some(o=>o.value===savedTrack)?savedTrack:"";
  name.value=s?.label??"";title.value=activeTrack()?.title??"";sync();
 }
 const step=async(operation)=>{
  if(busy||!selection())return;
  busy=true;confirm.hidden=true;status.textContent="Saving radio changes…";sync();
  try{const note=await operation();await reload();status.textContent=note??"Radio updated.";}
  catch(error){status.textContent=error.message||"Could not verify the update. Refresh the lineup and try again.";}
  finally{busy=false;sync();}
 };
 const transact=async(uid,write)=>runTransaction(db,async tx=>{
  const snapshot=await tx.get(registryRef);assertUser(uid);
  const registry=snapshot.data()??{},data=write(registry);
  tx.set(registryRef,data,{mergeFields:Object.keys(data)});
 });
 function assertStation(registry,id){
  if(stamp(registry.editorStations?.[id])!==stamp(latest.editorStations?.[id]))throw Error("This station changed. Refresh the lineup and try again.");
  if(id.startsWith("custom-")&&registry.names?.[id]!==latest.names?.[id])throw Error("This station changed. Refresh the lineup and try again.");
 }
 async function clean(paths){
  const results=await Promise.allSettled([...new Set(paths.filter(radioAssetKey))].map(path=>deleteObject(ref(storage,path))));
  return results.some(r=>r.status==="rejected"&&r.reason?.code!=="storage/object-not-found");
 }
 station.onchange=()=>{savedStation=station.value;savedTrack="";refreshTracks();};
 track.onchange=()=>{savedTrack=track.value;file.value="";title.value=activeTrack()?.title??"";listen.pause();listen.hidden=true;sync();};
 file.onchange=()=>{if(!title.value&&file.files[0])title.value=filename(file.files[0].name).slice(0,120);};
 rename.onclick=()=>void step(async()=>{
  const id=station.value,label=requireText(name.value,60),uid=await staff();
  if(catalog.some(s=>s.id!==id&&s.label.toLowerCase()===label.toLowerCase()))throw Error("A station already uses that name.");
  await transact(uid,registry=>{
   assertStation(registry,id);
   return {editorStations:{...registry.editorStations,[id]:{label}}};
  });
  document.dispatchEvent(new Event("rpg-radio-registry-changed"));
 });
 save.onclick=()=>void step(async()=>{
  const id=station.value,selected=track.value,sourceFile=file.files[0],expected=current(latest,id,selected);
  if(!sourceFile&&!selected)throw Error("Choose an MP3 file to add.");
  const newTitle=requireText(title.value,120),uid=await staff();
  let path=selected,replacement=expected?.assetPath,duration=expected?.durationSeconds;
  if(sourceFile){
   duration=await mediaInfo(sourceFile,activeTrack()?.program===true);assertUser(uid);
   replacement="radio-station-media/"+id+"/"+crypto.randomUUID()+".mp3";
   await uploadBytes(ref(storage,replacement),sourceFile,{contentType:"audio/mpeg"});
   path||=replacement;
  }
  try{
   await transact(uid,registry=>{
    assertStation(registry,id);
    if(stamp(current(registry,id,path))!==stamp(expected))throw Error("This track changed. Refresh the lineup and try again.");
    const edit={title:newTitle,...(replacement?{assetPath:replacement,durationSeconds:duration}:{})};
    return {editorTracks:{...registry.editorTracks,[id]:{...registry.editorTracks?.[id],[path]:edit}}};
   });
  }catch(error){
   if(sourceFile){
    // A network failure may arrive after the write succeeded. Only remove the
    // new object when a fresh server read proves it is not referenced.
    try{
     const registry=(await getDocFromServer(registryRef)).data()??{};
     const referenced=Object.values(registry.editorTracks??{}).some(entries=>Object.values(entries).some(entry=>entry.assetPath===replacement));
     if(!referenced)await clean([replacement]);
    }catch{}
   }
   throw error;
  }
  savedTrack=path;file.value="";
  const cleanup=sourceFile&&expected?.assetPath&&await clean([expected.assetPath]);
  document.dispatchEvent(new Event("rpg-radio-registry-changed"));
  return cleanup?"Track updated. The old upload is no longer on air, but its storage cleanup failed.":"Radio track saved.";
 });
 const ask=(message,action)=>{confirmText.textContent=message;pendingDelete=action;confirm.hidden=false;cancel.focus();};
 cancel.onclick=()=>{confirm.hidden=true;pendingDelete=null;};
 yes.onclick=()=>{const action=pendingDelete;pendingDelete=null;if(action)void step(action);};
 remove.onclick=()=>ask("Remove this track from this station only?",async()=>{
  const id=station.value,path=track.value,expected=current(latest,id,path),uid=await staff();
  await transact(uid,registry=>{
   assertStation(registry,id);
   if(stamp(current(registry,id,path))!==stamp(expected))throw Error("This track changed. Refresh the lineup and try again.");
   const tracks={...registry.editorTracks?.[id]};
   if(start(path))delete tracks[path];else tracks[path]={deleted:true};
   return {editorTracks:{...registry.editorTracks,[id]:tracks}};
  });
  savedTrack="";
  const cleanup=await clean([expected?.assetPath]);
  document.dispatchEvent(new Event("rpg-radio-registry-changed"));
  return cleanup?"Track removed from radio, but its storage cleanup failed.":"Track removed from the station.";
 });
 drop.onclick=()=>ask("Remove this station and all its radio-only uploads? Catalog songs will stay.",async()=>{
  const id=station.value,uid=await staff();let paths=[];
  await transact(uid,registry=>{
   assertStation(registry,id);
   paths=Object.values(registry.editorTracks?.[id]??{}).map(item=>item.assetPath);
   const editorTracks={...registry.editorTracks},storeStations={...registry.storeStations};
   delete editorTracks[id];
   for(const [key,value] of Object.entries(storeStations))if(value===id)delete storeStations[key];
   return {editorStations:{...registry.editorStations,[id]:{deleted:true}},editorTracks,storeStations};
  });
  savedStation=savedTrack="";
  const cleanup=await clean(paths);
  document.dispatchEvent(new Event("rpg-radio-registry-changed"));
  return cleanup?"Station removed from radio, but one or more uploads could not be deleted.":"Station removed from the radio.";
 });
 preview.onclick=()=>{
  const t=activeTrack(),url=t?.assetPath?(usingLocalFirebaseEmulators?
   "http://127.0.0.1:9199/v0/b/"+mediaBucket+"/o/"+encodeURIComponent(t.assetPath)+"?alt=media":
   "https://firebasestorage.googleapis.com/v0/b/music-and-poetry.firebasestorage.app/o/"+encodeURIComponent(t.assetPath)+"?alt=media"):t?.preview;
  if(!url){status.textContent="A stream isn't available for this track.";return;}
  listen.hidden=false;listen.src=url;listen.play().catch(()=>{status.textContent="Couldn't play that MP3.";});
 };
 sync();
 return {setData(stations,registry,streams){
  latest=registry;
  catalog=applyStationEditorial(stations,registry,{includeEmpty:true}).map(s=>{
   const annotate=tracks=>tracks?.map(t=>({...t,preview:streams.get(t.path)??t.url}));
   return {...s,tracks:annotate(s.tracks),yearAlbum:annotate(s.yearAlbum)};
  });
  station.replaceChildren(new Option("Choose a station",""),...catalog.map(s=>new Option(s.label,s.id)));
  station.value=[...station.options].some(o=>o.value===savedStation)?savedStation:"";
  refreshTracks();
 }};
}
