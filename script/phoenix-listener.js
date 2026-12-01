import {auth} from "./firebase.js";
import {isPhoenixSong} from "./phoenix-secret.mjs";
const endpoint="https://princesstg-cd-store-live.transgirl1991.workers.dev/secrets/phoenix";
const sources=new Set(),states=new WeakMap(),completed=new Set();
export function registerPhoenixTrack(url,path){if(isPhoenixSong(path)&&url)sources.add(new URL(url,location.href).href);}
async function request(user,action,extra){const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({idToken:await user.getIdToken(),action,...extra})});const data=await response.json();if(!response.ok)throw Error(data.error||"Secret unavailable");return data;}
function celebrate(){const dialog=document.createElement("dialog");dialog.style.cssText="max-width:min(90vw,420px);background:#281b21;color:#ffe8b7;border:3px double #e7ac62;border-radius:16px;text-align:center;padding:24px";const art=document.createElement("img");art.src=new URL("../assets/realm/phoenix.svg",import.meta.url).href;art.alt="Phoenix";art.style.width="200px";const h=document.createElement("h2");h.textContent="A secret awakens";const p=document.createElement("p");p.textContent="Phoenix collectible and Mythic card unlocked!";const b=document.createElement("button");b.textContent="Continue";b.onclick=()=>dialog.close();dialog.append(art,h,p,b);dialog.addEventListener("close",()=>dialog.remove(),{once:true});document.body.append(dialog);dialog.showModal();}
function track(e){const audio=e.target;if(!(audio instanceof HTMLMediaElement))return;const url=audio.currentSrc||audio.src,user=auth.currentUser;if(!user||!sources.has(url)||completed.has(user.uid))return;let s=states.get(audio);
 if(!s||s.uid!==user.uid||s.url!==url){if(audio.currentTime>3||!Number.isFinite(audio.duration)||audio.duration<20)return;s={uid:user.uid,url,seconds:0,last:audio.currentTime,wall:performance.now(),session:null,pending:false};states.set(audio,s);request(user,"start",{duration:audio.duration}).then(data=>{if(data.owned)completed.add(user.uid);else s.session=data.id;}).catch(()=>{if(states.get(audio)===s)states.delete(audio);});}
 const now=performance.now(),delta=audio.currentTime-s.last,elapsed=(now-s.wall)/1000;s.last=audio.currentTime;s.wall=now;
 if(e.type==="timeupdate"&&!audio.paused&&!audio.seeking&&audio.playbackRate===1&&delta>0&&delta<=Math.min(2,elapsed+.3))s.seconds+=delta;
 if(s.session&&!s.pending&&s.seconds>=audio.duration*.9){s.pending=true;request(user,"claim",{sessionId:s.session}).then(data=>{if(data.owned){completed.add(user.uid);if(data.newlyUnlocked&&auth.currentUser?.uid===user.uid)celebrate();}}).catch(()=>{s.pending=false;});}
}
for(const event of ["playing","timeupdate","ended","seeking","pause","ratechange"])document.addEventListener(event,track,true);
