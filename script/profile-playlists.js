import {bindSiteMusic} from "./site-music-tabs.mjs";
import {parsePlaylist,matchPlaylist,exportPlaylist} from "./playlist-transfer.mjs";
import {isAppParent,isAppPlaylistView} from "./mobile-core.mjs";
import {registerPhoenixTrack} from "./phoenix-listener.js";
import {publicError} from "./site-errors.js";
import {auth} from "./firebase.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import {loadAllSongs} from "./song-data.js";
import {wireDragReorder} from "./drag-reorder.js";
import {
  getPlaylists, ensurePlaylists, playlistState, createPlaylist, deletePlaylist, setPlaylistColor,
  removeFromPlaylist, movePlaylistSong, movePlaylistSongToTop, compareRecentPlaylists, getAudioIndex,
  keyForSong, songLink, audioLink
} from "./music-playlists.js";

const $=id=>document.getElementById(id);
const audio=$("profile-playlist-audio");
let appPlaying=false,appTrack=null,offlineUrls=new Set(),offlinePaid=false,offlineVerified=false;
const appView=isAppPlaylistView(window)||document.body.classList.contains("ptg-app-playlist-view");
let importPreview=null,catalogReady=false,catalogRun=0;
let selectedId="",catalog=new Map(),audioPaths=[],currentKey="",shuffling=false,shuffleRemaining=[];
let searchTerm="",sortMode="recent",colorFilter="all";
const status=message=>{$("profile-playlist-status").textContent=message;};
const saveAction=async action=>{try{await action();}catch(e){status(publicError(e,"PTG-503"));}};
const storageKey=()=> "princesstg-profile-playlist-selected-v1:"+(auth.currentUser?.uid||"guest");
function selected(){return getPlaylists().find(p=>p.id===selectedId)||null;}
function songEntry(key){
  return catalog.get(key)||{
    key,title:key.startsWith("song:")?key.slice(5):key.split("/").pop().replace(/\.mp3$/i,""),
    pageId:key.startsWith("song:")?key.slice(5):"",
    lyrics:"",playable:audioPaths.includes(key)
  };
}
function playable(){return (selected()?.tracks||[]).filter(key=>audioPaths.includes(key));}
function showLyrics(key){
  const entry=songEntry(key||"");
  $("profile-playlist-lyrics-title").textContent="Lyrics"+(key?" · "+entry.title:"");
  $("profile-playlist-lyrics-text").textContent=key
    ? (entry.lyrics?.trim()||"Lyrics aren't available for this song yet.")
    : "Choose a track to view lyrics.";
}
function showCurrent(){
  $("profile-playlist-now-playing").textContent=currentKey?songEntry(currentKey).title:"Choose a song";
  showLyrics(currentKey);
  $("profile-playlist-play").textContent=(isAppParent(window)?!appPlaying:audio.paused)?"▶ Play":"⏸ Pause";
}
const tabMusic=bindSiteMusic(audio,{title:()=>currentKey?songEntry(currentKey).title:"My Playlists"});
function stopAudio(){
  tabMusic.release();
  audio.pause();audio.removeAttribute("src");audio.load();
  currentKey="";appPlaying=false;appTrack=null;shuffleRemaining=[];showCurrent();
}
async function playKey(key){
  if(!audioPaths.includes(key)){status("No on-site audio for this song. Open its details instead.");return;}
  const url=audioLink(key);registerPhoenixTrack(url,songEntry(key).title);
  if(!url)return;
  currentKey=key;
  if(isAppParent(window)){const keys=playable();window.parent.postMessage({type:"ptg-play-queue",owner:auth.currentUser?.uid,name:selected()?.name,shuffle:shuffling,tracks:keys.map(k=>({title:songEntry(k).title,url:audioLink(k)})),index:keys.indexOf(key)},location.origin);appPlaying=true;appTrack=url;status("Playing in app player");showCurrent();renderTracks();return;}
  if(audio.src!==url){audio.src=url;audio.load();}
  try{await audio.play();status("Playing "+songEntry(key).title);}
  catch{status(publicError(null,"PTG-502"));}
  showCurrent();renderTracks();
}
function appControl(action,value){window.parent.postMessage({type:"ptg-player-control",action,value,owner:auth.currentUser?.uid},location.origin)}
window.addEventListener("message",e=>{
  if(!isAppParent(window)||e.source!==window.parent||e.origin!==location.origin||e.data?.type!=="ptg-player-state"||e.data.owner!==auth.currentUser?.uid)return;
  const key=playable().find(k=>audioLink(k)===e.data.track);
  if(key){currentKey=key;appTrack=e.data.track;appPlaying=!!e.data.playing;shuffling=!!e.data.shuffling;$("profile-playlist-shuffle").setAttribute("aria-pressed",String(shuffling))}else{appPlaying=false;appTrack=null}
  showCurrent();renderTracks();
});
function next(){
  if(isAppParent(window)&&appTrack){appControl("next");return}
  const keys=playable();
  if(!keys.length){status("This playlist has no playable audio.");return;}
  let key;
  if(shuffling&&keys.length>1){
    if(!shuffleRemaining.length)shuffleRemaining=keys.filter(k=>k!==currentKey).sort(()=>Math.random()-.5);
    key=shuffleRemaining.shift();
  }else{
    const i=keys.indexOf(currentKey);
    key=keys[(i+1)%keys.length];
  }
  void playKey(key||keys[0]);
}
function previous(){
  if(isAppParent(window)&&appTrack){appControl("previous");return}
  const keys=playable();
  if(!keys.length)return;
  const i=keys.indexOf(currentKey);
  void playKey(keys[(i-1+keys.length)%keys.length]);
}
function selectPlaylist(id){
  if(selectedId===id)return;
  $("profile-playlist-track-section").open=false;
  selectedId=id;localStorage.setItem(storageKey(),id);
  stopAudio();refreshList();
}
function sortedPlaylists(items){
  const result=items.filter(p=>
    p.name.toLowerCase().includes(searchTerm) &&
    (colorFilter==="all"||p.color===colorFilter));
  if(sortMode==="name")result.sort((a,b)=>a.name.localeCompare(b.name));
  else if(sortMode==="name-desc")result.sort((a,b)=>b.name.localeCompare(a.name));
  else if(sortMode==="tracks")result.sort((a,b)=>b.tracks.length-a.tracks.length||a.name.localeCompare(b.name));
  else if(sortMode==="tracks-asc")result.sort((a,b)=>a.tracks.length-b.tracks.length||a.name.localeCompare(b.name));
  else if(sortMode==="color")result.sort((a,b)=>a.color.localeCompare(b.color)||a.name.localeCompare(b.name));
  else result.sort(compareRecentPlaylists);
  return result;
}
function offlineCount(p){return p.tracks.filter(k=>audioPaths.includes(k)&&offlineUrls.has(audioLink(k))).length}
function downloadLabel(p){
  if(!offlinePaid)return offlineVerified?"Paid members only":"Checking membership…";
  const available=p.tracks.filter(k=>audioPaths.includes(k)).length,saved=offlineCount(p);
  if(!catalogReady&&!available)return "Loading music…";
  if(!available)return "No playable audio";
  if(saved===available)return "✓ Downloaded";
  return saved?"↓ Update offline":"↓ Download playlist";
}
function refreshList(){
  const playlists=getPlaylists();
  if(!playlists.some(p=>p.id===selectedId)){
    selectedId=playlists[0]?.id||"";
    if(selectedId)localStorage.setItem(storageKey(),selectedId);
    else localStorage.removeItem(storageKey());
  }
  $("profile-playlist-count").textContent="("+playlists.length+")";
  const colors=[...new Set(playlists.map(p=>p.color))].sort();
  const colorSelect=$("profile-playlist-color-filter");
  const keep=colorFilter;
  colorSelect.replaceChildren(new Option("All colors","all"));
  for(const color of colors)colorSelect.add(new Option(color.toUpperCase(),color));
  colorFilter=colors.includes(keep)?keep:"all";colorSelect.value=colorFilter;

  const visible=sortedPlaylists(playlists);
  const list=$("profile-playlist-library");list.replaceChildren();
  for(const playlist of visible){
    const li=document.createElement("li");
    const button=document.createElement("button");
    button.type="button";
    button.setAttribute("aria-current",String(playlist.id===selectedId));
    button.style.setProperty("--playlist-color",playlist.color);
    button.setAttribute("aria-label",playlist.name+" · "+playlist.tracks.length+" songs");
    const swatch=document.createElement("span");swatch.className="playlist-library-swatch";
    swatch.setAttribute("aria-hidden","true");
    const body=document.createElement("span");body.className="playlist-library-name";
    const name=document.createElement("strong");name.textContent=playlist.name;
    const count=document.createElement("small");count.textContent=playlist.tracks.length+" song"+(playlist.tracks.length===1?"":"s")+(offlineCount(playlist)?" · "+offlineCount(playlist)+" offline":"");
    body.append(name,count);button.append(swatch,body);
    button.setAttribute("aria-expanded",String(playlist.id===selectedId&&$("profile-playlist-track-section").open));
    button.addEventListener("click",()=>{
      const same=selectedId===playlist.id;
      if(!same)selectPlaylist(playlist.id);
      const section=$("profile-playlist-track-section");
      section.open=same?!section.open:true;
      if(section.open){renderTracks();section.scrollIntoView({block:"nearest"})}
      refreshList();
    });
    li.append(button);
    if(isAppParent(window)){
      const download=document.createElement("button");
      download.type="button";download.className="playlist-row-download";
      const available=playlist.tracks.some(k=>audioPaths.includes(k));
      download.textContent=downloadLabel(playlist);
      download.setAttribute("aria-label","Download playlist "+playlist.name);
      download.disabled=!available||!offlinePaid;
      download.addEventListener("click",()=>requestPlaylistDownload(playlist));
      li.append(download);
    }
    list.append(li);
  }
  const empty=$("profile-playlist-library-empty");
  empty.hidden=visible.length>0;
  empty.textContent=playlists.length
    ? "No playlists match your search or color filter."
    : playlistState()||"No playlists yet. Create one below.";

  const playlist=selected();
  $("profile-playlist-empty-state").hidden=!!playlist;
  $("profile-playlist-selected-panel").hidden=!playlist;
  if(playlist){
    $("profile-playlist-selected-title").textContent=playlist.name;
    $("profile-playlist-track-count").textContent="("+playlist.tracks.length+")";
    $("profile-playlist-selected-meta").textContent=playlist.tracks.length+" song"+(playlist.tracks.length===1?"":"s")+" · saved to your account";
    $("profile-playlist-color").value=playlist.color;
    $("profile-playlist-selected-swatch").style.setProperty("--playlist-color",playlist.color);
    $("profile-playlist-delete").disabled=false;
    $("profile-playlist-download").hidden=!isAppParent(window);$("profile-playlist-download").disabled=!playable().length||!offlinePaid;$("profile-playlist-download").textContent=downloadLabel(playlist);
  }
  renderTracks();
}
function renderTracks(){
  const list=$("profile-playlist-tracks");list.replaceChildren();
  const playlist=selected();
  if(!playlist||!$("profile-playlist-track-section").open)return;
  playlist.tracks.forEach((key,index)=>{
    const entry=songEntry(key);
    const li=document.createElement("li");li.dataset.index=String(index);
    const grip=document.createElement("span");grip.textContent="☰";
    grip.title="Drag to reorder playlist songs";
    const title=document.createElement("div");
    title.className="playlist-track-name";title.textContent=(index+1)+". "+entry.title+(offlineUrls.has(audioLink(key))?" · ✓ Offline":"");
    if(key===currentKey)title.style.color="#d7b4ff";
    function button(label,handler,disabled=false){
      const b=document.createElement("button");b.type="button";
      b.textContent=label;b.disabled=disabled;b.addEventListener("click",handler);return b;
    }
    const top=button("To top",()=>void saveAction(()=>movePlaylistSongToTop(playlist.id,key)),index===0);
    top.setAttribute("aria-label","To top: "+entry.title);
    const play=button("▶ Play",()=>void playKey(key),!audioPaths.includes(key));
    const lyrics=button("Lyrics",()=>{
      showLyrics(key);
      $("profile-playlist-lyrics-text").closest("details").open=true;
    });
    const link=document.createElement("a");link.textContent="Details";
    link.href=songLink(entry.pageId||key.replace(/^song:/,""));
    const remove=button("Remove",()=>void saveAction(async()=>{
      await removeFromPlaylist(playlist.id,key);
      if(currentKey===key)stopAudio();
    }));
    wireDragReorder(li,grip,key,"profile-playlist:"+playlist.id,(fromKey,toKey)=>{
      const latest=getPlaylists().find(p=>p.id===playlist.id);
      if(!latest)return;
      const from=latest.tracks.indexOf(fromKey);
      const to=latest.tracks.indexOf(toKey);
      if(from>=0&&to>=0)void saveAction(()=>movePlaylistSong(playlist.id,from,to));
    });
    li.append(grip,title,top,play,lyrics,link,remove);list.append(li);
  });
  if(!playlist.tracks.length){
    const item=document.createElement("li");
    item.textContent="Empty playlist. Use + Playlist on a song or album to add music here.";
    list.append(item);
  }
}
async function buildCatalog(uid,refresh=false){
  const run=++catalogRun;
  const [songResult,indexResult]=await Promise.allSettled([
    loadAllSongs("../audioPlayer/audio/song-details.json",{refresh}),getAudioIndex({refresh})
  ]);
  if(auth.currentUser?.uid!==uid||run!==catalogRun)return false;
  const songs=songResult.status==="fulfilled"?songResult.value:[];
  audioPaths=indexResult.status==="fulfilled"?indexResult.value:[];
  catalog=new Map();
  songs.forEach(song=>{
    const key=keyForSong(song,audioPaths);
    catalog.set(key,{...song,key,playable:audioPaths.includes(key)});
    const id=String(song.pageId||"");
    if(id)catalog.set("song:"+id,{...song,key:"song:"+id,playable:false});
  });
  catalogReady=songResult.status==="fulfilled"&&indexResult.status==="fulfilled";
  refreshList();
  if(songResult.status!=="fulfilled"||indexResult.status!=="fulfilled"){
    status(publicError(null,"PTG-501"));
  }
  return catalogReady;
}
$("profile-playlist-sign-in-button").onclick=()=>document.getElementById("auth-open")?.click();
$("profile-playlist-refresh").onclick=async()=>{
  const uid=auth.currentUser?.uid,button=$("profile-playlist-refresh");
  if(!uid||button.disabled)return;
  button.disabled=true;status("Refreshing your playlists…");
  try{
    const [,ready]=await Promise.all([ensurePlaylists(uid,{refresh:true}),buildCatalog(uid,true)]);
    if(auth.currentUser?.uid===uid)status(playlistState()||(ready?"Playlists up to date.":publicError(null,"PTG-501")));
  }catch(error){
    if(auth.currentUser?.uid===uid)status(publicError(error,"PTG-503"));
  }finally{button.disabled=false;}
};
$("profile-playlist-create-form").addEventListener("submit",async event=>{
  event.preventDefault();
  try{
    const playlist=await createPlaylist($("profile-playlist-name").value.trim(),[],
      $("profile-playlist-create-color").value);
    $("profile-playlist-name").value="";
    selectPlaylist(playlist.id);refreshList();
    status("Created "+playlist.name+".");
  }catch(error){status(publicError(error,"PTG-503"));}
});
$("profile-playlist-send").addEventListener("click",()=>{
  const playlist=selected();
  if(!playlist)return;
  if(!playlist.tracks.length){status("Add some songs before sending this playlist.");return;}
  if(playlist.tracks.length>150){status("Mail can share playlists with up to 150 songs.");return;}
  window.dispatchEvent(new CustomEvent("princesstg:mail-share",{
    detail:{kind:"playlist",name:playlist.name,color:playlist.color,tracks:[...playlist.tracks]}
  }));
});
$("profile-playlist-delete").addEventListener("click",async()=>{
  const playlist=selected();if(!playlist)return;
  if(!window.confirm("Delete playlist '"+playlist.name+"' from your account and all devices?"))return;
  await saveAction(async()=>{await deletePlaylist(playlist.id);stopAudio();selectedId="";refreshList();status("Playlist deleted.");});
});
$("profile-playlist-color").addEventListener("change",async event=>{
  const playlist=selected();if(!playlist)return;
  try{await setPlaylistColor(playlist.id,event.target.value);}catch(error){status(publicError(error,"PTG-503"));}
});
$("profile-playlist-search").addEventListener("input",event=>{
  searchTerm=event.target.value.trim().toLowerCase();refreshList();
});
$("profile-playlist-sort").addEventListener("change",event=>{
  sortMode=event.target.value;refreshList();
});
$("profile-playlist-color-filter").addEventListener("change",event=>{
  colorFilter=event.target.value;refreshList();
});
$("profile-playlist-prev").addEventListener("click",previous);
$("profile-playlist-next").addEventListener("click",next);
$("profile-playlist-play").addEventListener("click",()=>{
  if(isAppParent(window)&&appTrack){appControl("toggle");return}
  if(!audio.paused)audio.pause();
  else if(audio.src)void audio.play();
  else if(playable().length)void playKey(playable()[0]);
});
$("profile-playlist-shuffle").addEventListener("click",()=>{
  shuffling=!shuffling;shuffleRemaining=[];if(isAppParent(window)&&appTrack)appControl("shuffle",shuffling);
  $("profile-playlist-shuffle").setAttribute("aria-pressed",String(shuffling));
  status(shuffling?"Shuffle enabled.":"Shuffle disabled.");
});
audio.addEventListener("ended",next);
audio.addEventListener("play",showCurrent);
audio.addEventListener("pause",showCurrent);
window.addEventListener("princesstg:playlists-change",refreshList);


const importText=$("profile-playlist-import-text"),importName=$("profile-playlist-import-name"),importFile=$("profile-playlist-import-file"),importResult=$("profile-playlist-import-result"),importConfirm=$("profile-playlist-import-confirm");
function resetImport(clear=false){
  importPreview=null;importConfirm.disabled=true;importResult.replaceChildren();
  if(clear){importText.value="";importName.value="";importFile.value="";importFilename=""}
}
let importFilename="";
importText.addEventListener("input",()=>{importFilename="";importFile.value="";resetImport()});
importName.addEventListener("input",()=>resetImport());
importFile.addEventListener("change",async()=>{
  resetImport();importFilename="";importText.value="";const file=importFile.files?.[0],uid=auth.currentUser?.uid;if(!file)return;
  if(file.size>1000000){importResult.textContent="File exceeds 1 MB.";return}
  try{
    const bytes=await file.arrayBuffer();let value;
    try{value=new TextDecoder("utf-8",{fatal:true}).decode(bytes)}catch(e){if(!/\.m3u$/i.test(file.name))throw e;value=new TextDecoder("windows-1252").decode(bytes)}
    if(auth.currentUser?.uid===uid&&importFile.files?.[0]===file){importText.value=value;importFilename=file.name;resetImport()}
  }
  catch{importResult.textContent="Unable to read playlist file."}
});
$("profile-playlist-import-preview").addEventListener("click",()=>{
  resetImport();
  try{
    const uid=auth.currentUser?.uid;if(!uid)throw Error("Sign in to import playlists.");
    if(!catalogReady)throw Error("The music catalog is still loading or unavailable. Reconnect and reload before importing.");
    const parsed=parsePlaylist(importText.value,importFilename);
    if(importName.value.trim())parsed.name=importName.value.trim();
    const result=matchPlaylist(parsed.tracks,catalog.values());
    importPreview={uid,parsed,result};
    const summary=document.createElement("p");summary.textContent=result.matched.length+" matched, "+result.unmatched.length+" not found, "+result.ambiguous.length+" ambiguous, "+result.duplicates.length+" duplicates. "+result.matched.filter(x=>!x.playable).length+" matched songs have no playable audio.";
    importResult.append(summary);
    for(const [label,items] of [["Matched songs (in order)",result.matched],["Not found",result.unmatched],["Ambiguous titles",result.ambiguous],["Duplicate entries (skipped)",result.duplicates]]){
      if(!items.length)continue;
      const d=document.createElement("details"),s=document.createElement("summary"),ol=document.createElement("ol");s.textContent=label+" ("+items.length+")";
      for(const item of items){const li=document.createElement("li");li.textContent=item.position+". "+item.title+(item.options?.length?" — "+item.options.map(x=>x.key).join(", "):"");ol.append(li)}
      d.append(s,ol);importResult.append(d);
    }
    importConfirm.disabled=!result.matched.length;
  }catch(e){importResult.textContent=e.message||"Could not preview import."}
});
importConfirm.addEventListener("click",async()=>{
  const p=importPreview;if(!p||auth.currentUser?.uid!==p.uid)return;
  const {parsed,result}=p;
  const skipped=result.unmatched.length+result.ambiguous.length+result.duplicates.length;
  if(skipped&&!confirm("Create playlist with "+result.matched.length+" matched songs and skip "+skipped+" unresolved or duplicate entries?"))return;
  importConfirm.disabled=true;
  try{
    const playlist=await createPlaylist(parsed.name,result.matched.map(x=>x.key),parsed.color);
    if(auth.currentUser?.uid!==p.uid)return;
    resetImport(true);selectPlaylist(playlist.id);refreshList();status("Imported "+playlist.name+" with "+playlist.tracks.length+" songs.");
  }catch(e){if(auth.currentUser?.uid===p.uid&&importPreview===p){const msg=document.createElement("p");msg.textContent=e.message||"Import failed.";importResult.append(msg);importConfirm.disabled=false}}
});
$("profile-playlist-export").addEventListener("click",()=>{
  const playlist=selected();if(!playlist||!auth.currentUser)return;
  const blob=new Blob([exportPlaylist(playlist,songEntry)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download=(playlist.name.replace(/[^a-z0-9_-]+/gi,"-").replace(/^-+|-+$/g,"")||"playlist")+".json";
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
});

function requestPlaylistDownload(p){
  const uid=auth.currentUser?.uid;if(!p||!uid||!isAppParent(window)||!offlinePaid)return;
  const keys=p.tracks.filter(k=>audioPaths.includes(k));if(!keys.length)return;
  window.parent.postMessage({type:"ptg-download-queue",owner:uid,name:p.name,tracks:keys.map(k=>({title:songEntry(k).title,url:audioLink(k)}))},location.origin);
  status("Download requested. Check the app download panel.");
}
$("profile-playlist-download").onclick=()=>requestPlaylistDownload(selected());
$("profile-playlist-track-section").addEventListener("toggle",()=>{renderTracks();for(const b of $("profile-playlist-library").querySelectorAll("button[aria-current]"))b.setAttribute("aria-expanded",String(b.getAttribute("aria-current")==="true"&&$("profile-playlist-track-section").open))});
window.addEventListener("message",e=>{
  if(!isAppParent(window)||e.source!==window.parent||e.origin!==location.origin||e.data?.type!=="ptg-offline-state"||e.data.owner!==auth.currentUser?.uid||!Array.isArray(e.data.urls))return;
  offlinePaid=e.data.paid===true;offlineVerified=e.data.verified===true;offlineUrls=new Set(e.data.urls.filter(x=>typeof x==="string"));refreshList();
});
onAuthStateChanged(auth,user=>{
  if(appView){
    $("profile-playlist-layout").hidden=!user;
    $("profile-playlist-sign-in").hidden=!!user;
    $("profile-playlist-refresh").hidden=!user;
  }
  catalogRun++;
  stopAudio();offlineUrls=new Set();offlinePaid=false;offlineVerified=false;$("profile-playlist-track-section").open=false;
  selectedId=user?(localStorage.getItem(storageKey())||""):"";
  catalog=new Map();audioPaths=[];catalogReady=false;resetImport(true);
  refreshList();
  if(user){
    void buildCatalog(user.uid);
    if(isAppParent(window))window.parent.postMessage({type:"ptg-offline-request",owner:user.uid},location.origin);
    void ensurePlaylists(user.uid).then(()=>{if(auth.currentUser?.uid===user.uid){refreshList();status(playlistState()||"Playlists synchronized with your account.");}}).catch(e=>{if(auth.currentUser?.uid===user.uid)status(publicError(e,"PTG-503"));});
  }else status("Sign in to use playlists.");
});
