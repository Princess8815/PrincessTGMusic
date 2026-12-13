import {Muxer,ArrayBufferTarget} from "https://cdn.jsdelivr.net/npm/mp4-muxer@5.2.2/+esm";
export async function exportOffline({canvas,clips,assets,duration,bitrate,drawAt,cancelled,progress}){
const fps=30,rate=48000,channels=2,frames=Math.ceil(duration*fps),samples=Math.ceil(duration*rate);
const check=()=>{if(cancelled())throw Error("Export cancelled")};
const vc={codec:"avc1.640033",width:canvas.width,height:canvas.height,bitrate,framerate:fps,avc:{format:"avc"},hardwareAcceleration:"prefer-hardware"};
const ac={codec:"mp4a.40.2",sampleRate:rate,numberOfChannels:channels,bitrate:192000};
if(!(await VideoEncoder.isConfigSupported(vc)).supported||!(await AudioEncoder.isConfigSupported(ac)).supported)throw Error("H.264 or AAC offline encoding unsupported on this device");
const mux=new Muxer({target:new ArrayBufferTarget(),video:{codec:"avc",width:canvas.width,height:canvas.height},audio:{codec:"aac",sampleRate:rate,numberOfChannels:channels},fastStart:"in-memory"});
let failure;const ve=new VideoEncoder({output:(chunk,meta)=>mux.addVideoChunk(chunk,meta),error:e=>failure=e}),ae=new AudioEncoder({output:(chunk,meta)=>mux.addAudioChunk(chunk,meta),error:e=>failure=e});
const yieldUI=()=>new Promise(r=>setTimeout(r,0));
const verify=()=>{check();if(failure)throw failure};
try{
ve.configure(vc);ae.configure(ac);
progress("Preparing audio mix…");
const audioClips=clips.filter(c=>assets.some(a=>a.id===c.asset&&a.kind!=="image"));
const offline=new OfflineAudioContext(channels,samples,rate),decoded=new Map();
for(const c of audioClips){verify();const a=assets.find(x=>x.id===c.asset);if(!decoded.has(a.id)){try{decoded.set(a.id,await offline.decodeAudioData(await a.blob.arrayBuffer()))}catch(e){if(a.kind==="video")throw Error("Cannot decode audio from video "+a.name+"; extract its audio separately before offline export.");throw e}}const buffer=decoded.get(a.id),offset=Math.max(0,c.offset||0),d=Math.min(c.duration,buffer.duration-offset,duration-c.start);if(d<=0)continue;const source=offline.createBufferSource(),gain=offline.createGain();source.buffer=buffer;gain.gain.value=c.volume??1;source.connect(gain);gain.connect(offline.destination);source.start(c.start,offset,d)}
const mixed=await offline.startRendering();verify();
for(let i=0;i<samples;i+=1024){verify();const n=Math.min(1024,samples-i),data=new Float32Array(n*channels);for(let ch=0;ch<channels;ch++)data.set(mixed.getChannelData(ch).subarray(i,i+n),ch*n);const frame=new AudioData({format:"f32-planar",sampleRate:rate,numberOfFrames:n,numberOfChannels:channels,timestamp:Math.round(i*1e6/rate),data});try{ae.encode(frame)}finally{frame.close()}if(ae.encodeQueueSize>32)await ae.flush();if(i%(1024*32)===0){progress("Encoding audio "+Math.round(i/samples*100)+"%");await yieldUI()}}
await ae.flush();verify();const started=performance.now();
for(let i=0;i<frames;i++){verify();await drawAt(i/fps);const frame=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/fps),duration:Math.round((i+1)*1e6/fps)-Math.round(i*1e6/fps)});try{ve.encode(frame,{keyFrame:i%60===0})}finally{frame.close()}if(ve.encodeQueueSize>12)await ve.flush();if(i%15===0){const eta=i?Math.ceil((performance.now()-started)/1000*(frames-i)/i):0;progress("Rendering MP4 "+Math.floor(i/frames*100)+"%"+(eta?" · "+eta+"s remaining":""));await yieldUI()}}
await ve.flush();verify();progress("Finalizing MP4…");mux.finalize();return new Blob([mux.target.buffer],{type:"video/mp4"});
}finally{if(ve.state!=="closed")ve.close();if(ae.state!=="closed")ae.close()}
}
