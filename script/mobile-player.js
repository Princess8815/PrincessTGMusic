import {musicPreroll} from "./music-preroll.js";
import {tierLabel} from "./membership-presentation.mjs";
import {offlineLease,validOfflineLease} from "./offline-membership.mjs";
import {acceptQueue,wrapIndex,cleanLibrary,categories,isAppMusicRoute} from "./mobile-core.mjs?v=app-view-1";
const root=document.getElementById("ptg-mobile-player"),frame=document.getElementById("site");
root.innerHTML="<div id=\"player-bar\"><button id=\"player-toggle\" type=\"button\" aria-expanded=\"false\" aria-controls=\"player-panel\" aria-label=\"Expand music player\"><span class=\"music-symbol\" aria-hidden=\"true\">♫</span><strong id=\"track\">Music · ready</strong><span id=\"player-chevron\" aria-hidden=\"true\">▲</span></button><button id=\"mini-play\" type=\"button\" aria-label=\"Play\" disabled>▶</button><button id=\"mini-next\" type=\"button\" aria-label=\"Next track\" disabled>⏭</button></div><div id=\"player-panel\" hidden><div class=\"panel-heading\"><strong>Music player</strong><button id=\"player-close\" type=\"button\" aria-label=\"Collapse music player\">Close ▾</button></div><audio controls controlslist=\"nodownload noremoteplayback\" id=\"audio\"></audio><div class=\"controls\"><button id=\"prev\">Previous</button><button id=\"next\">Next</button><button id=\"stop\">Stop</button><button id=\"shuffle\" aria-pressed=\"false\">Shuffle</button></div><p><label><input type=\"checkbox\" id=\"protect-music\" checked> Give music priority over game and tool sounds</label></p><details><summary>Offline music · Flowey and up</summary><p id=\"offline-membership-note\" role=\"status\">Checking membership…</p><div class=\"controls\"><button id=\"offline-upgrade\" type=\"button\" hidden>See Flowey membership</button><button id=\"offline-playlists\">My Playlists</button><button id=\"save\">Download current queue</button><button id=\"download-view\">Download status</button><button id=\"clear\">Remove offline music</button><select id=\"library\" aria-label=\"Offline playlists\"><option value=\"\">Offline playlists</option></select></div><p>Downloads stay on this device and are available to the signed-in account.</p></details><details><summary>Notifications</summary><fieldset id=\"pushPrefs\"><legend>Notification preferences</legend></fieldset><div class=\"controls\"><button id=\"pushSave\">Save preferences</button><button id=\"pushDisable\">Disable notifications</button></div></details></div><div id=\"download-progress\" hidden><button id=\"download-summary\" type=\"button\" aria-controls=\"download-details\" aria-expanded=\"false\"><span id=\"download-label\">Downloads</span><span id=\"download-percent\">0%</span></button><progress id=\"download-meter\" value=\"0\" max=\"1\" aria-label=\"Songs downloaded\"></progress><div id=\"download-details\" hidden><p id=\"download-current\"></p><p id=\"download-stats\"></p><p id=\"download-storage\"></p><details id=\"download-errors\" hidden><summary>Failed songs</summary><ul id=\"download-failed\"></ul></details><div class=\"controls\"><button id=\"download-cancel\">Pause</button><button id=\"download-resume\">Resume / retry</button><button id=\"download-dismiss\">Hide</button></div></div><small id=\"download-result\" role=\"status\" aria-live=\"polite\"></small></div><small id=\"status\" role=\"status\" aria-live=\"polite\"></small>";
const $=id=>document.getElementById(id),audio=$("audio"),status=t=>$("status").textContent=t;
let queue=[],index=0,shuffling=false,shuffleRemaining=[],owner="guest",accountReady=false,library={},generation=0,downloadGeneration=0,objectURL=null,installPrompt=null,currentName="Music queue",keyPromise,auth,app,functions,messaging,unsubscribeMessage,pushGeneration=0;
let liveRadio=null,liveRadioRequest=null;
const preroll=musicPreroll(audio,{message:status,enabled:()=>accountReady});
const CACHE="ptg-offline-music-v2",LIBRARY="ptg-offline-library",TOKEN="ptg-push-device-v1";
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key)||"null")??fallback}catch{return fallback}}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
library=cleanLibrary(read(LIBRARY,{}),location.origin);
const LEASE_KEY="ptg-offline-membership-v1";
let lease=null,membershipVerified=false,membershipRun=0;
function offlineAllowed(){return accountReady&&owner!=="guest"&&validOfflineLease(lease,owner)&&(navigator.onLine===false||membershipVerified)}
function offlineNote(){return offlineAllowed()?tierLabel(lease?.tier??"flowey")+" membership active. Offline music available.":owner==="guest"?"Sign in as a Flowey, Aqualily or Marina member.":navigator.onLine===false?"Reconnect to verify membership.":membershipVerified?"Offline music requires Flowey or above.":"Checking membership…"}
function applyMembership(state){
 if(!accountReady||state.uid!==owner)return;
 if(!state.ready){if(state.error&&navigator.onLine!==false){membershipVerified=false;refreshOfflineAccess()}return}
 membershipVerified=true;lease=offlineLease(state);write(LEASE_KEY+":"+owner,lease);refreshOfflineAccess();
}
function refreshOfflineAccess(){
 if(!offlineAllowed()){if(downloadBusy)pauseDownload();if(objectURL)resetPlayer();offlineUrls=new Set();offlineScan++;$("download-progress").hidden=true;}
 else if(!downloadBusy){if(!downloadJob)restoreDownload();else void scanOffline()}
 renderLibrary();sendOfflineState();
}
async function verifyMembershipNow(){
 const uid=owner,run=++membershipRun;
 if(uid==="guest")return;
 try{
 const {db}=await import("./firebase.js");
 const {doc,getDocFromServer}=await import("https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js");
 const {overrideCollection}=await import("./staff-membership.js");
 const [a,m,o]=await Promise.all([getDocFromServer(doc(db,"users",uid)),getDocFromServer(doc(db,"memberships",uid)),getDocFromServer(doc(db,overrideCollection(),uid))]);
 if(owner!==uid||run!==membershipRun)return;
 const account=a.data(),membership=m.data();applyMembership({uid,ready:true,active:!!account&&(account.status??"active")==="active"&&account.role!=="banned",tier:membership?.tier,creditGrants:membership?.creditGrants,legacyUntil:membership?.legacyUntil?.toMillis?.()??null,staff:["admin","owner"].includes(account?.role)&&(account?.status??"active")==="active",expiresAt:membership?.expiresAt?.toMillis?.()??null,override:o.data()?.mode||"actual"});
 }catch{if(owner===uid&&run===membershipRun){membershipVerified=false;refreshOfflineAccess()}}
}
window.addEventListener("online",()=>{membershipVerified=false;void verifyMembershipNow()});
window.addEventListener("offline",refreshOfflineAccess);
setInterval(()=>{if(accountReady&&owner!=="guest"&&!offlineAllowed()&&(objectURL||downloadBusy||offlineUrls.size||!$("library").disabled))refreshOfflineAccess()},1000);
setInterval(()=>{if(navigator.onLine!==false&&owner!=="guest")void verifyMembershipNow()},300000);

function deviceKey(){
  return keyPromise??=new Promise((resolve,reject)=>{
    const req=indexedDB.open("ptg-music-keys",1);
    req.onupgradeneeded=()=>req.result.createObjectStore("keys");
    req.onerror=()=>reject(req.error);
    req.onsuccess=async()=>{
      const d=req.result;
      try{
        const fresh=await crypto.subtle.generateKey({name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
        const tx=d.transaction("keys","readwrite"),store=tx.objectStore("keys"),r=store.get("device");
        let key;
        r.onsuccess=()=>{key=r.result||fresh;if(!r.result)store.put(key,"device")};
        tx.oncomplete=()=>{d.close();resolve(key)};
        tx.onabort=tx.onerror=()=>{d.close();reject(tx.error||Error("Device key unavailable"))};
      }catch(e){d.close();reject(e)}
    };
  }).catch(e=>{keyPromise=null;throw e});
}
async function seal(r){const iv=crypto.getRandomValues(new Uint8Array(12));const data=await crypto.subtle.encrypt({name:"AES-GCM",iv},await deviceKey(),await r.arrayBuffer());return new Response(new Blob([iv,data]))}
async function unseal(r){const b=await r.arrayBuffer();return new Blob([await crypto.subtle.decrypt({name:"AES-GCM",iv:b.slice(0,12)},await deviceKey(),b.slice(12))],{type:"audio/mpeg"})}
// Collapsing the panel only changes its visibility; the same audio element and queue remain mounted.
function setPlayerExpanded(expanded){
  $("player-panel").hidden=!expanded;
  $("player-toggle").setAttribute("aria-expanded",String(expanded));
  $("player-toggle").setAttribute("aria-label",expanded?"Collapse music player":"Expand music player");
  $("player-chevron").textContent=expanded?"▼":"▲";
}
$("player-toggle").onclick=()=>setPlayerExpanded($("player-panel").hidden);
$("player-close").onclick=()=>{setPlayerExpanded(false);$("player-toggle").focus()};
function togglePlayback(){
  if(audio.paused){
    if(audio.getAttribute("src"))audio.play().catch(()=>status("Tap Play to start music."));
    else if(queue.length)void play(index);
  }else audio.pause();
}
$("mini-play").onclick=()=>liveRadio?.owns?(liveRadio.running?liveRadio.stop():liveRadio.play()):togglePlayback();
$("mini-next").onclick=()=>void nextTrack();
function syncMiniPlayer(){
  const isRadio=liveRadio?.owns,playing=isRadio?liveRadio.running:!audio.paused;
  $("track").textContent=isRadio?liveRadio.title:(audio.getAttribute("src")&&queue.length?queue[index]?.title:"Music · ready");
  $("mini-play").textContent=playing?"❚❚":"▶";
  $("mini-play").setAttribute("aria-label",playing?"Pause":"Play");
  $("mini-play").disabled=!isRadio&&!queue.length&&!audio.getAttribute("src");
  $("mini-next").disabled=!!isRadio||!queue.length;
}
let wantsMusic=false;
const protectMusic=$("protect-music");
const priorityPreference="ptg-music-priority-v1";
protectMusic.checked=read(priorityPreference,true)!==false;
function syncMusicPriority(){
  const next=protectMusic.checked&&(wantsMusic||!audio.paused||liveRadio?.running)?"on":"off";
  const root=document.documentElement;
  if(root.dataset.ptgMusicPriority===next)return;
  root.dataset.ptgMusicPriority=next;
  window.dispatchEvent(new Event("ptg:music-priority"));
}
protectMusic.onchange=()=>{write(priorityPreference,protectMusic.checked);syncMusicPriority()};
function broadcastState(){
  syncMiniPlayer();syncMusicPriority();
  frame.contentWindow?.postMessage({type:"ptg-player-state",owner,playing:!audio.paused,track:audio.getAttribute("src")?queue[index]?.url:null,shuffling},location.origin);
}
function setShuffle(value){shuffling=!!value;shuffleRemaining=[];$("shuffle").setAttribute("aria-pressed",String(shuffling));broadcastState()}
function nextTrack(){
  if(shuffling&&queue.length>1){if(!shuffleRemaining.length)shuffleRemaining=queue.map((_,i)=>i).filter(i=>i!==index);const pos=Math.floor(Math.random()*shuffleRemaining.length);return play(shuffleRemaining.splice(pos,1)[0])}
  return play(index+1);
}
function resetPlayer(){wantsMusic=false;generation++;preroll.cancel();audio.pause();audio.removeAttribute("src");audio.load();if(objectURL)URL.revokeObjectURL(objectURL);objectURL=null;$("track").textContent="Music · ready";if("mediaSession"in navigator)navigator.mediaSession.metadata=null;broadcastState()}
async function play(i,auto=true){
  if(!queue.length)return;
  if(liveRadio?.owns)liveRadio.stop(true);
  if(preroll.active)preroll.cancel();
  wantsMusic=auto;syncMusicPriority();
  const run=++generation;index=wrapIndex(i,queue.length);const t=queue[index],uid=owner;
  let blob=null;
  if(offlineAllowed())try{const r=await(await caches.open(CACHE+"-"+uid)).match(t.url);if(r)blob=await unseal(r)}catch{status("Offline copy unavailable; reconnect to refresh.")}
  if(run!==generation||uid!==owner)return;
  if(blob&&!offlineAllowed())blob=null;
  preroll.cancel();audio.pause();if(objectURL)URL.revokeObjectURL(objectURL);objectURL=blob?URL.createObjectURL(blob):null;
  audio.src=objectURL||t.url;$("track").textContent=t.title;
  if("mediaSession"in navigator&&typeof MediaMetadata!=="undefined")navigator.mediaSession.metadata=new MediaMetadata({title:t.title,artist:"PrincessTG"});
  // Online playback retains the existing listening-reward integration.
  if(!blob)import("./phoenix-listener.js").then(m=>{if(run===generation)m.registerPhoenixTrack(t.url,t.title)}).catch(()=>{});
  if(auto)await preroll.start().catch(()=>{if(run===generation)status("Tap Play to start music, or reconnect if offline.")});
  if(run===generation){wantsMusic=false;broadcastState();}
}
function fromMusicPage(e){
  if(e.origin!==location.origin||e.source!==frame.contentWindow)return false;
  try{return isAppMusicRoute(frame.contentWindow.location.pathname)}catch{return false;}
}
window.addEventListener("message",e=>{
  if(!fromMusicPage(e))return;
  if(e.data?.type==="ptg-player-control"){
    if(e.data.owner!==undefined&&(!accountReady||e.data.owner!==owner))return;
    if(e.data.action==="pause")audio.pause();
    if(e.data.action==="toggle")togglePlayback();
    if(e.data.action==="stop")resetPlayer();
    if(e.data.action==="shuffle")setShuffle(e.data.value);
    if(e.data.action==="next")void nextTrack();
    if(e.data.action==="previous")void play(index-1);
    return;
  }
  const next=acceptQueue(e.data,location.origin,owner,accountReady);if(!next)return;
  queue=next.tracks;syncMiniPlayer();currentName=next.name;shuffleRemaining=[];if(typeof e.data.shuffle==="boolean")setShuffle(e.data.shuffle);void play(next.index);
});
audio.addEventListener("play",()=>{if(liveRadio?.owns){liveRadio.stop(true);if(queue[index]&&"mediaSession" in navigator&&typeof MediaMetadata!=="undefined")navigator.mediaSession.metadata=new MediaMetadata({title:queue[index].title,artist:"PrincessTG"});}});
$("prev").onclick=()=>void play(index-1);$("next").onclick=()=>void nextTrack();$("stop").onclick=resetPlayer;$("shuffle").onclick=()=>setShuffle(!shuffling);audio.onended=()=>void nextTrack();
for(const event of ["play","pause","emptied"])audio.addEventListener(event,broadcastState);frame.addEventListener("load",broadcastState);
audio.onerror=()=>{if(audio.getAttribute("src"))status("This track could not be played. Check your connection or download it again.")};
const JOBS="ptg-offline-download-jobs-v1";
let jobs=read(JOBS,{}),downloadJob=null,downloadController=null,downloadBusy=false,downloadRun=null,downloadHidden=false,offlineUrls=new Set(),offlineScan=0;
if(!jobs||typeof jobs!=="object"||Array.isArray(jobs))jobs={};
function saveJob(){if(!downloadJob)return true;jobs[downloadJob.uid]={name:downloadJob.name,tracks:downloadJob.tracks};return write(JOBS,jobs)}
function deleteJob(uid){delete jobs[uid];write(JOBS,jobs)}
function formatBytes(n){return n>=1073741824?(n/1073741824).toFixed(2)+" GB":n>=1048576?(n/1048576).toFixed(1)+" MB":Math.round(n/1024)+" KB"}
function setDownloadDetails(open){$("download-details").hidden=!open;$("download-summary").setAttribute("aria-expanded",String(open))}
$("download-view").onclick=()=>{if(!downloadJob)return status("No active download. Select a playlist to download.");downloadHidden=false;$("download-progress").hidden=false;setPlayerExpanded(false);setDownloadDetails(true)};
$("download-summary").onclick=()=>setDownloadDetails($("download-details").hidden);
$("download-dismiss").onclick=()=>{downloadHidden=true;$("download-progress").hidden=true};
function showDownload(message,current=""){
  const j=downloadJob;if(!j||j.uid!==owner)return;
  const n=j.tracks.filter(t=>offlineUrls.has(t.url)).length,total=j.tracks.length;
  $("download-progress").hidden=downloadHidden;$("download-label").textContent=j.name+" · "+n+"/"+total+" songs";
  $("download-percent").textContent=Math.floor(n/total*100)+"%";
  $("download-meter").max=total;$("download-meter").value=n;
  $("download-current").textContent=current;
  $("download-stats").textContent=(j.bytes?formatBytes(j.bytes)+" downloaded this session · ":"")+(j.speed?formatBytes(j.speed)+"/s · ":"")+j.failed.length+" failed";
  $("download-result").textContent=message;
  $("download-errors").hidden=!j.failed.length;$("download-failed").replaceChildren(...j.failed.map(t=>{const li=document.createElement("li");li.textContent=t.title+(t.error?" — "+t.error:"");return li}));
  $("download-cancel").disabled=!downloadBusy;$("download-resume").disabled=downloadBusy||j.complete;
}
async function scanOffline(){
  const uid=owner,run=++offlineScan;if(!offlineAllowed()){offlineUrls=new Set();return}
  try{
    const c=await caches.open(CACHE+"-"+uid),keys=await c.keys();
    if(run!==offlineScan||owner!==uid||!offlineAllowed())return;
    offlineUrls=new Set(keys.map(r=>r.url));sendOfflineState();
  }catch{}
}
function sendOfflineState(){if(accountReady&&owner!=="guest")frame.contentWindow?.postMessage({type:"ptg-offline-state",owner,paid:offlineAllowed(),verified:membershipVerified,urls:offlineAllowed()?[...offlineUrls]:[]},location.origin)}
frame.addEventListener("load",sendOfflineState);
async function storageStats(uid){
  try{
    const c=await caches.open(CACHE+"-"+uid),keys=await c.keys();let bytes=0;
    for(const k of keys){const r=await c.match(k);if(r)bytes+=(await r.blob()).size}
    const estimate=await navigator.storage?.estimate?.();
    if(owner===uid)$("download-storage").textContent="Offline music: "+formatBytes(bytes)+(estimate?.quota?" · Estimated free browser storage: "+formatBytes(Math.max(0,estimate.quota-(estimate.usage||0))):"");
  }catch{}
}
function restoreDownload(){
  downloadJob=null;downloadHidden=false;$("download-storage").textContent="";$("download-progress").hidden=true;offlineUrls=new Set();offlineScan++;
  if(!offlineAllowed())return;
  const raw=jobs[owner];if(raw){
    const data=acceptQueue({type:"ptg-play-queue",owner,name:raw.name,tracks:raw.tracks},location.origin,owner,true);
    if(data)downloadJob={uid:owner,name:data.name,tracks:data.tracks,failed:[],bytes:0,speed:0,complete:false};
  }
  const uid=owner;void scanOffline().then(()=>{if(owner===uid&&downloadJob&&!downloadBusy){showDownload("Saved download queue. Tap Resume / retry to continue.");void storageStats(uid)}});
}
function renderLibrary(){
  const s=$("library");s.replaceChildren(new Option("Offline playlists",""));
  for(const [id,p] of Object.entries(library))if(offlineAllowed()&&p.owner===owner)s.add(new Option(p.name,id));
  $("offline-membership-note").textContent=offlineNote();$("offline-upgrade").hidden=offlineAllowed()||navigator.onLine===false;$("library").disabled=!offlineAllowed();$("save").disabled=!offlineAllowed()||downloadBusy;$("clear").disabled=!accountReady||owner==="guest"||downloadBusy;
}
renderLibrary();
$("library").onchange=()=>{const p=library[$("library").value];if(p&&offlineAllowed()&&p.owner===owner){queue=[...p.tracks];currentName=p.name;shuffleRemaining=[];void play(0)}};
function pauseDownload(){downloadGeneration++;downloadController?.abort()}
$("download-cancel").onclick=()=>{pauseDownload();if(downloadJob)showDownload("Pausing…")};
async function runDownload(){
  if(downloadBusy||!downloadJob||!offlineAllowed()||downloadJob.uid!==owner)return;
  const j=downloadJob,uid=owner,run=++downloadGeneration;
  const valid=()=>run===downloadGeneration&&uid===owner&&downloadJob===j&&offlineAllowed();
  downloadHidden=false;downloadBusy=true;downloadController=new AbortController();const signal=downloadController.signal;
  j.failed=[];j.bytes=0;j.speed=0;j.complete=false;renderLibrary();setDownloadDetails(true);showDownload("Checking existing downloads…");
  const started=Date.now();
  try{
    const c=await caches.open(CACHE+"-"+uid),keys=await c.keys();
    if(!valid())return;
    offlineUrls=new Set(keys.map(r=>r.url));offlineScan++;sendOfflineState();
    for(const t of j.tracks){
      if(!valid())return;
      if(offlineUrls.has(t.url))continue;
      showDownload("Downloading…",t.title);
      try{
        let r;
        try{r=await fetch(t.url,{mode:"cors",credentials:"omit",signal})}catch(e){if(signal.aborted)throw e;throw Error("Network request blocked or unavailable"+(new URL(t.url).origin!==location.origin?" (check Firebase Storage CORS and connection)":""))}
        if(!r.ok)throw Error("HTTP "+r.status);
        const type=r.headers.get("content-type")||"";
        if(type.includes("text/html")||type.includes("application/json"))throw Error("Not an audio file");
        let sealed;try{sealed=await seal(r)}catch(e){throw Error("Offline encryption failed: "+(e?.message||"device key unavailable"))}if(!valid())return;
        const size=(await sealed.clone().blob()).size;if(!valid())return;
        try{await c.put(t.url,sealed)}catch(e){throw Error("Offline storage write failed: "+(e?.message||"storage unavailable"))}if(!valid())return;
        offlineUrls.add(t.url);j.bytes+=size;j.speed=j.bytes/Math.max(1,(Date.now()-started)/1000);
        sendOfflineState();
      }catch(e){if(!valid()||signal.aborted)return;j.failed.push({...t,error:e?.message||"Unknown download error"});
        if(j.failed.length>=3&&j.tracks.every(x=>!offlineUrls.has(x.url))&&new Set(j.failed.map(x=>x.error)).size===1){showDownload("Download stopped after 3 identical failures: "+j.failed[0].error+". Fix the issue and tap Resume / retry.");return}
      }
      showDownload("Downloading…",t.title);
    }
    if(!valid())return;
    const complete=j.tracks.every(t=>offlineUrls.has(t.url));
    if(complete){
      library[uid+":"+j.name]={name:j.name,owner:uid,tracks:j.tracks};
      if(!write(LIBRARY,library)){delete library[uid+":"+j.name];showDownload("Songs saved, but playlist metadata could not be saved. Retry.");return}
      j.complete=true;deleteJob(uid);showDownload("Download complete! "+j.tracks.length+" songs available offline.");
      if(navigator.vibrate)try{navigator.vibrate(120)}catch{}
    }else showDownload("Download incomplete. Tap Resume / retry to download missing songs.");
  }catch(e){if(valid())showDownload("Download stopped: "+(e.message||"Offline storage unavailable"))}
  finally{
    downloadBusy=false;downloadController=null;
    if(owner===uid&&downloadJob===j){
      if(!valid()){await scanOffline();showDownload("Download paused. Saved songs are kept. Tap Resume / retry to continue.")}
      else showDownload($("download-result").textContent,$("download-current").textContent);
      void storageStats(uid);
    }
    renderLibrary();
  }
}
function startDownload(name,tracks){
  if(!offlineAllowed())return status(offlineNote());
  if(downloadBusy){downloadHidden=false;$("download-progress").hidden=false;setDownloadDetails(true);return status("A download is already running. Pause it before starting another.")}
  if(!tracks.length)return status("Choose music first.");
  const unique=[...new Map(tracks.map(t=>[t.url,t])).values()];
  downloadJob={uid:owner,name,tracks:unique,failed:[],bytes:0,speed:0,complete:false};
  if(!saveJob())status("Could not save the resume queue. Keep the app open.");
  downloadRun=runDownload();
}
$("save").onclick=()=>startDownload(currentName,[...queue]);
$("download-resume").onclick=()=>{downloadRun=runDownload()};
window.addEventListener("message",e=>{
  if(!fromMusicPage(e)||!accountReady||owner==="guest"||e.data?.owner!==owner)return;
  if(e.data.type==="ptg-offline-request"){sendOfflineState();return}
  if(e.data.type!=="ptg-download-queue")return;
  const data=acceptQueue({...e.data,type:"ptg-play-queue"},location.origin,owner,true);
  if(data)startDownload(data.name,data.tracks);
});
$("clear").onclick=async()=>{
  if(!accountReady||owner==="guest")return;
  const uid=owner;if(downloadBusy)return;pauseDownload();
  try{await caches.delete(CACHE+"-"+uid);for(const id of Object.keys(library))if(library[id].owner===uid)delete library[id];write(LIBRARY,library);deleteJob(uid);if(owner===uid){downloadJob=null;offlineUrls=new Set();offlineScan++;sendOfflineState();$("download-progress").hidden=true;if(objectURL)resetPlayer();renderLibrary();status("Offline music removed.")}}catch{status("Could not remove offline music.")}
};
$("offline-upgrade").onclick=()=>{showLiveRadio(false);frame.src="/pages/upgrade-membership.html#tier-flowey";setPlayerExpanded(false);};
const playlistNav=document.querySelector('[data-page="/pages/app-playlists"]');
function showLiveRadio(show){
  const zone=$("app-live-radio"),nav=$("live-radio-nav");
  zone.hidden=!show;frame.hidden=show;nav.setAttribute("aria-pressed",String(show));
  setPlayerExpanded(false);
  if(!show)return;
  if(liveRadio){liveRadio.focus();return;}
  if(liveRadioRequest)return;
  const dial=$("app-radio-dial");
  liveRadioRequest=import("./live-radio.js?v=1").then(({mountLiveRadio})=>{
    liveRadio=mountLiveRadio(dial,{mediaControls:false,beforePlay(){generation++;wantsMusic=false;preroll.cancel();audio.pause();},onChange(){syncMiniPlayer();syncMusicPriority();}});
    return liveRadio.load().then(()=>{if(!zone.hidden)liveRadio.focus();});
  }).catch(()=>{
    const p=document.createElement("p"),retry=document.createElement("button");
    p.textContent="Radio needs an internet connection.";retry.type="button";retry.textContent="Try again";retry.onclick=()=>showLiveRadio(true);dial.replaceChildren(p,retry);
  }).finally(()=>{liveRadioRequest=null;});
}
$("live-radio-nav").onclick=()=>showLiveRadio(true);
window.addEventListener("message",e=>{
  if(e.origin!==location.origin||e.source!==frame.contentWindow||e.data?.type!=="ptg-open-live-radio")return;
  try{if(/^\/pages\/radio(?:\.html)?\/?$/.test(frame.contentWindow.location.pathname))showLiveRadio(true);}catch{}
});
if(location.hash==="#radio")showLiveRadio(true);
document.querySelectorAll("[data-page]").forEach(b=>b.onclick=()=>{showLiveRadio(false);frame.src=b.dataset.page;syncMusicPriority()});
$("offline-playlists").onclick=()=>playlistNav?.click();
function showInstallHelp(show){
  $("install-help").hidden=!show;
  $("install").setAttribute("aria-expanded",String(show));
}
function alreadyInstalled(){
  return matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
}
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e});
window.addEventListener("appinstalled",()=>{installPrompt=null;showInstallHelp(false);$("install").hidden=true});
$("install").onclick=async()=>{
  if(installPrompt){
    const p=installPrompt;installPrompt=null;
    try{showInstallHelp(false);await p.prompt();return}catch{}
  }
  showInstallHelp(true);
};
$("install-dismiss").onclick=()=>{showInstallHelp(false);if(!$("install").hidden)$("install").focus();};
if(alreadyInstalled())$("install").hidden=true;
else if(location.hash==="#install")showInstallHelp(true);
const worker="serviceWorker"in navigator?navigator.serviceWorker.register("/site-sw.js").catch(()=>null):Promise.resolve(null);
if("mediaSession"in navigator){for(const [action,fn] of Object.entries({play:()=>liveRadio?.owns?liveRadio.play():audio.play().catch(()=>{}),pause:()=>liveRadio?.owns?liveRadio.stop():audio.pause(),stop:()=>liveRadio?.owns?liveRadio.stop(true):resetPlayer(),nexttrack:()=>{if(!liveRadio?.owns)nextTrack();},previoustrack:()=>{if(!liveRadio?.owns)play(index-1);},seekto:d=>{if(!liveRadio?.owns&&Number.isFinite(d.seekTime))audio.currentTime=d.seekTime}})){try{navigator.mediaSession.setActionHandler(action,fn)}catch{}}}
if("caches"in window)caches.delete("ptg-offline-music-v1").catch(()=>{});
const labels=["New songs","New albums","Game updates","Special events","Membership reminders","Rewards"];
for(const [i,value] of categories.entries()){
  const label=document.createElement("label"),input=document.createElement("input");
  input.type="checkbox";input.value=value;label.append(input," "+labels[i]);$("pushPrefs").append(label);
}
const checks=()=>[...$("pushPrefs").querySelectorAll("input")];
function setPrefs(prefs=[]){for(const c of checks())c.checked=prefs.includes(c.value)}
let pushBusy=false,revokeNeeded=false;
function pushReady(){const disabled=!accountReady||owner==="guest"||!functions||pushBusy||revokeNeeded;$("pushSave").disabled=$("pushDisable").disabled=disabled}
pushReady();
async function call(name,payload){const {httpsCallable}=await import("https://www.gstatic.com/firebasejs/13.2.0/firebase-functions.js");return (await httpsCallable(functions,name)(payload)).data}
async function getMessagingApi(){
  const api=await import("https://www.gstatic.com/firebasejs/13.2.0/firebase-messaging.js");
  if(!await api.isSupported())throw Error("Push is unavailable in this browser.");
  messaging??=api.getMessaging(app);return api;
}
async function revokePrevious(){
  if(pushBusy||!revokeNeeded)return;
  pushBusy=true;pushReady();
  try{
    const api=await getMessagingApi();await api.deleteToken(messaging);
    write(TOKEN,null);setPrefs();unsubscribeMessage?.();unsubscribeMessage=null;
  }catch{status("Previous notifications could not be revoked. Reconnect before saving notifications for this account.")}
  finally{revokeNeeded=false;pushBusy=false;pushReady()}
}
function finishPush(){pushBusy=false;if(revokeNeeded)void revokePrevious();else pushReady()}
async function restorePrefs(uid,run){
  const saved=read(TOKEN,null);if(!saved||saved.uid!==uid||typeof saved.token!=="string")return;
  setPrefs(Array.isArray(saved.preferences)?saved.preferences:[]);
  try{const result=await call("getPushPreferences",{token:saved.token});if(run!==pushGeneration||owner!==uid)return;setPrefs(result.preferences||[]);write(TOKEN,{...saved,preferences:result.preferences||[]})}catch{}
}
$("pushSave").onclick=async()=>{
  const uid=owner,run=++pushGeneration,prefs=checks().filter(c=>c.checked).map(c=>c.value);
  if(!prefs.length){status("Select at least one category, or use Disable notifications.");return}
  if(!accountReady||uid==="guest"||!functions||pushBusy||revokeNeeded)return status("Sign in and wait for device setup before enabling notifications.");
  pushBusy=true;pushReady();
  try{
    if(!("Notification"in window)||!("serviceWorker"in navigator))throw Error("Notifications are not supported on this device.");
    if(await Notification.requestPermission()!=="granted")throw Error("Notification permission not granted.");
    const api=await getMessagingApi(),installed=await worker;if(!installed)throw Error("Service worker registration failed.");const registration=await navigator.serviceWorker.ready;
    const token=await api.getToken(messaging,{vapidKey:"BA21ePOAKC0_B5yYIxXIMAjODu5eJxRx8BklIrJfQvZ8mH_Cpmuo7kGnoe8X2BShDk8Olv6WRB-Z3h5TWYmgixg",serviceWorkerRegistration:registration});
    if(run!==pushGeneration||uid!==owner){revokeNeeded=true;return}
    if(!token)throw Error("No notification token received.");
    await call("registerPush",{token,preferences:prefs});
    if(run!==pushGeneration||uid!==owner){revokeNeeded=true;return}
    const old=read(TOKEN,null);if(old?.uid===uid&&old.token!==token)await call("unregisterPush",{token:old.token}).catch(()=>{});
    write(TOKEN,{uid,token,preferences:prefs});
    if(!unsubscribeMessage)unsubscribeMessage=api.onMessage(m=>status(m.data?.title||m.notification?.title||"New PrincessTG notification"));
    status("Notification preferences saved.");
  }catch(e){status(e.message||"Notification setup failed.")}
  finally{finishPush()}
};
$("pushDisable").onclick=async()=>{
  if(pushBusy||revokeNeeded||!accountReady||owner==="guest"||!functions)return;
  const uid=owner,run=++pushGeneration;pushBusy=true;pushReady();
  try{
    const saved=read(TOKEN,null);
    if(saved?.uid===uid)await call("unregisterPush",{token:saved.token});
    const api=await getMessagingApi();await api.deleteToken(messaging);
    if(run!==pushGeneration||uid!==owner)return;
    write(TOKEN,null);setPrefs();unsubscribeMessage?.();unsubscribeMessage=null;status("Notifications disabled on this device.");
  }catch(e){status("Could not fully disable notifications: "+e.message)}
  finally{finishPush()}
};
(async()=>{
  try{
    const fb=await import("./firebase.js");auth=fb.auth;app=fb.app;
    if(!fb.usingLocalFirebaseEmulators){void import("https://www.gstatic.com/firebasejs/13.2.0/firebase-functions.js").then(api=>{functions=api.getFunctions(app);pushReady();if(accountReady&&owner!=="guest")void restorePrefs(owner,pushGeneration)}).catch(()=>{})}
    const {onAuthStateChanged}=await import("https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js");
    onAuthStateChanged(auth,user=>{
      const next=user?.uid||"guest",previous=owner;
      if(previous!==next){resetPlayer();pauseDownload();queue=[];index=0;currentName="Music queue";membershipRun++;membershipVerified=false;lease=next==="guest"?null:read(LEASE_KEY+":"+next,null)}
      owner=next;accountReady=true;if(previous!==next||!downloadJob)restoreDownload();if(next!=="guest"&&navigator.onLine!==false)void verifyMembershipNow();broadcastState();const run=++pushGeneration;setPrefs();renderLibrary();pushReady();
      const saved=read(TOKEN,null);
      if(!fb.usingLocalFirebaseEmulators&&((saved&&saved.uid!==next)||(previous!==next&&pushBusy))){
        // Serialize account changes with registration to avoid revoking a new user's token.
        revokeNeeded=true;pushReady();void revokePrevious();
      }else if(functions&&next!=="guest"&&!revokeNeeded)void restorePrefs(next,run);
    });
    void import("./staff-membership.js").then(m=>m.watchSelfMembership(applyMembership)).catch(()=>{});
  }catch{status("Account verification unavailable; offline library locked.")}
})();

navigator.serviceWorker?.addEventListener("message",e=>{if(e.data?.type==="ptg-push")status(e.data.title+(e.data.body?" · "+e.data.body:""))});
