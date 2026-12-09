import {mountAudioTrimmer} from "./audio-trimmer.js";
// Reusable, client-side game recorder. No media leaves the browser.
// A game supplies its visible canvas, optional Web Audio buses and frame hook.
const LIMIT=512*1024*1024;
export const recordingBitrate=(height,fps)=>({720:4000000,1080:8000000,1440:16000000,2160:35000000}[height]??8000000)*(fps===60?1.5:1);
export function recordingMime(preference="auto",supported=type=>MediaRecorder.isTypeSupported(type)){
 const webm=["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"],mp4=["video/mp4;codecs=avc1.42001E,mp4a.40.2","video/mp4"];
 return (preference==="mp4"?mp4:preference==="webm"?webm:[...webm,...mp4]).find(supported)??"";
}
const timeText=seconds=>{const n=Math.floor(Math.max(0,seconds));return [Math.floor(n/60),n%60].map(x=>String(x).padStart(2,"0")).join(":");};
const sizeText=bytes=>(bytes/1024/1024).toFixed(1)+" MB";
const timestamp=()=>new Date().toISOString().replace(/[:.]/g,"-");
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
export class StarlightRecorder{
 constructor({canvas,audio,screen,active=()=>true,notify=()=>{},name="game",beforeOpen=()=>{},onClose=()=>{}}){
  Object.assign(this,{canvas,audio,screen,active,notify,name,beforeOpen,onClose});this.state="idle";this.entries=[];this.chunks=[];this.size=0;this.sequence=0;this.pendingScreenshot=false;
  this.buildUI();this.render();window.addEventListener("beforeunload",e=>{if(this.state!=="idle"){e.preventDefault();e.returnValue="";}});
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
  this.format=select("File format",[["auto","Automatic"],["webm","WebM"],["mp4","MP4 (if supported)"]],"auto");
  const check=(label,checked)=>{const l=el("label","recorder-check"),b=el("input");b.type="checkbox";b.checked=checked;l.append(b,document.createTextNode(label));this.settings.append(l);return {l,b};};
  this.music=check("Game music",true);this.effects=check("Sound effects",true);this.ambience=check("Environmental ambience",true);this.tabAudio=check("Include shared-tab audio",true);this.mic=check("Microphone commentary (optional)",false);
  this.help=el("p","recorder-note");this.settings.append(this.help);d.append(this.settings);
  const actions=el("div","recorder-actions");const button=(name,fn)=>{const b=el("button","",name);b.type="button";b.onclick=fn;actions.append(b);return b;};
  this.startButton=button("Start recording",()=>void this.start());this.pauseButton=button("Pause",()=>this.togglePause());this.stopButton=button("Stop and save",()=>this.stop());this.shotButton=button("Take screenshot",()=>{this.screenshot();d.close();});d.append(actions);
  d.append(el("h3","","Local clips"));this.library=el("div","recorder-library");d.append(this.library,el("p","recorder-note","Clips stay in this session. Download anything you want to keep before refreshing or leaving the page. Recording stops at 512 MB per clip."));this.audioTrimmer=mountAudioTrimmer(d,{recordings:()=>this.entries});document.body.append(d);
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
  this.indicator.hidden=idle||this.state==="starting";this.indicator.textContent=(paused?"Ⅱ PAUSED":this.state==="stopping"?"SAVING":"● REC")+" "+timeText(this.duration())+" · "+sizeText(this.size);
  this.status.textContent=message??(idle?"Ready":this.state==="starting"?"Waiting for permissions…":this.state==="stopping"?"Saving clip…":(paused?"Paused":"Recording")+" · "+timeText(this.duration())+" · "+sizeText(this.size));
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
   const mime=recordingMime(config.format);if(!mime&&config.format!=="auto")throw Error("That format is not supported by this browser. Try Automatic.");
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
   const recorder=new MediaRecorder(stream,options);if(audioTracks.length){try{const type=["audio/webm;codecs=opus","audio/mp4","audio/webm"].find(m=>MediaRecorder.isTypeSupported(m)),ar=new MediaRecorder(new MediaStream(audioTracks),{...(type?{mimeType:type}:{}),audioBitsPerSecond:128000});resources.audioRecorder=ar;resources.audioChunks=[];resources.audioDone=new Promise(resolve=>{ar.ondataavailable=e=>{if(e.data.size)resources.audioChunks.push(e.data);};ar.onstop=()=>resolve(new Blob(resources.audioChunks,{type:ar.mimeType||"audio/webm"}));ar.onerror=()=>resolve(null);});ar.start(1000);}catch(error){console.warn("Separate audio capture unavailable",error);resources.audioRecorder=null;resources.audioDone=null;}}this.resources=resources;this.config=config;this.recorder=recorder;this.chunks=[];this.size=0;this.accumulated=0;
   recorder.ondataavailable=e=>{if(e.data.size){this.chunks.push(e.data);this.size+=e.data.size;if(this.size>=LIMIT&&["recording","paused"].includes(this.state)){this.notify("Recording reached the 512 MB limit; saving clip.");this.stop();}}};
   recorder.onstop=()=>this.finish(recorder);recorder.onerror=e=>{this.notify("Recording error: "+(e.error?.message??"capture interrupted"));this.stop();};
   video.addEventListener("ended",()=>this.stop(),{once:true});this.dialog.close();recorder.start(1000);this.startedAt=performance.now();this.state="recording";this.timer=setInterval(()=>this.render(),500);this.render();
  }catch(error){this.release(resources);if(id===this.sequence){this.resources=null;this.recorder=null;this.state="idle";this.render(error.message??"Recording could not start.");}}
 }
 frame(){
  const source=this.canvas();if(!source?.width||!source?.height)return;
  const r=this.resources;
  if(r?.canvas&&this.state==="recording"&&performance.now()-(r.lastFrame??-Infinity)>=1000/this.config.fps-1){r.lastFrame=performance.now();try{const c=r.canvas,ctx=r.ctx;ctx.fillStyle="#000";ctx.fillRect(0,0,c.width,c.height);const scale=Math.min(c.width/source.width,c.height/source.height),w=source.width*scale,h=source.height*scale;ctx.drawImage(source,(c.width-w)/2,(c.height-h)/2,w,h);}catch(error){this.notify("Canvas capture interrupted: "+error.message);this.stop();}}
  if(this.pendingScreenshot){this.pendingScreenshot=false;const c=document.createElement("canvas");c.width=source.width;c.height=source.height;try{c.getContext("2d").drawImage(source,0,0);c.toBlob(blob=>{if(blob){this.addClip(blob,this.name+"-"+timestamp()+".png",0);this.notify("Screenshot saved in local clips.");}else this.notify("Screenshot failed.");},"image/png");}catch(e){this.notify("Screenshot failed: "+e.message);}}
 }
 screenshot(){if(this.active()){this.pendingScreenshot=true;this.notify("Capturing screenshot…");}}
 togglePause(){if(this.state==="recording"&&this.recorder?.state==="recording"){this.recorder.pause();if(this.resources?.audioRecorder?.state==="recording")this.resources.audioRecorder.pause();this.accumulated+=performance.now()-this.startedAt;this.state="paused";}else if(this.state==="paused"&&this.recorder?.state==="paused"){this.recorder.resume();if(this.resources?.audioRecorder?.state==="paused")this.resources.audioRecorder.resume();this.startedAt=performance.now();this.state="recording";}this.render();}
 stop(){
  if(this.state==="starting"){this.cancelStart();return;}
  if(!["recording","paused"].includes(this.state))return;
  if(this.state==="recording")this.accumulated+=performance.now()-this.startedAt;this.state="stopping";this.render();
  if(this.recorder?.state!=="inactive"){try{this.recorder.stop();}catch{this.finish(this.recorder);}}else if(this.recorder)this.finish(this.recorder);
 }
 async finish(recorder){
  if(this.recorder!==recorder||this.finalizing===recorder)return;this.finalizing=recorder;clearInterval(this.timer);const type=recorder.mimeType||this.chunks[0]?.type||"video/webm",duration=this.duration();
  const blob=new Blob(this.chunks,{type}),name=this.name+"-"+timestamp()+(type.includes("mp4")?".mp4":".webm");const resources=this.resources;let audioBlob=null;if(resources?.audioRecorder&&resources.audioDone){try{if(resources.audioRecorder.state!=="inactive")resources.audioRecorder.stop();audioBlob=await Promise.race([resources.audioDone,new Promise(resolve=>setTimeout(()=>resolve(null),3000))]);}catch{}}this.finalizing=null;this.release(resources);this.resources=null;this.recorder=null;this.chunks=[];this.size=0;this.state="idle";
  if(blob.size){this.addClip(blob,name,duration,audioBlob);this.notify("Recording ready. Open Game Recorder to download your clip.");this.render("Recording saved to local clips.");}
  else this.render("Recording ended without video data.");
 }
 release(r){if(!r)return;if(r.audioRecorder?.state&&r.audioRecorder.state!=="inactive")try{r.audioRecorder.stop();}catch{}for(const [source,target] of r.connections)try{source.disconnect(target);}catch{}for(const t of r.tracks)try{t.stop();}catch{}r.context?.close().catch(()=>{});}
 addClip(blob,name,duration,audioBlob=null){const url=URL.createObjectURL(blob);this.entries.unshift({blob,url,name,duration,audioBlob});this.renderLibrary();}
 renderLibrary(){
  this.audioTrimmer?.refresh();this.library.replaceChildren();if(!this.entries.length){this.library.append(el("p","recorder-note","No clips yet."));return;}
  for(const entry of this.entries){const card=el("div","recorder-clip"),title=el("strong","",entry.name);card.append(title,el("small","",sizeText(entry.blob.size)+(entry.duration?" · "+timeText(entry.duration):"")));const preview=el(entry.blob.type.startsWith("image/")?"img":"video");if(preview.tagName==="VIDEO"){preview.controls=true;preview.preload="metadata";}else preview.alt="Gameplay screenshot";preview.src=entry.url;card.append(preview);const buttons=el("div","recorder-actions"),download=el("button","","Download");download.type="button";download.onclick=()=>{const a=el("a");a.href=entry.url;a.download=entry.name;document.body.append(a);a.click();a.remove();};const remove=el("button","","Delete");remove.type="button";remove.onclick=()=>{if(!confirm("Delete this local clip? Download it first if you want to keep it."))return;this.entries=this.entries.filter(e=>e!==entry);URL.revokeObjectURL(entry.url);this.renderLibrary();};buttons.append(download,remove);card.append(buttons);this.library.append(card);}
 }
}
