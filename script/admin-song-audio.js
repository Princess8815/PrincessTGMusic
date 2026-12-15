import {app,auth,db,usingLocalFirebaseEmulators} from "./firebase.js";
import {verifyStaff} from "./staff-auth.js";
import {getAudioIndex,audioLink} from "./audio-catalog.js";
import {getStorage,ref,getMetadata,uploadBytesResumable,deleteObject} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-storage.js";
import {doc,getDocFromServer} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";

const valid=p=>typeof p==="string"&&/^audio\/[^/\\]+\.mp3$/i.test(p)&&!p.includes("..")&&p.length<=350;
const stem=x=>String(x||"").split(/[\\/]/).pop().replace(/\.[^.]+$/,"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
const key=x=>{const p=String(x||"").replace(/^(?:\.\.\/|\.\/)+/g,"");return valid(p)?p:"";};
const MAX=100*1024*1024;
const localWatermark=location.protocol==="http:"&&["localhost","127.0.0.1"].includes(location.hostname);
async function stampForPreview(file,uid){
 if(file.size>64*1024*1024)throw Error("The local watermark service accepts files up to 64 MB.");
 const signedUser=auth.currentUser;
 if(!signedUser||signedUser.uid!==uid)throw Error("Administrator session changed.");
 const token=await signedUser.getIdToken();
 const wav=/\.wav$/i.test(file.name);
 if(!wav&&!/\.mp3$/i.test(file.name))throw Error("Choose an MP3 or WAV file.");
 let r;
 try{r=await fetch("http://127.0.0.1:8787/admin-local-watermark",{
  method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":wav?"audio/wav":"audio/mpeg"},body:file
 });}catch{throw Error("Start the local admin watermark service. No audio was uploaded.");}
 if(!r.ok)throw Error((await r.json().catch(()=>null))?.error||"The watermark could not be verified.");
 const version=r.headers.get("X-Watermark-Version"),sha=r.headers.get("X-Watermark-SHA256"),blob=await r.blob();
 const actual=[...new Uint8Array(await crypto.subtle.digest("SHA-256",await blob.arrayBuffer()))].map(x=>x.toString(16).padStart(2,"0")).join("");
 if(!blob.size||version!=="princesstg-signal-v1"||sha!==actual||auth.currentUser?.uid!==uid)throw Error("The verified audio did not match this upload; no file was sent to Firebase.");
 return {blob,customMetadata:{princessTGWatermarkVersion:version,princessTGWatermarkSHA256:sha}};
}
function el(tag,props={},text=""){const node=document.createElement(tag);Object.assign(node,props);if(text)node.textContent=text;return node;}
async function staff(){if(usingLocalFirebaseEmulators)throw Error("Switch local preview to LIVE Firebase before managing real music.");if(!await verifyStaff())throw Error("Active administrator access required.");return auth.currentUser.uid;}
async function encode(file,rate,progress){
 if(/\.mp3$/i.test(file.name))return new Blob([file],{type:"audio/mpeg"});
 if(!/\.wav$/i.test(file.name))throw Error("Select an MP3 or WAV file.");
 if(file.size>MAX)throw Error("WAV exceeds the 100 MB browser conversion limit.");
 const ctx=new AudioContext({sampleRate:44100});
 let decoded;try{decoded=await ctx.decodeAudioData(await file.arrayBuffer());}finally{await ctx.close();}
 if(decoded.numberOfChannels>2)throw Error("Only mono and stereo WAV files are supported.");
 const channels=Array.from({length:decoded.numberOfChannels},(_,i)=>decoded.getChannelData(i).slice());
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL("./audio-encode-worker.js",import.meta.url));
  const finish=(fn,value)=>{worker.terminate();fn(value);};
  worker.onerror=e=>finish(reject,Error(e.message||"Encoder failed"));
  worker.onmessage=({data})=>{if(data.error)finish(reject,Error(data.error));else if(data.blob)finish(resolve,data.blob);else progress(data.progress);};
  worker.postMessage({channels,sampleRate:decoded.sampleRate,bitrate:rate},channels.map(c=>c.buffer));
 });
}
export function mountSongAudio(form,titleInput,{edit=false}={}){
 const panel=el("fieldset",{className:"form-field full-width"}),legend=el("legend",{},"Music audio (optional)");
 const file=el("input",{type:"file",accept:".mp3,.wav,audio/mpeg,audio/wav,audio/x-wav"}),quality=el("select");
 for(const n of [128,192,256,320])quality.add(new Option(n+" kbps",String(n)));quality.value="320";
 const matches=el("select"),scan=el("button",{type:"button"},"Find existing audio"),preview=el("audio",{controls:true,preload:"none",hidden:true}),progress=el("progress",{max:100,value:0,hidden:true}),status=el("p",{className:"helper",role:"status"}),remove=el("button",{type:"button",hidden:!edit},"Remove stored audio");
 const label=(text,node)=>{const l=el("label",{},text+" ");l.append(node);return l;};
 if(localWatermark)quality.disabled=true;
 panel.append(legend,el("p",{className:"helper"},localWatermark?"New uploads receive a verified PrincessTG watermark locally before the MP3 goes to Firebase. If verification fails, nothing is uploaded.":"MP3 uploads unchanged. WAV converts locally; only the MP3 is uploaded. Save the song to attach the selected audio."),label("Audio file",file),label("WAV conversion quality",quality),scan,label("Existing audio",matches),preview,progress,status,remove);
 form.prepend(panel);
 panel.style.minWidth="0";
 panel.style.gridColumn="1 / -1";
 let selected=null,objectUrl="",busy=false,seq=0,prepared=null;
 const message=t=>{status.textContent=t;};
 const lock=v=>{busy=v;for(const node of [file,matches,scan,remove])node.disabled=v;quality.disabled=localWatermark||v;};
 function showPreview(url){if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl="";}preview.pause();if(url){preview.src=url;preview.hidden=false;}else{preview.removeAttribute("src");preview.load();preview.hidden=true;}}
 function reset(song=null){seq++;selected=song;prepared=null;file.value="";matches.replaceChildren(new Option("Keep current / no selection",""));progress.hidden=true;showPreview(null);message("");if(song)void refresh();}
 async function refresh(){
  const generation=++seq;
  try{
   const paths=await getAudioIndex({refresh:true});if(generation!==seq)return;
   const current=key(selected?.file)||key(selected?.audio?.storagePath);
   const found=paths.filter(p=>p===current||stem(p)===stem(titleInput.value));
   const prior=matches.value;
   matches.replaceChildren(new Option("Keep current / no selection",""));
   for(const p of paths.slice().sort((a,b)=>a.localeCompare(b)))matches.add(new Option(p.slice(6)+(found.includes(p)?" (match)":""),p));
   if(paths.includes(prior))matches.value=prior;
   else if(found.length===1)matches.value=found[0];
   if(!file.files.length){showPreview(matches.value?audioLink(matches.value):null);message(found.length>1?"Multiple matching files; choose explicitly.":found.length?"Matching audio found.":"Choose a file or select existing audio.");}
  }catch(error){if(generation===seq)message("Audio lookup failed: "+error.message);}
 }
 scan.onclick=()=>void refresh();
 matches.onchange=()=>{prepared=null;if(matches.value){file.value="";showPreview(audioLink(matches.value));}else showPreview(null);};
 file.onchange=()=>{prepared=null;const f=file.files[0];if(f){
  const filenameTitle=f.name.replace(/\.(mp3|wav)$/i,"").trim();
  if(filenameTitle&&(!edit||!titleInput.value.trim())){
   titleInput.value=filenameTitle;
   titleInput.dispatchEvent(new Event("input",{bubbles:true}));
  }
  showPreview(null);objectUrl=URL.createObjectURL(f);preview.src=objectUrl;preview.hidden=false;message(f.name+" selected. Save to upload.");}};
 quality.onchange=()=>{prepared=null;};
 form.addEventListener("reset",event=>{if(busy){event.preventDefault();return;}queueMicrotask(()=>reset());});
 async function prepare(title,id){
  const input=file.files[0],choice=matches.value;
  if(!input&&!choice)return {};
  const uid=await staff();
  if(!input){if(!valid(choice))throw Error("Invalid audio selection");return {file:choice};}
  if(prepared&&prepared.input===input&&prepared.id===id)return {file:prepared.path};
  if(busy)throw Error("Audio operation already in progress");
  lock(true);progress.hidden=false;progress.value=0;
  try{
   if(input.size>MAX)throw Error("Audio exceeds 100 MB.");
   const paths=await getAudioIndex({refresh:true});
   const existing=key(selected?.audio?.storagePath)||key(selected?.file);
   const matching=paths.filter(p=>stem(p)===stem(selected?.title||title));
   const current=existing&&paths.includes(existing)?existing:matching.length===1?matching[0]:"";
   if(edit&&matching.length>1&&!existing)throw Error("Multiple audio files match; attach the intended file and save before replacing it.");
   const safe=String(title).replace(/[\\/:*?"<>|\u0000-\u001f]/g,"_").trim().replace(/\.+$/,"");
   const path=edit&&current?current:"audio/"+safe+(id!==stem(title)?"-"+id:"")+".mp3";
   if(!valid(path))throw Error("Invalid audio filename; use a shorter title without double dots.");
   const storageRef=ref(getStorage(app),path);
   let exists=false;
   try{await getMetadata(storageRef);exists=true;}catch(e){if(e.code!=="storage/object-not-found")throw e;}
   if(exists&&(!edit||path!==current))throw Error("That audio filename is already used. Select the existing file without uploading, or choose a different song title.");
   if(exists&&!confirm("Replace the stored MP3 "+path+"? Existing playlists will use the replacement."))throw Error("Replacement cancelled.");
   message("Preparing audio...");
   if(localWatermark)message("Applying and verifying the PrincessTG watermark locally. Keep this tab open.");
   const {blob,customMetadata}=localWatermark?await stampForPreview(input,uid):{blob:await encode(input,Number(quality.value),p=>{progress.value=Math.round(p*45);message("Converting WAV: "+Math.round(p*100)+"%");})};
   if(auth.currentUser?.uid!==uid||!await verifyStaff())throw Error("Administrator session changed.");
   if(!blob.size||blob.size>MAX)throw Error("Encoded audio size is invalid.");
   message("Uploading MP3...");
   await new Promise((resolve,reject)=>{
    const task=uploadBytesResumable(storageRef,blob,{contentType:"audio/mpeg",cacheControl:"public,max-age=300",...(customMetadata?{customMetadata}:{})});
    task.on("state_changed",s=>{const p=s.bytesTransferred/s.totalBytes;progress.value=45+Math.round(p*55);message("Uploading: "+Math.round(p*100)+"%");},reject,resolve);
   });
   prepared={input,id,path};progress.value=100;message(customMetadata?"Verified watermarked MP3 uploaded. Automatic Firestore indexing may take a moment.":"Uploaded. Automatic Firestore indexing may take a moment.");
   return {file:path};
  }catch(error){message("Audio upload failed: "+error.message);throw error;}finally{lock(false);}
 }
 remove.onclick=async()=>{
  if(!selected||busy)return;
  try{
   await staff();const config=await getDocFromServer(doc(db,"audioCatalogConfig","migration"));
   if(config.data()?.complete!==true)throw Error("Finish the cloud catalog migration before deleting audio; the legacy MP3 would otherwise still play.");
   const p=key(selected.file)||key(selected.audio?.storagePath)||matches.value;
   if(!valid(p))throw Error("Select an existing audio file first.");
   if(!confirm("Permanently delete "+p+" from Storage? Every playlist or song using it will lose playback. Lyrics remain."))return;
   lock(true);await deleteObject(ref(getStorage(app),p));reset(selected);message("Audio deleted. The index will update automatically.");
  }catch(error){message("Removal failed: "+error.message);}finally{lock(false);}
 };
 return {prepare,reset,isBusy:()=>busy};
}
