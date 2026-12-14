import {questVoiceClips} from "./quest-voice-clips.js";
const setting="axolotl-rpg:quest-voices";
let current=null,enabled=true;
try {enabled=globalThis.localStorage?.getItem(setting)!=="off";} catch {}
export const availableQuestTracks=ids=>(Array.isArray(ids)?ids:[ids]).filter(id=>questVoiceClips.has(id));

export function attachQuestVoice(game,dialog){
 const box=document.createElement("div"),replay=document.createElement("button"),toggle=document.createElement("button");
 box.className="quest-voice-controls";box.hidden=true;
 replay.type=toggle.type="button";replay.className=toggle.className="menu-button";replay.textContent="Replay voice";box.append(replay,toggle);dialog.append(box);
 let tracks=[],audio=null,generation=0;
 const volume=()=>Math.max(0,Math.min(1,game.audio?.effectsVolume??.7));
 const stop=()=>{generation++;if(audio){audio.onended=null;audio.onerror=null;audio.pause();audio.removeAttribute("src");audio=null;}if(current===stop)current=null;};
 const label=()=>{toggle.textContent=enabled?"Quest voices: on":"Quest voices: off";toggle.setAttribute("aria-pressed",String(enabled));replay.disabled=!enabled;};
 const start=()=>{
  stop();if(!tracks.length||!dialog.open||document.hidden||!enabled||!volume()||typeof Audio==="undefined")return;
  current?.();current=stop;const stamp=generation;let i=0;
  audio=new Audio();audio.preload="auto";
  const next=()=>{if(stamp!==generation)return;if(!dialog.open||!enabled||document.hidden||!volume()||i>=tracks.length){stop();return;}
   audio.volume=volume();audio.src=new URL("../audio/quests/"+tracks[i++]+".mp3",import.meta.url).href;
   Promise.resolve(audio.play()).catch(()=>{if(stamp===generation)stop();});
  };
  audio.onended=audio.onerror=next;next();
 };
 replay.onclick=start;
 toggle.onclick=()=>{enabled=!enabled;try{globalThis.localStorage?.setItem(setting,enabled?"on":"off");}catch{}label();if(!enabled)stop();else start();};
 const visibility=()=>{if(document.hidden)stop();};document.addEventListener("visibilitychange",visibility);
 dialog.addEventListener("close",()=>{stop();document.removeEventListener("visibilitychange",visibility);box.remove();},{once:true});
 return {stop,play(ids){stop();tracks=availableQuestTracks(ids);box.hidden=!tracks.length;label();start();}};
}
