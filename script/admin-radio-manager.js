import {SONG_PUBLICATION_FIELDS} from "./song-publication.js";
import {mountShowBuilder} from "./admin-radio-show-builder.js?v=show-songs-ads-2";

import {auth,db} from "./firebase.js";
import {verifyStaff} from "./staff-auth.js";
import {doc,collection,getDocFromServer,getDocsFromServer,runTransaction,FieldPath} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {loadFixedRadioStations,refreshRadioLinks,radioReleaseDay} from "../rpg/script/radio-catalog.js?v=show-songs-ads-2";
import {stationWrite} from "./admin-song-radio.js?v=streaming-date-metadata-1";
import {readRadioSetting} from "./radio-song-settings.js?v=streaming-date-metadata-1";
import {buildManagerCatalog,buildManagerSetting,changeCustomStation,stationProfileChange} from "./radio-station-manager-model.js?v=show-songs-ads-2";
import {mountRadioManager} from "./radio-station-manager-ui.js?v=streaming-date-metadata-1";
import {mountStoreStations} from "./admin-store-radio-stations.js";
import {applyStoreStationEdits,readStoreStations} from "../rpg/script/radio-store-stations.js";

const problem=(message,stale=false)=>Object.assign(Error(message),{radioManagerIssue:true,radioManagerStale:stale});
const changed=()=>problem("A song or station changed since this list loaded. Refresh the lineup and try again.",true);
const relevant=["title","file","genre","genres",...SONG_PUBLICATION_FIELDS];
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
 const showRoot=document.querySelector("#radio-show-builder"),showBuilder=showRoot?mountShowBuilder(showRoot,document.querySelector("#radio-commercial-builder")??showRoot):null;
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
  async load(){
   const uid=await staff(),today=radioReleaseDay();
   const [songs,config,baseline,all,streams]=await Promise.all([
    getDocsFromServer(collection(db,"songs")),getDocFromServer(registryRef),
    loadFixedRadioStations({today}),loadFixedRadioStations({today:"9999-12-31"}),refreshRadioLinks({refresh:true})
   ]);
   assertUser(uid);
   const registry=config.data()??{};
   const catalog=buildManagerCatalog({baseline,all,streams,registry,today,songs:songs.docs.map(d=>({...d.data(),id:d.id}))});
   loadedRegistry=registry;loadedCatalog=catalog;
   storePanel.setData(catalog.stations,registry.storeStations);showBuilder?.setCatalog(catalog,registry);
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
    const registry=snap.data()??{};
    if(change.action==="profile"){const profiles=stationProfileChange(registry,change,choices);tx.set(registryRef,{profiles},{mergeFields:["profiles"]});return change.id;}
    if(change.action==="rename"||change.action==="delete"){const stored=registry.names?.[change.id];if(stored)change={...change,expected:stored};}
    const {id,names,songs}=changeCustomStation(registry,change,choices);
    const data={names,songs},fields=["names","songs"];
    if(change.action==="create"||change.action==="rename"){const h=String(change.genreHint??"").trim();if(h){data.profiles={...registry.profiles,[id]:{name:change.name.trim(),genreHint:h.slice(0,180)}};fields.push("profiles");}}
    if(change.action==="delete"){
     const stores=readStoreStations(registry.storeStations);
     for(const [location,station] of stores)if(station===id)stores.delete(location);
     data.storeStations=Object.fromEntries(stores);fields.push("storeStations");
     if(registry.profiles?.[id]){data.profiles={...registry.profiles};delete data.profiles[id];fields.push("profiles");}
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
