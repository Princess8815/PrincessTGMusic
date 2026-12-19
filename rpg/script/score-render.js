import {scoreEvents,BEAT,LOOP_SECONDS,SAMPLE_RATE} from "./willowfin-score.js?v=loom-combat-2";

const TAU=2*Math.PI,LIMIT=Math.round(LOOP_SECONDS*SAMPLE_RATE),sr=SAMPLE_RATE;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function random(seed){
 let v=seed|0;return ()=>{v=(Math.imul(v,1664525)+1013904223)|0;return (v>>>0)/4294967296-.5;};
}
// Guitar carries a vibrating string modeled by a fractional delay loop.
// Piano, bowed strings and woodwind use measured-style harmonic envelopes,
// subtle human drift, and short shaped noise instead of exposed square waves.
function instrument(kind,n,seconds){
 const out=new Float32Array(Math.round((seconds+.42)*sr)),f=440*2**((n-69)/12),rand=random(n*12991+seconds*4700+kind.length*857);
 const period=sr/f,N=Math.ceil(period),delay=new Float32Array(N);let lp=0,phase=0;
 if(kind==="guitar"){
  for(let i=0;i<N;i++){lp=.59*lp+rand()*.87;delay[i]=lp+Math.sin(i*TAU/N)*.19;}
 }
 lp=0;let previous=0;
 for(let i=0;i<out.length;i++){
  const t=i/sr,release=Math.max(0,t-seconds),p=TAU*f*t;
  let signal=0,attack=.009,tail=.11;
  if(kind==="guitar"){
   const k=i%N,k2=(k+1)%N,mix=N-period;
   signal=delay[k];delay[k]=(delay[k]*(1-mix)*.92+delay[k2]*mix*.92+(delay[k]+previous)*.04)*.9962;
   previous=signal;
   signal=signal*1.9+(signal-lp)*.44;lp+=.22*(signal-lp);
  }else if(kind==="keys"){
   signal=(Math.sin(p)+.48*Math.sin(p*2.001)*Math.exp(-t*2.1)+.19*Math.sin(p*3.009)*Math.exp(-t*4.1)+
    .105*Math.sin(p*4.022)*Math.exp(-t*6)+.027*Math.sin(p*7.12)*Math.exp(-t*15))*Math.exp(-t*.92)*.66;
   attack=.006;tail=.15;
  }else if(kind==="wood"){
   phase+=TAU*f/sr*(1+.0036*Math.sin(TAU*4.85*t)+.0018*Math.sin(TAU*1.1*t));
   lp+=.17*(rand()-lp);signal=.79*Math.sin(phase)+.20*Math.sin(2*phase)+.085*Math.sin(3*phase)+.10*lp;
   signal*=.87+.13*Math.sin(TAU*1.6*t);attack=.098;tail=.107;
  }else if(kind==="bow"){
   phase+=TAU*f/sr*(1+.0029*Math.sin(TAU*4.1*t+n));
   signal=(Math.sin(phase)+.31*Math.sin(phase*2)+.14*Math.sin(phase*3)+.07*Math.sin(phase*4)+.025*Math.sin(phase*5)+.31*Math.sin(p*.997))*.58;
   attack=.28;tail=.14;
  }else if(kind==="bass"){
   signal=(.83*Math.sin(p)+.39*Math.sin(p*2)*Math.exp(-t*3.4)+.17*Math.sin(p*3)*Math.exp(-t*7))*Math.exp(-t*.96);
   attack=.017;tail=.09;
  }else if(kind==="riff"){
   const snap=Math.exp(-t*18);
   const raw=Math.sin(p)+.37*Math.sin(p*1.997)+.18*Math.sin(p*3.006)+.14*Math.sin(p*4)+.1*Math.sin(p*5.01)+rand()*.18*snap;
   const drive=Math.tanh((2.25+snap*1.45)*raw);lp+=.41*(drive-lp);
   signal=(.69*lp+.71*(drive-lp))*Math.exp(-t*4.2);
   attack=.004;tail=.052;
  }else if(kind==="snare"){
   const noise=rand();lp+=.23*(noise-lp);
   signal=(.85*(noise-lp)*Math.exp(-t*18)+.44*Math.sin(p*.69)*Math.exp(-t*33))*(.78+.22*Math.cos(p*2.3));
   attack=.0035;tail=.033;
  }else if(kind==="hat"){
   const noise=rand();lp+=.63*(noise-lp);
   signal=(1.38*(noise-lp)+.095*Math.sin(p*8.89)+.07*Math.sin(p*11.18))*Math.exp(-t*(n<50?7.8:23));
   attack=.003;tail=.03;
  }else if(kind==="nebula"){
   const swell=.79+.21*Math.sin(TAU*.39*t+n),shift=.004*Math.sin(TAU*.38*t);
   signal=(.52*Math.sin(p*(1+shift))+.31*Math.sin(p*.996)+.16*Math.sin(p*1.502)+.095*Math.sin(p*2.01)+.04*Math.sin(p*3.005))*swell;
   attack=.46;tail=.17;
  }else if(kind==="glass"){
   signal=(.61*Math.sin(p)*Math.exp(-t*1.8)+.24*Math.sin(p*2.013)*Math.exp(-t*3.6)+
    .14*Math.sin(p*3.67)*Math.exp(-t*5.5)+.091*Math.sin(p*5.14)*Math.exp(-t*8.8))*(.84+.16*Math.cos(TAU*2.7*t));
   attack=.027;tail=.18;
  }else if(kind==="drum"){
   lp+=.13*(rand()-lp);signal=(.87*Math.sin(TAU*(f*.72*t+38*(1-Math.exp(-t*24))/24))+.24*lp)*Math.exp(-t*13);
   attack=.005;tail=.02;
  }
  const fade=Math.min(1,t/attack)*Math.exp(-release/tail);
  out[i]=signal*fade*(1-clamp((release-.28)/.14,0,1));
 }
 return out;
}
export function renderScore(mode){
 const left=new Float32Array(LIMIT),right=new Float32Array(LIMIT),memo=new Map();
 for(const e of scoreEvents(mode)){
  const len=e.len*BEAT,stamp=e.kind+e.n+":"+len;
  if(!memo.has(stamp))memo.set(stamp,instrument(e.kind,e.n,len));
  const wave=memo.get(stamp),pan=(clamp(e.pan,-1,1)+1)*Math.PI/4;
  const l=Math.cos(pan)*e.v,r=Math.sin(pan)*e.v,o=Math.round(e.beat*BEAT*sr);
  for(let i=0;i<wave.length;i++){
   const a=o+i,j=a>=LIMIT?a-LIMIT:a;
   left[j]+=wave[i]*l;right[j]+=wave[i]*r;
  }
 }
 // Small diffuse cross-channel echoes wrapped across the loop seam.
 const dryL=left.slice(),dryR=right.slice(),d=Math.round(sr*.126),d2=Math.round(sr*.192),d3=Math.round(sr*.318);
 let peak=0;
 for(let i=0;i<LIMIT;i++){
  const j=(i+LIMIT-d)%LIMIT,k=(i+LIMIT-d2)%LIMIT,m=(i+LIMIT-d3)%LIMIT;
  left[i]+=.144*dryR[j]+.102*dryL[k]+.055*dryR[m];
  right[i]+=.144*dryL[j]+.102*dryR[k]+.055*dryL[m];
  peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
 }
 const level=({title:.52,village:.49,interior:.39,night:.33,cave:.35,loom:.38,cosmic:.4,combat:.74,cosmicCombat:.74,boss:.78})[mode];
 for(let i=0;i<LIMIT;i++){left[i]*=level/peak;right[i]*=level/peak;}
 return {left,right};
}
