import {questVoiceClips} from "./quest-voice-clips.js";
const setting="axolotl-rpg:quest-voices";
let current=null,enabled=true;
try {enabled=globalThis.localStorage?.getItem(setting)!=="off";} catch {}
try {globalThis.speechSynthesis?.getVoices();} catch {}
export const availableQuestTracks=ids=>(Array.isArray(ids)?ids:[ids]).filter(id=>questVoiceClips.has(id));

export function bindQuestVoiceToggle(button){
 const label=()=>{button.textContent="Quest voices: "+(enabled?"on":"off");button.setAttribute("aria-pressed",String(enabled));};
 button.setAttribute("aria-label","Quest voices");label();
 button.onclick=()=>{enabled=!enabled;try{globalThis.localStorage?.setItem(setting,enabled?"on":"off");}catch{}if(!enabled)current?.();label();};
}

export function attachQuestVoice(game,dialog){
 const box=document.createElement("div"),replay=document.createElement("button");
 box.className="quest-voice-controls";box.hidden=true;
 replay.type="button";replay.className="menu-button quest-voice-replay";replay.dataset.questVoiceReplay="";
 replay.setAttribute("aria-label","Replay voice (Y on controller)");replay.title="Replay voice (Y / Triangle)";replay.textContent="↻ Replay · Y";box.append(replay);dialog.append(box);
 let tracks=[],audio=null,speech=null, fallback=null,generation=0;
 const volume=()=>Math.max(0,Math.min(1,game.audio?.effectsVolume??.7));
 const stop=()=>{generation++;if(speech){speech.onend=speech.onerror=null;const synth=globalThis.speechSynthesis;speech=null;synth?.cancel();}if(audio){audio.onended=null;audio.onerror=null;audio.pause();audio.removeAttribute("src");audio=null;}if(current===stop)current=null;};
 const canRead=()=>Boolean(fallback?.text&&fallback.actor&&globalThis.speechSynthesis&&globalThis.SpeechSynthesisUtterance);
 const read=(stamp)=>{
  if(!canRead()||stamp!==generation)return stop();
  const synth=globalThis.speechSynthesis;
  const line=new globalThis.SpeechSynthesisUtterance(fallback.text);
  const language=(document.documentElement?.lang||"en").split("-")[0];
  const local=synth.getVoices?.().filter(v=>v.localService&&v.lang.split("-")[0]===language)??[];
  // Use only on-device voices; never send a quest caption to a remote TTS service.
  if(!local.length)return stop();
  const masculine=fallback.actor==="masculine";
  const neutral=fallback.actor==="neutral";
  const prefer=masculine?/david|mark|guy|george|daniel|alex|male voice/i:/zira|jenny|aria|samantha|karen|female voice/i;
  line.voice=(neutral?local.find(v=>v.default):local.find(v=>prefer.test(v.name)))??local[0];
  line.lang=line.voice.lang;line.volume=volume();
  line.pitch=masculine ? .86 :neutral?1:1.07;
  line.onend=line.onerror=()=>{if(stamp===generation)stop();};
  speech=line;synth.speak(line);
 };
 const start=()=>{
  stop();if(!dialog.open||document.hidden||!enabled||!volume())return;
  current?.();current=stop;const stamp=generation;let i=0;
  if(!tracks.length||typeof Audio==="undefined"){read(stamp);return;}
  audio=new Audio();audio.preload="auto";
  const next=()=>{if(stamp!==generation)return;if(!dialog.open||!enabled||document.hidden||!volume()||i>=tracks.length){stop();return;}
   audio.volume=volume();audio.src=new URL("../audio/quests/"+tracks[i++]+".mp3",import.meta.url).href;
   Promise.resolve(audio.play()).catch(()=>{if(stamp===generation)stop();});
  };
  audio.onended=audio.onerror=next;next();
 };
 replay.onclick=start;
 const replayKey=event=>{if(event.key.toLowerCase()!=="y"||event.repeat||replay.disabled||box.hidden||event.target?.matches?.("input,select,textarea,[contenteditable]"))return;event.preventDefault();start();};
 dialog.addEventListener("keydown",replayKey);
 const visibility=()=>{if(document.hidden)stop();};document.addEventListener("visibilitychange",visibility);
 dialog.addEventListener("close",()=>{stop();document.removeEventListener("visibilitychange",visibility);dialog.removeEventListener("keydown",replayKey);box.remove();},{once:true});
 return {stop,play(ids,readFallback){stop();tracks=availableQuestTracks(ids);fallback=readFallback;box.hidden=!tracks.length&&!canRead();replay.disabled=!enabled;start();}};
}
