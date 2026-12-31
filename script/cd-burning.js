import {progressFromLog} from "./cd-burn-progress.mjs";
import {auth,db,usingLocalFirebaseEmulators} from "./firebase.js";
import {watchOwnerRole} from "./staff-auth.js";
import {isActiveOwner} from "./owner-access.js";
import {loadAllSongs} from "./song-data.js";
import {songAlbums,albumKey} from "./song-albums.js";
import {getAudioIndex,audioLink} from "./audio-catalog.js";
import {collection,getDocsFromServer,doc,getDocFromServer} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
const $=id=>document.getElementById(id);
let records=[],songs=[],paths=[],allowed=false,job=null,generation=0;
const slug=t=>String(t||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
async function owner(){const u=auth.currentUser;if(!u||usingLocalFirebaseEmulators)throw Error("Live owner login required.");const s=await getDocFromServer(doc(db,"users",u.uid));if(auth.currentUser?.uid!==u.uid||!isActiveOwner(s.data()))throw Error("Owner access required.");}
const overrides=new Map();
const matchKey=p=>String(p||"").split("/").pop().replace(/\.mp3$/i,"").normalize("NFKD").replace(/[^a-z0-9]/gi,"").toLowerCase();
function resolve(s){
 const explicit=[s.audio?.storagePath,s.file].filter(Boolean).map(p=>String(p).replace(/^(?:\.\.\/|\.\/)+/g,""));
 const valid=p=>paths.includes(p)&&audioLink(p)?.startsWith("https://firebasestorage.googleapis.com/v0/b/music-and-poetry.firebasestorage.app/o/");
 if(overrides.has(s.pageId))return overrides.get(s.pageId);
 for(const p of explicit)if(valid(p))return p;
 const keys=new Set([...explicit.map(matchKey),matchKey(s.title),matchKey(s.pageId)].filter(Boolean));
 const matches=paths.filter(p=>keys.has(matchKey(p))&&valid(p));
 return matches.length===1?matches[0]:null;
}
function render(){
 job=null;$("export").disabled=true;$("start-burn").disabled=true;$("tracks").replaceChildren();$("cover").hidden=true;
 const a=records[Number($("album").value)];if(!a)return;
 const rank=new Map((a.trackOrder||[]).map((id,i)=>[String(id),i]));
 const ordered=songs.filter(s=>songAlbums(s).some(n=>albumKey(n)===albumKey(a.name))).sort((x,y)=>(rank.get(String(x.pageId||slug(x.title)))??Infinity)-(rank.get(String(y.pageId||slug(y.title)))??Infinity)||x.title.localeCompare(y.title));
 const tracks=ordered.map(s=>{const p=resolve(s);return {title:s.title,url:p?audioLink(p):null};});
 for(const [i,t] of tracks.entries()){const li=document.createElement("li");li.textContent=t.title+(t.url?"":" (missing audio)");if(!t.url||overrides.has(ordered[i].pageId)){const select=document.createElement("select");select.setAttribute("aria-label","Audio file for "+t.title);select.add(new Option("Choose correct audio file",""));for(const p of paths.filter(p=>audioLink(p)?.startsWith("https://firebasestorage.googleapis.com/v0/b/music-and-poetry.firebasestorage.app/o/")).sort())select.add(new Option(p.slice(6),p));select.value=overrides.get(ordered[i].pageId)||"";select.onchange=()=>{if(select.value)overrides.set(ordered[i].pageId,select.value);else overrides.delete(ordered[i].pageId);render();};li.append(select);} $("tracks").append(li);}
 if(a.coverUrl){$("cover").src=a.coverUrl;$("cover").hidden=false;}
 job={version:1,album:a.name,performer:"PrincessTG",songwriter:"Kirstin Lathrop",artwork:a.coverUrl||"",tracks};
 $("export").disabled=!allowed||!tracks.length||tracks.some(t=>!t.url)||!job.artwork;
 $("status").textContent=$("export").disabled?"Album needs artwork and audio for every track.":"Ready to prepare.";updateBurnControls();
}
$("album").onchange=render;
$("export").onclick=async()=>{try{await owner();if(!allowed||!job||$("export").disabled)return;const url=URL.createObjectURL(new Blob([JSON.stringify(job,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download=slug(job.album)+".ptgcd.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){$("status").textContent=e.message;}};
watchOwnerRole(async ok=>{const g=++generation;allowed=false;job=null;overrides.clear();$("studio").hidden=true;$("export").disabled=true;if(ok!==true){$("status").textContent=ok===null?"Checking owner…":"Owner access required.";return;}try{await owner();const [a,s,p]=await Promise.all([getDocsFromServer(collection(db,"albums")),loadAllSongs(new URL("../audioPlayer/audio/song-details.json",import.meta.url).href,{strict:true,refresh:true}),getAudioIndex({refresh:true})]);if(g!==generation)return;records=a.docs.map(d=>d.data()).filter(x=>x.name).sort((x,y)=>x.name.localeCompare(y.name));songs=s;paths=p;$("album").replaceChildren(new Option("Choose album","-1"),...records.map((x,i)=>new Option(x.name,String(i))));allowed=true;$("studio").hidden=false;$("status").textContent="Choose an album.";restorePair();}catch(e){$("status").textContent=e.message;}});

const bridgeURL="http://127.0.0.1:47821";
// Chrome gates live HTTPS → local companion requests; older versions called loopback "local".
const bridgeAddressSpace=(()=>{
 try{new Request(bridgeURL+"/status",{targetAddressSpace:"loopback"});return "loopback";}
 catch{return "local";}
})();
let progressState=null;
let pairing="",connected=false,bridgeJob=null,pollTimer=null,polling=false,requestBusy=false;
function updateBurnControls(){
 $("start-burn").disabled=!allowed||!connected||!job||$("export").disabled||requestBusy||!!bridgeJob?.running;
 $("dry-run").disabled=$("start-burn").disabled;
 $("copies").disabled=!!bridgeJob?.running||requestBusy;
 $("simulate").disabled=!!bridgeJob?.running||requestBusy;
 $("connect").disabled=requestBusy;
 $("drive").disabled=!!bridgeJob?.running||requestBusy;
}
async function bridge(path,body){
 await owner();
 if(!allowed||!auth.currentUser)throw Error("Owner access required.");
 const token=await auth.currentUser.getIdToken();
 const response=await fetch(new Request(bridgeURL+path,{targetAddressSpace:bridgeAddressSpace,method:body===undefined?"GET":"POST",headers:{Authorization:"Bearer "+token,"X-PTG-Pair":pairing,...(body===undefined?{}:{"Content-Type":"application/json"})},...(body===undefined?{}:{body:JSON.stringify(body)}),cache:"no-store",signal:AbortSignal.timeout(25000)}));
 const result=await response.json();
 if(!response.ok)throw Error(result.error||"Companion request failed.");
 return result;
}
function runningStage(job,phase){
 if(job.prompt?.phase==="burn")return "Waiting for burn confirmation";
 if(job.prompt?.phase==="reload")return "Waiting for disc reload";
 const label={simulate:"Simulating disc write",write:"Writing disc",verify:"Verifying disc",reload:"Waiting for disc reload"}[phase];
 if(label)return label;
 const last=[...String(job.log||"").matchAll(/^(?:Preparing\s+(\d+)\s*:\s*([^\r\n]+)|Using cached audio for track\s+(\d+)|Using permanently prepared album master\.[^\r\n]*)/gmi)].at(-1);
 if(!last)return "Preparing audio and CD-Text";
 if(last[1])return "Preparing audio — latest track "+last[1]+": "+last[2].trim();
 if(last[3])return "Preparing audio — reused cached track "+last[3];
 return "Using saved album master";
}
function renderProgressDetails(j,s){
 const prep=$("prep-percent-bar");
 if(s.prepPercent===null){prep.removeAttribute("value");$("prep-percent").textContent="Preparing…";}
 else{prep.value=s.prepPercent;$("prep-percent").textContent=s.prepPercent+"%";}
 $("prep-count").textContent=s.prepTotal!==null?s.prepCompleted+" of "+s.prepTotal+" tracks prepared":s.prepPercent===100?"Audio prepared":"Waiting for track count";
 const rows=$("prep-tracks");
 const selected=job&&j&&job.album===j.album?job.tracks:[];
 const data=new Map(s.prepRows.map(r=>[r.index,r]));
 const count=s.prepTotal??Math.max(0,...data.keys());
 const values=[];
 for(let i=1;i<=count;i++){
  const r=data.get(i),name=r?.title||selected[i-1]?.title||"Track "+i;
  const state=r?.state==="cached"?"Reused cached audio":s.prepPercent===100||i<=s.prepCompleted?"Prepared":r?.state==="preparing"?"Preparing":"Waiting";
  values.push(i+". "+name+" — "+state);
 }
 const signature=values.join("\n");
 if(rows.dataset.signature!==signature){
  rows.dataset.signature=signature;rows.replaceChildren();
  if(!values.length){const li=document.createElement("li");li.textContent="Waiting for preparation details.";rows.append(li);}
  for(const value of values){const li=document.createElement("li");li.textContent=value;rows.append(li);}
 }
 const burning=s.dryRun?"Preparation-only job; no disc written.":s.verified?"Disc verified":j&&!j.running&&j.exit!==0?"Recording stopped; check errors":j&&!j.running&&j.exit===0?"Job finished; test playback":s.phase==="verify"?"Writing complete; verifying CD-Text":s.phase==="write"?(s.percent===100?"All audio bytes written; finalizing disc":"Writing disc"):s.phase==="simulate"?"Laser-off simulation; no disc written":"Waiting to write";
 const parts=[burning];
 if(s.copy&&s.copies)parts.unshift("Copy "+s.copy+" of "+s.copies);
 if(s.writtenMB!==null&&s.totalMB!==null)parts.push(s.writtenMB+" of "+s.totalMB+" MB written");
 if(s.burnTrack)parts.push("Drive reports track "+s.burnTrack+(selected[s.burnTrack-1]?.title?": "+selected[s.burnTrack-1].title:""));
 $("burn-info").textContent=parts.join(" · ");
}
function showBridge(result){
 const refresh=!connected|| (bridgeJob?.running&&!result.job?.running);
 connected=true;bridgeJob=result.job;
 if(refresh)void refreshLibrary();
 const j=bridgeJob,p=j?.prompt;
 $("bridge-status").textContent=!j?"Connected. Select an album and prepare a disc.":j.running?"Working on "+j.album+"…":j.exit===0?(j.log.includes("Dry run passed:")?"Album prepared and saved locally. No disc written.":j.log.includes("Verified CD-Text:")?"Finished. CD-Text verified. Test playback.":"Finished."):"Stopped. Check the error below before trying again.";
 progressState=progressFromLog(j,progressState);
 if(j?.running)$("bridge-status").textContent="Working on "+j.album+" — "+(progressState.phase==="write"&&progressState.percent===100?"Finalizing disc":runningStage(j,progressState.phase));
 const {percent,errors}=progressState;
 renderProgressDetails(j,progressState);
 $("burn-progress").hidden=!j;
 $("burn-percent-bar").value=percent;
 $("burn-percent").textContent=percent+"%";
 $("burn-errors").hidden=!errors.length;
 $("burn-errors").textContent=errors.join("\n");
 $("burn-prompt").hidden=!p;
 if(p){$("prompt-text").textContent=p.message;$("confirm-burn").textContent=p.phase==="reload"?"Disc reloaded — continue":"Burn CD now";$("confirm-burn").disabled=requestBusy;$("cancel-burn").disabled=requestBusy;}
 updateBurnControls();
}
async function poll(){
 if(polling||requestBusy||!pairing||!allowed)return;
 polling=true;
 try{showBridge(await bridge("/status"));}
 catch(e){connected=false;$("bridge-status").textContent="Connection unavailable: "+e.message+". If your companion is running, allow this site’s Loopback network access (or Local network access) in Chrome. The existing burn may still be running.";$("burn-prompt").hidden=true;updateBurnControls();}
 finally{polling=false;}
}
$("connect").onclick=async()=>{
 if(requestBusy)return;
 pairing=$("pair-code").value.trim();
 if(!pairing){$("bridge-status").textContent="Enter the code displayed by the companion.";return;}
 await poll();
 if(connected){$("pair-code").value="";try{localStorage.setItem("ptg-cd-pair:"+auth.currentUser.uid,pairing);}catch{}}
 if(!pollTimer)pollTimer=setInterval(()=>{void poll();},4000);
};
function restorePair(){
 try{pairing=localStorage.getItem("ptg-cd-pair:"+auth.currentUser.uid)||"";}catch{pairing="";}
 if(pairing){void poll();if(!pollTimer)pollTimer=setInterval(()=>void poll(),4000);}
}
$("forget-pair").onclick=()=>{
 try{localStorage.removeItem("ptg-cd-pair:"+auth.currentUser.uid);}catch{}
 pairing="";connected=false;bridgeJob=null; $("burn-progress").hidden=true;$("burn-errors").hidden=true;$("burn-prompt").hidden=true;$("bridge-status").textContent="Pairing forgotten.";updateBurnControls();
};
async function startBurn(dryRun){
 if($("start-burn").disabled)return;
 const selected=structuredClone(job),drive=$("drive").value.trim().toUpperCase();
 if(!/^[A-Z]:$/.test(drive)){$("bridge-status").textContent="Enter a Windows drive letter, such as D:.";return;}
 const copies=Number($("copies").value),simulate=$("simulate").checked;
 if(!Number.isInteger(copies)||copies<1||copies>25){$("bridge-status").textContent="Choose 1–25 copies.";return;}
 if(!dryRun&&!confirm("Prepare "+copies+" copy/copies of "+selected.album+" on "+drive+"? Each physical burn requires confirmation."))return;
 requestBusy=true;updateBurnControls();
 try{await bridge("/start",{job:selected,drive,format:"AUDIO",copies:dryRun?1:copies,simulate,dryRun});$("bridge-status").textContent="Preparing audio and CD-Text…";}
 catch(e){$("bridge-status").textContent=e.message;}
 finally{requestBusy=false;await poll();updateBurnControls();}
}
$("start-burn").onclick=()=>void startBurn(false);
$("dry-run").onclick=()=>void startBurn(true);
async function answer(cancel){
 const j=bridgeJob,p=j?.prompt;
 if(!p||requestBusy)return;
 if(!cancel&&p.phase==="burn"&&!confirm("Write "+j.album+" to the inserted blank CD now?"))return;
 requestBusy=true;updateBurnControls();$("confirm-burn").disabled=true;$("cancel-burn").disabled=true;
 try{await bridge("/answer",{jobId:j.id,promptId:p.id,value:cancel?"CANCEL":p.expected});$("burn-prompt").hidden=true;}
 catch(e){$("bridge-status").textContent=e.message;}
 finally{requestBusy=false;await poll();updateBurnControls();}
}
$("confirm-burn").onclick=()=>void answer(false);
$("cancel-burn").onclick=()=>void answer(true);

async function refreshLibrary(){
 if(!connected)return;
 try{const result=await bridge('/library');const list=$('prepared-library');list.replaceChildren();let total=0;
 for(const item of result.items){total+=item.size;const li=document.createElement('li');li.textContent=item.album+' · '+item.tracks+' tracks · '+(item.size/1048576).toFixed(1)+' MiB ';const del=document.createElement('button');del.type='button';del.textContent='Delete master';del.onclick=async()=>{if(!confirm('Delete the local prepared master for '+item.album+'?'))return;try{await bridge('/library/delete',{id:item.id});await refreshLibrary();}catch(e){$('library-status').textContent=e.message;}};li.append(del);list.append(li);}
 $('library-status').textContent=result.items.length+' prepared masters · '+(total/1073741824).toFixed(2)+' GiB total';
 }catch(e){$('library-status').textContent=e.message;}
}
$('refresh-library').onclick=()=>void refreshLibrary();
