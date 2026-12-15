import {makeSeriesDraft,newBatch,runBatch,recoverBatch,approveUncertainRetry,projectRecord,importProject,reviewRecord,importReview,openMarinaStorage,makeMarinaZip,seriesEntries,marinaJsonBlob,marinaSafeName,MAX_ASSET_BYTES} from "./member-marina.mjs";

const make=(doc,tag,attrs={},...kids)=>{
 const node=doc.createElement(tag);
 for(const [name,value] of Object.entries(attrs)){
  if(value==null)continue;
  if(name==="text")node.textContent=value;
  else if(name==="className")node.className=value;
  else node.setAttribute(name,value);
 }
 node.append(...kids);return node;
};
const jsonMax=256*1024;
const audioTypes=new Set(["audio/mpeg","audio/mp3","audio/wav","audio/x-wav","video/mp4"]);
const asJson=async file=>{
 if(!file||!file.size||file.size>jsonMax)throw Error("Choose an exported Starlight JSON file under 256 KB.");
 try{return JSON.parse(await file.text());}catch{throw Error("That file is not valid JSON.");}
};
const languages={"es":"Spanish","fr":"French","de":"German","it":"Italian","pt":"Portuguese","pl":"Polish","ja":"Japanese","ko":"Korean","zh":"Chinese","hi":"Hindi","en":"English"};

/**
 * Call only for an authenticated, paired Marina member. Returns an unmount callback.
 * generate({voiceId,script,requestId}) => Blob; status() => {attemptsRemaining}.
 * Optional dub({blob,targetLang,onProgress,signal}) => approved audio/video Blob.
 */
export function mountMarinaStudio(element,{uid,generate,status,voices=[],dub,mountTier="marina",dubMaxBytes=20*1024*1024,storageFactory=openMarinaStorage,locks=globalThis.navigator?.locks}={}){
 if(!element||mountTier!=="marina"||typeof uid!=="string"||!uid||typeof generate!=="function"||typeof status!=="function")return ()=>{};
 const doc=element.ownerDocument, el=(tag,attrs,...children)=>make(doc,tag,attrs,...children);
 const h=(level,text)=>el("h"+level,{text}), p=text=>el("p",{text}), button=text=>el("button",{type:"button",text}),
  input=(type,attrs={})=>el("input",{type,...attrs}), area=(rows,max,placeholder)=>el("textarea",{rows,maxlength:max,placeholder}),
  field=(label,control)=>el("label",{},label,control), row=(...items)=>el("div",{className:"row"},...items),
  option=(label,value)=>el("option",{value,text:label});
 const panel=el("section",{"aria-label":"Marina series tools"},h(2,"Marina: Series workspace"));
 const msg=el("p",{role:"status",text:"Loading this device’s series workspace…"});
 panel.append(p("Batch narration with a reusable cast, local checkpoints, and private exports. Your ElevenLabs workspace is billed for requests actually sent."),msg);

 const formTitle=input("text",{maxlength:120,placeholder:"Series title"});
 const formVoice=el("select",{});formVoice.append(...voices.map(v=>option(v.name,v.id)));
 const cast=area(3,3000,"Narrator = Rachel\nHero = Adam");
 const script=area(10,24000,"[Chapter: Opening]\n[Narrator] Welcome to the story.\n[Chapter: Next episode]\n[Hero] Let’s go!");
 const credits=area(3,5000,"Creator, voice, music, and other credits");
 const maxR=input("number",{min:1,max:10,value:10}),maxC=input("number",{min:1,max:10000,value:5000});
 panel.append(field("Series title",formTitle),field("Default workspace voice",formVoice),
  field("Reusable cast aliases (one Alias = voice name or ID per line)",cast),
  field("Chapters or episodes",script),field("Credits",credits),
  p("Use [Chapter: Title] or a Markdown heading. Before dialogue, use [Voice Name] or [Cast Alias]. Long dialogue splits into requests of at most 1,000 spoken characters."),
  row(field("Maximum requests for this batch",maxR),field("Maximum spoken characters for this batch",maxC)),
  p("These limits cap requests and characters, not the exact ElevenLabs invoice. The local preview allows up to ten requests per batch and remains subject to the connector’s session limit."));

 const planInfo=el("p",{"aria-live":"polite",text:"Review the script to see the batch size."});
 const plan=button("Review batch"),create=button("Create batch checkpoint"),start=button("Start / resume batch"),
  pause=button("Pause after current request"),retry=button("Allow retry after checking usage");
 const retryConfirm=input("checkbox");
 const retryBox=field("I checked ElevenLabs usage and understand a retry may charge again",retryConfirm);
 create.disabled=start.disabled=pause.disabled=retry.disabled=true;retryBox.hidden=true;retry.hidden=true;
 const progress=el("ul",{}),runInfo=p("No batch checkpoint on this device.");
 panel.append(planInfo,row(plan,create,start,pause),runInfo,progress,retryBox,retry);

 const snap=button("Save local version"),backup=button("Download project JSON"),restore=button("Restore selected version");
 const versions=el("select",{"aria-label":"Saved local version"});
 const fromFile=input("file",{accept:".json,application/json"});
 panel.append(h(3,"Project backups and earlier edits"),p("Versions and project JSON save the script, cast, and credits. Generated audio is exported separately in the project ZIP."),
  row(snap,backup),row(versions,restore),field("Open project JSON from this device",fromFile));

 const exporter=[["music","Music tracks",".mp3,.wav,.ogg,.m4a,.aac,.flac"],["effects","Sound effects",".mp3,.wav,.ogg,.m4a,.aac,.flac"],
 ["video","Finished videos",".mp4,.webm,.mov"],["captions","Captions and transcripts",".srt,.vtt,.txt"]].map(([kind,label,accept])=>{
  const picker=input("file",{accept,multiple:"multiple"});return {kind,picker,label};
 });
 const zip=button("Download project ZIP");
 panel.append(h(3,"Publishing package"),p("The ZIP includes every completed dialogue section by chapter, the project and credits. Add music and effects stems, videos, or captions you exported separately. Unfinished sections are listed in the manifest."),
 ...exporter.map(a=>field(a.label,a.picker)),zip);

 const who=input("text",{maxlength:120}),which=input("text",{maxlength:120}),note=area(3,5000,"Time, chapter, or edit to review");
 const reviewList=el("ul",{}),makeNote=button("Download private review note"),noteFile=input("file",{accept:".json,application/json"});
 panel.append(h(3,"Private review files"),p("Share the preview or project ZIP yourself with a reviewer you trust. They can write a note here and send its JSON back. There are no hosted invitations, shared links, or automatic uploads."),
 row(field("Reviewer name (optional)",who),field("Chapter or timestamp (optional)",which)),
 field("Review note",note),makeNote,field("Read a returned review note",noteFile),reviewList);

 let dubButton,lang,dubFile,dubConsent,dubInfo;
 if(typeof dub==="function"){
  dubFile=input("file",{accept:".mp3,.wav,.mp4,audio/mpeg,audio/wav,video/mp4"});
  lang=el("select",{});lang.append(...Object.entries(languages).map(([id,label])=>option(label,id)));
  dubConsent=input("checkbox");dubButton=button("Send selected file for dubbing");dubInfo=el("p",{"aria-live":"polite"});
  panel.append(h(3,"Alternate language version"),
   p("This sends only the explicitly selected recording to ElevenLabs. Dubbing may charge your workspace separately; it is not covered by the narration batch budget."),
   field("Recording to dub (up to "+Math.floor(dubMaxBytes/1024/1024)+" MB)",dubFile),field("Target language",lang),
   field("I have permission to dub this recording and send it to ElevenLabs",dubConsent),dubButton,dubInfo);
  dubFile.onchange=()=>{dubConsent.checked=false;};
  lang.onchange=()=>{dubConsent.checked=false;};
 }
 element.replaceChildren(panel);

 let disposed=false, busy=false, generating=false, stopAfterItem=false, db, batch=null, history=[], reviews=[], variants=[], reviewed=null,dubAbort;
 const lockName="starlight-marina:"+uid;
 const tell=s=>{if(!disposed)msg.textContent=s;};
 const current=()=>({title:formTitle.value,script:script.value,cast:cast.value,defaultVoiceId:formVoice.value});
 const currentProject=()=>projectRecord(current(),credits.value);
 const setProject=x=>{formTitle.value=x.title;script.value=x.script;cast.value=x.cast;credits.value=x.credits;
  if(voices.some(v=>v.id===x.defaultVoiceId))formVoice.value=x.defaultVoiceId;
  reviewed=null;draw();
 };
 const download=(blob,name)=>{
  if(disposed)return;
  const url=URL.createObjectURL(blob),a=el("a",{href:url,download:name});
  doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
 };
 const draw=()=>{
  if(disposed)return;
  const running=busy;
  for(const control of [plan,snap,backup,restore,fromFile,zip,makeNote,noteFile,dubButton].filter(Boolean))control.disabled=running||!db;
  create.disabled=running||!db||!reviewed||!locks;
  start.disabled=running||!batch||!locks||!batch.jobs.some(x=>x.state==="queued")||batch.jobs.some(x=>x.state==="uncertain");
  pause.disabled=!generating||stopAfterItem;
  const uncertain=!!batch?.jobs.some(x=>x.state==="uncertain");
  retryBox.hidden=retry.hidden=!uncertain;
  retry.disabled=running||!retryConfirm.checked||!locks;
  const done=batch?.jobs.filter(x=>x.state==="done").length||0;
  runInfo.textContent=batch?done+" / "+batch.jobs.length+" sections recorded. Attempts: "+batch.spent.requests+" / "+batch.budget.requests+"; spoken characters applied to budget: "+batch.spent.characters+" / "+batch.budget.characters+".":"No batch checkpoint on this device.";
  progress.replaceChildren(...(batch?.jobs.map(j=>{
   const item=el("li",{text:j.title+" · section "+(j.segment+1)+" · "+j.state});
   if(j.state==="done"&&j.audio instanceof Blob){
    const clip=button("Download");clip.onclick=()=>download(j.audio,marinaSafeName(j.title)+"-"+(j.segment+1)+(/wav/i.test(j.audio.type)?".wav":".mp3"));item.append(" ",clip);
   }
   return item;
  })||[]));
 };
 const drawVersions=()=>{
  versions.replaceChildren(option("Select an earlier edit",""),...history.map((v,i)=>option(v.title+" · "+new Date(v.savedAt).toLocaleString(),String(i))));
 };
 const drawReviews=()=>reviewList.replaceChildren(...reviews.map(r=>el("li",{text:[r.reviewer,r.chapter,r.note].filter(Boolean).join(" · ")})));
 const guarded=fn=>async()=>{
  if(disposed||busy||!db)return;
  busy=true;draw();
  try{await fn();}catch(e){tell(e?.message||"The series workspace couldn’t finish.");}
  finally{busy=false;if(disposed)db?.close();else draw();}
 };
 const underLock=fn=>{
  if(!locks?.request)throw Error("Use a current browser with Web Locks to prevent two tabs from charging for the same batch.");
  return locks.request(lockName,{ifAvailable:true},lock=>{
   if(!lock)throw Error("This series workspace is editing or generating in another tab.");
   return fn();
  });
 };
 const saveBatch=b=>db.put("batch",b);
 const loadBatch=async()=>{
  batch=await db.get("batch")||null;
  if(batch&&recoverBatch(batch))await saveBatch(batch);
 };
 const inputChanged=()=>{reviewed=null;planInfo.textContent="Review again after edits.";draw();};
 for(const ctrl of [formTitle,formVoice,cast,script,maxR,maxC])ctrl.addEventListener("input",inputChanged);
 plan.onclick=guarded(async()=>{
  const parsed=makeSeriesDraft(current(),voices);
  const b={maxRequests:Number(maxR.value),maxCharacters:Number(maxC.value)};
  newBatch(parsed,b);reviewed={parsed,b};
  planInfo.textContent=parsed.chapters.length+" chapters · "+parsed.requests+" requests · "+parsed.characters+" spoken characters. Review the limits, create a checkpoint, then start when ready.";
 });
 create.onclick=guarded(()=>underLock(async()=>{
  const fresh=await db.get("batch");
  if(fresh?.jobs.some(x=>x.state==="done"||x.state==="sending"||x.state==="uncertain")&&
      !doc.defaultView.confirm("Replace the current checkpoint? Download any completed audio first. Already billed requests cannot be undone."))return;
  if(!reviewed)throw Error("Review this batch before creating it.");
  const next=newBatch(reviewed.parsed,reviewed.b);await saveBatch(next);batch=next;
  tell("Checkpoint saved. No ElevenLabs request was sent.");
 }));
 pause.onclick=()=>{stopAfterItem=true;tell("Pausing after any request already in progress.");draw();};
 start.onclick=guarded(()=>underLock(async()=>{
  await loadBatch();if(!batch)throw Error("Create a batch first.");
  stopAfterItem=false;generating=true;draw();
  let result;
  try{result=await runBatch(batch,{save:saveBatch,generate,status,alive:()=>!disposed,paused:()=>stopAfterItem,onChange:draw});}
  finally{generating=false;}
  const messages={complete:"Batch complete. Download the project ZIP when ready.",paused:"Batch paused. Completed sections are saved on this device.",budget:"Stopped at the batch budget. Completed sections are saved.",uncertain:"Delivery was not confirmed. Check your ElevenLabs usage before allowing a retry.", "connector-limit":"The connector has no generation attempts left. Completed sections are saved; reconnect before resuming."};
  tell(messages[result]);
 }));
 retryConfirm.onchange=draw;
 retry.onclick=guarded(()=>underLock(async()=>{
  await loadBatch();
  if(!retryConfirm.checked||!batch||!approveUncertainRetry(batch))return;
  await saveBatch(batch);retryConfirm.checked=false;tell("One uncertain section can be retried. Start or resume to send it.");
 }));
 snap.onclick=guarded(()=>underLock(async()=>{
  history=await db.get("versions")||[];
  history=[currentProject(),...history].slice(0,20);
  await db.put("versions",history);drawVersions();tell("Version saved locally.");
 }));
 backup.onclick=guarded(async()=>{const x=currentProject();download(marinaJsonBlob(x),marinaSafeName(x.title)+".starlight-project.json");});
 restore.onclick=guarded(async()=>{
  const v=versions.value!==""?history[Number(versions.value)]:null;
  if(!v)throw Error("Choose a saved version.");
  if(doc.defaultView.confirm("Replace the current script draft with this saved version? The generation checkpoint is not changed."))setProject(importProject(v));
 });
 fromFile.onchange=guarded(async()=>{
  const f=fromFile.files[0];fromFile.value="";
  if(!f)return;
  const v=importProject(await asJson(f));
  if(doc.defaultView.confirm("Open this private project and replace the current draft? No audio will be generated."))setProject(v);
 });
 makeNote.onclick=guarded(async()=>{
  const v=reviewRecord(formTitle.value,note.value,who.value,which.value);
  download(marinaJsonBlob(v),marinaSafeName(v.title)+".starlight-review.json");
 });
 noteFile.onchange=guarded(()=>underLock(async()=>{
  const f=noteFile.files[0];noteFile.value="";
  if(!f)return;
  reviews=[importReview(await asJson(f)),...(await db.get("reviews")||[])].slice(0,20);
  await db.put("reviews",reviews);drawReviews();tell("Review note saved on this device.");
 }));
 zip.onclick=guarded(async()=>{
  const x=currentProject(), assets=exporter.flatMap(a=>[...a.picker.files].map(blob=>({kind:a.kind,blob})));
  tell("Packing the selected files on this device…");
  const stored=await db.get("batch");
  const file=await makeMarinaZip(seriesEntries(x,{batch:stored,assets,variants,reviews}));
  download(file,marinaSafeName(x.title)+".zip");tell("Project ZIP ready. No files were uploaded.");
 });
 if(dubButton)dubButton.onclick=guarded(async()=>{
  const blob=dubFile.files[0],targetLang=lang.value;
  if(!dubConsent.checked||!blob||!blob.size||!audioTypes.has(blob.type)||blob.size>dubMaxBytes||!Object.hasOwn(languages,targetLang))
   throw Error("Choose an MP3, WAV, or MP4 under the stated size limit and confirm permission.");
  dubConsent.checked=false;
  dubAbort=new AbortController();dubInfo.textContent="Sending the selected recording to ElevenLabs…";
  let result;
  try{result=await dub({blob,targetLang,onProgress:label=>{if(!disposed)dubInfo.textContent=String(label).slice(0,160);},signal:dubAbort.signal});}
  catch(e){if(!disposed)dubInfo.textContent="Dub wasn’t returned. Check your ElevenLabs workspace before trying again.";throw e;}
  finally{dubAbort=null;}
  if(disposed)return;
  if(!(result instanceof Blob)||!result.size||!audioTypes.has(result.type)||result.size>MAX_ASSET_BYTES)throw Error("Unexpected dubbing output.");
  variants=[...variants.slice(-4),{blob:result,language:targetLang}];
  const ext=result.type==="video/mp4"?"mp4":/wav/.test(result.type)?"wav":"mp3";
  download(result,marinaSafeName(formTitle.value)+"-"+targetLang+"."+ext);
  dubInfo.textContent="Dub downloaded. It will also be included if you export this page’s project ZIP.";
 });

 (async()=>{
  try{
   db=await storageFactory(uid);if(disposed){db.close();return;}
   const stored=await db.get("batch");batch=stored||null;
   if(batch)recoverBatch(batch);
   history=await db.get("versions")||[];reviews=await db.get("reviews")||[];
   if(disposed)return;
   drawVersions();drawReviews();draw();
   tell(locks?"Series tools ready. Review a script to plan a batch.":"Batch generation needs Web Locks. Export tools still work.");
  }catch(e){tell(e?.message||"Local storage is unavailable.");draw();}
 })();
 return ()=>{disposed=true;stopAfterItem=true;dubAbort?.abort();element.replaceChildren();if(!busy)db?.close();};
}
