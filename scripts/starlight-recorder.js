import {mountChatGPTExport} from "./chatgpt-video-export.js";
import {finalizeEditorMp4,mountEditorRepair} from "./editor-mp4.js";
import {mountVideoTrimmer} from "./video-trimmer.js";
import {downloadRecordingZip} from "./recording-zip.js";
import {mountAudioTrimmer} from "./audio-trimmer.js";
// Reusable, client-side game recorder. No media leaves the browser.
// A game supplies its visible canvas, optional Web Audio buses and frame hook.
const LIMIT=512*1024*1024;
const ROTATE_AT=LIMIT-4*1024*1024; // leave room for the encoder’s final chunk
export const recordingBitrate=(height,fps)=>({720:4000000,1080:8000000,1440:16000000,2160:35000000}[height]??8000000)*(fps===60?1.5:1);
export function recordingMime(preference="mp4",supported=type=>MediaRecorder.isTypeSupported(type)){
 const webm=["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"],mp4=["video/mp4;codecs=avc1.42001E,mp4a.40.2","video/mp4;codecs=avc1.4D4028,mp4a.40.2","video/mp4"];
 return (preference==="mp4"?mp4:preference==="webm"?webm:[...mp4,...webm]).find(supported)??"";
}
const timeText=seconds=>{const n=Math.floor(Math.max(0,seconds));return [Math.floor(n/60),n%60].map(x=>String(x).padStart(2,"0")).join(":");};
const sizeText=bytes=>(bytes/1024/1024).toFixed(1)+" MB";
const timestamp=()=>new Date().toISOString().replace(/[:.]/g,"-");
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
export class StarlightRecorder{
 constructor({canvas,audio,screen,active=()=>true,notify=()=>{},name="game",beforeOpen=()=>{},onClose=()=>{},onScreenshot=()=>{}}){
  Object.assign(this,{canvas,audio,screen,active,notify,name,beforeOpen,onClose,onScreenshot});this.state="idle";this.entries=[];this.chunks=[];this.size=0;this.sequence=0;this.pendingScreenshot=false;this.pendingSegments=new Set();this.part=0;this.totalBytes=0;
  this.buildUI();this.render();window.addEventListener("beforeunload",e=>{if(this.state!=="idle"||this.entries.length){e.preventDefault();e.returnValue="";}});
  window.addEventListener("pagehide",()=>{this.cancelStart();this.stop();});
 }
 get busy(){return this.state!=="idle";}
 buildUI(){
  const d=this.dialog=el("dialog","starlight-recorder-dialog game-dialog");d.id="starlight-recorder-dialog";d.setAttribute("aria-label","Starlight Game Recorder");
  const header=el("div","recorder-header"),h=el("h2","","Starlight Game Recorder"),close=el("button","inventory-close","Close");close.type="button";close.onclick=()=>d.close();header.append(h,close);d.append(header);
  this.status=el("p","recorder-status","Ready");this.status.setAttribute("role","status");d.append(this.status);
  this.settings=el("div","recorder-settings");
  const select=(title,options,value)=>{const label=el("label","recorder-field",title),input=el("select");for(const [v,name] of options){const o=el("option","",name);o.value=v;input.append(o);}input.value=value;label.append(input);this.settings.append(label);input.onchange=()=>this.render();return input;};
  this.mode=select("Capture mode",[["clean","Clean gameplay (no HUD)"],["tab","Full game tab (HUD and menus)"]],"clean");
  this.height=select("Output quality",[[720,"720p"],[1080,"1080p"],[1440,"1440p"],[2160,"4K"]],"1080");
  this.fps=select("Frame rate",[[30,"30 FPS"],[60,"60 FPS"]],"30");
  this.format=select("File format",[["mp4","MP4 (recommended)"],["webm","WebM"],["auto","Automatic (MP4 preferred)"]],"mp4");
  const check=(label,checked)=>{const l=el("label","recorder-check"),b=el("input");b.type="checkbox";b.checked=checked;l.append(b,document.createTextNode(label));this.settings.append(l);return {l,b};};
  this.music=check("Game music",true);this.effects=check("Sound effects",true);this.ambience=check("Environmental ambience",true);this.tabAudio=check("Include shared-tab audio",true);this.mic=check("Microphone commentary (optional)",false);
  this.help=el("p","recorder-note");this.settings.append(this.help);d.append(this.settings);
  const actions=el("div","recorder-actions");const button=(name,fn)=>{const b=el("button","",name);b.type="button";b.onclick=fn;actions.append(b);return b;};
  this.startButton=button("Start recording",()=>void this.start());this.pauseButton=button("Pause",()=>this.togglePause());this.stopButton=button("Stop and save",()=>this.stop());this.shotButton=button("Take screenshot",()=>{d.close();this.screenshot();});d.append(actions);
  d.append(el("h3","","Local clips"));const zipActions=el("div","recorder-actions");this.zipButton=el("button","","Download all videos (ZIP)");this.zipButton.type="button";this.zipButton.onclick=()=>void this.exportVideos();zipActions.append(this.zipButton);this.zipStatus=el("p","recorder-note");this.zipStatus.setAttribute("role","status");d.append(zipActions,this.zipStatus);this.library=el("div","recorder-library");d.append(this.library,el("p","recorder-note","Recording continues automatically in numbered clips of approximately 512 MB. Download all videos as a ZIP when finished. Clips stay in this session; available browser memory and disk space limit recording length."));this.chatGPTExport=mountChatGPTExport(d,{recordings:()=>this.entries});mountEditorRepair(d,{recordings:()=>this.entries});this.videoTrimmer=mountVideoTrimmer(d,{recordings:()=>this.entries});const audioDetails=el("details","recorder-audio-details"),summary=el("summary","","Audio-only extraction (WAV, no video)");audioDetails.append(summary);d.append(audioDetails);this.audioTrimmer=mountAudioTrimmer(audioDetails,{recordings:()=>this.entries});document.body.append(d);
  d.addEventListener("close",()=>{this.onClose();});d.addEventListener("cancel",()=>this.onClose());
  this.indicator=el("div","starlight-recorder-indicator");this.indicator.hidden=true;this.indicator.setAttribute("aria-live","off");this.screen.append(this.indicator);
 }
 open(){if(!this.active()||this.dialog.open)return;this.beforeOpen();if(document.querySelector("dialog[open]"))return;this.dialog.showModal();this.renderLibrary();this.render();}
 render(message){
  const idle=this.state==="idle",recording=this.state==="recording",paused=this.state==="paused",tab=this.mode.value==="tab";
  for(const e of this.settings.querySelectorAll("input,select"))e.disabled=!idle;
  for(const field of [this.music,this.effects,this.ambience])field.l.hidden=tab;
  this.tabAudio.l.hidden=!tab;
  this.startButton.disabled=!idle||typeof MediaRecorder==="undefined";this.pauseButton.disabled=!recording&&!paused;this.pauseButton.textContent=paused?"Resume":"Pause";
  this.stopButton.disabled=!recording&&!paused&&this.state!=="starting";this.stopButton.textContent=this.state==="starting"?"Cancel setup":"Stop and save";this.shotButton.disabled=!this.active()||this.state==="starting";
  this.help.textContent=(tab?"Choose this game tab in the browser picker. The browser controls shared audio and resolution; separate audio tracks cannot be isolated. ":"Clean mode records the rendered world at the chosen output size; it excludes HTML menus and HUD. ")+"Estimated "+sizeText((recordingBitrate(+this.height.value,+this.fps.value)+192000)*60/8)+" per minute. Actual quality and frame rate depend on the device.";
  this.indicator.hidden=idle||this.state==="starting";this.indicator.textContent=(paused?"Ⅱ PAUSED":this.state==="stopping"?"SAVING":"● REC")+" "+timeText(this.duration())+" · Part "+Math.max(1,this.part)+" · "+sizeText(this.totalBytes+this.size);
  this.status.textContent=message??(idle?"Ready":this.state==="starting"?"Waiting for permissions…":this.state==="stopping"?"Saving clip…":(paused?"Paused":"Recording")+" · "+timeText(this.duration())+" · Part "+Math.max(1,this.part)+" · "+sizeText(this.totalBytes+this.size));
  if(this.menuButton)this.menuButton.textContent=idle?"Game Recorder":paused?"Recorder (paused)":this.state==="starting"?"Recorder (setup)":this.state==="stopping"?"Recorder (saving)":"Recorder (REC)";
 }
 duration(){return ((this.accumulated??0)+(this.state==="recording"?performance.now()-(this.startedAt??performance.now()):0))/1000;}
 cancelStart(){if(this.state!=="starting")return;this.sequence++;this.state="idle";this.render("Recording setup cancelled.");}
 async start(){
  if(this.busy||!this.active())return;
  if(typeof MediaRecorder==="undefined"){this.render("This browser does not support MediaRecorder.");return;}
  const config={mode:this.mode.value,height:+this.height.value,fps:+this.fps.value,format:this.format.value,music:this.music.b.checked,effects:this.effects.b.checked,ambience:this.ambience.b.checked,tabAudio:this.tabAudio.b.checked,mic:this.mic.b.checked};
  const id=++this.sequence;this.state="starting";this.render();const resources={tracks:new Set(),connections:[],context:null,canvas:null};
  const addStream=stream=>{for(const track of stream.getTracks())resources.tracks.add(track);return stream;};
  const ensure=()=>{if(id!==this.sequence||!this.active())throw Error("Recording setup cancelled.");};
  try{
   const mime=recordingMime(config.format);if(!mime&&config.format!=="auto")throw Error(config.format==="mp4"?"MP4 recording is unavailable in this browser. Try a browser with MP4 encoding support, or explicitly select WebM.":"That format is not supported by this browser.");
   let video,audioTracks=[];
   if(config.mode==="tab"){
    if(!navigator.mediaDevices?.getDisplayMedia)throw Error("Tab capture is unavailable. Try clean gameplay mode.");
    const shared=addStream(await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{ideal:config.fps,max:config.fps},height:{ideal:config.height}},audio:config.tabAudio,preferCurrentTab:true,selfBrowserSurface:"include",surfaceSwitching:"exclude"}));ensure();
    video=shared.getVideoTracks()[0];if(!video)throw Error("No tab was shared.");
    const surface=video.getSettings().displaySurface;if(surface&&surface!=="browser")throw Error("Choose the game browser tab instead of an entire screen or window.");
    audioTracks=shared.getAudioTracks();
    if(config.tabAudio&&!audioTracks.length)this.notify("No tab audio was shared. Video will still record.");
   }else{
    const source=this.canvas();if(!source?.width||!source?.height||!source.captureStream)throw Error("The game canvas is not ready for recording.");
    const canvas=resources.canvas=document.createElement("canvas");canvas.height=config.height;canvas.width=Math.max(2,Math.round(config.height*source.width/source.height/2)*2);
    const ctx=canvas.getContext("2d",{alpha:false});if(!ctx)throw Error("Cannot initialize recording canvas.");resources.ctx=ctx;
    const stream=addStream(canvas.captureStream(config.fps));video=stream.getVideoTracks()[0];
    if(config.music||config.effects||config.ambience){await this.audio?.unlock?.();ensure();}
   }
   let micStream=null;if(config.mic){if(!navigator.mediaDevices?.getUserMedia)throw Error("Microphone capture is not supported.");micStream=addStream(await navigator.mediaDevices.getUserMedia({audio:true}));ensure();}
   const buses=config.mode==="clean"?[[config.music,this.audio?.musicBus],[config.effects,this.audio?.effectsBus],[config.ambience,this.audio?.ambienceBus]].filter(([on,bus])=>on&&bus).map(([,bus])=>bus):[];
   if(buses.length||micStream){
    const AC=window.AudioContext||window.webkitAudioContext,ctx=this.audio?.context??(AC?new AC():null);if(!ctx)throw Error("Audio mixing is unavailable.");
    if(ctx!==this.audio?.context)resources.context=ctx;await ctx.resume();ensure();
    const dest=ctx.createMediaStreamDestination();addStream(dest.stream);
    const connect=(node,target)=>{node.connect(target);resources.connections.push([node,target]);};
    for(const bus of buses){const gain=ctx.createGain();gain.gain.value=.65;connect(bus,gain);connect(gain,dest);}
    for(const track of audioTracks){const src=ctx.createMediaStreamSource(new MediaStream([track]));connect(src,dest);}
    if(micStream){const src=ctx.createMediaStreamSource(micStream);connect(src,dest);}
    audioTracks=dest.stream.getAudioTracks();
   }
   if(config.mode==="clean"&&(config.music||config.effects||config.ambience)&&!buses.length)this.notify("Game audio is unavailable; recording video.");
   ensure();const stream=new MediaStream([video,...audioTracks]),options={videoBitsPerSecond:recordingBitrate(config.height,config.fps),audioBitsPerSecond:192000};if(mime)options.mimeType=mime;
   this.resources=resources;this.config=config;this.stream=stream;this.recordOptions=options;this.audioTracks=audioTracks;this.sessionName=this.name+"-"+timestamp();this.part=0;this.totalBytes=0;this.accumulated=0;this.size=0;this.pendingSegments=new Set();
   this.startSegment(0);video.addEventListener("ended",()=>this.stop(),{once:true});this.dialog.close();this.startedAt=performance.now();this.state="recording";this.timer=setInterval(()=>this.render(),500);this.render();
  }catch(error){this.release(resources);if(id===this.sequence){this.resources=null;this.recorder=null;this.state="idle";this.render(error.message??"Recording could not start.");}}
 }
 frame(){
  const source=this.canvas();if(!source?.width||!source?.height)return;
  const r=this.resources;
  if(r?.canvas&&this.state==="recording"&&performance.now()-(r.lastFrame??-Infinity)>=1000/this.config.fps-1){r.lastFrame=performance.now();try{const c=r.canvas,ctx=r.ctx;ctx.fillStyle="#000";ctx.fillRect(0,0,c.width,c.height);const scale=Math.min(c.width/source.width,c.height/source.height),w=source.width*scale,h=source.height*scale;ctx.drawImage(source,(c.width-w)/2,(c.height-h)/2,w,h);}catch(error){this.notify("Canvas capture interrupted: "+error.message);this.stop();}}
  if(this.pendingScreenshot){this.pendingScreenshot=false;const c=document.createElement("canvas");c.width=source.width;c.height=source.height;try{c.getContext("2d").drawImage(source,0,0);c.toBlob(blob=>{if(blob){this.addClip(blob,this.name+"-"+timestamp()+".png",0);this.notify("Screenshot saved in local clips.");}else this.notify("Screenshot failed.");},"image/png");}catch(e){this.notify("Screenshot failed: "+e.message);}}
 }
 screenshot(){if(this.active()){this.pendingScreenshot=true;this.notify("Capturing screenshot…");this.onScreenshot();}}
 startSegment(start){
  const recorder=new MediaRecorder(this.stream,this.recordOptions),seg={recorder,part:++this.part,start,bytes:0,chunks:[],end:null,audioRecorder:null,audioChunks:[]};
  recorder.ondataavailable=e=>{if(!e.data.size)return;seg.chunks.push(e.data);seg.bytes+=e.data.size;if(this.segment===seg){this.size=seg.bytes;if(seg.bytes>=ROTATE_AT&&this.state==="recording")this.rotateSegment();}};
  recorder.onstop=()=>void this.finishSegment(seg);recorder.onerror=e=>{this.notify("Recording error: "+(e.error?.message??"capture interrupted"));if(this.segment===seg)this.stop();};
  if(this.audioTracks.length){try{const type=["audio/webm;codecs=opus","audio/mp4","audio/webm"].find(m=>MediaRecorder.isTypeSupported(m)),ar=new MediaRecorder(new MediaStream(this.audioTracks),{...(type?{mimeType:type}:{}),audioBitsPerSecond:128000});seg.audioRecorder=ar;seg.audioDone=new Promise(resolve=>{ar.ondataavailable=e=>{if(e.data.size)seg.audioChunks.push(e.data);};ar.onstop=()=>resolve(new Blob(seg.audioChunks,{type:ar.mimeType||"audio/webm"}));ar.onerror=()=>resolve(null);});ar.start(1000);}catch{seg.audioRecorder=null;seg.audioDone=null;}}
  try{recorder.start(1000);}catch(e){if(seg.audioRecorder?.state!=="inactive"&&seg.audioRecorder)seg.audioRecorder.stop();this.part--;throw e;}
  this.segment=seg;this.recorder=recorder;this.size=0;return seg;
 }
 rotateSegment(){
  const old=this.segment;if(!old||old.end!==null||this.state!=="recording")return;
  const end=this.duration();try{
   // Keep the existing capture tracks and permission alive; start a fresh playable container before closing the previous one.
   this.startSegment(end);this.closeSegment(old,end);this.notify("Part "+old.part+" saved automatically; recording continues.");
  }catch(e){this.notify("Could not start the next part: "+e.message);this.stop();}
 }
 closeSegment(seg,end){
  if(!seg||seg.end!==null)return;seg.end=end;this.pendingSegments.add(seg);
  if(seg.audioRecorder&&seg.audioRecorder.state!=="inactive")try{seg.audioRecorder.stop();}catch{}
  if(seg.recorder.state!=="inactive"){try{seg.recorder.stop();}catch{void this.finishSegment(seg);}}else void this.finishSegment(seg);
 }
 togglePause(){
  const seg=this.segment;if(!seg)return;
  if(this.state==="recording"&&seg.recorder.state==="recording"){seg.recorder.pause();if(seg.audioRecorder?.state==="recording")seg.audioRecorder.pause();this.accumulated+=performance.now()-this.startedAt;this.state="paused";}
  else if(this.state==="paused"&&seg.recorder.state==="paused"){seg.recorder.resume();if(seg.audioRecorder?.state==="paused")seg.audioRecorder.resume();this.startedAt=performance.now();this.state="recording";if(seg.bytes>=ROTATE_AT)this.rotateSegment();}this.render();
 }
 stop(){
  if(this.state==="starting"){this.cancelStart();return;}
  if(!["recording","paused"].includes(this.state))return;
  if(this.state==="recording")this.accumulated+=performance.now()-this.startedAt;
  this.state="stopping";this.render();this.closeSegment(this.segment,this.duration());this.maybeFinishSession();
 }
 async finishSegment(seg){
  if(seg.finished)return;seg.finished=true;
  if(seg.end===null){if(this.segment===seg&&["recording","paused"].includes(this.state)){if(this.state==="recording")this.accumulated+=performance.now()-this.startedAt;this.state="stopping";}seg.end=this.duration();this.pendingSegments.add(seg);}
  const type=seg.recorder.mimeType||seg.chunks[0]?.type||"video/webm",original=new Blob(seg.chunks,{type});let blob=original;seg.chunks=[];let audioBlob=null;
  if(seg.audioRecorder&&seg.audioDone){try{if(seg.audioRecorder.state!=="inactive")seg.audioRecorder.stop();audioBlob=await Promise.race([seg.audioDone,new Promise(resolve=>setTimeout(()=>resolve(null),3000))]);}catch{}}seg.audioChunks=[];
  if(original.size){const expected=Math.max(0,seg.end-seg.start),name=this.sessionName+"-part-"+String(seg.part).padStart(3,"0")+(type.includes("mp4")?".mp4":".webm");this.totalBytes+=original.size;
   // Publish raw capture first, so failure of indexing cannot discard gameplay.
   const entry=this.addClip(original,name,expected,audioBlob);entry.originalBlob=original;
   if(type.includes("mp4")){entry.finalizing=true;this.renderLibrary();try{const fixed=await finalizeEditorMp4(original,{expected});if(this.entries.includes(entry)){URL.revokeObjectURL(entry.url);entry.blob=fixed.blob;entry.url=URL.createObjectURL(fixed.blob);entry.duration=fixed.duration;entry.editorStatus="MP4 index verified · repair to constant FPS if needed";}}catch(error){entry.editorStatus="Original preserved · "+error.message;this.notify("MP4 needs repair; original footage retained.");}finally{entry.finalizing=false;this.renderLibrary();}}
  }
  if(this.segment===seg){this.segment=null;this.recorder=null;this.size=0;}
  this.pendingSegments.delete(seg);this.maybeFinishSession();
 }
 maybeFinishSession(){
  if(this.state!=="stopping"||this.segment||this.pendingSegments.size)return;
  clearInterval(this.timer);this.release(this.resources);this.resources=null;this.stream=null;this.audioTracks=[];this.state="idle";this.render("Recording saved. Check each clip duration and any repair notices before editing.");this.notify("Recording saved to local clips.");
 }
 release(r){if(!r)return;for(const [source,target] of r.connections)try{source.disconnect(target);}catch{}for(const t of r.tracks)try{t.stop();}catch{}r.context?.close().catch(()=>{});}
 async exportVideos(){
  const videos=this.entries.filter(e=>e.blob.type.startsWith("video/")).sort((a,b)=>a.name.localeCompare(b.name));if(!videos.length||this.exporting)return;
  this.exporting=true;this.zipButton.disabled=true;this.zipStatus.textContent="Preparing ZIP…";
  try{await downloadRecordingZip(videos,this.name+"-recordings-"+timestamp()+".zip",(n,total)=>{this.zipStatus.textContent="Packing "+n+" / "+total+" videos…";});this.zipStatus.textContent="ZIP saved ("+videos.length+" videos).";}
  catch(e){this.zipStatus.textContent=e.name==="AbortError"?"ZIP export cancelled.":"ZIP export failed: "+e.message;}
  finally{this.exporting=false;this.zipButton.disabled=!this.entries.some(e=>e.blob.type.startsWith("video/"));}
 }
 addClip(blob,name,duration,audioBlob=null){const url=URL.createObjectURL(blob);const entry={blob,url,name,duration,audioBlob};this.entries.unshift(entry);this.renderLibrary();return entry;}
 renderLibrary(){
  if(this.zipButton)this.zipButton.disabled=this.exporting||!this.entries.some(e=>e.blob.type.startsWith("video/"));this.chatGPTExport?.refresh();this.videoTrimmer?.refresh();this.audioTrimmer?.refresh();this.library.replaceChildren();if(!this.entries.length){this.library.append(el("p","recorder-note","No clips yet."));return;}
  for(const entry of this.entries){const card=el("div","recorder-clip"),title=el("strong","",entry.name);card.append(title,el("small","",sizeText(entry.blob.size)+(entry.duration?" · "+timeText(entry.duration):"")));const preview=el(entry.blob.type.startsWith("image/")?"img":"video");if(preview.tagName==="VIDEO"){preview.controls=true;preview.preload="metadata";}else preview.alt="Gameplay screenshot";preview.src=entry.url;card.append(preview);if(entry.finalizing||entry.editorStatus)card.append(el("small","",entry.finalizing?"Original saved · rebuilding MP4 index…":entry.editorStatus));const buttons=el("div","recorder-actions"),download=el("button","","Download");download.type="button";download.onclick=()=>{const a=el("a");a.href=entry.url;a.download=entry.name;document.body.append(a);a.click();a.remove();};const remove=el("button","","Delete");remove.type="button";remove.onclick=()=>{if(!confirm("Delete this local clip? Download it first if you want to keep it."))return;this.entries=this.entries.filter(e=>e!==entry);URL.revokeObjectURL(entry.url);this.renderLibrary();};buttons.append(download);if(entry.originalBlob&&entry.originalBlob!==entry.blob){const raw=el("button","","Download original");raw.type="button";raw.onclick=()=>{const url=URL.createObjectURL(entry.originalBlob),a=el("a");a.href=url;a.download=entry.name.replace(/\.mp4$/,"-original.mp4");document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);};buttons.append(raw);}buttons.append(remove);card.append(buttons);this.library.append(card);}
 }
}
