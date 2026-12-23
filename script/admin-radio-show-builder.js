import {app,auth,db,usingLocalFirebaseEmulators} from "./firebase.js";
import {verifyStaff} from "./staff-auth.js";
import {doc,collection,getDocFromServer,getDocsFromServer,runTransaction,setDoc,Timestamp} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {getStorage,ref,uploadBytes,getMetadata} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-storage.js";
import {encode} from "./admin-song-audio.js?v=radio-show-builder-1";
import {readUploadedStationAds} from "../rpg/script/radio-station-ads.js?v=show-songs-ads-2";
import {radioProfile} from "../rpg/script/radio-branding.js";
import {readShow,validateShowSchedule,wallTime,maxShowMs,stationOccurrences} from "../rpg/script/radio-show-schedule.js";
const zone="America/Chicago";
const E=(tag,attrs={})=>Object.assign(document.createElement(tag),attrs);
const B=text=>E("button",{type:"button",textContent:text});
const label=(t,input)=>{const l=E("label",{textContent:t+" "});l.append(input);return l;};
const select=(items,value)=>{const s=E("select");for(const [id,title] of items)s.add(new Option(title,id));s.value=value??"";return s;};
const titleText=s=>String(s??"").trim().slice(0,120);
const uid=()=>crypto.randomUUID().replaceAll("-","");
const firstAiring=show=>{const from=show.effectiveFrom??Date.now(),end=Math.max(from,...show.airings.map(a=>wallTime(a.date,a.time,a.zone)))+400*86400000;return Math.min(...[...new Set(show.airings.map(a=>a.station))].flatMap(id=>stationOccurrences([show],id,from,end).map(o=>o.start)));};
const gate=async()=>{if(usingLocalFirebaseEmulators)throw Error("Use LIVE Firebase to manage uploaded show audio.");if(!await verifyStaff())throw Error("An active owner/admin session is required.");return auth.currentUser.uid;};
const check=u=>{if(auth.currentUser?.uid!==u)throw Error("Sign-in changed. Reopen Show Builder.");};
const registryRef=doc(db,"enums","rpgRadioStations"),draftRef=id=>doc(db,"radioShowDrafts",id);
const storage=getStorage(app);
const validPath=p=>typeof p==="string"&&/^radio-shows\/[a-z0-9-]{8,64}\.mp3$/.test(p);
async function clipDuration(blob){
 const url=URL.createObjectURL(blob),probe=new Audio();probe.preload="metadata";
 try{return await new Promise((ok,no)=>{const timer=setTimeout(()=>no(Error("Audio duration is unavailable.")),10000);probe.onloadedmetadata=()=>{clearTimeout(timer);const d=probe.duration;Number.isFinite(d)&&d>=1&&d<=3600?ok(Math.round(d*1000)/1000):no(Error("Use audio between 1 second and 1 hour."));};probe.onerror=()=>{clearTimeout(timer);no(Error("Cannot read this audio file."));};probe.src=url;});}
 finally{probe.removeAttribute("src");probe.load();URL.revokeObjectURL(url);}
}
const clone=value=>structuredClone(value);
function blank(){return {id:"show-"+uid(),title:"",segments:[],airings:[]};}
function nextLocalDate(){const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(Date.now()+86400000).map(i=>[i.type,i.value]));return p.year+"-"+p.month+"-"+p.day;}
function mountCommercials(root,getStations){
 const box=E("details",{className:"radio-manager-crud radio-commercials"}),summary=E("summary",{textContent:"Station commercials — upload one ad to one or many stations"}),status=E("p",{className:"helper",role:"status"}),existing=E("select"),name=E("input",{type:"text",maxLength:120,placeholder:"Commercial title"}),file=E("input",{type:"file",accept:".mp3,.wav,audio/mpeg,audio/wav"}),choices=E("fieldset",{className:"radio-commercial-stations"}),save=B("Upload and assign commercial"),fresh=B("New commercial"),remove=B("Stop this commercial");
 let ads=[],selected="",selectedStations=new Set(),busy=false;
 const info=msg=>status.textContent=msg;
 function show(){
  const prior=selected,ad=ads.find(a=>a.id===prior);
  existing.replaceChildren(new Option("New commercial",""),...ads.map(a=>new Option(a.title,a.id)));existing.value=prior;
  const legend=E("legend",{textContent:"Broadcast on these stations (select one or multiple)"});choices.replaceChildren(legend);
  for(const station of getStations()){
   const check=E("input",{type:"checkbox",checked:selectedStations.has(station.id),disabled:busy});
   check.onchange=()=>{if(check.checked)selectedStations.add(station.id);else selectedStations.delete(station.id);sync();};
   const item=label(station.label,check);item.title=station.genreHint??"";item.style.display="inline-flex";item.style.maxWidth="100%";item.style.flexWrap="wrap";item.style.margin="0 .8rem .55rem 0";choices.append(item);
  }
  save.textContent=ad?"Save station assignments":"Upload and assign commercial";
  file.disabled=!!ad||busy;name.disabled=busy;existing.disabled=fresh.disabled=busy;sync();
 }
 function sync(){save.disabled=busy||!name.value.trim()||!selectedStations.size||(!selected&&!file.files?.length);remove.disabled=busy||!selected;}
 const choose=()=>{selected=existing.value;const ad=ads.find(a=>a.id===selected);name.value=ad?.title??"";selectedStations=new Set(ad?.stations??[]);file.value="";show();};
 existing.onchange=choose;fresh.onclick=()=>{existing.value="";choose();};name.oninput=file.onchange=sync;
 async function load(){
  if(busy)return;busy=true;show();try{await gate();const snap=await getDocFromServer(registryRef);ads=readUploadedStationAds(snap.data()?.stationAds);if(selected&&!ads.some(a=>a.id===selected))selected="";
   info("Choose a new commercial or edit its assigned stations. Ads join the existing scheduled rotation, not a second audio player.");
  }catch(e){info("Could not load station commercials: "+e.message);}finally{busy=false;show();}
 }
 save.onclick=async()=>{
  if(save.disabled)return;busy=true;show();
  try{
   const u=await gate(),current=ads.find(a=>a.id===selected),stations=[...selectedStations];
   if(!stations.length||stations.some(id=>!getStations().some(s=>s.id===id)))throw Error("Select one or more available stations.");
   let ad=current?{...current,title:titleText(name.value),stations}:null;
   if(!ad){
    const f=file.files?.[0];if(!f||!/[.](wav|mp3)$/i.test(f.name)||f.size>100*1024*1024)throw Error("Select a WAV or MP3 under 100 MB.");
    info("Converting commercial to MP3…");const blob=await encode(f,320,p=>info("Converting "+Math.round(p*100)+"%"));const durationSeconds=await clipDuration(blob);
    if(durationSeconds>90)throw Error("Commercials must be between 1 and 90 seconds.");
    const id="ad-"+uid(),path="radio-shows/"+uid()+".mp3";check(u);
    await uploadBytes(ref(storage,path),blob,{contentType:"audio/mpeg",cacheControl:"private,no-store"});
    ad={id,path,title:titleText(name.value),durationSeconds,stations};
   }
   check(u);ads=await runTransaction(db,async tx=>{
    const snap=await tx.get(registryRef);check(u);const old=readUploadedStationAds(snap.data()?.stationAds);
    if(current&&!old.some(a=>a.id===current.id&&a.path===current.path))throw Error("Commercial changed. Refresh the list.");
    if(!current&&old.length>=200)throw Error("Maximum of 200 uploaded commercials.");
    const all=readUploadedStationAds([...old.filter(a=>a.id!==ad.id),ad]);if(!all.some(a=>a.id===ad.id))throw Error("Invalid commercial.");if(JSON.stringify(all).length>240000)throw Error("Commercial assignment library exceeds the size limit.");
    tx.set(registryRef,{stationAds:all},{mergeFields:["stationAds"]});
    tx.set(doc(db,"radioShowAssets",ad.path.split("/").at(-1)),{enabled:true,availableAt:Timestamp.now(),showId:ad.id});
    return all;
   });selected=ad.id;file.value="";info("Commercial saved to "+stations.length+" station(s). Allow up to a minute for the broadcast feed to refresh.");
  }catch(e){info(e.message);}finally{busy=false;show();}
 };
 remove.onclick=async()=>{
  const current=ads.find(a=>a.id===selected);if(!current||!confirm("Stop this commercial on all assigned stations?"))return;
  busy=true;show();try{const u=await gate();ads=await runTransaction(db,async tx=>{
   const snap=await tx.get(registryRef);check(u);const all=readUploadedStationAds(snap.data()?.stationAds),old=all.find(a=>a.id===current.id);
   if(!old||old.path!==current.path)throw Error("Commercial changed. Refresh the list.");
   const remaining=all.filter(a=>a.id!==current.id);tx.set(registryRef,{stationAds:remaining},{mergeFields:["stationAds"]});
   tx.set(doc(db,"radioShowAssets",old.path.split("/").at(-1)),{enabled:false,availableAt:Timestamp.now(),showId:old.id});return remaining;
  });selected="";selectedStations.clear();name.value="";info("Commercial removed from station rotation. The source audio remains stored privately.");
  }catch(e){info(e.message);}finally{busy=false;show();}
 };
 box.append(summary,E("p",{className:"helper",textContent:"Upload a single MP3/WAV (up to 90 seconds), select any stations, and save. Existing commercials and the normal music/ad schedule remain intact."}),label("Uploaded commercials",existing),fresh,label("Commercial title",name),label("Commercial MP3/WAV",file),choices,save,remove,status);
 root.append(box);box.addEventListener("toggle",()=>{if(box.open)void load();});show();return {refresh:show};
}
function rowTrack(row){return {path:row.path,title:row.title,durationSeconds:Number(row.duration??row.durationSeconds)};}
export function mountShowBuilder(root,commercialRoot=root){
 const status=E("p",{className:"helper",role:"status"}),library=E("select"),newButton=B("New show"),refresh=B("Refresh shows"),name=E("input",{type:"text",maxLength:120,placeholder:"Show title"}),segments=E("ol",{className:"radio-show-segments"}),airings=E("div",{className:"radio-show-airings"}),source=E("select"),song=E("select"),songSearch=E("input",{type:"search",placeholder:"Search your songs by title or genre"}),songCount=E("p",{className:"helper",role:"status"}),audioFile=E("input",{type:"file",accept:".mp3,.wav,audio/mpeg,audio/wav"}),clipTitle=E("input",{type:"text",maxLength:120,placeholder:"Optional clip title"}),add=B("Add segment"),addAiring=B("Add airtime / encore"),save=B("Save private draft"),publish=B("Publish schedule"),unpublish=B("Stop future airings"),overview=E("p",{className:"helper"}),showEditor=E("div",{className:"radio-show-editor"}),listLine=E("div",{className:"radio-manager-line"}),sourceLine=E("div",{className:"radio-manager-line"});
 source.replaceChildren(...[["audio","Upload recorded audio"],["song","Choose from my songs"],["music","Insert a normal broadcast song"]].map(a=>new Option(a[1],a[0])));
 const modeButtons=E("div",{className:"radio-manager-line radio-show-modes"}),modeChoices=[["audio","1. Upload a recorded audio piece"],["song","2. Choose one of my songs"],["music","3. Insert normal broadcast music"]];
 const modeButtonsById=new Map(modeChoices.map(([id,text])=>{const b=B(text);b.onclick=()=>{source.value=id;sync();};modeButtons.append(b);return [id,b];}));
 listLine.append(label("Saved shows",library),newButton,refresh);
 const songLabel=label("Choose a song",song),searchLabel=label("Search your music library",songSearch),normalHelp=E("p",{className:"helper",textContent:"Insert one full song from the scheduled station’s ordinary broadcast rotation. Each airing uses its station’s eligible catalogue, not a fixed recording."}),fileLabel=label("Audio file (MP3 or WAV)",audioFile),titleLabel=label("Clip title",clipTitle);
 sourceLine.append(label("Segment type",source),searchLabel,songLabel,fileLabel,titleLabel,normalHelp,add);
 const controls=E("div",{className:"radio-manager-line"});controls.append(save,publish,unpublish);
 showEditor.append(label("Show name",name),E("h4",{textContent:"1. Assemble show segments"}),modeButtons,sourceLine,songCount,segments,overview,E("h4",{textContent:"2. Schedule airings and optional reruns"}),E("p",{className:"helper",textContent:"Dates and times are in the selected zone; Central is the default. Add separate times or encore stations. Monthly airs on the same day of the month; missing dates and skipped daylight-saving hours are skipped. Regular broadcasting resumes at the original station clock when the show ends."}),airings,addAiring,controls);
 root.append(E("p",{className:"helper",textContent:"Build a show from individually uploaded parts, rotating broadcast songs or chosen recordings. Drafts and uploaded parts are private until publication; selected parts become accessible at the first scheduled airtime. Each published show runs as one synchronized stream. Publish at least two minutes before the first planned airtime. Publishing never starts local playback."}),listLine,status,showEditor);
 let catalog=null,registry={},draft=blank(),savedDrafts=new Map(),published=[],busy=false,loaded=false;
 function stations(){
  const list=(catalog?.stations??[]).map(s=>({...s,genreHint:s.genreHint??radioProfile(s.id,s.label,registry.profiles).genreHint}));
  if(!list.some(s=>s.id==="starlight-radio")){const mix=list.find(s=>s.id==="mix");list.push({id:"starlight-radio",label:radioProfile("starlight-radio","Starlight",registry.profiles).name,regular:mix?.regular??[],genreHint:"Music and shows"});}
  const mix=list.find(s=>s.id==="mix")?.regular??[];
  for(const [id,p] of [["harbor-drive",/pop|dance|disco|soul|funk|folk|acoustic/i],["summit-sessions",/metal|punk|grunge|rock/i],["grandtour-afterhours",/cinematic|electronic|ambient|jazz|blues|orchestral|classical|instrumental/i]])if(!list.some(s=>s.id===id)) list.push({id,label:radioProfile(id,id,registry.profiles).name,regular:mix.filter(t=>p.test((t.genres??[]).join(" "))),genreHint:radioProfile(id,id,registry.profiles).genreHint});
  return list;
 }
 const commercials=mountCommercials(commercialRoot,stations);
 function songs(){return Array.isArray(catalog?.showSongs)?catalog.showSongs:(catalog?.rows??[]).filter(r=>r.stream&&!r.future&&r.radio?.mode!=="off");}
 function renderSongs(){
  const previous=song.value,query=songSearch.value.trim().toLowerCase(),all=songs();
  const filtered=all.filter(r=>[r.title,r.genres,r.song?.genre,r.song?.genres].flat().filter(Boolean).join(" ").toLowerCase().includes(query)).sort((a,b)=>a.title.localeCompare(b.title)||a.path.localeCompare(b.path));
  song.replaceChildren(new Option(catalog?"Select a recording":"Loading music library…",""),...filtered.map(r=>new Option(r.title+(r.genres?" — "+r.genres:""),r.path)));
  if(filtered.some(r=>r.path===previous))song.value=previous;
  songCount.textContent=catalog?filtered.length+" of "+all.length+" available recordings."+(filtered.length?"":" No matching public radio-eligible songs. Try changing the search."):"Music library is loading. Use Refresh lineup if it does not appear.";
 }
 async function selectedDuration(row){
  if(Number.isFinite(row.duration)&&row.duration>=1&&row.duration<=3600)return row.duration;
  const probe=new Audio();probe.preload="metadata";let timer;
  try{return await new Promise((ok,no)=>{timer=setTimeout(()=>no(Error("Could not confirm the length of "+row.title)),10000);probe.onloadedmetadata=()=>{const d=probe.duration;Number.isFinite(d)&&d>=1&&d<=3600?ok(Math.round(d*1000)/1000):no(Error("Song duration is invalid."));};probe.onerror=()=>no(Error("Cannot read this recording."));probe.src=row.stream;});}
  finally{clearTimeout(timer);probe.removeAttribute("src");probe.load();}
 }
 const message=t=>status.textContent=t;
 function lock(value){busy=value;for(const node of [library,newButton,refresh,name,source,song,songSearch,...modeButtonsById.values(),audioFile,clipTitle,add,addAiring,save,publish,unpublish,...segments.querySelectorAll("button"),...airings.querySelectorAll("input,select,button")])node.disabled=busy;if(!busy)render();else sync();}
 function sync(){
  fileLabel.hidden=titleLabel.hidden=source.value!=="audio";
  searchLabel.hidden=songLabel.hidden=songCount.hidden=source.value!=="song";normalHelp.hidden=source.value!=="music";
  for(const [id,b] of modeButtonsById)b.setAttribute("aria-pressed",String(id===source.value));
  add.textContent=source.value==="music"?"Insert normal broadcast song":source.value==="song"?"Add selected song":"Upload and add audio piece";
  showEditor.hidden=!loaded;
  add.disabled=busy||!loaded||(source.value==="audio"&&!audioFile.files?.length)||(source.value==="song"&&!song.value)||draft.segments.length>=40;
  addAiring.disabled=busy||draft.airings.length>=24;
  save.disabled=busy||!loaded||!name.value.trim();
  publish.disabled=busy||!loaded||!catalog||!name.value.trim()||!draft.segments.length||!draft.airings.length;
  unpublish.disabled=busy||!published.some(s=>s.id===draft.id);
  const fixed=draft.segments.filter(s=>s.type!=="music").reduce((n,s)=>n+s.durationSeconds,0),normal=draft.segments.filter(s=>s.type==="music").length;
  overview.textContent=draft.segments.length+" part(s) • "+Math.floor(fixed/60)+"m "+Math.floor(fixed%60)+"s of fixed audio"+(normal?" plus "+normal+" full rotating song(s)":"")+".";
 }
 function changeName(){draft.title=name.value;sync();}
 function list(){const items=new Map([...published.map(s=>[s.id,{...s,published:true}]),...savedDrafts]);library.replaceChildren(new Option("Choose a saved show",""),...Array.from(items.values()).map(s=>new Option((s.title||"Untitled")+(published.some(p=>p.id===s.id)?" (published)":" (draft)"),s.id)));library.value=items.has(draft.id)?draft.id:"";}
 function render(){
  name.value=draft.title;list();
  renderSongs();
  segments.replaceChildren(...draft.segments.map((s,i)=>{
   const li=E("li"),up=B("Move up"),down=B("Move down"),drop=B("Remove");up.disabled=i===0;down.disabled=i===draft.segments.length-1;
   const swap=j=>{[draft.segments[i],draft.segments[j]]=[draft.segments[j],draft.segments[i]];render();};up.onclick=()=>swap(i-1);down.onclick=()=>swap(i+1);drop.onclick=()=>{draft.segments.splice(i,1);render();};
   li.append(E("strong",{textContent:s.type==="music"?"Normal broadcast song":(s.type==="song"?"Song: ":"Audio: ")+s.title+" ("+Math.floor(s.durationSeconds/60)+":"+String(Math.floor(s.durationSeconds%60)).padStart(2,"0")+")"}),up,down,drop);return li;
  }));
  airings.replaceChildren(...draft.airings.map((a,i)=>{
   const box=E("fieldset",{className:"radio-show-airing"}),st=select(stations().map(s=>[s.id,s.label]),a.station),date=E("input",{type:"date",value:a.date}),time=E("input",{type:"time",value:a.time}),tz=E("input",{type:"text",value:a.zone,maxLength:80}),repeat=select([["once","One time"],["daily","Daily"],["weekly","Weekly"],["monthly","Monthly"]],a.repeat),until=E("input",{type:"date",value:a.until??""}),encore=E("input",{type:"checkbox",checked:!!a.encore}),drop=B("Remove airtime");
   for(const [node,k] of [[st,"station"],[date,"date"],[time,"time"],[tz,"zone"],[repeat,"repeat"],[until,"until"]])node.onchange=()=>{a[k]=node.value;sync();};
   encore.onchange=()=>a.encore=encore.checked;drop.onclick=()=>{draft.airings.splice(i,1);render();};
   box.append(E("legend",{textContent:"Airing "+(i+1)}),label("Station",st),label("Start date",date),label("Local time",time),label("Timezone (IANA)",tz),label("Recurs",repeat),label("End recurrence (optional)",until),label("Encore / rerun",encore),drop);return box;
  }));sync();
 }
 async function load(){
  if(busy)return;lock(true);message("Loading saved shows…");
  try{const u=await gate(),[reg,rows]=await Promise.all([getDocFromServer(registryRef),getDocsFromServer(collection(db,"radioShowDrafts"))]);check(u);registry=reg.data()??{};published=Array.isArray(registry.shows)?registry.shows:[];savedDrafts=new Map(rows.docs.map(d=>[d.id,d.data().draft]).filter(([,v])=>v&&Array.isArray(v.segments)&&Array.isArray(v.airings)));loaded=true;message("Private drafts and published schedules loaded.");render();}
  catch(e){message("Couldn't load shows: "+e.message);}finally{lock(false);}
 }
 async function persistDraft(u){check(u);draft.title=titleText(name.value);if(!draft.title)throw Error("Enter a show title.");const cleanDraft=clone({id:draft.id,title:draft.title,segments:draft.segments,airings:draft.airings});await setDoc(draftRef(draft.id),{draft:cleanDraft,updatedAt:Timestamp.now()});savedDrafts.set(draft.id,cleanDraft);}
 function compiled(){
  const choices=new Map(stations().map(s=>[s.id,s])),pools={};
  for(const a of draft.airings){
   const station=choices.get(a.station);if(!station)throw Error("Select an available station.");
   const pool=(station.regular?.length?station.regular:choices.get("mix")?.regular??[]).map(rowTrack).filter(t=>t.path&&t.title&&Number.isFinite(t.durationSeconds));
   pools[a.station]=pool;
  }
  const selected=new Map(songs().map(s=>[s.path,s]));
  for(const part of draft.segments)if(part.type==="song"&&!selected.has(part.path))throw Error("A selected song is no longer available for radio: "+part.title);
  const final=readShow({...draft,title:titleText(name.value),pools,effectiveFrom:Date.now()+120000});
  if(!final)throw Error("Fill every required field, use valid local dates and timezones, and keep each show under six hours.");
  if(final.airings.some(a=>a.repeat==="once"&&wallTime(a.date,a.time,a.zone)<final.effectiveFrom)||!Number.isFinite(firstAiring(final)))throw Error("Choose a future airtime at least two minutes ahead so every listener can refresh the schedule.");
  return final;
 }
 async function publishChange(remove=false){
  const u=await gate();const next=remove?null:compiled();
  if(next){
   // Validate all existing and future occurrences. Audio can only be published
   // from the dedicated staff-only directory, and the stored duration is checked.
   for(const clip of next.segments.filter(s=>s.type==="audio")){
    if(!validPath(clip.path))throw Error("Invalid audio piece.");
    const meta=await getMetadata(ref(storage,clip.path));if(meta.contentType!=="audio/mpeg"||!meta.size)throw Error("Uploaded piece is missing: "+clip.title);
   }
   await persistDraft(u);
  }
  await runTransaction(db,async tx=>{
   const snap=await tx.get(registryRef),old=Array.isArray(snap.data()?.shows)?snap.data().shows:[];
   check(u);const all=old.filter(s=>s.id!==draft.id);if(next)all.push(next);
   const normalized=validateShowSchedule(all);
   if(JSON.stringify(normalized).length>450000)throw Error("Published show library is too large. Remove an old schedule before adding another.");
   const priorAssets=new Set(old.filter(s=>s.id===draft.id).flatMap(s=>(s.segments??[]).filter(t=>t.type==="audio").map(t=>t.path)).filter(validPath));
   const assets=new Map();
   for(const show of normalized)for(const t of show.segments.filter(t=>t.type==="audio"))if(validPath(t.path)){
    const start=firstAiring(show),existing=assets.get(t.path);
    if(!existing||start<existing.start)assets.set(t.path,{start,showId:show.id});
   }
   if(next)for(const t of next.segments.filter(t=>t.type==="audio")){
    const a=assets.get(t.path);tx.set(doc(db,"radioShowAssets",t.path.split("/").at(-1)),{enabled:true,availableAt:Timestamp.fromMillis(a.start),showId:a.showId});
   }
   for(const path of priorAssets)if(!assets.has(path))tx.set(doc(db,"radioShowAssets",path.split("/").at(-1)),{enabled:false,availableAt:Timestamp.now(),showId:draft.id});
   tx.set(registryRef,{shows:normalized},{mergeFields:["shows"]});
  });
 }
 source.onchange=audioFile.onchange=song.onchange=sync;songSearch.oninput=()=>{renderSongs();sync();};name.oninput=changeName;
 refresh.onclick=()=>void load();
 library.onchange=()=>{const v=savedDrafts.get(library.value)??published.find(s=>s.id===library.value);if(v){draft=clone(v);render();message("Show opened. Changes do not air until Publish schedule.");}};
 newButton.onclick=()=>{draft=blank();render();message("New private draft.");};
 addAiring.onclick=()=>{draft.airings.push({station:"starlight-radio",date:nextLocalDate(),time:"20:30",zone,repeat:"once",until:"",encore:false});render();};
 add.onclick=async()=>{
  if(add.disabled)return;lock(true);
  try{
   if(source.value==="music"){draft.segments.push({type:"music"});message("One full normal broadcast song inserted.");}
   else if(source.value==="song"){const selected=songs().find(r=>r.path===song.value);if(!selected)throw Error("Choose a valid song.");const durationSeconds=await selectedDuration(selected);draft.segments.push({type:"song",...rowTrack({...selected,duration:durationSeconds})});message("Selected recording added without modifying station rotation.");}
   else {
    const f=audioFile.files?.[0],u=await gate();if(!f||!/[.](wav|mp3)$/i.test(f.name)||f.size>100*1024*1024)throw Error("Select an MP3/WAV file under 100 MB.");
    message("Converting audio if necessary…");const blob=await encode(f,320,p=>message("Converting audio "+Math.round(p*100)+"%"));const durationSeconds=await clipDuration(blob);
    check(u);const path="radio-shows/"+uid()+".mp3";message("Uploading private show audio…");
    await uploadBytes(ref(storage,path),blob,{contentType:"audio/mpeg",cacheControl:"private,no-store"});check(u);
    draft.segments.push({type:"audio",path,title:titleText(clipTitle.value||f.name.replace(/[.](wav|mp3)$/i,"")),durationSeconds});
    audioFile.value="";clipTitle.value="";message("Private audio uploaded. Save draft to keep this show.");
   }
   render();
  }catch(e){message(e.message);}finally{lock(false);}
 };
 save.onclick=async()=>{lock(true);try{await persistDraft(await gate());render();message("Private show draft saved.");}catch(e){message(e.message);}finally{lock(false);}};
 publish.onclick=async()=>{if(!confirm("Publish this schedule? Audio becomes accessible when its first scheduled airing begins. No audio will play in this admin page."))return;lock(true);try{await publishChange();message("Published schedule saved. Refreshing…");}catch(e){message(e.message);lock(false);return;}lock(false);await load();};
 unpublish.onclick=async()=>{if(!confirm("Remove this show from future schedules? Its private draft and audio remain saved."))return;lock(true);try{await publishChange(true);message("Future airings removed.");}catch(e){message(e.message);lock(false);return;}lock(false);await load();};
 root.addEventListener("toggle",()=>{if(root.open&&!loaded)void load();});
 render();return {setCatalog(value,config){catalog=value;registry=config??registry;commercials.refresh();if(loaded)render();}};
}
