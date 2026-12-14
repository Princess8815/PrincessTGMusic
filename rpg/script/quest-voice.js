import {questVoiceClips} from "./quest-voice-clips.js";
// Authored quest recordings are on by default. Keep an explicit mute, including
// the setting from before the browser-speech fallback was removed.
const setting="axolotl-rpg:recorded-quest-voices";
let current=null,enabled=true;
const subscribers=new Set();
try {const saved=globalThis.localStorage?.getItem(setting)??globalThis.localStorage?.getItem("axolotl-rpg:quest-voices");enabled=saved!=="off";} catch {}
export const availableQuestTracks=ids=>(Array.isArray(ids)?ids:[ids]).filter(id=>questVoiceClips.has(id));

export function bindQuestVoiceToggle(button){
 const label=()=>{button.textContent="Quest voices: "+(enabled?"on":"off");button.setAttribute("aria-pressed",String(enabled));};
 button.setAttribute("aria-label","Quest voices");label();
 button.onclick=()=>{
  enabled=!enabled;
  try{globalThis.localStorage?.setItem(setting,enabled?"on":"off");}catch{}
  if(!enabled)current?.();
  for(const sync of subscribers)sync();
  label();
 };
}

export function attachQuestVoice(game,dialog){
 const box=document.createElement("div"),replay=document.createElement("button");
 box.className="quest-voice-controls";box.hidden=true;
 replay.type="button";replay.className="menu-button quest-voice-replay";replay.dataset.questVoiceReplay="";
 replay.setAttribute("aria-label","Replay voice (Y on controller)");replay.title="Replay voice (Y / Triangle)";replay.textContent="↻ Replay · Y";box.append(replay);dialog.append(box);
 let tracks=[],audio=null,generation=0;
 const volume=()=>Math.max(0,Math.min(1,game.audio?.effectsVolume??.7));
 const stop=()=>{generation++;if(audio){audio.onended=null;audio.onerror=null;audio.pause();audio.removeAttribute("src");audio=null;}if(current===stop)current=null;};
 const sync=()=>{box.hidden=!enabled||!tracks.length||typeof Audio==="undefined";replay.disabled=box.hidden;};
 subscribers.add(sync);sync();
 const start=()=>{
  stop();if(box.hidden||!dialog.open||document.hidden||!volume())return;
  current?.();current=stop;const stamp=generation;let i=0;
  audio=new Audio();audio.preload="auto";
  const next=()=>{
   if(stamp!==generation)return;
   if(!dialog.open||!enabled||document.hidden||!volume()||i>=tracks.length){stop();return;}
   audio.volume=volume();audio.src=new URL("../audio/quests/"+tracks[i++]+".mp3",import.meta.url).href;
   Promise.resolve(audio.play()).catch(()=>{if(stamp===generation)stop();});
  };
  audio.onended=audio.onerror=next;next();
 };
 replay.onclick=start;
 const replayKey=event=>{if(event.key.toLowerCase()!=="y"||event.repeat||replay.disabled||box.hidden||event.target?.matches?.("input,select,textarea,[contenteditable]"))return;event.preventDefault();start();};
 dialog.addEventListener("keydown",replayKey);
 const visibility=()=>{if(document.hidden)stop();};document.addEventListener("visibilitychange",visibility);
 dialog.addEventListener("close",()=>{stop();subscribers.delete(sync);document.removeEventListener("visibilitychange",visibility);dialog.removeEventListener("keydown",replayKey);box.remove();},{once:true});
 return {stop,play(ids){stop();tracks=availableQuestTracks(ids);sync();start();}};
}
