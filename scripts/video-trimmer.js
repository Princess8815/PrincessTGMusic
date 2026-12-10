import {trimBounds} from "./audio-trimmer.js";
import {writeRecordingZip,downloadRecordingZip} from "./recording-zip.js";
// Local video processing using browser playback and encoding. Never exports audio in place of video.
export function videoRanges(start,end,seconds){
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||!(seconds>0))return [];
 const ranges=[];for(let a=start;a<end-.001;a+=seconds)ranges.push([a,Math.min(a+seconds,end)]);return ranges;
}
const make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
const clean=name=>name.replace(/\.[^.]+$/,"").replace(/[^a-zA-Z0-9_-]+/g,"_").slice(0,100)||"video";
const stamp=()=>new Date().toISOString().replace(/[:.]/g,"-");
const waitEvent=(el,event,timeout=20000)=>new Promise((resolve,reject)=>{let timer;const done=(e)=>{clearTimeout(timer);el.removeEventListener(event,done);el.removeEventListener("error",fail);resolve(e);};const fail=()=>{clearTimeout(timer);el.removeEventListener(event,done);el.removeEventListener("error",fail);reject(Error("Could not load or seek video."));};el.addEventListener(event,done,{once:true});el.addEventListener("error",fail,{once:true});timer=setTimeout(fail,timeout);});
async function seek(video,seconds){if(Math.abs(video.currentTime-seconds)<.015){if(video.readyState<2)await waitEvent(video,"loadeddata");return;}const ready=waitEvent(video,"seeked");video.currentTime=seconds;await ready;}
async function videoDuration(video,hint){
 if(Number.isFinite(video.duration)&&video.duration>0)return video.duration;
 if(Number.isFinite(hint)&&hint>0)return hint;
 // Some MediaRecorder WebM files omit a duration header.
 await seek(video,1e10);const duration=Number.isFinite(video.duration)?video.duration:video.currentTime;await seek(video,0);
 if(!Number.isFinite(duration)||duration<=0||duration>=1e9)throw Error("Video duration unavailable. Use a finalized recorder clip.");return duration;
}
export function chooseMime(supported=type=>MediaRecorder.isTypeSupported(type)){return ["video/mp4;codecs=avc1.42001E,mp4a.40.2","video/mp4;codecs=avc1.4D4028,mp4a.40.2","video/mp4"].find(supported)??"";}
async function encodeClip(video,stream,canvas,ctx,start,end,mime,progress){
 await seek(video,start);const draw=()=>{if(video.readyState>=2)ctx.drawImage(video,0,0,canvas.width,canvas.height);};draw();
 const options={videoBitsPerSecond:Math.min(12000000,Math.max(2500000,canvas.width*canvas.height*4)),audioBitsPerSecond:192000};if(mime)options.mimeType=mime;
 const recorder=new MediaRecorder(stream,options),chunks=[];let stopped=false,frame=0,timer=0,watch=0,last=video.currentTime,lastAdvance=performance.now(),failure=null;
 return new Promise((resolve,reject)=>{
  const finish=(error)=>{if(stopped)return;stopped=true;failure=error??null;video.pause();clearInterval(timer);clearInterval(watch);if(frame&&video.cancelVideoFrameCallback)video.cancelVideoFrameCallback(frame);video.removeEventListener("ended",onEnd);video.removeEventListener("error",onError);if(recorder.state!=="inactive"){try{recorder.stop();}catch(e){reject(e);}}else reject(failure??Error("Encoder stopped unexpectedly."));};
  const onEnd=()=>finish(),onError=()=>finish(Error("Video playback failed."));
  const update=()=>{if(stopped)return;try{if(video.currentTime>=end-.015||video.ended){finish();return;}draw();progress(video.currentTime);}catch(e){finish(e);}};
  const next=()=>{if(stopped)return;update();if(!stopped)frame=video.requestVideoFrameCallback(next);};
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onerror=e=>finish(e.error??Error("Video encoder failed."));recorder.onstop=()=>{if(failure){reject(failure);return;}const type=recorder.mimeType||chunks[0]?.type||mime;if(!/^video\/mp4(?:;|$)/i.test(type)){reject(Error("The browser did not produce an MP4 video."));return;}const blob=new Blob(chunks,{type});if(!blob.size){reject(Error("No video data was encoded."));return;}resolve(blob);};
  video.addEventListener("ended",onEnd);video.addEventListener("error",onError);
  try{recorder.start(1000);if(video.requestVideoFrameCallback)frame=video.requestVideoFrameCallback(next);timer=setInterval(update,40);watch=setInterval(()=>{if(video.currentTime>last+.01){last=video.currentTime;lastAdvance=performance.now();}else if(performance.now()-lastAdvance>30000)finish(Error("Video playback stalled. Keep the recorder tab visible."));},1000);video.play().catch(finish);}catch(e){finish(e);}
 });
}
async function sourceBounds(item,duration,db,AC){
 if(!db)return {start:0,end:duration,note:"Full video; no silence trimming"};
 let ctx;try{ctx=new AC({sampleRate:16000});const audio=await ctx.decodeAudioData(await (item.audioBlob??item.blob).arrayBuffer()),channels=Array.from({length:audio.numberOfChannels},(_,i)=>audio.getChannelData(i)),q=trimBounds(channels,audio.sampleRate,db);
  if(q.silent)return {start:0,end:duration,note:"Silent video kept in full"};
  // Do not remove video outside the separately captured audio track by mistake.
  if(Math.abs(audio.duration-duration)>2)return {start:0,end:duration,note:"Audio/video lengths differ; full video preserved"};
  return {start:q.start/audio.sampleRate,end:Math.min(duration,q.end/audio.sampleRate),note:"Quiet beginning/end trimmed"};
 }catch{return {start:0,end:duration,note:"Audio analysis unavailable; full video preserved"};}finally{await ctx?.close().catch(()=>{});}
}
export function mountVideoTrimmer(parent,{recordings=()=>[]}={}){
 const root=make("section");root.className="audio-trimmer";root.append(make("h3","Video trimmer & ZIP export"),make("p","Split gameplay videos into shorter MP4 clips, with picture and sound together. Original recordings are kept. Processing is local and re-encodes at playback speed; keep this tab open."));
 const files=make("input");files.type="file";files.accept="video/*,.webm,.mp4";files.multiple=true;const upload=make("label","Import video files ");upload.append(files);root.append(upload);
 const list=make("div");list.className="audio-trimmer-recordings";root.append(list);
 function refresh(){const selected=new Map([...list.querySelectorAll("input")].map(b=>[b._clip.name,b.checked]));list.replaceChildren();const entries=recordings().filter(e=>e.blob.type.startsWith("video/")).sort((a,b)=>a.name.localeCompare(b.name));if(!entries.length)return;list.append(make("strong","Select original gameplay videos"));for(const e of entries){const l=make("label"),b=make("input");b.type="checkbox";b.checked=selected.get(e.name)??true;b._clip=e;l.append(b,document.createTextNode(e.name));list.append(l);}}
 const field=(label,opts,def)=>{const l=make("label",label+" "),s=make("select");for(const [v,n] of opts){const o=make("option",n);o.value=v;s.append(o);}s.value=def;l.append(s);root.append(l);return s;};
 const length=field("Maximum clip length",[[15,"15 seconds"],[30,"30 seconds"],[60,"1 minute"],[120,"2 minutes"],[300,"5 minutes"]],120);
 const height=field("Output quality",[[720,"Up to 720p"],[1080,"Up to 1080p"],[2160,"Original size up to 4K"]],720);
 const threshold=field("Trim quiet edges (optional)",[[0,"Keep entire video"],[-55,"Gentle (-55 dB)"],[-45,"Normal (-45 dB)"],[-35,"Strong (-35 dB)"]],0);
 const status=make("p");status.setAttribute("role","status");const run=make("button","Split/trim MP4 videos & download ZIP");run.type="button";let preview=make("video");preview.playsInline=true;preview.hidden=true;preview.style.cssText="width:100%;max-height:220px;background:#10191c;object-fit:contain;";root.append(run,status,preview);parent.append(root);refresh();
 run.onclick=async()=>{
  if(run.disabled)return;const inputs=[...files.files].map(f=>({blob:f,name:f.name})).concat([...list.querySelectorAll("input:checked")].map(b=>b._clip)).sort((a,b)=>a.name.localeCompare(b.name));
  if(!inputs.length){status.textContent="Select at least one original gameplay video.";return;}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC||typeof MediaRecorder==="undefined"||!HTMLCanvasElement.prototype.captureStream){status.textContent="Video trimming is not supported in this browser. Use Chrome or Edge.";return;}
  run.disabled=true;let audioCtx,source,handle;const results=[],manifest=[],failed=[],zipName="starlight-video-clips-"+stamp()+".zip";
  try{
   // Resume in the click gesture, before the file picker or other awaits.
   audioCtx=new AC();const resumed=audioCtx.resume();if(window.showSaveFilePicker)handle=await window.showSaveFilePicker({suggestedName:zipName,types:[{description:"ZIP of video clips",accept:{"application/zip":[".zip"]}}]});await resumed;
   const replacement=make("video");replacement.playsInline=true;replacement.style.cssText=preview.style.cssText;preview.replaceWith(replacement);preview=replacement;source=audioCtx.createMediaElementSource(preview);const dest=audioCtx.createMediaStreamDestination();source.connect(dest);preview.hidden=false;
   const mime=chooseMime(),seconds=+length.value,db=+threshold.value,quality=+height.value;if(!mime)throw Error("MP4 encoding is unavailable in this browser. Use a browser with MP4 encoding support; no WebM substitute will be exported.");
   for(let i=0;i<inputs.length;i++){const item=inputs[i];let url,stream;
    try{url=URL.createObjectURL(item.blob);const metadata=waitEvent(preview,"loadedmetadata");preview.src=url;await metadata;if(!preview.videoWidth)throw Error("Selected file contains no video.");
     const duration=await videoDuration(preview,item.duration),bounds=await sourceBounds(item,duration,db,AC),ranges=videoRanges(bounds.start,bounds.end,seconds);if(!ranges.length)throw Error("No video range to export.");
     const canvas=document.createElement("canvas"),scale=Math.min(1,quality/preview.videoHeight);canvas.height=Math.max(2,Math.round(preview.videoHeight*scale/2)*2);canvas.width=Math.max(2,Math.round(preview.videoWidth*scale/2)*2);const ctx=canvas.getContext("2d",{alpha:false});if(!ctx)throw Error("Video canvas unavailable.");const capture=canvas.captureStream(30);stream=new MediaStream([...capture.getVideoTracks(),...dest.stream.getAudioTracks()]);
     for(let j=0;j<ranges.length;j++){const [a,b]=ranges[j],prefix=String(i+1).padStart(3,"0")+"_"+clean(item.name)+"_"+String(j+1).padStart(3,"0");const blob=await encodeClip(preview,stream,canvas,ctx,a,b,mime,t=>{status.textContent="Video "+(i+1)+"/"+inputs.length+" · clip "+(j+1)+"/"+ranges.length+" · "+Math.min(100,Math.round((t-a)/(b-a)*100))+"%";});
      const name=prefix+".mp4";results.push({name,blob});manifest.push({file:name,source:item.name,startSeconds:a,endSeconds:b,note:bounds.note});}
    }catch(e){failed.push({source:item.name,error:e.message});}
    finally{preview.pause();preview.removeAttribute("src");preview.load();for(const track of stream?.getVideoTracks()??[])track.stop();if(url)URL.revokeObjectURL(url);}
   }
   if(!results.length)throw Error(failed.map(f=>f.source+": "+f.error).join("; ")||"No video clips created.");
   results.push({name:"manifest.json",blob:new Blob([JSON.stringify({clips:manifest,failed,notes:"Video and audio re-encoded together at 30 FPS. Timestamps refer to original source."},null,2)],{type:"application/json"})});
   const progress=(n,total)=>{status.textContent="Packing ZIP: "+n+"/"+total;};
   if(handle){const out=await handle.createWritable();try{await writeRecordingZip(results,b=>out.write(b),progress);await out.close();}catch(e){await out.abort().catch(()=>{});throw e;}}
   else await downloadRecordingZip(results,zipName,progress);
   status.textContent="Saved "+manifest.length+" video clips with audio"+(failed.length?"; "+failed.length+" source(s) had errors (see manifest).":".");
  }catch(e){status.textContent=e.name==="AbortError"?"Video export cancelled.":e.message;}
  finally{preview.pause();preview.hidden=true;source?.disconnect();await audioCtx?.close().catch(()=>{});run.disabled=false;}
 };
 return {refresh};
}
