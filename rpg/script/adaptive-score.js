import {SAMPLE_RATE,LOOP_SECONDS,SCORE_MODES,isCombatScoreMode} from "./willowfin-score.js?v=loom-combat-2";

// Keep the same song time across scene changes, and share the existing
// music volume bus. A worker renders only the requested arrangement.
export class AdaptiveScore {
 constructor(context,bus,{createWorker=()=>new Worker(new URL("./score-worker.js?v=loom-combat-2",import.meta.url),{type:"module"})}={}){
  this.context=context;this.bus=bus;this.createWorker=createWorker;
  this.cache=new Map();this.failed=new Set();this.desired=null;
  this.pending=null;this.current=null;this.transport=null;
 }
 update(mode){
  if(!SCORE_MODES.includes(mode)||this.context.state!=="running")return;
  const now=this.context.currentTime;
  if(this.desired!==mode){this.desired=mode;this.requestedAt=now;}
  if(this.current?.mode===mode){
   if(mode==="cosmic"&&!this.pending&&!this.cache.has("cosmicCombat")&&!this.failed.has("cosmicCombat"))this.load("cosmicCombat");
   return;
  }
  if(this.failed.has(mode))return;
  const buffer=this.cache.get(mode);
  if(!buffer){if(!this.pending)this.load(mode);return;}
  const delay=this.current ? (isCombatScoreMode(mode) ? 0 : .46) : 0;
  if(now-this.requestedAt<delay)return;
  this.cache.delete(mode);this.cache.set(mode,buffer);
  this.start(mode,buffer,now);
 }
 load(mode){
  this.pending=mode;
  const deliver=({mode:result,error,left,right})=>{
   if(this.pending!==mode||result!==mode)return;
   this.pending=null;
   if(error||!left?.length||left.length!==right?.length){this.failed.add(mode);return;}
   try{
    const buffer=this.context.createBuffer(2,left.length,SAMPLE_RATE);
    buffer.copyToChannel(left,0);buffer.copyToChannel(right,1);
    if(this.cache.size===3)this.cache.delete(this.cache.keys().next().value);
    this.cache.set(mode,buffer);
   }catch{this.failed.add(mode);}
  };
  try{
   if(!this.worker){
    this.worker=this.createWorker();
    this.worker.onmessage=({data})=>deliverForWorker(this,data);
    this.worker.onerror=()=>{
     const job=this.workerJob;this.worker?.terminate();this.worker=null;
     if(job){this.workerJob=null;this.fallback(...job);}
    };
   }
   this.workerJob=[mode,deliver];
   this.worker.postMessage(mode);
  }catch{
   this.worker?.terminate();this.worker=null;this.workerJob=null;
   this.fallback(mode,deliver);
  }
 }
 async fallback(mode,deliver){
  try{
   // Some browser policies disallow module workers. Render after yielding.
   const {renderScore}=await import("./score-render.js?v=loom-combat-2");
   await new Promise(r=>setTimeout(r,0));
   deliver({mode,...renderScore(mode)});
  }catch(error){deliver({mode,error});}
 }
 // Used by branches whose in-world music still has its own scheduler.
 fadeOut(){
  this.desired=null;
  if(!this.current)return;
  const old=this.current,at=this.context.currentTime,fade=.33;
  this.current=null;this.transport=null;
  const oldLevel=Math.max(0,Math.min(1,(at-old.at)/old.fade));
  old.level.gain.cancelScheduledValues(at);
  old.level.gain.setValueAtTime(oldLevel,at);
  old.level.gain.linearRampToValueAtTime(0,at+fade);
  old.source.stop(at+fade+.02);
 }
 start(mode,buffer,now){
  const ctx=this.context,at=now+.025,fade=isCombatScoreMode(mode) ? .20 : this.current?1.35:.64,
   source=ctx.createBufferSource(),level=ctx.createGain();
  source.buffer=buffer;source.loop=true;source.connect(level);level.connect(this.bus);
  source.onended=()=>{source.disconnect();level.disconnect();};
  level.gain.setValueAtTime(0,at);
  level.gain.linearRampToValueAtTime(1,at+fade);
  if(this.transport===null)this.transport=at;
  source.start(at,((at-this.transport)%LOOP_SECONDS+LOOP_SECONDS)%LOOP_SECONDS);
  if(this.current){
   const old=this.current,oldLevel=Math.max(0,Math.min(1,(at-old.at)/old.fade));
   old.level.gain.cancelScheduledValues(at);
   old.level.gain.setValueAtTime(oldLevel,at);
   old.level.gain.linearRampToValueAtTime(0,at+fade);
   old.source.stop(at+fade+.02);
  }
  this.current={mode,source,level,at,fade};
 }
}
function deliverForWorker(score,data){
 const job=score.workerJob;
 if(job?.[0]!==data?.mode)return;
 score.workerJob=null;
 job[1](data);
}
