import {createVoiceHandoff,getVoiceHandoff,completeVoiceHandoff,validateVoiceScript} from "./radio-voice-handoff.mjs?v=ad-builder-3";
import {parseEpisode,recordingId,wav,pcm,MAX_EPISODE_SECONDS} from "./episode-studio.mjs";
import {getAudioIndex,audioLink} from "./audio-catalog.js";
import {loadAllSongs} from "./song-data.js";
import {auth,db} from "./firebase.js";
import {isActiveOwner} from "./owner-access.js";
import {doc,getDocFromServer} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
const $=id=>document.getElementById(id);
const API="https://princesstg-voice-studio.transgirl1991.workers.dev";
let allowed=false,busy=false,objectURL,kind="",studioUser=null,accessSequence=0;
const permissionListeners=[];
const watchStudioAccess=fn=>permissionListeners.push(fn);
const isScoped=()=>kind==="voice_studio";
function setAccess(value,user){
 const next=Boolean(value),changed=kind!==value||studioUser!==user,scope=value==="voice_studio";
 studioUser=user;kind=value;
 $("voiceAccess").hidden=value!=="owner";
 if(value!=="owner"){$("accessMessage").textContent="";$("accessUid").value="";}
 $("episodeTools").hidden=scope;$("localAudioTab").hidden=scope;
 $("accessDescription").textContent=scope?"Voice Studio-only access · Generate and download your own recordings.":"Owner studio · Generate once, reuse recordings.";
 if(!next)$("voiceUid").textContent=user?.uid??"";
 $("voiceAccount").hidden=next||!user;
 if(changed||allowed!==next)for(const fn of permissionListeners)fn(next);
}
async function syncAccess(user=auth.currentUser){
 const seq=++accessSequence;
 if(!user){setAccess("",null);return;}
 if(studioUser!==user)setAccess("",user);
 try{
  const token=await user.getIdToken();
  if(user!==auth.currentUser||seq!==accessSequence)return;
  const r=await fetch(API+"/access",{headers:{Authorization:"Bearer "+token},cache:"no-store"});
  // Keep existing staff working while the Worker update is rolled out.
  const mode=r.ok?(await r.json()).kind:r.status===404&&isActiveOwner((await getDocFromServer(doc(db,"users",user.uid))).data())?"owner_legacy":"";
  if(user!==auth.currentUser||seq!==accessSequence)return;
  setAccess(["owner","owner_legacy","voice_studio"].includes(mode)?mode:"",user);
 }catch{if(user===auth.currentUser&&seq===accessSequence)setAccess("",user);}
}

async function api(path,body){
 const user=auth.currentUser;
 if(!allowed||!user||user!==studioUser)throw Error("Voice Studio access required");
 const token=await user.getIdToken();
 if(user!==auth.currentUser||user!==studioUser||!allowed)throw Error("Voice Studio access changed");
 const r=await fetch(API+path,{method:body?"POST":"GET",headers:{Authorization:"Bearer "+token,...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{})});
 if(!r.ok){
  if(path!=="/access/grant"&&path!=="/access/revoke"&&(r.status===401||r.status===403))void syncAccess(user);
  throw Error((await r.json().catch(()=>({}))).error||"Request failed");
 }
 if(!allowed||auth.currentUser!==user||studioUser!==user)throw Error("Voice Studio access changed");
 return r;
}
function run(fn){return async()=>{if(busy||!allowed)return;busy=true;$("connect").disabled=true;$("status").textContent="Working…";try{await fn();$("status").textContent=allowed?"Ready.":"Coming Soon";}catch(e){$("status").textContent=allowed?e.message:"Coming Soon";}finally{busy=false;$("connect").disabled=false;}}}
function options(el,items,key){el.replaceChildren();for(const item of items){const o=document.createElement("option");o.value=item[key];o.textContent=item.name||item[key];el.append(o);}}
async function audio(id,download=false){const blob=await (await api("/audio/"+encodeURIComponent(id))).blob();if(download){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=id+".mp3";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}else{if(objectURL)URL.revokeObjectURL(objectURL);objectURL=URL.createObjectURL(blob);$("preview").src=objectURL;}}
async function refresh(){const data=await (await api("/recordings")).json();$("library").replaceChildren();for(const row of data.results||[]){const a=document.createElement("article"),t=document.createElement("p");t.textContent=row.id+" · "+row.script;a.append(t);for(const [name,download] of [["Preview",false],["Download",true]]){const b=document.createElement("button");b.textContent=name;b.onclick=run(()=>audio(row.id,download));a.append(b);}const del=document.createElement("button");del.type="button";del.textContent="Delete";del.className="delete-recording";del.onclick=run(async()=>{if(!confirm("Permanently delete recording "+row.id+"? Regenerating it may use credits again."))return;await api("/recordings/delete",{id:row.id});if(objectURL){$("preview").pause();$("preview").removeAttribute("src");URL.revokeObjectURL(objectURL);objectURL=null;}await refresh();});if(!isScoped())a.append(del);$("library").append(a);}}
$("connect").onclick=run(async()=>{const [v,m,c]=await Promise.all(["/voices","/models","/credits"].map(async p=>(await api(p)).json()));episodeVoices=v.voices||[];options($("episodeVoice"),episodeVoices,"voice_id");options($("voice"),episodeVoices,"voice_id");options($("model"),m.filter(x=>x.can_do_text_to_speech),"model_id");$("credits").textContent="Credits used: "+c.character_count+" / "+c.character_limit;$("submit").disabled=!$("voice").value||!$("model").value;await refresh();if(!isScoped()){await loadAliases();await loadEpisodeSongs();}});
$("script").oninput=()=>{$("count").textContent=$("script").value.length+" characters";};
$("generate").onsubmit=e=>{e.preventDefault();run(async()=>{const id=$("id").value.trim()||crypto.randomUUID();await api("/generate",{id,voiceId:$("voice").value,modelId:$("model").value,script:$("script").value});$("id").value=id;await audio(id);await refresh();showStudioTab(true);})()};
$("refresh").onclick=run(refresh);
$("export").onclick=()=>{if(!allowed)return;const u=URL.createObjectURL(new Blob([$("episode").value],{type:"text/plain"})),a=document.createElement("a");a.href=u;a.download="starlight-episode.txt";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};

let episodeVoices=[],episodeSongs=[],aliases=[],episodeURL=null,timeline=null,episodeBlob=null,radioHandoff=null;
const radioHandoffId=new URLSearchParams(location.search).get("radioHandoff");
const radioStatus=msg=>$("radioHandoffStatus").textContent=msg;
function radioSendState(){$("sendRadioEpisode").disabled=!allowed||isScoped()||!episodeBlob;}
async function loadRadioHandoff(){
 const user=auth.currentUser;if(!radioHandoffId||!allowed||isScoped()||!user||radioHandoff?.id===radioHandoffId)return;
 try{
  const job=await getVoiceHandoff(radioHandoffId,user.uid);
  if(!job||user!==auth.currentUser||!allowed||isScoped())throw Error("This radio script transfer expired or belongs to another account.");
  if($("episode").value.trim()&&$("episode").value!==job.script&&!confirm("Replace the existing Episode Builder script with the attached radio script?"))return;
  radioHandoff=job;$("episode").value=job.script;$("radioEpisodeDestination").value=job.destination;
  if(job.status==="ready"&&job.blob){episodeBlob=job.blob;if(episodeURL)URL.revokeObjectURL(episodeURL);episodeURL=URL.createObjectURL(episodeBlob);$("episodeAudio").src=episodeURL;$("downloadEpisode").disabled=false;}
  radioStatus("Radio script attached. Review it and generate only if you want to use Voice Studio credits; after previewing, send the rendered audio directly back.");
  radioSendState();
 }catch(e){radioStatus(e.message);}
}
$("episodeScriptFile").onchange=async()=>{
 if(!allowed||isScoped())return;const f=$("episodeScriptFile").files?.[0];if(!f)return;
 try{if(f.size>200000)throw Error("Script file too large (max 200 KB).");const text=validateVoiceScript(await f.text());
 if($("episode").value.trim()&&!confirm("Replace the current episode script with this file?"))return;$("episode").value=text;radioStatus("Tagged script attached. Review before generating.");}
 catch(e){radioStatus(e.message);}finally{$("episodeScriptFile").value="";}
};
$("sendRadioEpisode").onclick=run(async()=>{
 const user=auth.currentUser;if(!allowed||isScoped()||!user||!episodeBlob)throw Error("Render and preview an episode first.");
 const destination=$("radioEpisodeDestination").value;
 let job=radioHandoff;
 if(!job||job.destination!==destination||!await getVoiceHandoff(job.id,user.uid))job=await createVoiceHandoff({uid:user.uid,destination,script:$("episode").value,title:destination==="show"?"Generated host segment":"Generated commercial voice"});
 if(user!==auth.currentUser||!allowed||isScoped())throw Error("Voice Studio access changed.");
 await completeVoiceHandoff(job.id,user.uid,episodeBlob);radioHandoff=job;$("radioEpisodeReturn").hidden=false;
 radioStatus("Rendered WAV sent to "+(destination==="show"?"Show Builder":"Ad Builder")+". Open Radio Stations and choose Import previewed audio. No extra generation or upload has occurred.");
});

watchStudioAccess(ok=>{if(ok!==true){episodeVoices=[];episodeSongs=[];aliases=[];$("savedAliases").replaceChildren();timeline=null;episodeBlob=null;radioHandoff=null;$("sendRadioEpisode").disabled=true;$("radioEpisodeReturn").hidden=true;if(episodeURL)URL.revokeObjectURL(episodeURL);episodeURL=null;$("episodeAudio").pause();$("episodeAudio").removeAttribute("src");$("episodeVoice").replaceChildren();$("episodeSong").replaceChildren();$("alias").value="";$("downloadEpisode").disabled=true;$("downloadTimeline").disabled=true;}});
async function loadEpisodeSongs(){const [paths,metadata]=await Promise.all([getAudioIndex(),loadAllSongs("../audioPlayer/audio/song-details.json")]);episodeSongs=paths.map(key=>{const filename=key.slice(6);const song=metadata.find(s=>typeof s.file==="string"&&s.file.split("/").pop()===filename);return {key,title:song?.title||filename.replace(/\.mp3$/i,""),url:audioLink(key)};});filterSongs();}
function filterSongs(){const q=$("songSearch").value.toLowerCase();const el=$("episodeSong");el.replaceChildren();for(const s of episodeSongs.filter(s=>s.title.toLowerCase().includes(q))){const o=document.createElement("option");o.value=s.key;o.textContent=s.title;el.append(o);}}
$("songSearch").oninput=filterSongs;
function insertTag(tag){const el=$("episode"),start=el.selectionStart,end=el.selectionEnd;el.setRangeText((start&&el.value[start-1]!=="\n"?"\n":"")+tag+"\n",start,end,"end");el.focus();}
$("insertVoice").onclick=()=>{if(!allowed||busy)return;const v=episodeVoices.find(v=>v.voice_id===$("episodeVoice").value);if(!v)return;const name=$("alias").value.trim()||v.name;if(/[\[\]\r\n]/.test(name)||/^song:/i.test(name)){ $("episodeProgress").textContent="Invalid speaker name";return;}const same=[...episodeVoices,...aliases].find(x=>x.name.toLowerCase()===name.toLowerCase());if(same&&same.voice_id!==v.voice_id){$("episodeProgress").textContent="Name already assigned";return;}if(!same){$("episodeProgress").textContent="Save this character name first.";return;}insertTag("["+name+"]");};
$("insertSong").onclick=()=>{if(!allowed||busy)return;const s=episodeSongs.find(s=>s.key===$("episodeSong").value);if(s)insertTag("[Song: "+(episodeSongs.filter(x=>x.title.toLowerCase()===s.title.toLowerCase()).length===1?s.title:s.key)+"]");};
function saveBlob(blob,name){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
$("buildEpisode").onclick=run(async()=>{const model=$("model").value;if(!model)throw Error("Load voices and models first.");const parts=parseEpisode($("episode").value,[...episodeVoices,...aliases],episodeSongs,model,await localAudioRows());const chars=parts.reduce((n,p)=>n+(p.text?.length||0),0);if(!confirm("Assemble "+parts.length+" sections? Up to "+chars+" speech characters may be billed (cached sections are reused)."))return;episodeBlob=null;radioSendState();$("radioEpisodeReturn").hidden=true;const ctx=new AudioContext({sampleRate:44100});const buffers=[],marks=[];let seconds=0;try{for(const [i,p] of parts.entries()){if(!allowed)throw Error("Staff access changed");$("episodeProgress").textContent="Section "+(i+1)+" of "+parts.length+": "+(p.name||p.title);let r;if(p.type==="audio"){r=new Response(p.blob);}else if(p.type==="song"){try{r=await fetch(p.url);if(!r.ok)throw Error("HTTP "+r.status);}catch(e){try{r=await api("/song?url="+encodeURIComponent(p.url));}catch(f){throw Error("Unable to load song "+p.title+": "+f.message);}}}else{const id=await recordingId(p);await api("/generate",{id,voiceId:p.voiceId,modelId:p.modelId,script:p.text});r=await api("/audio/"+id);}const b=await ctx.decodeAudioData(await r.arrayBuffer());if(seconds+b.duration>MAX_EPISODE_SECONDS)throw Error("Episode exceeds four hour export limit.");buffers.push(pcm(b));marks.push({type:p.type,name:p.name||p.title,text:p.text||null,start:seconds,end:seconds+b.duration});seconds+=b.duration+0.25;}if(!allowed)throw Error("Staff access changed");const blob=wav(buffers,ctx.sampleRate);episodeBlob=blob;radioSendState();if(episodeURL)URL.revokeObjectURL(episodeURL);episodeURL=URL.createObjectURL(blob);$("episodeAudio").src=episodeURL;timeline=marks;$("downloadEpisode").disabled=false;$("downloadTimeline").disabled=false;$("episodeProgress").textContent="Episode assembled: "+Math.round(seconds-0.25)+" seconds.";await refresh();const c=await (await api("/credits")).json();$("credits").textContent="Credits used: "+c.character_count+" / "+c.character_limit;}catch(e){$("episodeProgress").textContent+=" — "+e.message;throw e;}finally{await ctx.close();}});
$("downloadEpisode").onclick=()=>{if(allowed&&episodeURL)fetch(episodeURL).then(r=>r.blob()).then(b=>{if(allowed)saveBlob(b,"starlight-episode.wav");});};
$("downloadTimeline").onclick=()=>{if(allowed&&timeline)saveBlob(new Blob([JSON.stringify(timeline,null,2)],{type:"application/json"}),"starlight-timestamps.json");};

async function loadAliases(){const data=await (await api("/voice-aliases")).json();aliases=data.results||[];const el=$("savedAliases");el.replaceChildren();for(const a of aliases){const row=document.createElement("p"),label=document.createElement("span");const voice=episodeVoices.find(v=>v.voice_id===a.voice_id);label.textContent=a.name+" → "+(voice?.name||"Unavailable voice")+" ";row.append(label);for(const action of ["Insert","Edit","Delete"]){const b=document.createElement("button");b.textContent=action;b.onclick=()=>{if(!allowed||busy)return;if(action==="Insert")insertTag("["+a.name+"]");else if(action==="Edit"){$("alias").value=a.name;$("episodeVoice").value=a.voice_id;}else if(confirm("Delete character "+a.name+"?"))run(async()=>{await api("/voice-aliases",{name:a.name,remove:true});await loadAliases();})();};row.append(b);}el.append(row);}}
$("saveAlias").onclick=run(async()=>{const name=$("alias").value.trim(),voiceId=$("episodeVoice").value;if(!name||!voiceId)throw Error("Enter a character name and select a voice.");if(episodeVoices.some(v=>v.name.toLowerCase()===name.toLowerCase()))throw Error("Choose a name distinct from existing ElevenLabs voice names.");if(aliases.some(a=>a.name.toLowerCase()===name.toLowerCase()&&a.voice_id!==voiceId)&&!confirm("Replace this character's assigned voice?"))return;await api("/voice-aliases",{name,voiceId});await loadAliases();});

watchStudioAccess(value=>{const wasAllowed=allowed;allowed=value===true;$("studio").hidden=!allowed;$("status").textContent=allowed?"Voice Studio ready.":studioUser?"Voice Studio access is not enabled for this account.":"Sign in on the home page to use Voice Studio.";if(allowed&&!wasAllowed)queueMicrotask(()=>{if(allowed)void $("connect").onclick();});if(!allowed){$("preview").pause();$("preview").removeAttribute("src");$("library").replaceChildren();$("voice").replaceChildren();$("model").replaceChildren();$("script").value="";$("episode").value="";$("credits").textContent="";$("submit").disabled=true;if(objectURL)URL.revokeObjectURL(objectURL);}});

function showStudioTab(recordings){$("localAudioPanel").hidden=true;$("localAudioTab").setAttribute("aria-pressed","false");$("studioPanel").hidden=recordings;$("recordingsPanel").hidden=!recordings;$("studioTab").setAttribute("aria-pressed",String(!recordings));$("recordingsTab").setAttribute("aria-pressed",String(recordings));}
$("studioTab").onclick=()=>showStudioTab(false);$("recordingsTab").onclick=()=>showStudioTab(true);

let localPreviewURL;
function localDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open("starlight-local-audio",1);r.onupgradeneeded=()=>r.result.createObjectStore("audio",{keyPath:"key"});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function localOp(mode,fn){const db=await localDB();try{return await new Promise((resolve,reject)=>{const tx=db.transaction("audio",mode),r=fn(tx.objectStore("audio"));tx.oncomplete=()=>resolve(r.result);tx.onabort=tx.onerror=()=>reject(tx.error||r.error);});}finally{db.close();}}
const localAudioRows=()=>localOp("readonly",s=>s.getAll());
async function renderLocalAudio(){const rows=await localAudioRows(),el=$("localAudioList");el.replaceChildren();for(const a of rows){const row=document.createElement("p");row.textContent=a.name+" ("+Math.round(a.blob.size/1024)+" KB) ";for(const action of ["Preview","Insert","Rename","Delete"]){const b=document.createElement("button");b.textContent=action;b.onclick=run(async()=>{if(action==="Preview"){if(localPreviewURL)URL.revokeObjectURL(localPreviewURL);localPreviewURL=URL.createObjectURL(a.blob);$("localAudioPreview").src=localPreviewURL;await $("localAudioPreview").play();}else if(action==="Insert"){showStudioTab(false);insertTag("[Audio: "+a.name+"]");}else if(action==="Rename"){const name=prompt("New audio name",a.name)?.trim();if(!name)return;validateLocalName(name);const key=name.toLowerCase();if(key!==a.key&&rows.some(x=>x.key===key))throw Error("Audio name already exists");await localOp("readwrite",s=>{s.delete(a.key);return s.put({...a,key,name});});await renderLocalAudio();}else if(confirm("Delete "+a.name+"?")){await localOp("readwrite",s=>s.delete(a.key));await renderLocalAudio();}});row.append(b);}el.append(row);}}
function validateLocalName(name){if(!name||name.length>100||/[\[\]\r\n]/.test(name))throw Error("Enter a valid audio name");}
$("localAudioTab").onclick=run(async()=>{$("studioPanel").hidden=true;$("recordingsPanel").hidden=true;$("localAudioPanel").hidden=false;for(const id of ["studioTab","recordingsTab","localAudioTab"])$(id).setAttribute("aria-pressed",String(id==="localAudioTab"));await renderLocalAudio();});
$("saveLocalAudio").onclick=run(async()=>{const name=$("localAudioName").value.trim(),file=$("localAudioFile").files[0];validateLocalName(name);if(!file)throw Error("Select an audio file");const key=name.toLowerCase();if((await localAudioRows()).some(a=>a.key===key)&&!confirm("Replace "+name+"?"))return;const ctx=new AudioContext();let blob=file;try{const decoded=await ctx.decodeAudioData(await file.arrayBuffer());if(/\.mp4$/i.test(file.name)||file.type==="video/mp4"){blob=wav([decoded],ctx.sampleRate,0);}}catch(e){throw Error("Cannot decode this file’s audio track. Try an MP4 with AAC audio or a WAV file.");}finally{await ctx.close();}await localOp("readwrite",s=>s.put({key,name,blob}));$("localAudioName").value="";$("localAudioFile").value="";await renderLocalAudio();});
watchStudioAccess(ok=>{if(ok!==true){$("localAudioPreview").pause();$("localAudioPreview").removeAttribute("src");if(localPreviewURL)URL.revokeObjectURL(localPreviewURL);localPreviewURL=null;$("localAudioList").replaceChildren();}});

const songTimes=new Map();
function timeLabel(s){return Math.floor(s/60)+":"+String(Math.round(s%60)).padStart(2,"0");}
$("estimateEpisode").onclick=run(async()=>{const parts=parseEpisode($("episode").value,[...episodeVoices,...aliases],episodeSongs,$("model").value,await localAudioRows());const el=$("estimatedTimeline");el.replaceChildren();const total=document.createElement("p");el.append(total);const rows=[];const speed=Math.max(60,Math.min(300,Number($("estimateWpm").value)||150));const ctx=new AudioContext();try{for(const p of parts){const row=document.createElement("p"),label=document.createElement("span"),start=document.createElement("span");row.append(start,label);label.textContent=(p.name||p.title)+" · "+(p.text||"")+" ";const entry={start,duration:0,known:true};if(p.type==="speech"){entry.duration=p.text.replace(/\[[^\]]*\]/g,"").trim().split(/\s+/).filter(Boolean).length*60/speed;label.textContent+=" (~"+timeLabel(entry.duration)+")";}else if(p.type==="audio"){entry.duration=(await ctx.decodeAudioData(await p.blob.arrayBuffer())).duration;label.textContent+=" ("+timeLabel(entry.duration)+")";}else{const input=document.createElement("input");input.placeholder="Song duration mm:ss";input.value=songTimes.get(p.key)||"";const update=()=>{const m=input.value.trim().match(/^(\d+):([0-5]\d)$/);entry.known=!!m;entry.duration=m?Number(m[1])*60+Number(m[2]):0;songTimes.set(p.key,input.value);recalc();};input.oninput=update;row.append(input);const m=input.value.trim().match(/^(\d+):([0-5]\d)$/);entry.known=!!m;entry.duration=m?Number(m[1])*60+Number(m[2]):0;}rows.push(entry);el.append(row);}}finally{await ctx.close();}function recalc(){let t=0,known=true;for(const [i,r] of rows.entries()){r.start.textContent=(known?"~"+timeLabel(t):"Unknown")+" · ";known=known&&r.known;t+=r.duration+(i<rows.length-1?0.25:0);}total.textContent="Estimated total: "+timeLabel(t)+(known?"":" + unspecified song durations");}recalc();});


$("copyVoiceUid").onclick=async()=>{const uid=auth.currentUser?.uid;if(!uid)return;try{await navigator.clipboard.writeText(uid);$("copyVoiceUid").textContent="Copied";}catch{$("copyVoiceUid").textContent="Select and copy the UID above";}};
function editVoiceAccess(grant){return async()=>{
 if(kind!=="owner"||busy)return;
 const uid=$("accessUid").value.trim();const status=$("accessMessage");
 if(!/^[A-Za-z0-9_-]{1,128}$/.test(uid)){status.textContent="Enter the account UID.";return;}
 if(!confirm((grant?"Allow this account to use Voice Studio and generate against your existing ElevenLabs quota?":"Revoke Voice Studio access for this account?")+"\n"+uid))return;
 $("grantVoice").disabled=$("revokeVoice").disabled=true;
 try{await api(grant?"/access/grant":"/access/revoke",{uid});status.textContent=grant?"Voice Studio access granted.":"Voice Studio access revoked.";}
 catch(e){status.textContent=e.message;}
 finally{$("grantVoice").disabled=$("revokeVoice").disabled=false;}
};}
$("grantVoice").onclick=editVoiceAccess(true);
$("revokeVoice").onclick=editVoiceAccess(false);
$("status").textContent="Checking Voice Studio access…";
watchStudioAccess(ok=>{if(ok===true&&!isScoped())void loadRadioHandoff();else{$("sendRadioEpisode").disabled=true;radioStatus("");}});
onAuthStateChanged(auth,user=>{if(!user)$("status").textContent="Sign in on the home page to use Voice Studio.";void syncAccess(user);});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)void syncAccess();});
setInterval(()=>{if(!document.hidden&&!busy&&auth.currentUser)void syncAccess();},30000);
