import {isLocalCommunity} from "./community-local-auth.mjs";
import {listDeviceMusic,getDeviceMusic,isDeviceMusicId,addDeviceMusic} from "./device-local-music.mjs";
import {pcm,wav} from "./episode-studio.mjs";
import {withPrincessTGMusicCredit} from "./member-music-credit.mjs";
import {autoTagMemberScript,parseMemberScript,memberVoiceTag,memberSongTag,memberDraftStorage} from "./member-script.mjs";
import {mountDemo,studioScript} from "./starlight-script-demo.mjs";
const $=id=>document.getElementById(id);
const status=message=>{$("status").textContent=message;};
const hosted=location.origin==="https://feat-axolotl-2-1-2-social-pr.princesstgcreations.pages.dev";
const route="https://princesstg-member-voice-hosted-preview.transgirl1991.workers.dev/member-local-voice/";
const aliasesKey=uid=>"ptg-local-member-voice-presets-v1:"+uid;
let serial=0,auth,user,voices=[],tracks=[],songs=[],raw,recordURL,mixURL,busy=false,canUseAdvancedTools=false;
let linePreviewURL=null,activeTier="bubbles",workspaceVoiceAccess=false,editor,production,disposeMarina,latest=null;
const approvedMusicPick=async(expected)=>{
 const id=$("music").value;
 if(!id)return null;
 if(isDeviceMusicId(id)){const track=await getDeviceMusic(expected.uid,id);if(!track)throw Error("This local song is no longer available.");return {blob:track.blob,gain:Number($("gain").value)/100};}
 const track=tracks.find(x=>"princess:"+x.id===id);
 if(!track||!["aqualily","marina"].includes(activeTier))throw Error("That approved track is not available to this account.");
 return {blob:await (await request("music/"+encodeURIComponent(track.id),undefined,expected)).blob(),gain:Number($("gain").value)/100,attribution:[track]};
};
const title=t=>t.charAt(0).toUpperCase()+t.slice(1);
function resetMix(){if(mixURL)URL.revokeObjectURL(mixURL);mixURL=null;$("mix-download").hidden=true;$("mix-download").removeAttribute("href");}
function clearAudio(){
 resetMix();if(recordURL)URL.revokeObjectURL(recordURL);recordURL=null;raw=null;
 $("audio").pause();$("audio").removeAttribute("src");$("audio").hidden=true;
 $("download").removeAttribute("href");$("download").hidden=true;$("mix").disabled=true;
}
function readPresets(){
 try{
  const found=JSON.parse(localStorage.getItem(aliasesKey(user.uid))||"[]");
  return Array.isArray(found)?found.filter(p=>typeof p?.id==="string"&&typeof p?.name==="string"):[];
 }catch{return [];}
}
function paintPresets(){
 const list=$("presets");list.replaceChildren();const rows=readPresets();
 $("preset-label").textContent=rows.length?rows.length+" saved voices":"Saved voices";
 for(const [i,p] of rows.entries()){
  const li=document.createElement("li"),button=document.createElement("button"),remove=document.createElement("button");
  const active=voices.some(v=>v.id===p.id);
  li.append(p.name+(active?"":" (inactive)"));
  button.type=remove.type="button";button.textContent="Use";button.disabled=!active;
  button.onclick=()=>{$("voice").value=p.id;};
  remove.textContent="Remove";remove.onclick=()=>{
   try{const current=readPresets();localStorage.setItem(aliasesKey(user.uid),JSON.stringify(current.filter((_,n)=>n!==i)));paintPresets();}
   catch{status("Couldn’t change saved voices in this browser.");}
  };
  li.append(" ",button," ",remove);list.append(li);
 }
}
async function request(path,data,expected=user){
 const form=data instanceof FormData;
 if(!expected||expected!==user||expected!==auth.currentUser)throw Error("Sign in on the home page first, then reopen this studio.");
 const token=await expected.getIdToken();
 if(expected!==user)throw Error("Your sign-in changed.");
 let r;
 try{r=await fetch(route+path,{
  cache:"no-store",headers:{Authorization:"Bearer "+token,...(data&&!form?{"Content-Type":"application/json"}:{})},
  ...(data?{method:"POST",body:form?data:JSON.stringify(data)}:{})
 });}catch{throw Error("Voice Studio couldn’t connect. Please try again.");}
 if(expected!==user||expected!==auth.currentUser)throw Error("Your sign-in changed.");
 if(!r.ok)throw Error((await r.json().catch(()=>null))?.error||"Voice Studio could not complete that request.");
 return r;
}
async function refreshUsage(expected,n){
 $("usage").textContent="Checking your ElevenLabs usage…";
 try{
  const d=await (await request("usage",undefined,expected)).json();
  if(n!==serial)return;
  const fields=[];
  if(d.plan)fields.push("ElevenLabs "+title(d.plan));
  if(d.used!==null&&d.included!==null)fields.push(d.used.toLocaleString()+" / "+d.included.toLocaleString()+" credits used this period");
  if(d.status)fields.push(d.status.replaceAll("_"," "));
  if(d.resetUnix>0&&d.resetUnix<253402300800)fields.push("Resets "+new Date(d.resetUnix*1000).toLocaleDateString());
  $("usage").textContent=fields.join(" · ")||"ElevenLabs didn’t return usage for this account.";
 }catch(e){if(n===serial)$("usage").textContent=e.message;}
}
function paintSongs(){
 $("script-music").replaceChildren(new Option("Choose a song",""),...songs.map(t=>new Option(t.title,t.id)));
 $("music").replaceChildren(new Option("No background music",""),...songs.map(t=>new Option("On this device: "+t.title,t.id)),...tracks.map(t=>new Option("PrincessTG: "+t.title,"princess:"+t.id)));
}
function insertScriptTag(tag){
 const el=$("line"),a=el.selectionStart,b=el.selectionEnd;
 const value=(a&&el.value[a-1]!=="\n"?"\n":"")+tag+"\n";
 if(el.value.length-(b-a)+value.length>el.maxLength)throw Error("This script is too long.");
 el.setRangeText(value,a,b,"end");el.focus();
}
function resetLinePreview(){
 if(linePreviewURL)URL.revokeObjectURL(linePreviewURL);
 linePreviewURL=null;const preview=$("line-preview");preview.pause();preview.removeAttribute("src");preview.hidden=true;
}
function clearRoadmap(){
 setDemoConnected(false);
 resetLinePreview();
 editor?.reset();editor=null;
 production?.destroy();production=null;
 disposeMarina?.();disposeMarina=null;
 latest=null;activeTier="bubbles";workspaceVoiceAccess=false;
 for(const id of ["flowey-editor","production-tools","marina-tools","timed-controls"]){const el=$(id);el.hidden=true;if(id!=="timed-controls")el.replaceChildren();}
 $("timed-speech").checked=false;
 $("script-check").textContent="";
}
const currentVoices=()=>editor?.resolveAliases(voices)??voices;
const planScript=(maxCharacters=1000)=>parseMemberScript($("line").value,{voices:currentVoices(),songs,defaultId:$("voice").value,maxCharacters});
function saveAs(blob,name){
 const link=document.createElement("a"),url=URL.createObjectURL(blob);link.href=url;link.download=name;link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function sendGeneration(expected,voiceId,script,extras={}){
 return request("generate",{voiceId,script,requestId:crypto.randomUUID(),...extras},expected);
}
function mediaForm(blob,targetLang){
 const form=new FormData();
 form.set("file",blob,blob.name||"member-media");
 if(targetLang)form.set("targetLang",targetLang);
 return form;
}
async function dubMember(expected,{blob,targetLang,onProgress,signal}){
 const check=()=>{if(signal?.aborted)throw new DOMException("Stopped checking. The provider job may still run.","AbortError");};
 check();
 const {job}=await (await request("dub",mediaForm(blob,targetLang),expected)).json();
 for(let i=0;i<90;i++){
  check();
  const {status:state}=await (await request("dub/"+job,undefined,expected)).json();
  onProgress?.(state);
  if(state==="completed")return (await request("dub/"+job+"/audio",undefined,expected)).blob();
  if(state==="failed"||state==="stale")throw Error("ElevenLabs couldn’t complete this dub. Check your provider projects before retrying.");
  await new Promise(resolve=>setTimeout(resolve,5000));
 }
 throw Error("The dub is still processing. Check your ElevenLabs Dubbing projects before retrying.");
}
function captionCues(words,offset){
 const result=[];let group=[];
 const flush=()=>{
  if(!group.length)return;
  const start=offset+group[0].start,end=offset+group.at(-1).end;
  if(end>start)result.push({start,end,text:group.map(w=>w.text).join(" ")});
  group=[];
 };
 for(const w of words??[]){
  if(group.length&&(group.length>=7||w.start-group.at(-1).end>.6||w.end-group[0].start>4))flush();
  group.push(w);
 }
 flush();return result;
}
async function mountRoadmap(expected,n){
 if(n!==serial||!canUseAdvancedTools)return;
 const [{mountMemberFlowey},productionModule,marinaModule]=await Promise.all([
  import("./member-flowey.mjs"),
  workspaceVoiceAccess?import("./member-production.mjs"):null,
  activeTier==="marina"?import("./member-marina-ui.mjs"):null
 ]);
 if(n!==serial)return;
 const visibleStatus=message=>{if(n===serial)status(message);};
 editor=mountMemberFlowey($("flowey-editor"),{
  getContext:()=>({uid:n===serial?expected.uid:null,tier:activeTier,voices}),
  generate:async({voiceId,text,modelId,pace,stability,style})=>{
   const knobs=Object.fromEntries(Object.entries({modelId,pace,stability,style}).filter(([,v])=>v!==undefined));
   const response=await sendGeneration(expected,voiceId,text,knobs);
   return response.blob();
  },
  loadSong:id=>getDeviceMusic(expected.uid,id),
  loadBed:()=>approvedMusicPick(expected),
  attemptsRemaining:async()=>(await (await request("status",undefined,expected)).json()).attemptsRemaining,
  status:visibleStatus
 });
 editor.refresh();
 if(productionModule){
  $("production-tools").hidden=false;$("timed-controls").hidden=false;
  production=productionModule.mountMemberProduction($("production-tools"),{
   uid:expected.uid,status:visibleStatus,getLatest:()=>latest,
   generateSfx:async(prompt,seconds)=>(await request("sfx",{prompt,seconds},expected)).blob(),
   transcribe:async blob=>(await request("transcribe",mediaForm(blob),expected)).json(),
   allowStems:activeTier==="marina"
  });
 }
 if(marinaModule){
  $("marina-tools").hidden=false;
  disposeMarina=marinaModule.mountMarinaStudio($("marina-tools"),{
   uid:expected.uid,
   status:async()=>(await request("status",undefined,expected)).json(),
   voices,
   generate:async input=>(await request("generate",input,expected)).blob(),
   dub:input=>dubMember(expected,input),
   dubMaxBytes:15*1024*1024
  });
 }
}
async function render(expected,n){
 const details=await (await request("status",undefined,expected)).json();
 if(n!==serial)return;
 canUseAdvancedTools=details.canUseAdvancedTools===true;activeTier=details.tier;workspaceVoiceAccess=details.canUsePrincessMusic===true;
 $("pair").hidden=details.connected;$("studio").hidden=true;
 $("preset-panel").hidden=$("mix-panel").hidden=!canUseAdvancedTools;
 if(!details.connected){status("Connect your own ElevenLabs workspace to get started.");return;}
 $("studio").hidden=false;$("generate").disabled=true;$("save").disabled=true;
 const {voices:list}=await (await request("voices",undefined,expected)).json();
 const deviceSongs=await listDeviceMusic(expected.uid).catch(()=>[]);
 const approvedTracks=details.princessMusicAvailable?(await request("music",undefined,expected).then(r=>r.json()).catch(()=>({tracks:[]}))).tracks:[];
 if(n!==serial)return;
 voices=list;songs=deviceSongs;tracks=approvedTracks;$("voice").replaceChildren(...list.map(v=>new Option(v.name,v.id)));
 $("generate").disabled=!list.length;$("save").disabled=!list.length;
 paintSongs();
 $("tier").textContent=(details.tier==="bubbles"?"Free":title(details.tier))+" · Your ElevenLabs workspace";
 $("music-note").textContent=details.canUsePrincessMusic?(tracks.length?"PrincessTG choices use verified, watermarked Firebase playback files.":"Your tier includes approved PrincessTG tracks, but none are available in this preview."):"Mix with your own local songs. Approved PrincessTG tracks require Aqualily or Marina.";
 $("studio").hidden=false;$("setup").open=false;setDemoConnected(list.length>0);if(canUseAdvancedTools)paintPresets();
 await mountRoadmap(expected,n);
 if(n!==serial)return;
 status(list.length?"Connected to your ElevenLabs workspace.":"No usable voices were returned. Check the key’s Voices permission and your workspace.");
 void refreshUsage(expected,n);
}
function action(handler){return async e=>{
 e.preventDefault();if(busy)return;const n=serial,expected=user;busy=true;
 const button=e.submitter??(e.currentTarget.tagName==="BUTTON"?e.currentTarget:null);if(button)button.disabled=true;
 try{await handler(expected,n);}catch(error){if(n===serial)status(error.message||"Could not complete the request.");}
 finally{if(n===serial){busy=false;if(button)button.disabled=(button.id==="generate"||button.id==="save")&&!voices.length||button.id==="mix"&&!raw;}}
};}
const setDemoConnected=mountDemo($("script-demo"),source=>{
 if(busy||!user||user!==auth?.currentUser||$("studio").hidden||!voices.length)throw Error("Connect your workspace before copying the script.");
 const next=studioScript(source,voices), field=$("line");
 if(field.value&&field.value!==next.text&&!confirm("Replace the current script in the main editor?"))return;
 field.value=next.text;$("voice").value=voices[0].id;
 field.dispatchEvent(new Event("input"));field.focus();
 $("script-check").textContent="Script copied. Review the assigned voices before generating."+
  (voices.length===1?" Both parts use your one available voice.":"")+
  (next.hadCue?" The sample cue was removed; you can insert a song of your own.":"");
});
if((!isLocalCommunity&&!hosted)||location.hostname==="[::1]"){
 $("setup").hidden=true;
 status("Member Voice Studio is not available on the public site yet.");
}else try{
 const firebase=await import("./firebase.js");auth=firebase.auth;
 if(firebase.usingLocalFirebaseEmulators)throw Error("Sign in using your real PrincessTG account, not the Firebase emulator.");
 const {onAuthStateChanged}=await import("https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js");
 onAuthStateChanged(auth,current=>{
  const n=++serial;user=current;voices=[];tracks=[];songs=[];busy=false;canUseAdvancedTools=false;
  $("pair").hidden=true;$("studio").hidden=true;$("line").value="";$("hosted-key").value="";$("preset-name").value="";
  $("voice").replaceChildren();$("presets").replaceChildren();paintSongs();$("add-song").value="";$("usage").textContent="ElevenLabs usage hasn’t been loaded yet.";clearAudio();clearRoadmap();
  render(current,n).catch(e=>{if(n===serial)status(e.message);});
 });
 $("pair").onsubmit=action(async(expected,n)=>{
  const key=$("hosted-key").value.trim();$("hosted-key").value="";await request("connect",{key},expected);
  await render(expected,n);
 });
 $("disconnect").onclick=action(async(expected,n)=>{
  await request("disconnect",{},expected);if(n!==serial)return;
  voices=[];tracks=[];songs=[];paintSongs();$("usage").textContent="Disconnected.";clearAudio();clearRoadmap();$("studio").hidden=true;$("setup").open=true;status("Disconnected.");await render(expected,n);
 });
 $("save").onclick=action(async()=>{
  if(!canUseAdvancedTools)return;
  const id=$("voice").value,name=$("preset-name").value.trim();
  if(!name||name.length>48||!voices.some(v=>v.id===id))throw Error("Choose a voice and give the preset a name.");
  const rows=readPresets(),i=rows.findIndex(p=>p.id===id);
  if(i<0)rows.push({id,name});else rows[i]={id,name};
  localStorage.setItem(aliasesKey(user.uid),JSON.stringify(rows));$("preset-name").value="";paintPresets();status("Voice preset saved on this device.");
 });
 $("usage-refresh").onclick=action(refreshUsage);
 $("auto-tags").onclick=action(async()=>{
  const el=$("line"),tagged=autoTagMemberScript(el.value,currentVoices(),$("voice").value);
  if(tagged.length>el.maxLength)throw Error("This script is too long.");
  el.value=tagged;
  status("Tags added on this device. Nothing was sent to ElevenLabs.");
 });
 $("insert-voice").onclick=action(async()=>{
  const voice=voices.find(v=>v.id===$("voice").value);if(!voice)throw Error("Choose a voice first.");
  insertScriptTag(memberVoiceTag(voice));
 });
 $("insert-song").onclick=action(async()=>{
  const song=songs.find(v=>v.id===$("script-music").value);if(!song)throw Error("Choose a local song first.");
  insertScriptTag(memberSongTag(song));
 });
 $("add-song").onchange=action(async(expected,n)=>{
  if(!expected)throw Error("Sign in to save a song on this device.");
  const file=$("add-song").files[0];$("add-song").value="";
  if(!file)return;
  const song=await addDeviceMusic(expected.uid,file);
  const list=await listDeviceMusic(expected.uid);
  if(n!==serial)return;
  songs=list;paintSongs();$("script-music").value=song.id;status("Song saved on this device. Select Insert song in script to place it.");
 });
 $("import-script").onchange=action(async(expected,n)=>{
  const file=$("import-script").files[0];$("import-script").value="";
  if(!file)return;
  if(file.size>30000||!/\.(?:txt|md)$/i.test(file.name))throw Error("Choose a plain-text .txt or .md script up to 30 KB.");
  const content=(await file.text()).replace(/^\uFEFF/,"");
  if(n!==serial)return;
  if(content.length>7000||/\x00/.test(content))throw Error("Use a plain-text script up to 7,000 characters.");
  if($("line").value&&!confirm("Replace the script currently in this editor?"))return;
  $("line").value=content;status("Script imported on this device.");
 });
 $("save-draft").onclick=action(async(expected)=>{memberDraftStorage(localStorage,expected.uid).save($("line").value);status("Draft saved on this device.");});
 $("load-draft").onclick=action(async(expected)=>{
  const saved=memberDraftStorage(localStorage,expected.uid).read();
  if(!saved)throw Error("There’s no saved draft for this account on this device.");
  if($("line").value&&$("line").value!==saved&&!confirm("Replace the editor text with the saved local draft?"))return;
  $("line").value=saved;status("Saved draft loaded.");
 });
 $("download-script").onclick=action(async()=>{saveAs(new Blob([$("line").value],{type:"text/plain;charset=utf-8"}),"starlight-script.txt");});
 $("check-script").onclick=action(async()=>{
  $("script-check").textContent="";
  const parts=planScript(),speech=parts.filter(p=>p.type==="speech"),chars=speech.reduce((n,p)=>n+[...p.text].length,0);
  $("script-check").textContent=chars.toLocaleString()+" spoken characters · "+speech.length+" spoken section(s) · "+(parts.length-speech.length)+" local song(s). No audio generated or credits used.";
  editor?.load(parts.map(part=>part.type==="song"?{...part,title:songs.find(t=>t.id===part.id)?.title}:part));
 });
 $("line").oninput=()=>{$("script-check").textContent="";resetLinePreview();};
 $("preview-section").onclick=action(async(expected,n)=>{
  const el=$("line"),selected=el.value.slice(el.selectionStart,el.selectionEnd).trim();
  const cursor=el.selectionStart,prior=el.value.slice(0,cursor),lineStart=prior.lastIndexOf("\n")+1;
  const lineEnd=el.value.indexOf("\n",cursor),line=el.value.slice(lineStart,lineEnd<0?undefined:lineEnd).trim();
  const chosen=selected||line;
  if(!chosen)throw Error("Put your cursor on a speech line or highlight the speech to preview.");
  const priorTags=prior.slice(0,lineStart).split(/\r?\n/).filter(l=>/^\s*\[[^\]]+\]/.test(l)&&!/^[ \t]*\[(?:song|audio)\s*:/i.test(l));
  const inherited=priorTags.at(-1)?.match(/^\s*\[[^\]]+\]/)?.[0];
  const parts=parseMemberScript((!chosen.startsWith("[")&&inherited?inherited+"\n":"")+chosen,{voices:currentVoices(),songs,defaultId:$("voice").value});
  if(parts.length!==1||parts[0].type!=="speech")throw Error("Highlight just one speaking section, without any song cues.");
  if(!confirm("Generate this short preview using your own ElevenLabs workspace? It can use credits."))return;
  resetLinePreview();status("Generating the selected speech preview…");
  const audio=await (await sendGeneration(expected,parts[0].voiceId,parts[0].text)).blob();
  if(n!==serial)return;
  linePreviewURL=URL.createObjectURL(audio);const node=$("line-preview");node.src=linePreviewURL;node.hidden=false;
  status("Section preview ready.");void refreshUsage(expected,n);
 });
 $("record").onsubmit=action(async(expected,n)=>{
  const details=await (await request("status",undefined,expected)).json();
  if(n!==serial)return;
  const parts=planScript(details.maxCharacters);
  const speechCount=parts.filter(p=>p.type==="speech").length;
  const timed=workspaceVoiceAccess&&$("timed-speech").checked;
  const simple=parts.length===1&&speechCount===1,rate=44100,limit=rate*600;
  if(speechCount>details.attemptsRemaining)throw Error("Not enough generation attempts remain in this local preview session. Restart the connector before generating.");
  const decoder=simple?null:new OfflineAudioContext(2,1,rate);
  const decoded=new Map();
  let frames=0;
  const count=b=>{frames+=b.length;if(frames>limit)throw Error("A script preview can be up to ten minutes.");};
  // Read all local clips before the first billed request; no file bytes or tags are sent upstream.
  for(const part of parts.filter(p=>p.type==="song")){
   if(!decoded.has(part.id)){
    const track=await getDeviceMusic(expected.uid,part.id);
    if(!track)throw Error("A song in this script is no longer on this device.");
    try{decoded.set(part.id,await decoder.decodeAudioData(await track.blob.arrayBuffer()));}
    catch{throw Error("This browser couldn’t decode a song in the script.");}
   }
   count(decoded.get(part.id));
   if(n!==serial)return;
  }
  clearAudio();
  const audioParts=[],cues=[];
  let sent=0,result,offset=0;
  for(const part of parts){
   if(part.type==="song"){const track=decoded.get(part.id);audioParts.push(track);offset+=track.duration;continue;}
   status("Generating spoken section "+(++sent)+" of "+speechCount+" through your ElevenLabs workspace…");
   try{
    let words=[];
    {
     const reply=await sendGeneration(expected,part.voiceId,part.text,timed?{timed:true}:{});
     if(timed){const d=await reply.json();words=d.words;result=new Blob([Uint8Array.from(atob(d.audio),x=>x.charCodeAt(0))],{type:"audio/mpeg"});}
     else result=await reply.blob();
     if(n!==serial)return;
    }
    cues.push(...captionCues(words,offset));
    if(!simple){const clip=await decoder.decodeAudioData(await result.arrayBuffer());count(clip);audioParts.push(clip);offset+=clip.duration;}
   }catch(e){throw Error("Section "+sent+": "+e.message+" Check ElevenLabs usage before retrying.");}
  }
  if(n!==serial)return;
  raw=simple?result:wav(audioParts,rate,0);
  latest={blob:raw,title:"Starlight script",cues};production?.setLatest(latest);
  recordURL=URL.createObjectURL(raw);$("audio").src=recordURL;$("audio").hidden=false;
  $("download").href=recordURL;$("download").hidden=false;
  $("download").download=simple?"starlight-member-recording.mp3":"starlight-member-script.wav";
  $("download").textContent=simple?"Download MP3":"Download script WAV";
  $("mix").disabled=!canUseAdvancedTools;status("Recording ready. Playback and download are private to this browser.");
  if(speechCount)void refreshUsage(expected,n);
 });
 $("music").onchange=resetMix;$("gain").oninput=resetMix;
 $("mix").onclick=action(async(expected,n)=>{
  if(!raw||!canUseAdvancedTools)return;
  const pick=$("music").value,volume=Number($("gain").value)/100;
  let track=null,attribution=[];
  if(isDeviceMusicId(pick)){track=(await getDeviceMusic(expected.uid,pick))?.blob;if(!track)throw Error("This local song is no longer available.");}
  else if(pick.startsWith("princess:")){
   const t=tracks.find(x=>x.id===pick.slice(9));if(!t)throw Error("This approved track is no longer available.");
   track=await (await request("music/"+encodeURIComponent(t.id),undefined,expected)).blob();attribution=[t];
  }
  const decode=new OfflineAudioContext(2,44100,44100),speech=await decode.decodeAudioData(await raw.arrayBuffer()),music=track?await decode.decodeAudioData(await track.arrayBuffer()):null;
  const frames=Math.max(1,Math.ceil(Math.max(speech.duration,music?.duration??0)*44100));
  if(frames>44100*600)throw Error("Preview mixes are limited to ten minutes.");
  const render=new OfflineAudioContext(2,frames,44100);
  const add=(buffer,gain)=>{const src=render.createBufferSource(),level=render.createGain();src.buffer=buffer;level.gain.value=gain;src.connect(level).connect(render.destination);src.start();};
  add(speech,music?0.9:1);if(music)add(music,volume);
  const audio=await withPrincessTGMusicCredit(wav([pcm(await render.startRendering())],44100,0),attribution);
  if(n!==serial||pick!==$("music").value||volume!==Number($("gain").value)/100)return;
  resetMix();mixURL=URL.createObjectURL(audio);$("mix-download").href=mixURL;$("mix-download").hidden=false;status("WAV mix ready to download.");
 });
}catch(error){status(error.message);}
