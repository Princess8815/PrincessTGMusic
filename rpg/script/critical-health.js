// The same health curve drives the red vignette and effects-volume heartbeat.
export const CRITICAL_HEALTH_THRESHOLD=.25;
export const BEAT_SECONDS=.82;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function criticalHealthLevel(stats){
 const {health,maxHealth}=stats??{};
 if(!Number.isFinite(health)||!Number.isFinite(maxHealth)||health<=0||maxHealth<=0)return 0;
 return clamp(1-health/(maxHealth*CRITICAL_HEALTH_THRESHOLD),0,1);
}
const phase=(time,epoch)=>(((time-epoch)%BEAT_SECONDS)+BEAT_SECONDS)%BEAT_SECONDS;
export function criticalGlow(level,time,epoch=time,reduced=false){
 if(level<=0)return 0;
 const t=phase(time,epoch),envelope=Math.max(Math.exp(-t*10),.64*Math.exp(-Math.abs(t-.16)*19));
 return .16+level*.45+(reduced?.05:envelope*(.05+level*.12));
}
function makeBeat(ctx){
 const rate=ctx.sampleRate,n=Math.round(rate*BEAT_SECONDS),b=ctx.createBuffer(1,n,rate),v=b.getChannelData(0);
 const hit=(t,f,decay)=>t>0&&t<.36
  ? Math.min(1,t*100)*Math.exp(-t*decay)*(Math.sin(Math.PI*2*(f*t-15*t*t))+.23*Math.sin(Math.PI*2*f*2.13*t))
  :0;
 for(let i=0;i<n;i++){const t=i/rate;v[i]=.63*hit(t,52,18)+.44*hit(t-.16,44,22);}
 return b;
}
export class CriticalHeartbeat{
 constructor(audio){this.audio=audio;this.source=null;this.buffer=null;this.gain=null;this.level=0;}
 update(stats,now,allowed=true){
  const level=allowed?criticalHealthLevel(stats):0;
  if(!level){this.stop(stats);return;}
  stats.criticalBeatEpoch??=now;
  const ctx=this.audio.context;
  if(this.audio.hidden||ctx?.state!=="running"||!this.audio.effectsBus)return;
  if(this.ctx!==ctx){this.buffer=null;this.ctx=ctx;}
  if(!this.source){
   this.buffer??=makeBeat(ctx);this.gain=ctx.createGain();this.gain.gain.value=0;
   this.gain.connect(this.audio.effectsBus);
   const source=ctx.createBufferSource();source.buffer=this.buffer;source.loop=true;source.connect(this.gain);
   source.start(ctx.currentTime+.012,phase(now+.012,stats.criticalBeatEpoch));
   this.source=source;
  }
  if(this.level!==level){this.gain.gain.setTargetAtTime(.12+.46*level,ctx.currentTime,.065);this.level=level;}
 }
 stop(stats){
  if(stats)delete stats.criticalBeatEpoch;
  if(this.source){try{this.source.stop();}catch{}this.source.disconnect();this.gain.disconnect();}
  this.source=null;this.gain=null;this.level=0;
 }
}
