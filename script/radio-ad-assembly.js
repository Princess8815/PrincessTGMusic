// Sequential, browser-local commercial authoring. No playback or uploads here.
export const AD_SAMPLE_RATE=44100,AD_MAX_SECONDS=90,AD_MAX_PIECES=40;
export function normalizeAdPcm({sampleRate,channels}){
 if(!Number.isFinite(sampleRate)||sampleRate<8000||sampleRate>192000||!Array.isArray(channels)||![1,2].includes(channels.length)||!channels.every(c=>c instanceof Float32Array&&c.length>0&&c.length===channels[0].length))throw Error("Only valid mono or stereo audio is supported.");
 const frames=Math.max(1,Math.round(channels[0].length*AD_SAMPLE_RATE/sampleRate));
 if(frames>AD_MAX_SECONDS*AD_SAMPLE_RATE)throw Error("The audio piece is longer than 90 seconds.");
 const resampled=channels.map(input=>{
  const out=new Float32Array(frames);
  for(let i=0;i<frames;i++){const at=Math.min(input.length-1,i*sampleRate/AD_SAMPLE_RATE),a=Math.floor(at),b=Math.min(input.length-1,a+1),mix=at-a,x=input[a]*(1-mix)+input[b]*mix;out[i]=Number.isFinite(x)?Math.max(-1,Math.min(1,x)):0;}
  return out;
 });
 return {sampleRate:AD_SAMPLE_RATE,channels:resampled,frames,durationSeconds:frames/AD_SAMPLE_RATE};
}
export function adAssemblyFrames(parts){
 if(!Array.isArray(parts)||parts.length>AD_MAX_PIECES)throw Error("Use at most 40 audio pieces.");
 let sum=0;
 for(const part of parts){
  if(part.sampleRate!==AD_SAMPLE_RATE||!Number.isInteger(part.frames)||part.frames<1||!Array.isArray(part.channels)||![1,2].includes(part.channels.length)||!part.channels.every(c=>c instanceof Float32Array&&c.length===part.frames))throw Error("Invalid decoded audio piece.");
  sum+=part.frames;if(sum>AD_SAMPLE_RATE*AD_MAX_SECONDS)throw Error("The assembled commercial must be 90 seconds or less.");
 }
 return sum;
}
export function assembleAdWav(parts){
 const frames=adAssemblyFrames(parts);
 if(frames<AD_SAMPLE_RATE)throw Error("The finished commercial must be at least one second.");
 const bytes=frames*4,buffer=new ArrayBuffer(44+bytes),v=new DataView(buffer);
 const write=(at,str)=>{for(let i=0;i<str.length;i++)v.setUint8(at+i,str.charCodeAt(i));};
 write(0,"RIFF");v.setUint32(4,36+bytes,true);write(8,"WAVE");write(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,AD_SAMPLE_RATE,true);v.setUint32(28,AD_SAMPLE_RATE*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);write(36,"data");v.setUint32(40,bytes,true);
 let at=44;
 const pcm=x=>{const n=Number.isFinite(x)?Math.max(-1,Math.min(1,x)):0;return Math.round(n<0?n*32768:n*32767);};
 for(const part of parts){const left=part.channels[0],right=part.channels[1]??left;
  for(let i=0;i<part.frames;i++){v.setInt16(at,pcm(left[i]),true);v.setInt16(at+2,pcm(right[i]),true);at+=4;}
 }
 return {blob:new Blob([buffer],{type:"audio/wav"}),durationSeconds:frames/AD_SAMPLE_RATE};
}
export async function decodeAdAudio(blob){
 if(!blob||!Number.isFinite(blob.size)||blob.size<=0||blob.size>100*1024*1024)throw Error("Select a readable audio file under 100 MB.");
 const context=new AudioContext({sampleRate:AD_SAMPLE_RATE});
 try{
  const audio=await context.decodeAudioData(await blob.arrayBuffer());
  return normalizeAdPcm({sampleRate:audio.sampleRate,channels:Array.from({length:audio.numberOfChannels},(_,i)=>audio.getChannelData(i))});
 }finally{await context.close();}
}
