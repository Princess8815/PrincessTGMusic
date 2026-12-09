// Prepare upload-sized audiovisual MP4 files locally, without modifying originals.
import {mediaLibrary,checkVideoDuration} from "./editor-mp4.js";
import {downloadRecordingZip} from "./recording-zip.js";
export const UPLOAD_LIMIT=100_000_000,VIDEO_BITRATE=2_500_000,AUDIO_BITRATE=128_000;
export function uploadRanges(start,end,maxSeconds=120){
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||!(maxSeconds>0))throw Error("Invalid video duration.");
 const budget=Math.floor(UPLOAD_LIMIT*.85*8/(VIDEO_BITRATE+AUDIO_BITRATE)),seconds=Math.min(maxSeconds,budget),count=Math.ceil((end-start)/seconds),length=(end-start)/count;
 return Array.from({length:count},(_,i)=>[start+i*length,i===count-1?end:start+(i+1)*length]);
}
export async function prepareUploadClips(blob,{expected=0,maxSeconds=120,progress=()=>{},onClip=()=>{},cancelled=()=>false,api=null}={}){
 const M=api??await mediaLibrary(),input=new M.Input({source:new M.BlobSource(blob),formats:M.ALL_FORMATS});let count=0;
 try{
  const video=await input.getPrimaryVideoTrack(),audio=await input.getAudioTracks();
  if(!video)throw Error("This file has no readable video track.");
  const start=await video.getFirstTimestamp(),end=await video.computeDuration();
  checkVideoDuration(end-start,expected);
  const height=Math.min(720,await video.getDisplayHeight()),outputHeight=Math.max(2,Math.floor(height/2)*2);
  const ranges=uploadRanges(start,end,maxSeconds),duration=end-start;
  const encode=async(a,b)=>{
   if(cancelled())throw new DOMException("Export cancelled","AbortError");
   const target=new M.BufferTarget(),output=new M.Output({format:new M.Mp4OutputFormat({fastStart:false}),target});
   const conversion=await M.Conversion.init({input,output,trim:{start:a,end:b},video:{codec:"avc",height:outputHeight,frameRate:30,bitrate:VIDEO_BITRATE,forceTranscode:true,keyFrameInterval:2},audio:{codec:"aac",bitrate:AUDIO_BITRATE},showWarnings:false});
   if(!conversion.isValid||conversion.discardedTracks.length)throw Error("Cannot encode all media tracks. Check H.264/AAC support in your browser.");
   conversion.onProgress=p=>progress(Math.min(.999,((a-start)+(b-a)*p)/duration));
   await conversion.execute();
   if(cancelled())throw new DOMException("Export cancelled","AbortError");
   if(!target.buffer?.byteLength)throw Error("The encoder returned no data.");
   if(target.buffer.byteLength>UPLOAD_LIMIT){
    if(b-a<.5)throw Error("Unable to fit clip under 100 MB.");
    const mid=(a+b)/2;await encode(a,mid);await encode(mid,b);return;
   }
   const clip=new Blob([target.buffer],{type:"video/mp4"}),verified=new M.Input({source:new M.BlobSource(clip),formats:M.ALL_FORMATS});
   try{
    const v=await verified.getPrimaryVideoTrack(),tracks=await verified.getAudioTracks();
    if(!v||tracks.length!==audio.length)throw Error("Export lost a video or audio track.");
    const actual=await v.computeDuration()-await v.getFirstTimestamp();
    if(!Number.isFinite(actual)||actual<=0||Math.abs(actual-(b-a))>Math.max(.25,(b-a)*.005))throw Error("Unexpected clip duration: "+actual.toFixed(2)+"s instead of "+(b-a).toFixed(2)+"s. Original kept.");
    await onClip({blob:clip,part:++count,startSeconds:a-start,endSeconds:b-start,duration:actual});
   }finally{verified.dispose();}
  };
  for(const [a,b] of ranges)await encode(a,b);
  progress(1);return {count,duration};
 }finally{input.dispose();}
}
const el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
const safe=name=>name.replace(/\.[^.]+$/,"").replace(/[^a-zA-Z0-9_-]+/g,"_").slice(0,100)||"video";
export function mountChatGPTExport(parent,{recordings=()=>[]}={}){
 const root=el("section");root.className="audio-trimmer";
 root.append(el("h3","Export for ChatGPT"),el("p","Choose existing video files from your computer or saved gameplay recordings. Creates numbered MP4 copies at up to 720p, 30 FPS, H.264/AAC, each no larger than 100 MB. Full picture and sound are preserved; no silence trimming. Files are processed on this device, not uploaded."));
 const files=el("input");files.type="file";files.multiple=true;files.accept="video/*,.mp4,.webm,.mov,.mkv";const label=el("label","Import existing videos ");label.append(files);root.append(label);
 const local=el("input");local.type="checkbox";const localLabel=el("label","Include recorder library clips ");localLabel.prepend(local);root.append(localLabel);
 if(!recordings().length)localLabel.hidden=true;
 const length=el("select"),lengthLabel=el("label","Maximum clip duration ");for(const [n,name] of [[30,"30 seconds"],[60,"1 minute"],[120,"2 minutes"],[300,"5 minutes (size limited)"]]){const o=el("option",name);o.value=n;length.append(o);}length.value="120";lengthLabel.append(length);root.append(lengthLabel);
 const status=el("p");status.setAttribute("role","status");const run=el("button","Prepare MP4 clips"),cancel=el("button","Cancel after current clip"),zip=el("button","Download all clips (ZIP)"),clear=el("button","Clear prepared copies"),results=el("div");results.className="audio-trimmer-recordings";const actions=el("div");actions.className="recorder-actions";for(const b of [run,cancel,zip,clear])b.type="button";cancel.disabled=zip.disabled=clear.disabled=true;actions.append(run,cancel,zip,clear);root.append(actions,status,results);parent.append(root);
 let entries=[],urls=[],busy=false,stop=false,errors=[];
 const refresh=()=>{localLabel.hidden=!recordings().length;};
 function render(){results.replaceChildren();for(const u of urls)URL.revokeObjectURL(u);urls=[];for(const e of entries){const row=el("div"),a=el("a",e.name);a.href=URL.createObjectURL(e.blob);urls.push(a.href);a.download=e.name;row.append(a,el("small"," · "+(e.blob.size/1e6).toFixed(1)+" MB · "+e.duration.toFixed(1)+"s"));results.append(row);}zip.disabled=busy||!entries.length;clear.disabled=busy||!entries.length;}
 clear.onclick=()=>{if(busy)return;entries=[];errors=[];render();status.textContent="Prepared copies cleared; source files unchanged.";};
 cancel.onclick=()=>{stop=true;cancel.disabled=true;status.textContent="Cancelling after current conversion; completed clips retained.";};
 run.onclick=async()=>{if(busy)return;const inputs=[...files.files].map(f=>({name:f.name,blob:f})).concat(local.checked?recordings().filter(e=>e.blob.type.startsWith("video/")).map(e=>({...e,blob:e.originalBlob??e.blob})):[]).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));if(!inputs.length){status.textContent="Choose an existing MP4 or other video file first.";return;}
  if(entries.length&&!confirm("Replace prepared copies? Save any previous exports first."))return;
  entries=[];errors=[];busy=true;stop=false;run.disabled=true;cancel.disabled=false;files.disabled=local.disabled=length.disabled=true;render();
  try{for(let i=0;i<inputs.length&&!stop;i++){const source=inputs[i];try{await prepareUploadClips(source.blob,{expected:source.duration??0,maxSeconds:+length.value,cancelled:()=>stop,progress:p=>{status.textContent="Video "+(i+1)+"/"+inputs.length+" · "+Math.round(p*100)+"%";},onClip:clip=>{entries.push({...clip,source:source.name,name:String(i+1).padStart(3,"0")+"_"+safe(source.name)+"_part-"+String(clip.part).padStart(3,"0")+".mp4"});render();}});}catch(e){if(e.name==="AbortError")break;errors.push(source.name+": "+e.message);}}
   status.textContent=(stop?"Cancelled. ":"")+entries.length+" clips ready, each ≤ 100 MB. "+(errors.length?"Some sources failed: "+errors.join("; "):"Download individual clips to attach where supported. ZIP may exceed the upload limit.");
  }finally{busy=false;run.disabled=false;cancel.disabled=true;files.disabled=local.disabled=length.disabled=false;render();}
 };
 zip.onclick=async()=>{if(busy||!entries.length)return;zip.disabled=true;clear.disabled=true;run.disabled=true;busy=true;try{const manifest={clips:entries.map(({blob,...e})=>({...e,bytes:blob.size})),errors};await downloadRecordingZip([...entries,{name:"manifest.json",blob:new Blob([JSON.stringify(manifest,null,2)],{type:"application/json"})}],"chatgpt-video-clips-"+Date.now()+".zip",(n,total)=>{status.textContent="Packing "+n+"/"+total;});status.textContent="ZIP saved. Extract and attach individual clips if the archive is too large.";}catch(e){status.textContent=e.name==="AbortError"?"ZIP cancelled. Clips retained.":e.message;}finally{busy=false;run.disabled=false;render();}};
 return {refresh};
}
