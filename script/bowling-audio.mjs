// User-supplied bowling announcer clips, indexed by the on-screen announcement.
export const ANNOUNCER_INDEX=Object.freeze({
 "strike":1,"double":2,"turkey":3,"hambone":4,"five-bagger":5,"six-pack":6,
 "seven-bagger":7,"eight-bagger":8,"nine-bagger":9,"ten-bagger":10,"eleven-bagger":11,
 "perfect game":12,"spare":13,"open frame":14,"split":15
});
const CLIP_MS=[0,1123,980,1077,1079,1243,1146,1329,1108,1258,1185,1343,1561,1146,2197,3152];
const clipURL=n=>new URL("../assets/bowling/announcer/"+String(n).padStart(2,"0")+".mp3",import.meta.url).href;
export function bowlingAudio(){
 let ctx,enabled=true,roll=null,lastHit=0,voice=null,voiceToken=0,voiceSource=null,voicePrimed=false,primePending=false;
 const bytes=new Map(),buffers=new Map(),fallbackClips=new Map();
 // Preload recorded MP3s; play decoded audio through the context unlocked by a gesture.
 function prepareVoice(){
  if(typeof fetch!=="function")return;
  for(const n of new Set(Object.values(ANNOUNCER_INDEX))){
   if(bytes.has(n))continue;
   const request=fetch(clipURL(n),{cache:"force-cache"}).then(r=>{if(!r.ok)throw Error("Announcer HTTP "+r.status);return r.arrayBuffer();}).catch(()=>{bytes.delete(n);return null;});
   bytes.set(n,request);
  }
 }
 function decoded(n){
  if(!ctx)return Promise.resolve(null);
  if(buffers.has(n))return buffers.get(n);
  prepareVoice();const pending=bytes.get(n);if(!pending)return Promise.resolve(null);
  const target=ctx;
  const promise=pending.then(data=>data?new Promise((resolve,reject)=>{const result=target.decodeAudioData(data.slice(0),resolve,reject);if(result?.then)result.then(resolve,reject);}):null).catch(()=>null).then(buffer=>{if(!buffer)buffers.delete(n);return buffer;});
  buffers.set(n,promise);return promise;
 }
 function stopVoice(){
  voiceToken++;
  if(voiceSource){const source=voiceSource;voiceSource=null;try{source.stop();}catch{}try{source.disconnect();}catch{}}
  if(voice){voice.pause();try{voice.currentTime=0;}catch{}voice=null;}
 }
 function unlock(){
  if(!enabled)return;prepareVoice();
  try{
   const Context=globalThis.AudioContext||globalThis.webkitAudioContext;
   if(!Context)return;
   ctx??=new Context();
   if(ctx.state!=="running"&&ctx.state!=="closed")void Promise.resolve(ctx.resume()).catch(()=>{});
   if(!voicePrimed&&!primePending){
    // A silent sample scheduled from the gesture also unlocks older Safari.
    const source=ctx.createBufferSource();source.buffer=ctx.createBuffer(1,1,ctx.sampleRate);source.connect(ctx.destination);source.onended=()=>{source.disconnect();primePending=false;voicePrimed=ctx.state==="running";};source.start(0);primePending=true;
    if(ctx.state!=="running")primePending=false;
   }
   for(const n of bytes.keys())void decoded(n);
  }catch{}
 }
 function playFallback(n,token,otherwise){
  if(!enabled||token!==voiceToken)return;
  if(typeof Audio!=="function"){otherwise();return;}
  let clip=fallbackClips.get(n);
  if(!clip){clip=new Audio();clip.preload="auto";clip.src=clipURL(n);fallbackClips.set(n,clip);}
  voice=clip;clip.volume=.95;
  try{clip.currentTime=0;void Promise.resolve(clip.play()).catch(()=>{if(token===voiceToken&&enabled){voice=null;otherwise();}});}
  catch{if(token===voiceToken&&enabled){voice=null;otherwise();}}
 }
 function playRecorded(n,token,otherwise){
  if(!ctx||ctx.state==="closed"){playFallback(n,token,otherwise);return;}
  if(ctx.state!=="running")void Promise.resolve(ctx.resume()).catch(()=>{});
  void decoded(n).then(buffer=>{
   if(!enabled||token!==voiceToken)return;
   if(!buffer||ctx.state!=="running"){playFallback(n,token,otherwise);return;}
   try{
    const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;gain.gain.value=.95;source.connect(gain).connect(ctx.destination);voiceSource=source;
    source.onended=()=>{if(voiceSource===source)voiceSource=null;source.disconnect();gain.disconnect();};source.start();
   }catch{playFallback(n,token,otherwise);}
  }).catch(()=>{if(enabled&&token===voiceToken)playFallback(n,token,otherwise);});
 }
 function noise(seconds,frequency,gain,when=0,loop=false){
  if(!ctx||!enabled)return null;
  const n=Math.ceil(ctx.sampleRate*seconds),buffer=ctx.createBuffer(1,n,ctx.sampleRate),data=buffer.getChannelData(0);
  for(let i=0;i<n;i++)data[i]=Math.random()*2-1;
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),volume=ctx.createGain(),t=ctx.currentTime+when;
  source.buffer=buffer;source.loop=loop;filter.type="lowpass";filter.frequency.value=frequency;volume.gain.setValueAtTime(gain,t);
  if(!loop)volume.gain.exponentialRampToValueAtTime(.0001,t+seconds);
  source.connect(filter).connect(volume).connect(ctx.destination);source.start(t);if(!loop)source.stop(t+seconds);
  source.onended=()=>{source.disconnect();filter.disconnect();volume.disconnect();};return {source,filter,volume};
 }
 function tone(freq,seconds,gain,delay=0,type="sine"){
  if(!ctx||!enabled)return;const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.0001,t+seconds);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+seconds);o.onended=()=>{o.disconnect();g.disconnect();};
 }
 function stop(){if(roll){const r=roll;roll=null;try{r.volume.gain.setTargetAtTime(.0001,ctx.currentTime,.04);r.source.stop(ctx.currentTime+.2);}catch{}}}
 return {unlock,prepareVoice,stop,stopVoice,setEnabled(v){enabled=v;if(!v){stop();stopVoice();}},launch(){unlock();stop();noise(.18,240,.15);tone(65,.15,.09);roll=noise(1,150,.11,0,true);},speed(v){if(roll&&ctx){roll.filter.frequency.setTargetAtTime(95+v*19,ctx.currentTime,.08);roll.volume.gain.setTargetAtTime(Math.min(.12,v*.014),ctx.currentTime,.08);}},impact(force){if(!ctx||!enabled||ctx.currentTime-lastHit<.025)return;lastHit=ctx.currentTime;const g=Math.min(.24,.045+force*.012);noise(.22,2100,g);tone(160+Math.random()*170,.09,g*.35);},gutter(){noise(.35,330,.14);tone(78,.23,.07);},result(kind){if(kind==="strike"||kind==="spare"){const notes=kind==="strike"?[392,494,587,784]:[392,494,587];notes.forEach((f,i)=>tone(f,.3,.065,i*.095,"triangle"));}else if(kind==="open"||kind==="split"){[330,247,165].forEach((f,i)=>tone(f,.36,.075,i*.13,"triangle"));}},announce(label,kind){const n=ANNOUNCER_INDEX[String(label).trim().toLowerCase()];const duration=Math.max(2600,(CLIP_MS[n]??0)+250);if(!enabled)return duration;prepareVoice();stopVoice();const token=voiceToken;if(!n){this.result(kind);return duration;}playRecorded(n,token,()=>this.result(kind));return duration;}};
}
