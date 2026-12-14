import {auth,db} from "./firebase.js";
import {isActiveOwner} from "./owner-access.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import {doc,getDocFromServer} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {DIRECTIONS,MAX_DRAFT,MAX_AUDIO,count,importWordTiming,splitLyrics,chatBrief,lyricLines,lineTiming,timedCues,subtitles} from "./suno-studio-core.mjs?v=references-2";

const API="https://princesstg-suno-studio-preview.transgirl1991.workers.dev";
const $=id=>document.getElementById(id);
const audio=$("audio");
let account, parts=[], rows=[], timingWords=null, audioURL, runId=0, accessId=0, canAlign=false, busy=false, activeIndex=-1;
const fields={};
for(const [id,title] of Object.entries(DIRECTIONS)){
 const label=document.createElement("label");
 const field=document.createElement(id==="title"?"input":"textarea");
 label.textContent=title; field.maxLength=id==="title"?140:1400; field.rows=2; label.append(field);
 $("direction").append(label); fields[id]=field;
}
const current=()=>account && account===auth.currentUser;
const referenceControls={};
let catalog=null,pendingCatalog=null;
function setupReference(key,title){
 const el=document.createElement("fieldset");
 const legend=document.createElement("legend");legend.textContent=title;el.append(legend);
 const mode=document.createElement("select"),search=document.createElement("input"),pick=document.createElement("select"),name=document.createElement("input");
 let fieldNo=0;
 function addLabel(title,elInput){
  const wrapper=document.createElement("div"),label=document.createElement("label");
  elInput.id=key+"Reference"+(++fieldNo); label.htmlFor=elInput.id; label.textContent=title;
  wrapper.append(label,elInput);el.append(wrapper);return wrapper;
 }
 for(const [value,label] of [["none","None"],["catalog","PrincessTG music library"],["suno","My Suno library (title or link)"],["suno-picker","Choose in ChatGPT from my Suno library"],["attachment","Audio file I’ll attach in ChatGPT"]]){
  const option=new Option(label,value);mode.add(option);
 }
 addLabel(title+" source",mode);
 search.type="search";search.placeholder="Search by title";name.maxLength=240;
 const searchLabel=addLabel("Search "+title.toLowerCase()+" tracks",search);
 const pickLabel=addLabel("Choose "+title.toLowerCase()+" track",pick);
 const nameLabel=addLabel(title+" title, link, or filename",name);
 const status=document.createElement("p");status.className="muted";status.setAttribute("role","status");el.append(status);
 $("references").append(el);
 const control={mode,search,pick,name,searchLabel,pickLabel,nameLabel,status,selected:null};
 referenceControls[key]=control;
 mode.onchange=()=>{control.selected=null;search.value="";name.value="";renderReference(control);saveDraft();};
 search.oninput=()=>renderCatalog(control);
 pick.onchange=()=>{control.selected=catalog?.find(s=>s.id===pick.value)||null;saveDraft();};
 name.oninput=saveDraft;
}
setupReference("audio","Audio");
setupReference("inspiration","Inspiration");
function renderCatalog(c){
 const query=c.search.value.trim().toLocaleLowerCase();
 const matches=(catalog||[]).filter(item=>(item.title+" "+item.id).toLocaleLowerCase().includes(query));
 if(c.selected&&!matches.some(s=>s.id===c.selected.id))matches.unshift(c.selected);
 c.pick.replaceChildren(new Option("Choose a song",""));
 for(const row of matches)c.pick.add(new Option(row.title+(row.detail?" · "+row.detail:""),row.id));
 c.pick.value=c.selected?.id||"";
 c.status.textContent=catalog?(matches.length?matches.length.toLocaleString()+" songs":"No matching tracks."):"Loading music library…";
}
function renderReference(c){
 const kind=c.mode.value;
 c.searchLabel.hidden=c.pickLabel.hidden=kind!=="catalog";
 c.nameLabel.hidden=kind!=="suno"&&kind!=="attachment";
 c.name.placeholder=kind==="suno"?"Exact title or Suno link":"Name of the file you’ll attach";
 c.status.hidden=kind!=="catalog"&&kind!=="suno-picker";
 if(kind==="suno-picker")c.status.textContent="Your copied request will ask @Suno to show your tracks and wait for your choice.";
 if(kind!=="catalog")return;
 const user=account;
 renderCatalog(c);
 if(catalog)return;
 pendingCatalog??=import("./song-data.js").then(({loadAllSongs})=>loadAllSongs("../audioPlayer/audio/song-details.json")).then(data=>{
  const ordered=data.filter(s=>typeof s.title==="string"&&/^[a-z0-9-]+$/.test(s.pageId||""))
   .map(s=>({id:s.pageId,title:s.title,detail:String(s.album||s.artist||"")}));
  const seen=new Set(),duplicates=new Set();
  for(const row of ordered){if(seen.has(row.title))duplicates.add(row.title);else seen.add(row.title);}
  catalog=ordered.map(s=>duplicates.has(s.title)?{...s,detail:s.detail?s.detail+" · "+s.id:s.id}:s)
   .sort((a,b)=>a.title.localeCompare(b.title));
 }).finally(()=>{pendingCatalog=null;});
 pendingCatalog.then(()=>{if(current()&&account===user&&c.mode.value==="catalog")renderCatalog(c);})
  .catch(()=>{if(current()&&account===user&&c.mode.value==="catalog")c.status.textContent="Music library could not load. Re-select this source to retry.";});
}
function references(){
 const result={voice:$("customVoice").value};
 for(const [key,c] of Object.entries(referenceControls)){
  const kind=c.mode.value;
  if(kind==="catalog"&&c.selected)result[key]={kind,...c.selected};
  if(kind==="suno-picker")result[key]={kind};
  if((kind==="suno"||kind==="attachment")&&c.name.value.trim())result[key]={kind,title:c.name.value.trim()};
 }
 return result;
}
$("customVoice").oninput=saveDraft;

const draftKey=()=>current()?"ptg.sunoStudio.v1."+account.uid:null;
function saveDraft(){
 const key=draftKey(); if(!key)return;
 try{localStorage.setItem(key,JSON.stringify({fields:Object.fromEntries(Object.entries(fields).map(([id,el])=>[id,el.value])),
  lyrics:$("lyrics").value, limit:$("limit").value, references:references()}));}catch{}
}
function resetDraft(){
 for(const field of Object.values(fields))field.value="";
 $("lyrics").value=""; $("revision").value=""; $("brief").value=""; $("handoff").hidden=true; $("draftStatus").textContent="";
 $("limit").value="5000";$("customVoice").value="";
 for(const c of Object.values(referenceControls)){c.mode.value="none";c.search.value="";c.name.value="";c.selected=null;c.pick.replaceChildren();renderReference(c);}
 const key=draftKey(); if(!key)return;
 try{const d=JSON.parse(localStorage.getItem(key)||"{}");
 for(const [id,el] of Object.entries(fields))el.value=d.fields?.[id]||"";
 $("lyrics").value=d.lyrics||""; $("limit").value=d.limit||5000;
 $("customVoice").value=d.references?.voice||"";
 for(const [key,c] of Object.entries(referenceControls)){
  const ref=d.references?.[key];
  if(ref?.kind==="catalog"&&/^[a-z0-9-]+$/.test(ref.id||"")){c.mode.value="catalog";c.selected={id:ref.id,title:String(ref.title||ref.id),detail:""};}
  if(ref?.kind==="suno-picker")c.mode.value=ref.kind;
  if(ref?.kind==="suno"||ref?.kind==="attachment"){c.mode.value=ref.kind;c.name.value=ref.title||"";}
  renderReference(c);
 }}catch{}
}
function refresh(){
 $("count").textContent=count($("lyrics").value).toLocaleString()+" / "+MAX_DRAFT.toLocaleString()+" draft characters";
 const previous=$("parts").selectedIndex;
 $("parts").replaceChildren();
 try{parts=splitLyrics($("lyrics").value,Number($("limit").value));$("draftStatus").textContent="";}
 catch(e){parts=null;$("draftStatus").textContent=e.message;}
 $("partsLabel").hidden=!(parts?.length>1);
 $("copy").disabled=!parts;
 for(const [i,part] of (parts||[]).entries()){
  const option=document.createElement("option");option.textContent=`Part ${i+1} · ${count(part).toLocaleString()} characters`;
  $("parts").append(option);
 }
 if(parts?.length)$("parts").selectedIndex=Math.max(0,Math.min(previous,parts.length-1));
}
$("lyrics").oninput=$("limit").oninput=()=>{if(current()){refresh();saveDraft();}};
for(const field of Object.values(fields))field.oninput=saveDraft;
async function copyBrief(refine){
 if(!current()||(!refine&&!parts))return;
 const revision=refine?$("revision").value.trim():"";
 if(refine&&!revision){$("draftStatus").textContent="Enter the change you want first.";return;}
 const refs=references();
 if(!refine)for(const [key,c] of Object.entries(referenceControls)){
  if(c.mode.value!=="none"&&!refs[key]){$("draftStatus").textContent="Choose or name the "+key+" track before copying.";return;}
 }
 const i=Math.max(0,$("parts").selectedIndex), lyrics=refine?"":parts[i]||"";
 $("brief").value=chatBrief(Object.fromEntries(Object.entries(fields).map(([id,el])=>[id,el.value])),lyrics,i,parts?.length||1,revision,refs);
 $("handoff").hidden=false;
 try{await navigator.clipboard.writeText($("brief").value);$("draftStatus").textContent="Copied. Paste it in a chat with @Suno.";}
 catch{$("handoff").open=true;$("brief").select();$("draftStatus").textContent="Copy the selected request."; }
}
$("copy").onclick=()=>copyBrief(false);$("copyRevision").onclick=()=>copyBrief(true);
async function api(path,body){
 if(!current())throw Error("Owner access required.");
 const user=account,token=await user.getIdToken();
 if(!current()||user!==account)throw Error("Owner access changed.");
 const r=await fetch(API+path,{...(body?{method:"POST",body}:{}),headers:{Authorization:"Bearer "+token},cache:"no-store"});
 const data=await r.json().catch(()=>({}));
 if(!current()||user!==account)throw Error("Owner access changed.");
 if(!r.ok)throw Error(data.error||"Studio service not available.");
 return data;
}
function setButtons(){
 const loaded=current()&&audioURL&&Number.isFinite(audio.duration)&&audio.duration>0;
 $("align").disabled=!loaded||!canAlign||busy;
 $("manual").disabled=!loaded||busy;
 $("importWords").disabled=!loaded||busy;
}
function clearRows(){
 runId++;rows=[];timingWords=null;busy=false;activeIndex=-1;$("activeLine").textContent="";
 $("timings").replaceChildren();$("exports").hidden=true;setButtons();
}
function clearAudio(){
 const prior=audioURL;audioURL=null;
 audio.pause();audio.removeAttribute("src");audio.load();
 if(prior)URL.revokeObjectURL(prior);clearRows();
}
$("sung").oninput=()=>{clearRows();$("timingStatus").textContent="";};
$("copyLyrics").onclick=()=>{if(current()){$("sung").value=$("lyrics").value;$("sung").oninput();}};
$("file").onchange=()=>{
 clearAudio();$("timingStatus").textContent="";
 const file=$("file").files[0];
 if(!current()||!file)return;
 if(file.size>MAX_AUDIO){$("timingStatus").textContent="Pick a file under 24 MiB. Export an MP3 if your WAV is too large.";return;}
 audioURL=URL.createObjectURL(file);audio.src=audioURL;
 if(!$("sung").value)$("sung").value=$("lyrics").value;
};
audio.onloadedmetadata=setButtons;
audio.onerror=()=>{if(audioURL)$("timingStatus").textContent="This browser could not play that file. Try MP3 or WAV.";};
audio.ontimeupdate=()=>{
 const idx=rows.findIndex(r=>r.start!==null&&r.end!==null&&audio.currentTime>=r.start&&audio.currentTime<r.end);
 if(idx!==activeIndex){
  $("timings").children[activeIndex]?.classList.remove("active");activeIndex=idx;
  $("timings").children[idx]?.classList.add("active");$("activeLine").textContent=rows[idx]?.text||"";
 }
};
function renderRows(next){
 rows=next;activeIndex=-1;$("activeLine").textContent="";$("timings").replaceChildren();$("exports").hidden=!rows.length;
 for(const row of rows){
  const el=document.createElement("div"),p=document.createElement("p");el.className="timing-row"; p.textContent=row.text;el.append(p);
  if(row.review){
   const flag=document.createElement("span");flag.className="flag";flag.textContent=row.start===null?"Not timed":"Check timing";p.append(flag);
  }
  for(const [k,title] of [["start","Start (seconds)"],["end","End (seconds)"]]){
   const label=document.createElement("label"),field=document.createElement("input");
   field.type="number";field.step="0.001";field.min="0";field.max=audio.duration;
   field.value=row[k]===null?"":row[k].toFixed(3);
   field.oninput=()=>{row[k]=field.value===""?null:field.valueAsNumber;row.edited=true;};
   label.textContent=title;label.append(field);
   const set=document.createElement("button");set.type="button";set.textContent=k==="start"?"Set start":"Set end";set.onclick=()=>{
    if(!current())return;
    row[k]=audio.currentTime;row.edited=true;field.value=row[k].toFixed(3);
   };label.append(set);el.append(label);
  }
  const play=document.createElement("button");play.textContent="Listen";play.onclick=()=>{
   if(!current()||!Number.isFinite(row.start))return;
   audio.currentTime=Math.max(0,row.start-0.3);void audio.play().catch(()=>{});
  };el.append(play);$("timings").append(el);
 }
}
function verifiedLyrics(){
 const text=$("sung").value;
 if(count(text)>MAX_DRAFT)throw Error("Use no more than 50,000 sung lyric characters.");
 const lines=lyricLines(text);
 if(!lines.length)throw Error("Enter the words sung in the recording first.");
 return {text,lines};
}
$("manual").onclick=()=>{
 if(!current()||$("manual").disabled)return;
 try{const {lines}=verifiedLyrics();clearRows();renderRows(lines.map(l=>({...l,start:null,end:null,review:true})));
 $("timingStatus").textContent="Play or scrub the song. Set start and end for each line at the current playhead.";}
 catch(e){$("timingStatus").textContent=e.message;}
};
$("importWords").onchange=async()=>{
 const file=$("importWords").files[0];$("importWords").value="";
 if(!current()||!audioURL||!file)return;
 const id=++runId;
 try{
  if(file.size>4*1024*1024)throw Error("Choose a timing JSON file under 4 MiB.");
  const {lines}=verifiedLyrics();
  const words=importWordTiming(JSON.parse(await file.text()));
  if(!current()||id!==runId)return;
  const next=lineTiming(lines,words,audio.duration);
  if(!next.some(r=>r.start!==null))throw Error("No lines matched. Check that the JSON, audio file, and sung lyrics are from the same take.");
  timingWords=words;renderRows(next);
  $("timingStatus").textContent=`Imported timing for ${next.filter(r=>r.start!==null).length} of ${next.length} lines. Check the highlighted lines against playback.`;
 }catch(e){if(current()&&id===runId)$("timingStatus").textContent=e instanceof SyntaxError?"That file is not valid timing JSON.":e.message;}
};
$("align").onclick=async()=>{
 if(!current()||$("align").disabled)return;
 try{
  const {text,lines}=verifiedLyrics();
  if(!confirm("Send this audio and the sung lyrics to ElevenLabs for timing? This may use ElevenLabs credits."))return;
  const file=$("file").files[0],duration=audio.duration, id=++runId;busy=true;setButtons();
  $("timingStatus").textContent="Matching the lyrics to the audio…";
  const body=new FormData();body.set("file",file);body.set("text",text);
  try{
   const data=await api("/align",body);
   if(!current()||runId!==id)return;
   timingWords=data.words;renderRows(lineTiming(lines,data.words,duration));
   const matched=rows.filter(x=>x.start!==null).length;
   $("timingStatus").textContent=`Timed ${matched} of ${rows.length} lines. Listen for skipped or repeated words before exporting.`;
  }catch(e){if(runId===id)$("timingStatus").textContent=e.message;}
  finally{if(runId===id){busy=false;setButtons();}}
 }catch(e){$("timingStatus").textContent=e.message;}
};
document.querySelectorAll("[data-format]").forEach(button=>button.onclick=()=>{
 if(!current())return;
 try{
  const cues=timedCues(rows,audio.duration);
  const format=button.dataset.format;
  if(!cues.length&&format!=="json")throw Error("Time at least one line first.");
  const skipped=rows.length-cues.length;
  if(skipped&&format!=="json"&&!confirm(`Export without ${skipped} untimed line(s)?`))return;
  const data=format==="json"?JSON.stringify({version:1,audio:$("file").files[0]?.name,duration:audio.duration,lines:rows,words:timingWords},null,2):subtitles(cues,format);
  const name=fields.title.value.trim().replace(/[^\p{L}\p{N} _-]/gu,"").slice(0,80)||"starlight-lyrics";
  const url=URL.createObjectURL(new Blob([data],{type:format==="json"?"application/json":"text/plain;charset=utf-8"}));
  const a=document.createElement("a");a.href=url;a.download=name+"."+format;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  $("timingStatus").textContent="Exported "+format.toUpperCase()+".";
 }catch(e){$("timingStatus").textContent=e.message;}
});
onAuthStateChanged(auth,async user=>{
 const id=++accessId;account=null;canAlign=false;$("studio").hidden=true;
 resetDraft();clearAudio();$("sung").value="";$("file").value="";$("importWords").value="";$("timingStatus").textContent="";
 if(!user){$("access").textContent="Sign in on the home page with your verified owner account.";return;}
 try{
  const profile=(await getDocFromServer(doc(db,"users",user.uid))).data();
  if(id!==accessId||user!==auth.currentUser)return;
  if(!user.emailVerified||!isActiveOwner(profile))throw Error("This preview is for the site owner only.");
  account=user;resetDraft();refresh();$("studio").hidden=false;$("access").textContent="Owner access verified.";
  try{const settings=await api("/access");if(id===accessId){canAlign=settings.owner===true&&settings.alignmentEnabled===true;setButtons();}}
  catch{if(id!==accessId)return;}
  if(id===accessId&&!canAlign)$("timingStatus").textContent="Import Suno word timing without a key, or time lines manually. Automatic timing for other audio needs the preview service.";
 }catch(e){if(id===accessId)$("access").textContent=e.message||"Could not verify owner access.";}
});
