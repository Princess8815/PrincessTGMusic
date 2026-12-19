
import {auth,db} from "./firebase.js";
import {verifyStaff} from "./staff-auth.js";
import {doc,collection,getDocFromServer,getDocsFromServer,runTransaction,FieldPath} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {loadFixedRadioStations,refreshRadioLinks,radioReleaseDay} from "../rpg/script/radio-catalog.js?v=store-radio-1";
import {stationWrite} from "./admin-song-radio.js?v=radio-manager-1";
import {readRadioSetting} from "./radio-song-settings.js?v=radio-manager-1";
import {buildManagerCatalog,buildManagerSetting,changeCustomStation} from "./radio-station-manager-model.js?v=show-counted-tracks-1";
import {mountRadioManager} from "./radio-station-manager-ui.js?v=station-editorial-1";
import {mountRadioEditorial} from "./admin-radio-editorial.js";
import {STARLIGHT_EPISODE,STARLIGHT_EPISODE_2} from "../rpg/script/radio-program.js";
import {AIR_RADIO_STATION,applyStationEditorial} from "../rpg/script/radio-station-editorial.js";
import {mountStoreStations} from "./admin-store-radio-stations.js";
import {applyStoreStationEdits,readStoreStations} from "../rpg/script/radio-store-stations.js";

const problem=(message,stale=false)=>Object.assign(Error(message),{radioManagerIssue:true,radioManagerStale:stale});
const changed=()=>problem("A song or station changed since this list loaded. Refresh the lineup and try again.",true);
const relevant=["title","file","genre","genres","visibility","access","public","published","approved","hidden","private","memberOnly","membersOnly","localOnly","restricted","releaseDate"];
const stamp=s=>JSON.stringify(relevant.map(f=>s?.[f]));
const nameStamp=s=>JSON.stringify(Object.entries(s??{}).sort(([a],[b])=>a.localeCompare(b)));
async function staff(){
 const uid=auth.currentUser?.uid??(await auth.authStateReady(),auth.currentUser?.uid);
 if(!uid||!await verifyStaff()||auth.currentUser?.uid!==uid)throw problem("Sign in with an active staff account to manage radio stations.");
 return uid;
}
function assertUser(uid){
 if(auth.currentUser?.uid!==uid)throw problem("The staff session changed. Sign in again before saving.");
}
async function readDuration(row){
 if(Number.isFinite(row.duration)&&row.duration>=2&&row.duration<=3600)return row.duration;
 if(!row.stream)throw problem("Couldn't play the audio for "+row.title+". Check the MP3 in Edit Songs.");
 const audio=new Audio();
 audio.preload="metadata";
 let timer;
 try{
  return await new Promise((resolve,reject)=>{
   const fail=()=>reject(problem("Couldn't read the audio length for "+row.title+". Check the MP3 in Edit Songs."));
   timer=setTimeout(fail,8000);
   audio.onloadedmetadata=()=>resolve(audio.duration);
   audio.onerror=fail;
   audio.src=row.stream;
  });
 }finally{clearTimeout(timer);audio.onloadedmetadata=null;audio.onerror=null;audio.removeAttribute("src");audio.load();}
}

document.addEventListener("DOMContentLoaded",()=>{
 const root=document.querySelector("#radio-manager-app"),panel=root?.closest('[role="tabpanel"]');
 if(!panel)return;
 const registryRef=doc(db,"enums","rpgRadioStations");
 let loadedRegistry={},loadedCatalog=null;
 const editorial=mountRadioEditorial(document.querySelector("#radio-editorial-app"),{registryRef,staff,assertUser,reload:()=>manager.refresh()});
 const storePanel=mountStoreStations(document.querySelector("#radio-store-stations"),{async save(edits){
  const uid=await staff(),choices=new Map(loadedCatalog?.choices);
  return runTransaction(db,async tx=>{
   const registry=(await tx.get(registryRef)).data()??{};
   assertUser(uid);
   for(const {value} of edits.values())if(value.startsWith("custom-")&&!Object.hasOwn(registry.names??{},value))throw changed();
   let storeStations;
   try{storeStations=Object.fromEntries(applyStoreStationEdits(registry.storeStations,edits,choices));}
   catch(error){throw problem(error.message,true);}
   tx.set(registryRef,{storeStations},{mergeFields:["storeStations"]});
   return storeStations;
  });
 }});
 const manager=mountRadioManager(root,{
  legacyStationEditing:false,
  async load(){
   const uid=await staff(),today=radioReleaseDay();
   const [songs,config,baseline,all,streams]=await Promise.all([
    getDocsFromServer(collection(db,"songs")),getDocFromServer(registryRef),
    loadFixedRadioStations({today}),loadFixedRadioStations({today:"9999-12-31"}),refreshRadioLinks({refresh:true})
   ]);
   assertUser(uid);
   const registry=config.data()??{};
   const catalog=buildManagerCatalog({baseline,all,streams,registry,today,songs:songs.docs.map(d=>({...d.data(),id:d.id}))});
   const editable=catalog.stations.map(s=>({id:s.id,label:s.label,tracks:s.regular,yearAlbum:s.special}));
   editable.push({id:AIR_RADIO_STATION,label:"Starlight Radio (Music & Shows)",tracks:[...(editable.find(s=>s.id==="mix")?.tracks??[]),STARLIGHT_EPISODE,STARLIGHT_EPISODE_2]});
   editorial.setData(editable,registry,streams);
   const onAir=applyStationEditorial(editable.filter(s=>s.id!==AIR_RADIO_STATION),registry,{includeEmpty:true});
   const edited=new Map(onAir.map(s=>[s.id,s]));
   catalog.choices=new Map(onAir.map(s=>[s.id,s.label]));
   catalog.stations=catalog.stations.flatMap(s=>{
    const active=edited.get(s.id);
    if(!active)return [];
    const base=new Map(s.lineup.map(row=>[row.path,row]));
    const tracks=[...new Map([...active.tracks,...(active.yearAlbum??[])].map(t=>[t.path,t])).values()];
    const lineup=tracks.map(t=>({...base.get(t.path),path:t.path,title:t.title,
     ...(t.stationOnly?{id:null,editable:false,reason:"Radio-only upload. Edit in Station and MP3 editor."}:{})}));
    return [{...s,label:active.label,regular:active.tracks,special:active.yearAlbum??[],lineup,count:lineup.length}];
   });
   loadedRegistry=registry;loadedCatalog=catalog;
   storePanel.setData(catalog.stations,registry.storeStations);
   return catalog;
  },
  async save(updates){
   const uid=await staff(),source=loadedRegistry;
   const prepared=[];
   // Limit simultaneous audio probes on a phone.
   for(let i=0;i<updates.length;i+=5)prepared.push(...await Promise.all(updates.slice(i,i+5).map(async ({row,refs})=>({
    row,radio:buildManagerSetting(refs,await readDuration(row)),ref:doc(db,"songs",row.id)
   }))));
   assertUser(uid);
   await runTransaction(db,async tx=>{
    const [config,...snapshots]=await Promise.all([tx.get(registryRef),...prepared.map(({ref})=>tx.get(ref))]);
    assertUser(uid);
    const current=config.data()??{};
    if(nameStamp(source.names)!==nameStamp(current.names))throw changed();
    const data={songs:{}},fields=[],addedNames=new Map();
    for(const [index,{row,radio,ref}] of prepared.entries()){
     const currentSong=snapshots[index];
     if(!currentSong.exists()||stamp(currentSong.data())!==stamp(row.song)||
      JSON.stringify(readRadioSetting(current.songs?.[row.id]))!==JSON.stringify(row.radio))throw changed();
     if(currentSong.data().file!==row.path)tx.update(ref,{file:row.path});
     const [part,mask]=stationWrite(row.id,radio,FieldPath);
     Object.assign(data.songs,part.songs);fields.push(mask.mergeFields[0]);
     Object.entries(part.names??{}).forEach(([id,name])=>addedNames.set(id,name));
    }
    if(addedNames.size){
     data.names=Object.fromEntries(addedNames);
     for(const id of addedNames.keys())fields.push(new FieldPath("names",id));
    }
    tx.set(registryRef,data,{mergeFields:fields});
   });
   for(const {row,radio} of prepared)document.dispatchEvent(new CustomEvent("rpg-radio-setting-saved",{detail:{id:row.id,radio}}));
  },
  async editStation(change){
   const uid=await staff(),choices=loadedCatalog?.choices??new Map();
   const id=await runTransaction(db,async tx=>{
    const snap=await tx.get(registryRef);
    assertUser(uid);
    const registry=snap.data()??{}, {id,names,songs}=changeCustomStation(registry,change,choices);
    const data={names,songs},fields=["names","songs"];
    if(change.action==="delete"){
     const stores=readStoreStations(registry.storeStations);
     for(const [location,station] of stores)if(station===id)stores.delete(location);
     data.storeStations=Object.fromEntries(stores);fields.push("storeStations");
    }
    tx.set(registryRef,data,{mergeFields:fields});
    return id;
   });
   document.dispatchEvent(new Event("rpg-radio-registry-changed"));
   return id;
  }
 });
 const open=()=>{if(!panel.hidden)void manager.open();};
 new MutationObserver(open).observe(panel,{attributes:true,attributeFilter:["hidden"]});
 open();
});
