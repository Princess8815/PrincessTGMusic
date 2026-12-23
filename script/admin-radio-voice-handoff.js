import {createVoiceHandoff,getVoiceHandoff,listVoiceHandoffs,consumeVoiceHandoff,validateVoiceScript} from "./radio-voice-handoff.mjs?v=ad-builder-3";
const E=(tag,attrs={})=>Object.assign(document.createElement(tag),attrs),B=text=>E("button",{type:"button",textContent:text}),label=(text,el)=>{const l=E("label",{textContent:text+" "});l.append(el);return l;};
export function mountRadioVoiceHandoff(root,{destination,getUser,onImport}){
 const what=destination==="show"?"Show Builder":"Ad Builder",details=E("details",{className:"radio-manager-crud radio-voice-handoff"}),summary=E("summary",{textContent:"Episode Builder — script to "+(destination==="show"?"host audio":"commercial voice")}),
 title=E("input",{type:"text",maxLength:120,placeholder:destination==="show"?"Host segment title":"Voice segment title"}),script=E("textarea",{rows:6,placeholder:"[Kirstin]\nYour script goes here."}),file=E("input",{type:"file",accept:".txt,text/plain"}),open=B("Open script in ElevenLabs Episode Builder"),
 link=E("a",{textContent:"Open Episode Builder",target:"_blank",rel:"noopener",hidden:true}),ready=E("select"),refresh=B("Find rendered Episode Builder audio"),importButton=B("Import previewed audio into "+what),status=E("p",{className:"helper",role:"status"});
 let busy=false,rows=[],channel;
 const message=t=>status.textContent=t;
 function sync(){for(const n of [title,script,file,ready,refresh])n.disabled=busy;open.disabled=busy||!script.value.trim();importButton.disabled=busy||!ready.value;}
 async function find(){
  const uid=await getUser(),previous=ready.value;rows=(await listVoiceHandoffs(uid,destination)).filter(j=>j.status==="ready");
  ready.replaceChildren(new Option("Choose a rendered recording",""),...rows.map(j=>new Option(j.title+" · "+j.durationSeconds.toFixed(2)+" sec",j.id)));
  if(rows.some(j=>j.id===previous))ready.value=previous;else if(rows.length===1)ready.value=rows[0].id;
  sync();return rows;
 }
 async function refreshReady(){
  if(busy)return;busy=true;sync();try{await find();message(rows.length?rows.length+" rendered recording(s) ready to import.":"No rendered recordings yet. Preview your generated audio in Episode Builder and send it here.");}
  catch(e){message(e.message);}finally{busy=false;sync();}
 }
 file.onchange=async()=>{
  const f=file.files?.[0];if(!f)return;
  try{if(f.size>200000)throw Error("Script file is too large (max 200 KB).");const text=validateVoiceScript(await f.text());if(script.value.trim()&&!confirm("Replace the current script with the attached text file?"))return;script.value=text;message("Script attached. Nothing will generate until you confirm in Episode Builder.");}
  catch(e){message(e.message);}finally{file.value="";sync();}
 };
 script.oninput=ready.onchange=sync;refresh.onclick=refreshReady;
 open.onclick=async()=>{
  if(open.disabled)return;let tab=null;try{tab=window.open("about:blank","_blank");if(tab)tab.opener=null;}catch{}
  busy=true;sync();try{
   const uid=await getUser(),job=await createVoiceHandoff({uid,destination,script:script.value,title:title.value});
   const href=new URL("../pages/voice-studio.html",location.href);href.searchParams.set("radioHandoff",job.id);
   link.href=href.href;link.hidden=false;
   if(tab)tab.location.href=href.href;
   message("Review the attached script in Episode Builder. Generate only after its existing credit confirmation, preview the WAV, then choose Send to "+what+".");
  }catch(e){if(tab)tab.close();message(e.message);}finally{busy=false;sync();}
 };
 importButton.onclick=async()=>{
  if(importButton.disabled)return;busy=true;sync();
  try{const uid=await getUser(),job=await getVoiceHandoff(ready.value,uid);
   if(!job||job.destination!==destination||job.status!=="ready")throw Error("Render and send the audio from Episode Builder first.");
   await onImport(new File([job.blob],"voice-studio-render.wav",{type:"audio/wav"}),job);
   await consumeVoiceHandoff(job.id,uid);await find();message("Imported into "+what+". No download or re-upload needed.");
  }catch(e){message(e.message);}finally{busy=false;sync();}
 };
 try{channel=new BroadcastChannel("ptg-radio-voice-ready");channel.onmessage=e=>{if(e.data?.destination===destination&&details.open)void refreshReady();};}catch{}
 details.addEventListener("toggle",()=>{if(details.open)void refreshReady();});
 details.append(summary,E("p",{className:"helper",textContent:"Attach a .txt script or paste it here. Use [voice name], [Song: title] or [Audio: name] in the existing Episode Builder. No automatic generation, charges or publication. Preview there, then send the rendered WAV back here."}),label("Recording title",title),label("Tagged episode script",script),label("Attach script (.txt)",file),open,link,refresh,label("Rendered recording",ready),importButton,status);
 root.append(details);sync();return {refresh:refreshReady};
}
