import {mountRadioVoiceHandoff} from "./admin-radio-voice-handoff.js?v=ad-builder-3";
import {adAssemblyFrames,assembleAdWav,decodeAdAudio,AD_SAMPLE_RATE,AD_MAX_PIECES} from "./radio-ad-assembly.js?v=ad-builder-3";
import {searchRadioAds} from "../rpg/script/radio-ad-library.js?v=ad-builder-3";
const E=(tag,attrs={})=>Object.assign(document.createElement(tag),attrs),B=text=>E("button",{type:"button",textContent:text});
const label=(text,node)=>{const l=E("label",{textContent:text+" "});l.append(node);return l;};
const seconds=n=>Number(n).toFixed(1)+" sec";
export function mountAdAssembly(root,{getAds,readManaged,onUse,getUser}){
 const details=E("details",{className:"radio-manager-crud radio-ad-assembly"}),summary=E("summary",{textContent:"Ad Builder — assemble your own commercial"}),
 files=E("input",{type:"file",accept:".wav,.mp3,.ogg,.m4a,.aac,audio/*",multiple:true}),addFiles=B("Add audio pieces"),
 search=E("input",{type:"search",placeholder:"Search existing commercials"}),archive=E("input",{type:"checkbox"}),existing=E("select"),addExisting=B("Add existing commercial"),
 list=E("ol"),total=E("p",{className:"helper"}),preview=B("Render sequential preview"),use=B("Use assembled audio for this commercial"),clear=B("Clear pieces"),
 player=E("audio",{controls:true,preload:"none",hidden:true}),message=E("p",{className:"helper",role:"status"});
 let pieces=[],busy=false,wav=null,url="";
 function status(s){message.textContent=s;}
 function resetPreview(){player.pause();player.removeAttribute("src");player.load();player.hidden=true;if(url)URL.revokeObjectURL(url);url="";wav=null;}
 function refreshChoices(){
  const previous=existing.value,ads=searchRadioAds(getAds(),search.value,archive.checked);
  existing.replaceChildren(new Option("Select an existing commercial",""),...ads.map(a=>new Option(a.title+" · "+seconds(a.durationSeconds)+" · "+a.scope,a.id)));
  if(ads.some(a=>a.id===previous))existing.value=previous;
  sync();
 }
 function sync(){
  for(const n of [files,search,archive,existing])n.disabled=busy;
  addFiles.disabled=busy||!files.files?.length||pieces.length>=AD_MAX_PIECES;
  addExisting.disabled=busy||!existing.value||pieces.length>=AD_MAX_PIECES;
  clear.disabled=busy||!pieces.length;
  const duration=adAssemblyFrames(pieces)/AD_SAMPLE_RATE;
  preview.disabled=use.disabled=busy||duration<1;
  total.textContent=pieces.length+" piece(s) · "+seconds(duration)+" / 90 seconds";
 }
 function render(){
  list.replaceChildren(...pieces.map((part,i)=>{
   const li=E("li"),up=B("Move earlier"),down=B("Move later"),remove=B("Remove piece");
   up.disabled=busy||i===0;down.disabled=busy||i===pieces.length-1;remove.disabled=busy;
   const move=j=>{[pieces[i],pieces[j]]=[pieces[j],pieces[i]];resetPreview();render();};up.onclick=()=>move(i-1);down.onclick=()=>move(i+1);
   remove.onclick=()=>{pieces.splice(i,1);resetPreview();render();};
   li.append(E("strong",{textContent:part.title+" · "+seconds(part.durationSeconds)}),up,down,remove);return li;
  }));sync();
 }
 function decoded(title,pcm){return {...pcm,title:String(title).trim().slice(0,120)||"Audio piece"};}
 function append(parts){adAssemblyFrames([...pieces,...parts]);pieces.push(...parts);resetPreview();render();status("Added "+parts.length+" audio piece(s).");}
 const run=async fn=>{if(busy)return;busy=true;render();try{await fn();}catch(e){status(e.message);}finally{busy=false;render();}};
 files.onchange=sync;search.oninput=archive.onchange=refreshChoices;existing.onchange=sync;
 addFiles.onclick=()=>run(async()=>{
  const selected=[...files.files],newParts=[];
  for(const file of selected){status("Reading "+file.name+"…");newParts.push(decoded(file.name.replace(/\.[^.]+$/,""),await decodeAdAudio(file)));}
  append(newParts);files.value="";
 });
 addExisting.onclick=()=>run(async()=>{
  const ad=searchRadioAds(getAds(),search.value,archive.checked).find(a=>a.id===existing.value);
  if(!ad)throw Error("Select an available commercial.");
  status("Reading "+ad.title+"…");
  let blob;if(ad.static){const r=await fetch(ad.path,{credentials:"same-origin"});if(!r.ok)throw Error("Commercial audio is unavailable.");blob=await r.blob();}
  else blob=await readManaged(ad);
  append([decoded(ad.title,await decodeAdAudio(blob))]);
 });
 function renderAudio(){
  resetPreview();wav=assembleAdWav(pieces);url=URL.createObjectURL(wav.blob);player.src=url;player.hidden=false;
  status("Preview ready. Press Play to listen; nothing plays automatically. The finished audio is sequential, not overlapped.");return wav;
 }
 preview.onclick=()=>{try{renderAudio();}catch(e){status(e.message);}};
 use.onclick=()=>{try{const ready=wav??renderAudio();player.pause();onUse(new File([ready.blob],"assembled-commercial.wav",{type:"audio/wav"}));status("Assembled audio selected. Enter a commercial title and choose stations (or save it privately), then save once in the commercial form.");}catch(e){status(e.message);}};
 clear.onclick=()=>{pieces=[];resetPreview();render();status("Audio pieces cleared.");};
 details.addEventListener("toggle",()=>{if(details.open){refreshChoices();}else player.pause();});
 details.append(summary,E("p",{className:"helper",textContent:"Add recorded voice segments, sound effects or an existing commercial. Arrange them in order, render a local WAV preview, and save one finished MP3 to reuse. Max 90 seconds. No audio is uploaded until you save the finished commercial."}),label("Audio pieces (one or multiple)",files),addFiles,label("Search premade commercials",search),label("Include archived versions",archive),label("Existing commercial",existing),addExisting,list,total,preview,player,use,clear,message);
 root.append(details);
 if(getUser)mountRadioVoiceHandoff(details,{destination:"commercial",getUser,onImport:async (file,job)=>{
  if(busy)throw Error("Finish the current audio operation first.");busy=true;render();
  try{append([decoded(job.title,await decodeAdAudio(file))]);status("Voice Studio preview added as a local audio piece.");}
  finally{busy=false;render();}
 }});
 refreshChoices();render();return {refresh:refreshChoices,pause:()=>player.pause(),reset(){pieces=[];resetPreview();render();}};
}
