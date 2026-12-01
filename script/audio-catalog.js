// Keep legacy audio keys stable for playlists and ordering.
import {registerPhoenixTrack} from "./phoenix-listener.js";
const localIndex=new URL("../audioPlayer/audio/index.json",import.meta.url);
const urls=new Map();
let pending=null, cached=null, checked=0;
const CACHE_KEY="ptg-audio-catalog-v1", TTL=5*60*1000;
function restore(){try{const v=JSON.parse(sessionStorage.getItem(CACHE_KEY)||"null");if(!v||Date.now()-v.checked>=TTL||!Array.isArray(v.entries))return;const entries=v.entries.filter(e=>Array.isArray(e)&&valid(e[0])&&typeof e[1]==="string"&&e[1].startsWith("https://firebasestorage.googleapis.com/v0/b/music-and-poetry.firebasestorage.app/o/"));if(entries.length!==v.entries.length)return;for(const [p,u] of entries)urls.set(p,u);cached=entries.map(e=>e[0]);checked=v.checked;}catch{}}
const valid=p=>typeof p==="string"&&/^audio\/[^/\\]+\.mp3$/i.test(p)&&!p.includes("..");
export function audioLink(path){
  if(!valid(path))return null;
  const url=urls.get(path)||new URL("../audioPlayer/"+path.split("/").map(encodeURIComponent).join("/"),import.meta.url).href;
  registerPhoenixTrack(url,path);return url;
}
export async function getAudioIndex({refresh=false}={}){
  const {usingLocalFirebaseEmulators}=await import("./firebase.js");
  if(!usingLocalFirebaseEmulators&&!refresh&&!cached)restore();
  if(pending)return pending;
  if(!refresh&&cached&&Date.now()-checked<TTL)return cached;
  pending=(async()=>{
    const local=fetch(localIndex,{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("Legacy index unavailable");return r.json();});
    const cloud=(async()=>{
      const {db,usingLocalFirebaseEmulators}=await import("./firebase.js");
      if(usingLocalFirebaseEmulators)return null;
      const {collection,getDocs,doc,getDoc}=await import("https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js");
      const [snapshot,config]=await Promise.all([getDocs(collection(db,"audioIndex")),getDoc(doc(db,"audioCatalogConfig","migration"))]);
      return {snapshot,cutover:config.data()?.complete===true};
    })();
    let timer;
    const [legacy,remote]=await Promise.allSettled([local,Promise.race([cloud,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Cloud audio index timeout")),5000);})])]);
    clearTimeout(timer);
    const paths=new Set();
    if(remote.status!=="fulfilled"||!remote.value?.cutover){
      if(legacy.status==="fulfilled"&&Array.isArray(legacy.value))for(const entry of legacy.value){const p=typeof entry==="string"?entry:entry?.path||entry?.file||entry?.src;if(valid(p))paths.add(p);}
    }
    if(remote.status==="fulfilled"&&remote.value){
      urls.clear();
      for(const item of remote.value.snapshot.docs){
        const {path,url}=item.data();
        if(valid(path)&&typeof url==="string"&&url.startsWith("https://firebasestorage.googleapis.com/v0/b/music-and-poetry.firebasestorage.app/o/")){
          paths.add(path);urls.set(path,url);
        }
      }
    }else if(cached){for(const p of cached)paths.add(p);}
    if(!paths.size&&legacy.status==="rejected"&&remote.status==="rejected")throw Error("Audio catalog unavailable.");
    cached=[...paths];checked=Date.now();
    try{
      if(remote.status==="fulfilled"&&remote.value?.cutover)sessionStorage.setItem(CACHE_KEY,JSON.stringify({checked,entries:[...urls]}));
      else if(!usingLocalFirebaseEmulators&&remote.status==="fulfilled")sessionStorage.removeItem(CACHE_KEY);
    }catch{}
    return cached;
  })().finally(()=>{pending=null;});
  return pending;
}
