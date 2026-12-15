import {isLocalCommunity,localCommunityAuth,onLocalCommunityAuth} from "./community-local-auth.mjs";
const localPage=isLocalCommunity&&document.body.hasAttribute("data-local-community-music");
const auth=localPage?localCommunityAuth:(await import("./firebase.js")).auth;
const onAuthStateChanged=localPage?onLocalCommunityAuth:(await import("https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js")).onAuthStateChanged;
import {listDeviceMusic,getDeviceMusic,addDeviceMusic,removeDeviceMusic} from "./device-local-music.mjs";

const form=document.getElementById("device-music-form");
const input=document.getElementById("device-music-file");
const submit=document.getElementById("device-music-add");
const status=document.getElementById("device-music-status");
const list=document.getElementById("device-music-list");
const audio=document.getElementById("device-music-preview");
let uid=null,epoch=0,renderSeq=0,url=null,playing=null,busy=false;

function stop(){
  if(url)URL.revokeObjectURL(url);
  url=null;playing=null;audio.pause();audio.removeAttribute("src");audio.hidden=true;audio.load();
}
const current=(t,id)=>epoch===t && uid===id && auth.currentUser?.uid===id;
const EXTENSIONS={"audio/mpeg":"mp3","audio/wav":"wav","audio/ogg":"ogg","audio/flac":"flac","audio/mp4":"m4a","audio/aac":"aac"};
const summary=b=>b<1024*1024?Math.max(1,Math.round(b/1024))+" KB":(b/(1024*1024)).toFixed(1)+" MB";
function button(label,title,fn){
  const b=document.createElement("button");b.type="button";b.textContent=label;b.setAttribute("aria-label",label+" "+title);b.onclick=fn;return b;
}
async function operation(fn){
  if(!uid||busy)return;
  const t=epoch,id=uid;
  if(!current(t,id))return;
  busy=true;submit.disabled=true;
  try { await fn(t,id); }
  catch(e){if(current(t,id))status.textContent=e?.message||"Device music could not be opened.";}
  finally{if(current(t,id)){busy=false;submit.disabled=false;}}
}
async function render(t,id,message){
  const s=++renderSeq,rows=await listDeviceMusic(id);
  if(!current(t,id)||s!==renderSeq)return;
  const fragment=document.createDocumentFragment();
  for(const row of rows){
    const item=document.createElement("li");
    const title=document.createElement("strong");title.textContent=row.title;
    const label=document.createElement("span");label.textContent=" · "+summary(row.size)+" ";
    item.append(title,label,button("Play",row.title,()=>void operation(async(t,id)=>{
      const item=await getDeviceMusic(id,row.id);
      if(!current(t,id))return;
      if(!item){await render(t,id,"This track is no longer on this device.");return;}
      stop();url=URL.createObjectURL(item.blob);playing=row.id;audio.src=url;audio.hidden=false;
      status.textContent="Previewing "+row.title;
      await audio.play();
    }))," ",button("Download original",row.title,()=>void operation(async(t,id)=>{
      const item=await getDeviceMusic(id,row.id);
      if(!current(t,id))return;
      if(!item){await render(t,id,"This track is no longer on this device.");return;}
      const download=URL.createObjectURL(item.blob),link=document.createElement("a");
      link.href=download;link.download=item.filename||("local-track."+(EXTENSIONS[item.mime]||"audio"));
      document.body.append(link);link.click();link.remove();
      window.setTimeout(()=>URL.revokeObjectURL(download),30_000);
      status.textContent="Original file download started.";
    }))," ",button("Remove",row.title,()=>void operation(async(t,id)=>{
      if(!confirm("Remove "+row.title+" from this browser? The original file won't be changed."))return;
      if(!current(t,id))return;
      await removeDeviceMusic(id,row.id);
      if(!current(t,id))return;
      if(playing===row.id)stop();
      await render(t,id,"Track removed from this browser.");
    })));
    fragment.append(item);
  }
  list.replaceChildren(fragment);
  status.textContent=message??(rows.length?rows.length+" "+(rows.length===1?"track":"tracks")+" on this device.":"No songs added on this device yet.");
}
form.addEventListener("submit",e=>{
  e.preventDefault();
  const files=Array.from(input.files||[]);
  if(!files.length)return;
  void operation(async(t,id)=>{
    let added=0,lastError="";
    for(const file of files){
      if(!current(t,id))return;
      try { await addDeviceMusic(id,file);added++; }
      catch(error){lastError=error?.message||"A track could not be added.";}
    }
    if(!current(t,id))return;
    input.value="";
    await render(t,id,(added?added+(added===1?" track":" tracks")+" added.":"")+(lastError?(added?" ":"")+lastError:""));
  });
});
audio.addEventListener("error",()=>{
  if(playing)status.textContent="This browser couldn't play that file. Try an MP3 or WAV copy.";
});
onAuthStateChanged(auth,user=>{
  epoch++;uid=user?.uid??null;busy=false;stop();
  list.replaceChildren();input.value="";form.hidden=submit.disabled=!uid;
  status.textContent=uid?"Loading device music…":"Sign in to add songs on this device.";
  const t=epoch,id=uid;
  if(id)void render(t,id).catch(e=>{if(current(t,id))status.textContent=e?.message||"Device music could not be opened.";});
});
window.addEventListener("pagehide",stop);
