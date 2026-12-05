// User-supplied bowling announcer clips, indexed by the on-screen announcement.
export const ANNOUNCER_INDEX=Object.freeze({
 "strike":1,"double":2,"turkey":3,"hambone":4,"five-bagger":5,"six-pack":6,
 "seven-bagger":7,"eight-bagger":8,"nine-bagger":9,"ten-bagger":10,"eleven-bagger":11,
 "perfect game":12,"spare":13,"split":14,"open frame":15
});
const CLIP_MS=[0,1123,980,1077,1079,1243,1146,1329,1108,1258,1185,1343,1561,1146,2197,3152];
const clipURL=n=>new URL("../assets/bowling/announcer/"+String(n).padStart(2,"0")+".mp3",import.meta.url).href;
export function bowlingAudio(){
 let ctx,enabled=true,roll=null,lastHit=0,voice=null,voiceToken=0;
 const clips=new Map();
 function prepareVoice(){if(clips.size||typeof Audio!=="function")return;for(const n of new Set(Object.values(ANNOUNCER_INDEX))){const clip=new Audio();clip.preload="auto";clip.src=clipURL(n);clips.set(n,clip);}}
 function stopVoice(){voiceToken++;if(voice){voice.pause();try{voice.currentTime=0;}catch{}voice=null;}}
 function unlock(){prepareVoice();try{ctx??=new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==="suspended")void ctx.resume().catch(()=>{});}catch{}}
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
 return {unlock,stop,stopVoice,setEnabled(v){enabled=v;if(!v){stop();stopVoice();}},launch(){unlock();stop();noise(.18,240,.15);tone(65,.15,.09);roll=noise(1,150,.11,0,true);},speed(v){if(roll&&ctx){roll.filter.frequency.setTargetAtTime(95+v*19,ctx.currentTime,.08);roll.volume.gain.setTargetAtTime(Math.min(.12,v*.014),ctx.currentTime,.08);}},impact(force){if(!ctx||!enabled||ctx.currentTime-lastHit<.025)return;lastHit=ctx.currentTime;const g=Math.min(.24,.045+force*.012);noise(.22,2100,g);tone(160+Math.random()*170,.09,g*.35);},gutter(){noise(.35,330,.14);tone(78,.23,.07);},result(kind){if(kind==="strike"||kind==="spare"){const notes=kind==="strike"?[392,494,587,784]:[392,494,587];notes.forEach((f,i)=>tone(f,.3,.065,i*.095,"triangle"));}else if(kind==="open"||kind==="split"){[330,247,165].forEach((f,i)=>tone(f,.36,.075,i*.13,"triangle"));}},announce(label,kind){const n=ANNOUNCER_INDEX[String(label).trim().toLowerCase()];const duration=Math.max(2600,(CLIP_MS[n]??0)+250);if(!enabled)return duration;prepareVoice();stopVoice();const token=voiceToken,clip=clips.get(n);if(!clip){this.result(kind);return duration;}voice=clip;clip.volume=.95;try{clip.currentTime=0;void clip.play().catch(e=>{if(token!==voiceToken||!enabled)return;voice=null;console.warn("Bowling announcer clip unavailable",clip.src,e);this.result(kind);});}catch(e){if(token===voiceToken){voice=null;this.result(kind);}}return duration;}};
}
