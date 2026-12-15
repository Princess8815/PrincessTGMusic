
import {wav} from "./episode-studio.mjs";
export const MIX_RATE=44100;
export const MIX_LIMIT=MIX_RATE*600;
export const MODEL_IDS=Object.freeze([
 ["eleven_flash_v2_5","Flash v2.5"],
 ["eleven_turbo_v2_5","Turbo v2.5"],
 ["eleven_multilingual_v2","Multilingual v2"]
]);
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const numeric=(x,fallback)=>typeof x==="number"&&Number.isFinite(x)?x:fallback;
const escape=s=>s.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,"\\$&");
export const editsDefault=Object.freeze({start:0,end:null,fadeIn:0,fadeOut:0,gain:1,gap:0});
export function settings(input={}){
 return {
  modelId:MODEL_IDS.some(([id])=>id===input.modelId)?input.modelId:MODEL_IDS[0][0],
  pace:clamp(numeric(input.pace,1),.7,1.2),
  stability:clamp(numeric(input.stability,.5),0,1),
  style:clamp(numeric(input.style,0),0,1)
 };
}
export function readPronunciations(input){
 const terms=[];
 for(const line of String(input??"").split(/\r?\n/)){
  if(!line.trim())continue;
  const at=line.indexOf("=");
  const from=line.slice(0,Math.max(0,at)).trim(), to=at<0?"":line.slice(at+1).trim();
  if(!from||!to||from.length>80||to.length>100)throw Error("Use one word or phrase = spoken spelling per line.");
  if(terms.some(([f])=>f.toLowerCase()===from.toLowerCase()))throw Error("Each pronunciation term can appear only once.");
  terms.push([from,to]);
  if(terms.length>40)throw Error("Use up to 40 pronunciation replacements.");
 }
 return terms.sort((a,b)=>b[0].length-a[0].length);
}
export function spokenText(text,terms=[]){
 if(!terms.length)return String(text??"");
 const byTerm=new Map(terms.map(([from,to])=>[from.toLowerCase(),to]));
 const re=new RegExp("(?<![\\p{L}\\p{N}_])(?:"+terms.map(([from])=>escape(from)).join("|")+")(?![\\p{L}\\p{N}_])","giu");
 return String(text??"").replace(re,m=>byTerm.get(m.toLowerCase())??m);
}
export function takeKey(part,options={},terms=[]){
 const {modelId,pace,stability,style}=settings(options);
 return JSON.stringify([part.voiceId,spokenText(part.text,terms).trim(),modelId,pace,stability,style]);
}
export function normalizeEdits(edit,seconds){
 const limit=clamp(numeric(seconds,600),0,600);
 const start=clamp(numeric(edit?.start,0),0,limit), end=clamp(numeric(edit?.end,limit),start,limit);
 return {
  start,end,fadeIn:clamp(numeric(edit?.fadeIn,0),0,(end-start)/2),fadeOut:clamp(numeric(edit?.fadeOut,0),0,(end-start)/2),
  gain:clamp(numeric(edit?.gain,1),0,2),gap:clamp(numeric(edit?.gap,0),0,30)
 };
}
export function splitEdits(edit,at,seconds){
 const e=normalizeEdits(edit,seconds);
 if(!Number.isFinite(at)||at<=e.start+.01||at>=e.end-.01)throw Error("Split must be inside the trimmed clip.");
 return [{...e,end:at,fadeOut:0,gap:0},{...e,start:at,fadeIn:0}];
}
export function moveRow(rows,index,step){
 const result=[...rows],to=index+step;
 if(index<0||index>=rows.length||to<0||to>=rows.length)return result;
 [result[index],result[to]]=[result[to],result[index]];
 return result;
}
export function buildClipPlan(entries,{rate=MIX_RATE,maxFrames=rate*600}={}){
 let start=0;
 const clips=entries.map(entry=>{
  const size=entry.buffer.length,e=normalizeEdits(entry.edits,size/rate),at=Math.min(size,Math.round(e.start*rate)),end=Math.min(size,Math.round(e.end*rate));
  if(end<=at)throw Error("A clip’s trim leaves nothing to export.");
  const len=end-at, clip={...entry,at,len,offset:start,e};
  start+=len+Math.round(e.gap*rate);
  if(start>maxFrames)throw Error("A script preview can be up to ten minutes.");
  return clip;
 });
 return {clips,length:start,rate,maxFrames};
}
function loudnessMultiplier(a,b,at,n){
 let sum=0,peak=0;
 for(let i=at;i<at+n;i++){sum+=(a[i]**2+b[i]**2)/2;peak=Math.max(peak,Math.abs(a[i]),Math.abs(b[i]));}
 const rms=Math.sqrt(sum/n);
 return rms>1e-5?Math.min(4,.13/rms,.92/peak):1;
}
function addClip(clip,left,right,rate,normalize){
 const a=clip.buffer.getChannelData(0),b=clip.buffer.numberOfChannels>1?clip.buffer.getChannelData(1):a;
 const factor=clip.e.gain*(normalize&&clip.type==="speech"?loudnessMultiplier(a,b,clip.at,clip.len):1);
 const fi=Math.round(clip.e.fadeIn*rate),fo=Math.round(clip.e.fadeOut*rate);
 for(let i=0;i<clip.len;i++){
  const fade=Math.min(1,fi?i/fi:1,fo?(clip.len-i-1)/fo:1),s=i+clip.at,t=i+clip.offset;
  left[t]+=a[s]*factor*fade;right[t]+=b[s]*factor*fade;
 }
}
export function mixClips(entries,{rate=MIX_RATE,normalize=false,bed=null,bedGain=.22,duck=false,maxFrames=rate*600}={}){
 const plan=buildClipPlan(entries,{rate,maxFrames});
 const length=Math.max(plan.length,bed?.length??0);
 if(length<1)throw Error("Add a clip before exporting.");
 if(length>maxFrames)throw Error("A script preview can be up to ten minutes.");
 const left=new Float32Array(length),right=new Float32Array(length);
 for(const clip of plan.clips)addClip(clip,left,right,rate,normalize);
 if(bed){
  const a=bed.getChannelData(0),b=bed.numberOfChannels>1?bed.getChannelData(1):a;
  const speech=plan.clips.filter(x=>x.type==="speech"), ramp=Math.max(1,Math.round(rate*.12));
  let j=0;
  for(let i=0;i<a.length;i++){
   while(j<speech.length&&i>=speech[j].offset+speech[j].len+ramp)j++;
   const clip=speech[j],next=speech[j+1];
   const attenuation=duck?[clip,next].filter(Boolean).reduce((acc,s)=>{
    const distance=Math.max(s.offset-i,0,i-(s.offset+s.len-1));
    return Math.min(acc,.28+.72*clamp(distance/ramp,0,1));
   },1):1;
   const volume=clamp(numeric(bedGain,.22),0,1)*attenuation;
   left[i]+=a[i]*volume;right[i]+=b[i]*volume;
  }
 }
 let peak=1;
 for(let i=0;i<length;i++)peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
 if(peak>1)for(let i=0;i<length;i++){left[i]/=peak;right[i]/=peak;}
 return {length,numberOfChannels:2,getChannelData:i=>i===0?left:right};
}
export function editedWav(entries,options={}){
 const rate=options.rate??MIX_RATE;
 return wav([mixClips(entries,{...options,rate})],rate,0);
}

