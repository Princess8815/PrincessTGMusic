// Finalize browser capture into a conventional, seekable MP4. No upload.
import {downloadRecordingZip} from "./recording-zip.js";
let library;
export function mediaLibrary(){return library??=(import("https://cdn.jsdelivr.net/npm/mediabunny@1.65.2/dist/bundles/mediabunny.min.mjs").catch(e=>{library=null;throw Error("MP4 finalizer could not load. Keep the original recording and retry.");}));}
export function checkVideoDuration(actual,expected){
 if(!Number.isFinite(actual)||actual<=0)throw Error("No valid video duration.");
 if(Number.isFinite(expected)&&expected>0&&actual<expected-Math.max(1,expected*.025))throw Error("Video is shorter than expected ("+actual.toFixed(1)+"s vs "+expected.toFixed(1)+"s). Original preserved.");
}
export async function finalizeEditorMp4(blob,{fps=0,expected=0,progress=()=>{},api=null}={}){
 const M=api??await mediaLibrary(),input=new M.Input({source:new M.BlobSource(blob),formats:M.ALL_FORMATS});let verified;
 try{
  const video=await input.getPrimaryVideoTrack(),audio=await input.getAudioTracks();
  if(!video)throw Error("Original contains no readable video track.");
  const duration=await video.computeDuration()-await video.getFirstTimestamp();checkVideoDuration(duration,expected);
  const target=new M.BufferTarget(),output=new M.Output({format:new M.Mp4OutputFormat({fastStart:false}),target});
  const options={input,output,showWarnings:false,video:fps?{codec:"avc",frameRate:fps,forceTranscode:true,keyFrameInterval:2,bitrate:M.QUALITY_HIGH}:{},audio:fps?{codec:"aac"}:{},...(!fps?{copy:{mode:"forced"}}:{})};
  const conversion=await M.Conversion.init(options);
  if(!conversion.isValid||conversion.discardedTracks.length)throw Error("Cannot preserve every original media track.");
  conversion.onProgress=progress;await conversion.execute();
  if(!target.buffer?.byteLength)throw Error("MP4 finalization produced an empty file.");
  const result=new Blob([target.buffer],{type:"video/mp4"});
  verified=new M.Input({source:new M.BlobSource(result),formats:M.ALL_FORMATS});
  const outVideo=await verified.getPrimaryVideoTrack(),outAudio=await verified.getAudioTracks();
  if(!outVideo||outAudio.length!==audio.length)throw Error("Output is missing a video or audio track.");
  const outDuration=await outVideo.computeDuration()-await outVideo.getFirstTimestamp();checkVideoDuration(outDuration,Math.max(duration,expected));
  return {blob:result,duration:outDuration};
 }finally{verified?.dispose();input.dispose();}
}
const make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
export function mountEditorRepair(parent,{recordings=()=>[]}={}){
 const root=make("section");root.className="audio-trimmer";root.append(make("h3","Repair original recordings for Shotcut"),make("p","Rebuild the MP4 index and duration. Choose constant frame rate for editing warnings. No trimming or uploads. Original files are never overwritten."));
 const files=make("input");files.type="file";files.multiple=true;files.accept="video/*,.mp4,.webm";root.append(files);
 const mode=make("select");for(const [v,n] of [[30,"Edit-ready MP4 · constant 30 FPS"],[60,"Edit-ready MP4 · constant 60 FPS"],[0,"Fast MP4 index repair (no quality loss)"]]){const o=make("option",n);o.value=v;mode.append(o);}root.append(mode);
 const local=make("input");local.type="checkbox";const label=make("label","Include all original local recorder clips ");label.prepend(local);root.append(label);
 const status=make("p");status.setAttribute("role","status");const run=make("button","Repair videos & save ZIP");run.type="button";root.append(run,status);parent.append(root);
 run.onclick=async()=>{const entries=[...files.files].map(f=>({name:f.name,blob:f})).concat(local.checked?recordings().filter(e=>e.blob.type.startsWith("video/")).map(e=>({...e,blob:e.originalBlob??e.blob})):[]);if(!entries.length){status.textContent="Select the original videos first.";return;}
  run.disabled=true;const results=[],failures=[];let handle;
  try{const zipName="shotcut-ready-"+Date.now()+".zip";if(window.showSaveFilePicker)handle=await window.showSaveFilePicker({suggestedName:zipName,types:[{description:"ZIP archive",accept:{"application/zip":[".zip"]}}]});
   for(let i=0;i<entries.length;i++){const e=entries[i];try{const result=await finalizeEditorMp4(e.blob,{fps:+mode.value,expected:e.duration??0,progress:p=>{status.textContent="Repairing "+(i+1)+"/"+entries.length+" · "+Math.round(p*100)+"%";}});results.push({name:String(i+1).padStart(3,"0")+"-"+e.name.replace(/\.[^.]+$/,"")+"-editor.mp4",blob:result.blob});}catch(err){failures.push(e.name+": "+err.message);}}
   if(!results.length)throw Error(failures.join("; "));
   if(failures.length)results.push({name:"repair-errors.txt",blob:new Blob([failures.join("\n")],{type:"text/plain"})});
   if(handle){const {writeRecordingZip}=await import("./recording-zip.js");const out=await handle.createWritable();try{await writeRecordingZip(results,b=>out.write(b));await out.close();}catch(err){await out.abort().catch(()=>{});throw err;}}
   else await downloadRecordingZip(results,zipName);
   status.textContent=failures.length?"Some videos could not be repaired. Originals preserved. Read repair-errors.txt.":"Repaired videos saved. Originals preserved.";
  }catch(err){status.textContent=err.name==="AbortError"?"Cancelled. Originals preserved.":err.message;}finally{run.disabled=false;}
 };
}
