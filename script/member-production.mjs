import {productionTracks,productionTrackLabel,productionLimits,productionPlan,validateProductionClip,cleanProductionCues,parseProductionCues,productionSubtitle,putProductionHandoff,productionCuesFromWords,editProductionClipByCue,listProductionTemplates,readProductionTemplate,addProductionTemplate,removeProductionTemplate} from "./member-production-core.mjs";
import {pcm,wav} from "./episode-studio.mjs";
const RATE=44100;
const sizeLimit=45_000_000;
function element(name,text){const el=document.createElement(name);if(text!==undefined)el.textContent=text;return el;}
function button(text,click){const b=element("button",text);b.type="button";b.onclick=click;return b;}
function label(name,input){const el=element("label",name);el.append(input);return el;}
function select(entries){const el=element("select");for(const [value,title] of entries)el.append(new Option(title,value));return el;}
function number(min,max,step,value){const el=element("input");el.type="number";el.min=min;el.max=max;el.step=step;el.value=value;return el;}
function point(n){return n.toFixed(2);}
function slug(raw){return String(raw||"starlight-production").normalize("NFKC").replace(/[^a-z0-9 _-]/gi,"_").trim().slice(0,100)||"starlight-production";}
function checkReader(){if(!globalThis.OfflineAudioContext)throw Error("This browser does not support local timeline audio.");}
export async function renderProductionAudio(clips,{lanes=productionTracks}={}){
 checkReader();
 const plan=productionPlan(clips,lanes),ctx=new OfflineAudioContext(2,Math.ceil(RATE*plan.duration),RATE);
 for(const p of plan.clips){
  if(!p.buffer)throw Error("Reload the source for "+p.title+".");
  const audio=ctx.createBufferSource(),gain=ctx.createGain();
  audio.buffer=p.buffer;audio.connect(gain).connect(ctx.destination);
  gain.gain.setValueAtTime(p.fadeIn?0:p.gain,p.at);
  if(p.fadeIn)gain.gain.linearRampToValueAtTime(p.gain,p.at+p.fadeIn);
  if(p.fadeOut){gain.gain.setValueAtTime(p.gain,p.at+p.length-p.fadeOut);gain.gain.linearRampToValueAtTime(0,p.at+p.length);}
  audio.start(p.at,p.offset,p.length);
 }
 return wav([pcm(await ctx.startRendering())],RATE,0);
}
export function deriveProductionCues(clips,manual=""){
 const {duration}=productionPlan(clips),opts={length:duration};
 const auto=clips.filter(c=>!c.muted).flatMap(c=>(c.cues||[]).map(cue=>{
  const start=Math.max(c.offset,cue.start),end=Math.min(c.offset+c.length,cue.end);
  return {start:c.at+start-c.offset,end:c.at+end-c.offset,text:cue.text};
 }).filter(x=>Math.round(x.end*1000)>Math.round(x.start*1000)));
 return cleanProductionCues([...auto,...parseProductionCues(manual,opts)],opts);
}
export function mountMemberProduction(container,{uid,status,getLatest,generateSfx,transcribe,allowStems=false,videoUrl="../pages/video-studio.html?fromVoice=1"}={}){
 if(!container||typeof uid!=="string"||!uid)throw Error("Sign in before opening Studio production.");
 let clips=[],latest=null,busy=false,alive=true,serial=0,previewUrl=null;
 const urls=new Set(), cached=new WeakMap();
 const panel=element("section"),banner=element("p","Start with your latest recording, then layer music and effects. Changes stay on this device while this page is open.");
 const heading=element("h2","Production timeline"),notice=element("p");notice.setAttribute("role","status");
 const author=element("input");author.type="text";author.maxLength=150;author.placeholder="Starlight production";
 const importLane=select(productionTracks.map(x=>[x,productionTrackLabel(x)])),file=element("input");file.type="file";file.accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac";
 const fileRow=element("div"),location=number(0,productionLimits.seconds,.01,0),guide=element("p","Start and trim are measured in seconds. Clips can overlap or leave a gap.");
 const tracks=element("div");tracks.className="member-production-tracks";
 const timeline=element("div");timeline.setAttribute("aria-label","Multitrack clip positions");timeline.style.display="grid";timeline.style.gap="6px";
 const caption=element("textarea");caption.rows=4;caption.maxLength=700000;caption.placeholder="0.000 --> 2.500 Opening line";
 const audio=element("audio");audio.controls=true;audio.hidden=true;
 const renderLink=element("a","Download timeline WAV");renderLink.hidden=true;renderLink.download="starlight-production.wav";
 const videoLink=element("a","Open Video Studio");videoLink.hidden=true;videoLink.href=videoUrl;
 function info(msg){notice.textContent=msg;if(alive)status?.(msg);}
 const dismissOld=()=>{audio.pause();audio.removeAttribute("src");audio.hidden=true;renderLink.removeAttribute("href");renderLink.hidden=true;videoLink.hidden=true;if(previewUrl){URL.revokeObjectURL(previewUrl);urls.delete(previewUrl);previewUrl=null;}};
 function check(token){if(!alive||token!==serial)throw Error("This studio session changed.");}
 function action(fn){return async(e)=>{
  e?.preventDefault?.();
  if(!alive||busy)return;
  const trigger=e?.currentTarget;const n=++serial;
  busy=true;if(trigger&&trigger.tagName==="BUTTON")trigger.disabled=true;
  try{await fn(n);}
  catch(error){if(alive&&n===serial)info(error?.message||"The timeline could not complete that action.");}
  finally{if(alive&&n===serial){busy=false;if(trigger&&trigger.tagName==="BUTTON"&&trigger.isConnected)trigger.disabled=false;}}
 };}
 async function decode(blob,token){
  if(!(blob instanceof Blob)||!blob.size||blob.size>sizeLimit)throw Error("Choose an audio file under 45 MB.");
  if(cached.has(blob))return cached.get(blob);
  checkReader();
  // Limit duration before allocation using local metadata when the browser can read it.
  const probe=element("audio");probe.preload="metadata";const src=URL.createObjectURL(blob);
  try{
   const duration=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error("This browser cannot read that audio file’s duration.")),4500);
    probe.onloadedmetadata=()=>{clearTimeout(timer);resolve(probe.duration);};
    probe.onerror=()=>{clearTimeout(timer);reject(Error("This browser cannot read that audio format."));};
    probe.src=src;
   });
   check(token);
   if(!Number.isFinite(duration)||duration>productionLimits.seconds)throw Error("Choose a source shorter than ten minutes.");
  }finally{probe.removeAttribute("src");URL.revokeObjectURL(src);}
  let buffer;
  try{buffer=await new OfflineAudioContext(2,1,RATE).decodeAudioData(await blob.arrayBuffer());}
  catch{throw Error("This browser couldn’t decode that audio.");}
  check(token);
  if(!buffer.length||!Number.isFinite(buffer.duration)||buffer.duration>productionLimits.seconds)throw Error("Choose a source shorter than ten minutes.");
  cached.set(blob,buffer);return buffer;
 }
 async function add(value,lane,at,token){
  if(clips.length>=productionLimits.clips)throw Error("Use up to 24 clips per timeline.");
  const buffer=await decode(value.blob,token);check(token);
  const seconds=[...new Set([...clips.map(x=>x.buffer),buffer])].reduce((sum,x)=>sum+x.duration,0);if(seconds>900)throw Error("The timeline can load up to 15 minutes of distinct source audio.");
  const id=crypto.randomUUID(),title=String(value.title||productionTrackLabel(lane)).replace(/[\x00-\x1f\x7f]/g," ").slice(0,100);
  const cues=value.cues?.length?cleanProductionCues(value.cues.map(cue=>({...cue,end:Math.min(buffer.duration,cue.end)})).filter(cue=>Math.round(cue.end*1000)>Math.round(cue.start*1000)),{length:buffer.duration}):[];
  const clip=validateProductionClip({id,title,lane,at,length:buffer.duration,offset:0,sourceLength:buffer.duration,gain:1,buffer,cues,blob:value.blob});
  clips=[...clips,clip];dismissOld();draw();info("Added "+title+" to "+productionTrackLabel(lane)+".");
 }
 function update(id,values){
  if(!alive||busy)return;
  try{clips=clips.map(x=>x.id===id?validateProductionClip({...x,...values}):x);dismissOld();draw();}
  catch(e){info(e.message);}
 }
 function draw(){
  tracks.replaceChildren();timeline.replaceChildren();
  const scale=Math.max(10,...clips.map(c=>c.at+c.length));
  for(const lane of productionTracks){
   const h=element("h3",productionTrackLabel(lane)), laneBody=element("div"),laneClips=clips.filter(x=>x.lane===lane).sort((a,b)=>a.at-b.at);
   const mini=element("div");mini.style.position="relative";mini.style.height=Math.max(27,laneClips.length*24)+"px";mini.style.background="rgba(144,120,202,.14)";mini.style.borderRadius="6px";
   for(const [i,clip] of laneClips.entries()){
    const node=element("span",clip.title);node.title=clip.title+" · "+point(clip.at)+" to "+point(clip.at+clip.length)+" seconds";node.style.position="absolute";node.style.left=(100*clip.at/scale)+"%";node.style.width=Math.max(.9,100*clip.length/scale)+"%";node.style.top=(i*24+3)+"px";node.style.background=clip.muted?"#626070":lane==="voice"?"#62458e":lane==="music"?"#1e7581":"#954b30";node.style.color="#fff";node.style.fontSize=".75rem";node.style.overflow="hidden";node.style.whiteSpace="nowrap";node.style.textOverflow="ellipsis";node.style.borderRadius="4px";mini.append(node);
    const card=element("details"),head=element("summary",clip.title+" · "+point(clip.at)+"–"+point(clip.at+clip.length)+" s"+(clip.muted?" (muted)":""));
    const edit=element("div");edit.className="row";
    const start=number(0,600,.01,clip.at),trim=number(0,600,.01,clip.offset),len=number(.001,600,.001,clip.length),gain=number(0,2,.01,clip.gain);
    const fadeIn=number(0,600,.01,clip.fadeIn),fadeOut=number(0,600,.01,clip.fadeOut);
    const laneInput=select(productionTracks.map(x=>[x,productionTrackLabel(x)]));laneInput.value=clip.lane;
    const mute=element("input");mute.type="checkbox";mute.checked=!!clip.muted;
    edit.append(label("Track",laneInput),label("Starts at",start),label("Skip from source",trim),label("Clip length",len),label("Volume (0–2)",gain),label("Fade in",fadeIn),label("Fade out",fadeOut),label("Mute",mute),
     button("Apply clip changes",()=>update(clip.id,{at:start.valueAsNumber,offset:trim.valueAsNumber,length:len.valueAsNumber,gain:gain.valueAsNumber,fadeIn:fadeIn.valueAsNumber,fadeOut:fadeOut.valueAsNumber,lane:laneInput.value,muted:mute.checked})),
     button("Remove clip",()=>{if(alive&&!busy){clips=clips.filter(x=>x.id!==clip.id);dismissOld();draw();info("Removed "+clip.title+".");}}));
    if(clip.cues?.length){
     const transcript=element("details"),choose=select(clip.cues.map((c,i)=>[String(i),point(c.start)+" s · "+c.text]));
     const text=element("textarea");text.rows=2;text.maxLength=400;
     const sync=()=>{text.value=clip.cues[Number(choose.value)]?.text||"";};choose.onchange=sync;sync();
     const applyCut=mode=>{
      if(!alive||busy)return;
      try{
       const parts=editProductionClipByCue(clip,Number(choose.value),mode,()=>crypto.randomUUID());
       if(clips.length-1+parts.length>productionLimits.clips)throw Error("Remove a clip before splitting this passage.");
       clips=clips.flatMap(c=>c.id===clip.id?parts:[c]);dismissOld();draw();info(mode==="keep"?"Trimmed to the selected transcript passage.":"Removed the selected spoken passage without shifting the rest of the timeline.");
      }catch(e){info(e.message);}
     };
     transcript.append(element("summary","Edit by transcript"),label("Spoken passage",choose),label("Caption text",text),
      button("Correct caption",()=>{
       if(!alive||busy)return;
       const i=Number(choose.value);
       try{
        const cues=cleanProductionCues(clip.cues.map((c,j)=>i===j?{...c,text:text.value}:c),{length:clip.sourceLength});
        clips=clips.map(c=>c.id===clip.id?{...c,cues}:c);videoLink.hidden=true;draw();info("Caption corrected. Audio is unchanged.");
       }catch(e){info(e.message);}
      }),button("Keep just this passage",()=>applyCut("keep")),button("Remove this passage",()=>applyCut("remove")));
     edit.append(transcript);
    }
    if(typeof transcribe==="function"&&lane==="voice"){
     const confirm=element("input");confirm.type="checkbox";
     const go=button("Transcribe this source in ElevenLabs",action(async n=>{
      if(!confirm.checked)throw Error("First choose to send this audio to ElevenLabs for transcription.");
      confirm.checked=false;
      info("Sending only this audio source to your ElevenLabs workspace…");
      const result=await transcribe(clip.blob);check(n);
      const cues=productionCuesFromWords(result?.words,{length:clip.sourceLength});
      clips=clips.map(x=>x.id===clip.id?{...x,cues}:x);
      dismissOld();draw();info("Added "+cues.length+" timed captions. Trimming or moving the clip updates their placement.");
     }));
     edit.append(label("Send the full source audio to ElevenLabs (may use credits)",confirm),go);
    }
    card.append(head,edit);laneBody.append(card);
   }
   if(!laneClips.length)laneBody.append(element("p","No clips on this track."));
   timeline.append(element("strong",productionTrackLabel(lane)),mini);
   tracks.append(h,laneBody);
  }
  timeline.prepend(element("small","Scale: 0 to "+point(scale)+" seconds."));
 }
 const addLatest=button("Add latest recording",action(async n=>{
  const source=latest||await getLatest?.();check(n);
  if(!source?.blob)throw Error("Generate a recording first, or add a local file.");
  await add(source,"voice",location.valueAsNumber,n);
 }));
 file.onchange=action(async n=>{
  const picked=file.files[0];file.value="";if(!picked)return;
  await add({blob:picked,title:picked.name},importLane.value,location.valueAsNumber,n);
 });
 fileRow.className="row";fileRow.append(label("Place at (seconds)",location),addLatest,label("Import to track",importLane),label("Add local audio",file));
 function updatePreview(blob){dismissOld();previewUrl=URL.createObjectURL(blob);urls.add(previewUrl);audio.src=previewUrl;audio.hidden=false;renderLink.href=previewUrl;renderLink.download=slug(author.value)+".wav";renderLink.hidden=false;}
 function dl(blob,name){
  const url=URL.createObjectURL(blob);urls.add(url);const a=element("a");a.href=url;a.download=name;a.click();
  setTimeout(()=>{URL.revokeObjectURL(url);urls.delete(url);},2000);
 }
 const templates=element("details"),templateName=element("input"),templateList=element("select"),templateRow=element("div");
 const replaceTemplate=element("input"),deleteTemplate=element("input");
 replaceTemplate.type=deleteTemplate.type="checkbox";
 templateName.type="text";templateName.maxLength=80;templateName.placeholder="My intro and outro";
 templateRow.className="row";
 async function refreshTemplates(n,selected){
  const rows=await listProductionTemplates(uid);check(n);
  templateList.replaceChildren(new Option(rows.length?"Choose a template":"No saved templates",""),...rows.map(r=>new Option(r.name,r.id)));
  if(selected)templateList.value=selected;
 }
 templates.ontoggle=action(async n=>{if(templates.open)await refreshTemplates(n);});
 templateRow.append(label("New template name",templateName),button("Save timeline as a template",action(async n=>{
  const id=await addProductionTemplate(uid,{name:templateName.value,title:author.value,caption:caption.value,clips});check(n);
  templateName.value="";await refreshTemplates(n,id);info("Template saved to this browser for this account.");
 })),label("Saved templates",templateList),label("Replace the current timeline",replaceTemplate),
 button("Load template",action(async n=>{
  if(!templateList.value)throw Error("Choose a template first.");
  if(clips.length&&!replaceTemplate.checked)throw Error("Check Replace the current timeline before loading into an existing project.");
  const template=await readProductionTemplate(uid,templateList.value);check(n);
  if(!template)throw Error("This template is no longer on this device.");
  const next=[];let seconds=0;
  for(const raw of template.clips){
   const buffer=await decode(raw.blob,n);
   if(!next.some(x=>x.buffer===buffer))seconds+=buffer.duration;
   if(seconds>900)throw Error("The template has too much source audio for the preview.");
   next.push(validateProductionClip({...raw,id:crypto.randomUUID(),buffer,sourceLength:buffer.duration}));
  }
  check(n);clips=next;author.value=template.title;caption.value=template.caption;replaceTemplate.checked=false;dismissOld();draw();info("Loaded "+template.name+".");
 })),label("Confirm removing the selected template",deleteTemplate),button("Remove template",action(async n=>{
  if(!templateList.value||!deleteTemplate.checked)throw Error("Choose a template and confirm its removal.");
  await removeProductionTemplate(uid,templateList.value);check(n);deleteTemplate.checked=false;await refreshTemplates(n);info("Template removed from this browser.");
 })));
 templates.append(element("summary","Reusable show templates"),element("p","Save a setup with your intro, outro, and other repeat clips, then load it for a new episode. It stays on this browser and account."),templateRow);
 const toolbar=element("div");
 toolbar.className="row";
 toolbar.append(button("Render and preview WAV",action(async n=>{info("Rendering on this device…");const blob=await renderProductionAudio(clips);check(n);updatePreview(blob);info("Timeline ready to play or download.");})),renderLink);
 if(allowStems)for(const lane of productionTracks)toolbar.append(button("Export "+productionTrackLabel(lane).toLowerCase()+" stem",action(async n=>{
  if(!clips.some(x=>x.lane===lane&&!x.muted))throw Error("This track has no unmuted clips.");
  const blob=await renderProductionAudio(clips,{lanes:[lane]});check(n);dl(blob,slug(author.value)+"-"+lane+".wav");info("Stem exported from time zero to the end of the timeline.");
 })));
 for(const ext of ["srt","vtt"])toolbar.append(button("Export "+ext.toUpperCase(),action(async()=>{
  const c=deriveProductionCues(clips,caption.value);dl(new Blob([productionSubtitle(c,ext)],{type:ext==="vtt"?"text/vtt":"application/x-subrip"}),slug(author.value)+"."+ext);
  info("Exported "+c.length+" captions.");
 })));
 toolbar.append(button("Prepare Video Studio handoff",action(async n=>{
  const {duration}=productionPlan(clips),cues=deriveProductionCues(clips,caption.value);
  const blob=await renderProductionAudio(clips);check(n);
  await putProductionHandoff(uid,{blob,title:author.value,cues,duration});check(n);
  videoLink.hidden=false;info("Audio and "+cues.length+" aligned captions are ready in Video Studio on this browser.");
 })),videoLink);
 caption.oninput=()=>{videoLink.hidden=true;};
 panel.append(heading,banner,notice,label("Project title",author),templates,fileRow,guide,timeline,tracks);
 if(typeof generateSfx==="function"){
  const prompt=element("input");prompt.type="text";prompt.maxLength=500;prompt.placeholder="Water lapping against a wooden dock";
  const duration=number(.5,22,.1,2),sfxAt=number(0,600,.01,0),row=element("div");row.className="row";
  row.append(label("Effect prompt",prompt),label("Effect length",duration),label("Place at",sfxAt),button("Generate sound effect",action(async n=>{
   const text=prompt.value.trim(),seconds=duration.valueAsNumber,at=sfxAt.valueAsNumber;
   if(!text||text.length>500||!Number.isFinite(seconds)||seconds<.5||seconds>22||!Number.isFinite(at)||at<0||at+seconds>600)throw Error("Enter a prompt and valid time.");
   if(clips.length>=productionLimits.clips)throw Error("Remove a clip before generating another.");
   info("Generating through your ElevenLabs workspace…");const blob=await generateSfx(text,seconds);check(n);
   await add({title:text,blob},"sfx",at,n);
  })));
  panel.append(element("h3","Generate a sound effect"),element("p","Only the prompt is sent to your ElevenLabs workspace. Generation may use credits."),row);
 }
 panel.append(element("h3","Captions"),element("p","Timing from recordings follows their clips. Add manual cues as start --> end text, one per line."),label("Extra captions",caption),toolbar,audio);
 container.replaceChildren(panel);draw();
 return {setLatest(value){if(alive){latest=value;addLatest.title=value?.title||"Add the latest recording";}},
  destroy(){alive=false;serial++;audio.pause();for(const u of urls)URL.revokeObjectURL(u);urls.clear();cached.delete(latest?.blob);latest=null;clips=[];container.replaceChildren();},
  getMix:async()=>({blob:await renderProductionAudio(clips),duration:productionPlan(clips).duration,cues:deriveProductionCues(clips,caption.value),title:author.value})
 };
}
