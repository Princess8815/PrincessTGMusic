import {isLocalCommunity,localCommunityAPI} from "./community-local-auth.mjs";
import {listDeviceMusic,getDeviceMusic,isDeviceMusicId} from "./device-local-music.mjs";
import {pcm,wav} from "./episode-studio.mjs";
import {withPrincessTGMusicCredit} from "./member-music-credit.mjs";
const $=id=>document.getElementById(id);
const status=message=>{$("status").textContent=message;};
const route=localCommunityAPI+"/member-local-voice/";
const aliasesKey=uid=>"ptg-local-member-voice-presets-v1:"+uid;
let serial=0,auth,user,state,voices=[],tracks=[],raw,recordURL,mixURL,busy=false;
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
  return Array.isArray(found)?found.filter(p=>typeof p?.id==="string"&&typeof p?.name==="string").slice(0,10):[];
 }catch{return [];}
}
function paintPresets(){
 const list=$("presets");list.replaceChildren();const rows=readPresets();
 $("preset-label").textContent=rows.length+" saved · "+state.limit+" slots";
 for(const [i,p] of rows.entries()){
  const li=document.createElement("li"),button=document.createElement("button"),remove=document.createElement("button");
  const active=i<state.limit&&voices.some(v=>v.id===p.id);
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
async function render(expected,n){
 const details=await (await request("status",undefined,expected)).json();
 if(n!==serial)return;
 state=details;$("pair").hidden=details.connected||!details.limit;$("studio").hidden=true;
 if(!details.limit){status("This studio is for Flowey, Aqualily, and Marina members.");return;}
 if(!details.connected){status("Enter the pairing code from your own local connector.");return;}
 $("studio").hidden=false;$("generate").disabled=true;$("save").disabled=true;
 const {voices:list}=await (await request("voices",undefined,expected)).json();
 const local=(await listDeviceMusic(expected.uid).catch(()=>[])).map(x=>({name:"On this device: "+x.title,id:x.id}));
 tracks=details.princessMusicAvailable?(await request("music",undefined,expected).then(r=>r.json()).catch(()=>({tracks:[]}))).tracks:[];
 if(n!==serial)return;
 voices=list;$("voice").replaceChildren(...list.map(v=>new Option(v.name,v.id)));
 $("generate").disabled=!list.length;$("save").disabled=!list.length;
 $("music").replaceChildren(new Option("No background music",""),...local.map(v=>new Option(v.name,v.id)),...tracks.map(v=>new Option("PrincessTG: "+v.title,"princess:"+v.id)));
 $("tier").textContent=title(details.tier)+" · "+details.limit+" saved voice "+(details.limit===1?"slot":"slots");
 $("music-note").textContent=details.canUsePrincessMusic?(tracks.length?"The PrincessTG choices are approved, watermarked copies.":"Your tier includes approved PrincessTG tracks, but none are available in this preview."):"Mix with your own local songs. Approved PrincessTG tracks require Aqualily or Marina.";
 $("line").maxLength=details.maxCharacters;$("studio").hidden=false;$("setup").open=false;paintPresets();
 status(list.length?"Connected to your ElevenLabs workspace.":"No usable voices were returned. Check the key’s Voices permission and your workspace.");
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
  const n=++serial;user=current;state=null;voices=[];tracks=[];busy=false;
  $("pair").hidden=true;$("studio").hidden=true;$("line").value="";$("pair-code").value="";$("preset-name").value="";
  $("voice").replaceChildren();$("presets").replaceChildren();clearAudio();
  render(current,n).catch(e=>{if(n===serial)status(e.message);});
 });
 $("pair").onsubmit=action(async(expected,n)=>{
  const code=$("pair-code").value;$("pair-code").value="";
  await request("pair",{code},expected);await render(expected,n);
 });
 $("disconnect").onclick=action(async(expected,n)=>{
  await request("disconnect",{},expected);if(n!==serial)return;
  state=null;voices=[];tracks=[];clearAudio();$("studio").hidden=true;$("setup").open=true;status("Disconnected. Restart the local connector to attach again.");
 });
 $("save").onclick=action(async()=>{
  const id=$("voice").value,name=$("preset-name").value.trim();
  if(!name||name.length>48||!voices.some(v=>v.id===id))throw Error("Choose a voice and give the preset a name.");
  const rows=readPresets(),i=rows.findIndex(p=>p.id===id);
  if((i<0&&rows.length>=state.limit)||i>=state.limit)throw Error("All your voice slots are used. Remove a preset first.");
  if(i<0)rows.push({id,name});else rows[i]={id,name};
  localStorage.setItem(aliasesKey(user.uid),JSON.stringify(rows));$("preset-name").value="";paintPresets();status("Voice preset saved on this device.");
 });
 $("record").onsubmit=action(async(expected,n)=>{
  const script=$("line").value.trim(),voiceId=$("voice").value;
  if(!script||!voiceId)throw Error("Choose a voice and enter a script.");
  clearAudio();status("Generating through your ElevenLabs workspace…");
  const result=await (await request("generate",{voiceId,script,requestId:crypto.randomUUID()},expected)).blob();
  if(n!==serial)return;
  raw=result;recordURL=URL.createObjectURL(result);$("audio").src=recordURL;$("audio").hidden=false;
  $("download").href=recordURL;$("download").hidden=false;$("mix").disabled=false;status("Recording ready. Playback and download are private to this browser.");
 });
 $("music").onchange=resetMix;$("gain").oninput=resetMix;
 $("mix").onclick=action(async(expected,n)=>{
  if(!raw)return;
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
