import {acceptQueue,wrapIndex,cleanLibrary,categories} from "./mobile-core.mjs";
const root=document.getElementById("ptg-mobile-player"),frame=document.getElementById("site");
root.innerHTML="<div id=\"player-bar\"><button id=\"player-toggle\" type=\"button\" aria-expanded=\"false\" aria-controls=\"player-panel\" aria-label=\"Expand music player\"><span class=\"music-symbol\" aria-hidden=\"true\">♫</span><strong id=\"track\">Music · ready</strong><span id=\"player-chevron\" aria-hidden=\"true\">▲</span></button><button id=\"mini-play\" type=\"button\" aria-label=\"Play\" disabled>▶</button><button id=\"mini-next\" type=\"button\" aria-label=\"Next track\" disabled>⏭</button></div><div id=\"player-panel\" hidden><div class=\"panel-heading\"><strong>Music player</strong><button id=\"player-close\" type=\"button\" aria-label=\"Collapse music player\">Close ▾</button></div><audio controls controlslist=\"nodownload noremoteplayback\" id=\"audio\"></audio><div class=\"controls\"><button id=\"prev\">Previous</button><button id=\"next\">Next</button><button id=\"stop\">Stop</button><button id=\"shuffle\" aria-pressed=\"false\">Shuffle</button></div><details><summary>Offline music</summary><div class=\"controls\"><button id=\"save\">Download playlist</button><button id=\"clear\">Remove offline music</button><select id=\"library\" aria-label=\"Offline playlists\"><option value=\"\">Offline playlists</option></select></div><p>Downloads stay on this device and are available to the signed-in account.</p></details><details><summary>Notifications</summary><fieldset id=\"pushPrefs\"><legend>Notification preferences</legend></fieldset><div class=\"controls\"><button id=\"pushSave\">Save preferences</button><button id=\"pushDisable\">Disable notifications</button></div></details></div><small id=\"status\" role=\"status\" aria-live=\"polite\"></small>";
const $=id=>document.getElementById(id),audio=$("audio"),status=t=>$("status").textContent=t;
let queue=[],index=0,shuffling=false,shuffleRemaining=[],owner="guest",accountReady=false,library={},generation=0,downloadGeneration=0,objectURL=null,installPrompt=null,currentName="Music queue",keyPromise,auth,app,functions,messaging,unsubscribeMessage,pushGeneration=0;
const CACHE="ptg-offline-music-v2",LIBRARY="ptg-offline-library",TOKEN="ptg-push-device-v1";
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key)||"null")??fallback}catch{return fallback}}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
library=cleanLibrary(read(LIBRARY,{}),location.origin);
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
$("mini-play").onclick=togglePlayback;
$("mini-next").onclick=()=>void nextTrack();
function syncMiniPlayer(){
  const playing=!audio.paused;
  $("mini-play").textContent=playing?"❚❚":"▶";
  $("mini-play").setAttribute("aria-label",playing?"Pause":"Play");
  $("mini-play").disabled=!queue.length&&!audio.getAttribute("src");
  $("mini-next").disabled=!queue.length;
}
function broadcastState(){
  syncMiniPlayer();
  frame.contentWindow?.postMessage({type:"ptg-player-state",owner,playing:!audio.paused,track:audio.getAttribute("src")?queue[index]?.url:null,shuffling},location.origin);
}
function setShuffle(value){shuffling=!!value;shuffleRemaining=[];$("shuffle").setAttribute("aria-pressed",String(shuffling));broadcastState()}
function nextTrack(){
  if(shuffling&&queue.length>1){if(!shuffleRemaining.length)shuffleRemaining=queue.map((_,i)=>i).filter(i=>i!==index);const pos=Math.floor(Math.random()*shuffleRemaining.length);return play(shuffleRemaining.splice(pos,1)[0])}
  return play(index+1);
}
function resetPlayer(){generation++;audio.pause();audio.removeAttribute("src");audio.load();if(objectURL)URL.revokeObjectURL(objectURL);objectURL=null;$("track").textContent="Music · ready";if("mediaSession"in navigator)navigator.mediaSession.metadata=null;broadcastState()}
async function play(i,auto=true){
  if(!queue.length)return;
  const run=++generation;index=wrapIndex(i,queue.length);const t=queue[index],uid=owner;
  let blob=null;
  if(accountReady&&uid!=="guest")try{const r=await(await caches.open(CACHE+"-"+uid)).match(t.url);if(r)blob=await unseal(r)}catch{status("Offline copy unavailable; reconnect to refresh.")}
  if(run!==generation||uid!==owner)return;
  audio.pause();if(objectURL)URL.revokeObjectURL(objectURL);objectURL=blob?URL.createObjectURL(blob):null;
  audio.src=objectURL||t.url;$("track").textContent=t.title;
  if("mediaSession"in navigator&&typeof MediaMetadata!=="undefined")navigator.mediaSession.metadata=new MediaMetadata({title:t.title,artist:"PrincessTG"});
  // Online playback retains the existing listening-reward integration.
  if(!blob)import("./phoenix-listener.js").then(m=>{if(run===generation)m.registerPhoenixTrack(t.url,t.title)}).catch(()=>{});
  if(auto)await audio.play().catch(()=>{if(run===generation)status("Tap Play to start music, or reconnect if offline.")});
  if(run===generation)broadcastState();
}
window.addEventListener("message",e=>{
  if(e.origin!==location.origin||e.source!==frame.contentWindow)return;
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
$("prev").onclick=()=>void play(index-1);$("next").onclick=()=>void nextTrack();$("stop").onclick=resetPlayer;$("shuffle").onclick=()=>setShuffle(!shuffling);audio.onended=()=>void nextTrack();
for(const event of ["play","pause","emptied"])audio.addEventListener(event,broadcastState);frame.addEventListener("load",broadcastState);
audio.onerror=()=>{if(audio.getAttribute("src"))status("This track could not be played. Check your connection or download it again.")};
function renderLibrary(){
  const s=$("library");s.replaceChildren(new Option("Offline playlists",""));
  for(const [id,p] of Object.entries(library))if(accountReady&&p.owner===owner)s.add(new Option(p.name,id));
  $("save").disabled=$("clear").disabled=!accountReady||owner==="guest";
}
renderLibrary();
$("library").onchange=()=>{const p=library[$("library").value];if(p&&accountReady&&p.owner===owner){queue=[...p.tracks];currentName=p.name;shuffleRemaining=[];void play(0)}};
$("save").onclick=async()=>{
  if(!accountReady||owner==="guest")return status("Sign in to save offline playlists.");
  if(!queue.length)return status("Choose music first.");
  const uid=owner,name=currentName,tracks=[...queue],run=++downloadGeneration;
  $("save").disabled=true;
  try{
    const c=await caches.open(CACHE+"-"+uid);let n=0;
    for(const t of tracks){
      if(run!==downloadGeneration||uid!==owner)return;
      try{
        if(!await c.match(t.url)){
          const r=await fetch(t.url,{mode:"cors",credentials:"omit"});if(!r.ok)throw Error("Download failed");
          const sealed=await seal(r);if(run!==downloadGeneration||uid!==owner)return;
          await c.put(t.url,sealed);
        }
        n++;
      }catch{}
      status(n+" / "+tracks.length+" tracks saved offline.");
    }
    if(run!==downloadGeneration||uid!==owner)return;
    if(n===tracks.length){
      library[uid+":"+name]={name,owner:uid,tracks};
      if(!write(LIBRARY,library))return status("Audio cached, but playlist metadata could not be saved. Check device storage.");
      renderLibrary();status("Playlist available offline.");
    }else status(n+" / "+tracks.length+" tracks cached. Reconnect and retry to finish the playlist.");
  }catch(e){status("Offline storage unavailable: "+e.message)}
  finally{if(run===downloadGeneration)renderLibrary()}
};
$("clear").onclick=async()=>{
  if(!accountReady||owner==="guest")return;
  const uid=owner;downloadGeneration++;
  try{await caches.delete(CACHE+"-"+uid);for(const id of Object.keys(library))if(library[id].owner===uid)delete library[id];write(LIBRARY,library);if(owner===uid){if(objectURL)resetPlayer();renderLibrary();status("Offline music removed.")}}catch{status("Could not remove offline music.")}
};
document.querySelectorAll("[data-page]").forEach(b=>b.onclick=()=>frame.src=b.dataset.page);
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e});
window.addEventListener("appinstalled",()=>{installPrompt=null;$("install").hidden=true});
$("install").onclick=async()=>{if(installPrompt){const p=installPrompt;installPrompt=null;await p.prompt()}else status("Use your browser menu to install, or on iPhone use Share → Add to Home Screen.")};
if(matchMedia("(display-mode: standalone)").matches||navigator.standalone)$("install").hidden=true;
const worker="serviceWorker"in navigator?navigator.serviceWorker.register("/site-sw.js").catch(()=>null):Promise.resolve(null);
if("mediaSession"in navigator){for(const [action,fn] of Object.entries({play:()=>audio.play().catch(()=>{}),pause:()=>audio.pause(),stop:resetPlayer,nexttrack:()=>nextTrack(),previoustrack:()=>play(index-1),seekto:d=>{if(Number.isFinite(d.seekTime))audio.currentTime=d.seekTime}})){try{navigator.mediaSession.setActionHandler(action,fn)}catch{}}}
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
      if(previous!==next){resetPlayer();downloadGeneration++;queue=[];index=0;currentName="Music queue"}
      owner=next;accountReady=true;broadcastState();const run=++pushGeneration;setPrefs();renderLibrary();pushReady();
      const saved=read(TOKEN,null);
      if(!fb.usingLocalFirebaseEmulators&&((saved&&saved.uid!==next)||(previous!==next&&pushBusy))){
        // Serialize account changes with registration to avoid revoking a new user's token.
        revokeNeeded=true;pushReady();void revokePrevious();
      }else if(functions&&next!=="guest"&&!revokeNeeded)void restorePrefs(next,run);
    });
  }catch{status("Account verification unavailable; offline library locked.")}
})();

navigator.serviceWorker?.addEventListener("message",e=>{if(e.data?.type==="ptg-push")status(e.data.title+(e.data.body?" · "+e.data.body:""))});
