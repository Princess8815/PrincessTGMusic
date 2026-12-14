import {auth,db} from "./firebase.js";
import {isActiveOwner} from "./owner-access.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import {doc,getDocFromServer} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {DIRECTIONS,MAX_DRAFT,MAX_AUDIO,count,splitLyrics,chatBrief,lyricLines,lineTiming,timedCues,subtitles} from "./suno-studio-core.mjs";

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
const draftKey=()=>current()?"ptg.sunoStudio.v1."+account.uid:null;
function saveDraft(){
 const key=draftKey(); if(!key)return;
 try{localStorage.setItem(key,JSON.stringify({fields:Object.fromEntries(Object.entries(fields).map(([id,el])=>[id,el.value])),
  lyrics:$("lyrics").value, limit:$("limit").value}));}catch{}
}
function resetDraft(){
 for(const field of Object.values(fields))field.value="";
 $("lyrics").value=""; $("revision").value=""; $("brief").value=""; $("handoff").hidden=true; $("draftStatus").textContent="";
 $("limit").value="5000";
 const key=draftKey(); if(!key)return;
 try{const d=JSON.parse(localStorage.getItem(key)||"{}");
 for(const [id,el] of Object.entries(fields))el.value=d.fields?.[id]||"";
 $("lyrics").value=d.lyrics||""; $("limit").value=d.limit||5000;}catch{}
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
 const i=Math.max(0,$("parts").selectedIndex), lyrics=refine?"":parts[i]||"";
 $("brief").value=chatBrief(Object.fromEntries(Object.entries(fields).map(([id,el])=>[id,el.value])),lyrics,i,parts?.length||1,revision);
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
 resetDraft();clearAudio();$("sung").value="";$("file").value="";$("timingStatus").textContent="";
 if(!user){$("access").textContent="Sign in on the home page with your verified owner account.";return;}
 try{
  const profile=(await getDocFromServer(doc(db,"users",user.uid))).data();
  if(id!==accessId||user!==auth.currentUser)return;
  if(!user.emailVerified||!isActiveOwner(profile))throw Error("This preview is for the site owner only.");
  account=user;resetDraft();refresh();$("studio").hidden=false;$("access").textContent="Owner access verified.";
  try{const settings=await api("/access");if(id===accessId){canAlign=settings.owner===true&&settings.alignmentEnabled===true;setButtons();}}
  catch{if(id!==accessId)return;}
  if(id===accessId&&!canAlign)$("timingStatus").textContent="Automatic timing needs the preview service. You can still time lines manually.";
 }catch(e){if(id===accessId)$("access").textContent=e.message||"Could not verify owner access.";}
});
