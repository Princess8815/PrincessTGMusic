import {isLocalCommunity,localCommunityAPI} from "./community-local-auth.mjs";
import {listDeviceMusic,getDeviceMusic,isDeviceMusicId,addDeviceMusic} from "./device-local-music.mjs";
import {pcm,wav} from "./episode-studio.mjs";
import {withPrincessTGMusicCredit} from "./member-music-credit.mjs";
import {autoTagMemberScript,parseMemberScript,memberVoiceTag,memberSongTag} from "./member-script.mjs";
const $=id=>document.getElementById(id);
const status=message=>{$("status").textContent=message;};
const route=localCommunityAPI+"/member-local-voice/";
const aliasesKey=uid=>"ptg-local-member-voice-presets-v1:"+uid;
let serial=0,auth,user,voices=[],tracks=[],songs=[],raw,recordURL,mixURL,busy=false,canUseAdvancedTools=false;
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
 if(!expected||expected!==user||expected!==auth.currentUser)throw Error("Sign in on the home page first, then reopen this studio.");
 const token=await expected.getIdToken();
 if(expected!==user)throw Error("Your sign-in changed.");
 let r;
 try{r=await fetch(route+path,{
  cache:"no-store",headers:{Authorization:"Bearer "+token,...(data?{"Content-Type":"application/json"}:{})},
  ...(data?{method:"POST",body:JSON.stringify(data)}:{})
 });}catch{throw Error("Start the local Member Studio connector in VS Code, then reload.");}
 if(expected!==user||expected!==auth.currentUser)throw Error("Your sign-in changed.");
 if(!r.ok)throw Error((await r.json().catch(()=>null))?.error||"The local studio could not complete that request.");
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
async function render(expected,n){
 const details=await (await request("status",undefined,expected)).json();
 if(n!==serial)return;
 canUseAdvancedTools=details.canUseAdvancedTools===true;
 $("pair").hidden=details.connected;$("studio").hidden=true;
 $("preset-panel").hidden=$("mix-panel").hidden=!canUseAdvancedTools;
 if(!details.connected){status("Enter the pairing code from your own local connector.");return;}
 $("studio").hidden=false;$("generate").disabled=true;$("save").disabled=true;
 const {voices:list}=await (await request("voices",undefined,expected)).json();
 const deviceSongs=await listDeviceMusic(expected.uid).catch(()=>[]);
 const approvedTracks=details.princessMusicAvailable?(await request("music",undefined,expected).then(r=>r.json()).catch(()=>({tracks:[]}))).tracks:[];
 if(n!==serial)return;
 voices=list;songs=deviceSongs;tracks=approvedTracks;$("voice").replaceChildren(...list.map(v=>new Option(v.name,v.id)));
 $("generate").disabled=!list.length;$("save").disabled=!list.length;
 paintSongs();
 $("tier").textContent=(details.tier==="bubbles"?"Free":title(details.tier))+" · Your ElevenLabs workspace";
 $("music-note").textContent=details.canUsePrincessMusic?(tracks.length?"The PrincessTG choices are approved, watermarked copies.":"Your tier includes approved PrincessTG tracks, but none are available in this preview."):"Mix with your own local songs. Approved PrincessTG tracks require Aqualily or Marina.";
 $("studio").hidden=false;$("setup").open=false;if(canUseAdvancedTools)paintPresets();
 status(list.length?"Connected to your ElevenLabs workspace.":"No usable voices were returned. Check the key’s Voices permission and your workspace.");
 void refreshUsage(expected,n);
}
function action(handler){return async e=>{
 e.preventDefault();if(busy)return;const n=serial,expected=user;busy=true;
 const button=e.submitter??(e.currentTarget.tagName==="BUTTON"?e.currentTarget:null);if(button)button.disabled=true;
 try{await handler(expected,n);}catch(error){if(n===serial)status(error.message||"Could not complete the request.");}
 finally{if(n===serial){busy=false;if(button)button.disabled=(button.id==="generate"||button.id==="save")&&!voices.length||button.id==="mix"&&!raw;}}
};}
if(!isLocalCommunity||location.hostname==="[::1]"){
 status("This preview only runs from index.html on your computer using VS Code Live Server.");
}else try{
 const firebase=await import("./firebase.js");auth=firebase.auth;
 if(firebase.usingLocalFirebaseEmulators)throw Error("Sign in using your real PrincessTG account, not the Firebase emulator.");
 const {onAuthStateChanged}=await import("https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js");
 onAuthStateChanged(auth,current=>{
  const n=++serial;user=current;voices=[];tracks=[];songs=[];busy=false;canUseAdvancedTools=false;
  $("pair").hidden=true;$("studio").hidden=true;$("line").value="";$("pair-code").value="";$("preset-name").value="";
  $("voice").replaceChildren();$("presets").replaceChildren();paintSongs();$("add-song").value="";$("usage").textContent="ElevenLabs usage hasn’t been loaded yet.";clearAudio();
  render(current,n).catch(e=>{if(n===serial)status(e.message);});
 });
 $("pair").onsubmit=action(async(expected,n)=>{
  const code=$("pair-code").value;$("pair-code").value="";
  await request("pair",{code},expected);await render(expected,n);
 });
 $("disconnect").onclick=action(async(expected,n)=>{
  await request("disconnect",{},expected);if(n!==serial)return;
  voices=[];tracks=[];songs=[];paintSongs();$("usage").textContent="Disconnected.";clearAudio();$("studio").hidden=true;$("setup").open=true;status("Disconnected. Restart the local connector to attach again.");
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
  const el=$("line"),tagged=autoTagMemberScript(el.value,voices,$("voice").value);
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
 $("record").onsubmit=action(async(expected,n)=>{
  const details=await (await request("status",undefined,expected)).json();
  if(n!==serial)return;
  const parts=parseMemberScript($("line").value,{voices,songs,defaultId:$("voice").value,maxCharacters:details.maxCharacters});
  const speechCount=parts.filter(p=>p.type==="speech").length;
  if(speechCount>details.attemptsRemaining)throw Error("Not enough generation attempts remain in this local preview session. Restart the connector before generating.");
  const simple=parts.length===1&&speechCount===1,rate=44100,limit=rate*600;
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
  const audioParts=[];
  let sent=0,result;
  for(const part of parts){
   if(part.type==="song"){audioParts.push(decoded.get(part.id));continue;}
   status("Generating spoken section "+(++sent)+" of "+speechCount+" through your ElevenLabs workspace…");
   try{
    result=await (await request("generate",{voiceId:part.voiceId,script:part.text,requestId:crypto.randomUUID()},expected)).blob();
    if(n!==serial)return;
    if(!simple){const clip=await decoder.decodeAudioData(await result.arrayBuffer());count(clip);audioParts.push(clip);}
   }catch(e){throw Error("Section "+sent+": "+e.message+" Check ElevenLabs usage before retrying.");}
  }
  if(n!==serial)return;
  raw=simple?result:wav(audioParts,rate,0);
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
