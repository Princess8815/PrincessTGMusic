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
 job=null;$("export").disabled=true;$("tracks").replaceChildren();$("cover").hidden=true;
 const a=records[Number($("album").value)];if(!a)return;
 const rank=new Map((a.trackOrder||[]).map((id,i)=>[String(id),i]));
 const ordered=songs.filter(s=>songAlbums(s).some(n=>albumKey(n)===albumKey(a.name))).sort((x,y)=>(rank.get(String(x.pageId||slug(x.title)))??Infinity)-(rank.get(String(y.pageId||slug(y.title)))??Infinity)||x.title.localeCompare(y.title));
 const tracks=ordered.map(s=>{const p=resolve(s);return {title:s.title,url:p?audioLink(p):null};});
 for(const [i,t] of tracks.entries()){const li=document.createElement("li");li.textContent=t.title+(t.url?"":" (missing audio)");if(!t.url||overrides.has(ordered[i].pageId)){const select=document.createElement("select");select.setAttribute("aria-label","Audio file for "+t.title);select.add(new Option("Choose correct audio file",""));for(const p of paths.filter(p=>audioLink(p)?.startsWith("https://firebasestorage.googleapis.com/v0/b/music-and-poetry.firebasestorage.app/o/")).sort())select.add(new Option(p.slice(6),p));select.value=overrides.get(ordered[i].pageId)||"";select.onchange=()=>{if(select.value)overrides.set(ordered[i].pageId,select.value);else overrides.delete(ordered[i].pageId);render();};li.append(select);} $("tracks").append(li);}
 if(a.coverUrl){$("cover").src=a.coverUrl;$("cover").hidden=false;}
 job={version:1,album:a.name,performer:"PrincessTG",songwriter:"Kirstin Lathrop",artwork:a.coverUrl||"",tracks};
 $("export").disabled=!allowed||!tracks.length||tracks.some(t=>!t.url)||!job.artwork;
 $("status").textContent=$("export").disabled?"Album needs artwork and audio for every track.":"Ready to export.";
}
$("album").onchange=render;
$("export").onclick=async()=>{try{await owner();if(!allowed||!job||$("export").disabled)return;const url=URL.createObjectURL(new Blob([JSON.stringify(job,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download=slug(job.album)+".ptgcd.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){$("status").textContent=e.message;}};
watchOwnerRole(async ok=>{const g=++generation;allowed=false;job=null;overrides.clear();$("studio").hidden=true;$("export").disabled=true;if(ok!==true){$("status").textContent=ok===null?"Checking owner…":"Owner access required.";return;}try{await owner();const [a,s,p]=await Promise.all([getDocsFromServer(collection(db,"albums")),loadAllSongs(new URL("../audioPlayer/audio/song-details.json",import.meta.url).href,{strict:true,refresh:true}),getAudioIndex({refresh:true})]);if(g!==generation)return;records=a.docs.map(d=>d.data()).filter(x=>x.name).sort((x,y)=>x.name.localeCompare(y.name));songs=s;paths=p;$("album").replaceChildren(new Option("Choose album","-1"),...records.map((x,i)=>new Option(x.name,String(i))));allowed=true;$("studio").hidden=false;$("status").textContent="Choose an album.";}catch(e){$("status").textContent=e.message;}});
