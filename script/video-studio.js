import {isLocalCommunity,localCommunityAuth,localCommunityUser} from "./community-local-auth.mjs";
const localVideo=isLocalCommunity&&new URLSearchParams(location.search).get("communityLocal")==="1";
const auth=localVideo?localCommunityAuth:(await import("./firebase.js")).auth;
const {watchSelfMembership}=localVideo?{}:await import("./staff-membership.js");
const {currentTier,upgradeDialog}=localVideo?{currentTier:m=>m.tier,upgradeDialog:()=>location.assign("./community-preview.html")}:await import("./membership-ui.js");
import {meetsTier} from "./membership-tiers.mjs";
import {canEditVideo,exportSettings,publicImagePlan,videoProjectKey} from "./video-studio-public.mjs";
let tier="bubbles",privateCatalog=false,scope=null,epoch=0;
import {listDeviceMusic,getDeviceMusic} from "./device-local-music.mjs";
import {splitClip,distribute,replaceInterval,active,end} from "./video-timeline.mjs";
import {productionVideoClips,readProductionHandoff,removeProductionHandoff} from "./member-production-core.mjs";
const $=id=>document.getElementById(id),uid=()=>crypto.randomUUID(),tracks=["Video","Text","Music","SFX"],ctx=$("preview").getContext("2d");
let endArt=null,titleArt=null,artBusy=false;
let allowed=false,assets=[],clips=[],selected=null,t=0,playing=false,recording=null,stopRequested=false,history=[],future=[],songs=[],song=null,brand={},backgrounds=[],raf=0,ac=null,destination=null;
const status=s=>$("status").textContent=s;
const currentSession=()=>({owner:scope,epoch});
const isCurrent=s=>allowed&&!!s.owner&&s.owner===scope&&s.epoch===epoch&&auth.currentUser?.uid===s.owner;
function assertCurrent(s){if(!isCurrent(s))throw Error("Account or access changed");}
const guard=fn=>async(...args)=>{const s=currentSession();if(!isCurrent(s))return;try{await fn(...args)}catch(e){if(isCurrent(s))status(e.message)}};
let db;
function database(){
 if(!db)db=new Promise((resolve,reject)=>{const r=indexedDB.open("starlight-video-studio",1);r.onupgradeneeded=()=>r.result.createObjectStore("data");r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
 return db;
}
async function store(key,value,s=currentSession()){assertCurrent(s);const d=await database();assertCurrent(s);return new Promise((resolve,reject)=>{const tx=d.transaction("data","readwrite");tx.objectStore("data").put(value,videoProjectKey(s.owner,key));tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}
async function read(key,s=currentSession()){
 assertCurrent(s);const d=await database();assertCurrent(s);
 const get=k=>new Promise((resolve,reject)=>{const r=d.transaction("data").objectStore("data").get(k);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
 // Never read the old anonymous project. Only the former explicit per-UID project/branding keys can be migrated.
 const value=await get(videoProjectKey(s.owner,key));assertCurrent(s);
 if(value!==undefined||!["project","brand"].includes(key))return value;
 const legacy=await get(s.owner+":"+key);assertCurrent(s);return legacy;
}
function checkpoint(){history.push(structuredClone({clips,queue,placed,sequenceId}));if(history.length>100)history.shift();future=[]}
const length=()=>Math.max(0,...clips.map(end));
function make(asset,start,duration,track="Video"){return {id:uid(),asset,start,duration,track,offset:0,volume:1,transition:"None"}}
async function add(blob,name,type=blob.type,id=uid(),s=currentSession()){assertCurrent(s);if(!["image","audio","video"].includes(type.split("/")[0]))throw Error("Unsupported media: "+name);const url=URL.createObjectURL(blob),kind=type.split("/")[0],el=kind==="image"?new Image():document.createElement(kind==="audio"?"audio":"video");el.src=url;let duration=5;try{await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("Media load timed out: "+name)),15000);const done=()=>{clearTimeout(timer);resolve()};el.onerror=()=>{clearTimeout(timer);reject(Error("Cannot decode "+name))};if(kind==="image"){el.onload=done;if(el.complete&&el.naturalWidth)done()}else{el.preload="auto";el.onloadedmetadata=done;if(el.readyState>=1)done()}});if(kind!=="image")duration=el.duration;if(!Number.isFinite(duration)||duration<=0)throw Error("Invalid media duration");assertCurrent(s);const a={id,name,blob,type,kind,el,url,duration};assets.push(a);return a}catch(e){URL.revokeObjectURL(url);throw e}}
function renderAssets(){ $("assets").replaceChildren();for(const a of assets){const row=document.createElement("div");row.className="asset";row.draggable=true;row.ondragstart=e=>e.dataTransfer.setData("text/plain",a.id);const check=document.createElement("input");check.type="checkbox";check.value=a.id;const name=document.createElement("span");name.textContent=a.name;const b=document.createElement("button");b.textContent="+";b.onclick=guard(()=>{checkpoint();clips.push(make(a.id,t,a.duration,a.kind==="audio"?"Music":"Video"));render()});row.append(check,name,b);$("assets").append(row)}}
function render(){const z=+$("zoom").value,root=$("timeline");root.replaceChildren();const width=Math.max(root.clientWidth,length()*z+100,600);for(const track of tracks){const row=document.createElement("div");row.className="track";row.style.width=width+"px";const label=document.createElement("b");label.textContent=track;row.append(label);row.ondragover=e=>e.preventDefault();row.ondrop=guard(e=>{e.preventDefault();const slide=e.dataTransfer.getData("application/x-slide");if(slide!==""&&track==="Video"){if(Number(slide)!==placed)throw Error("Place slides in order");placeNext(Math.max(0,(e.clientX-row.getBoundingClientRect().left)/z));return}const a=assets.find(x=>x.id===e.dataTransfer.getData("text/plain"));if(!a)return;checkpoint();clips.push(make(a.id,Math.max(0,(e.clientX-row.getBoundingClientRect().left)/z),a.duration,track));render()});row.onclick=e=>{if(e.target===row){t=Math.max(0,(e.clientX-row.getBoundingClientRect().left)/z);draw()}};for(const c of clips.filter(x=>x.track===track)){const el=document.createElement("div");el.className="clip"+(selected===c.id?" selected":"");el.style.left=c.start*z+"px";el.style.width=Math.max(5,c.duration*z)+"px";el.textContent=c.text||assets.find(a=>a.id===c.asset)?.name||"Blank";el.onpointerdown=e=>{const s=currentSession();if(!isCurrent(s)||playing)return;e.stopPropagation();selected=c.id;const x=e.clientX,old=c.start;el.setPointerCapture(e.pointerId);el.onpointermove=m=>{el.style.left=Math.max(0,old+(m.clientX-x)/z)*z+"px"};el.onpointerup=m=>{el.onpointermove=null;el.onpointerup=null;if(!isCurrent(s))return;const next=Math.max(0,old+(m.clientX-x)/z);if(Math.abs(next-old)>.01){checkpoint();if(c.sequence){const group=clips.filter(x=>x.sequence===c.sequence&&x.slide===c.slide),prev=clips.filter(x=>x.sequence===c.sequence&&x.slide===c.slide-1),following=clips.find(x=>x.sequence===c.sequence&&x.slide===c.slide+1);const lo=prev.length?prev[0].start+.01:0,hi=following?following.start-.01:Math.max(lo,length());const target=Math.max(lo,Math.min(hi,next));for(const x of group){const finish=end(x);x.start=target;x.duration=Math.max(.01,finish-target)}for(const x of prev)x.duration=target-x.start}else c.start=next}render()}};row.append(el)}root.append(row)}const line=document.createElement("div");line.className="playhead";line.id="head";root.append(line);$("seek").max=Math.max(1,length());const c=clips.find(x=>x.id===selected);if(c){for(const k of ["start","duration","volume","transition"])$(k).value=c[k]}draw()}
function cover(el){const w=el.videoWidth||el.naturalWidth,h=el.videoHeight||el.naturalHeight;if(!w||!h)return;const s=Math.max(ctx.canvas.width/w,ctx.canvas.height/h);ctx.drawImage(el,(ctx.canvas.width-w*s)/2,(ctx.canvas.height-h*s)/2,w*s,h*s)}
function textOverlay(text,position="bottom"){const w=ctx.canvas.width,h=ctx.canvas.height;ctx.font="bold "+Math.round(h*.065)+"px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";const words=text.split(/\s+/),lines=[];let line="";for(const word of words){if(line&&ctx.measureText(line+" "+word).width>w*.86){lines.push(line);line=word}else line+=(line?" ":"")+word}if(line)lines.push(line);const y=position==="top"?h*.12:position==="center"?h*.5:h*.82;lines.forEach((l,i)=>{const yy=y+(i-(lines.length-1)/2)*h*.08;ctx.strokeStyle="#000";ctx.lineWidth=8;ctx.strokeText(l,w/2,yy);ctx.fillStyle="white";ctx.fillText(l,w/2,yy)})}
function draw(){const w=ctx.canvas.width,h=ctx.canvas.height;ctx.fillStyle="black";ctx.fillRect(0,0,w,h);for(const c of active(clips,t,"Video")){const a=assets.find(x=>x.id===c.asset);if(!a||a.kind==="audio")continue;ctx.save();const f=Math.min(1,(t-c.start)/.6,(end(c)-t)/.6);if(c.transition==="Crossfade"){const p=clips.find(x=>x.track==="Video"&&x.sequence===c.sequence&&x.slide===c.slide-1);const old=assets.find(x=>x.id===p?.asset);if(old&&t-c.start<.5){cover(old.el);ctx.globalAlpha=Math.min(1,(t-c.start)/.5)}}if(c.transition==="Fade")ctx.globalAlpha=Math.max(0,f);if(c.transition==="Wipe"){ctx.beginPath();ctx.rect(0,0,w*Math.min(1,(t-c.start)/.6),h);ctx.clip()}if(a.kind==="video"&&!playing&&Math.abs(a.el.currentTime-(t-c.start+c.offset))>.1)a.el.currentTime=t-c.start+c.offset;try{cover(a.el)}catch{}ctx.restore()}const currentText=active(clips,t,"Text");const incoming=active(clips,t,"Video").find(c=>c.transition==="Crossfade"&&c.sequence&&c.slide>0&&t-c.start<.5);const alpha=incoming?Math.max(0,Math.min(1,(t-incoming.start)/.5)):1;const outgoing=incoming?clips.filter(c=>c.track==="Text"&&c.sequence===incoming.sequence&&c.slide===incoming.slide-1):[];function paintText(c,opacity){ctx.save();ctx.globalAlpha=opacity;if(c.text)textOverlay(c.text,c.position);if(c.asset){const a=assets.find(x=>x.id===c.asset);if(a?.kind==="image"){const s=Math.min(w*.22/a.el.naturalWidth,h*.18/a.el.naturalHeight);ctx.drawImage(a.el,(w-a.el.naturalWidth*s)/2,h*.79,a.el.naturalWidth*s,a.el.naturalHeight*s)}}ctx.restore()}for(const c of outgoing)paintText(c,1-alpha);for(const c of currentText)paintText(c,incoming&&c.sequence===incoming.sequence&&c.slide===incoming.slide?alpha:1);$("seek").value=t;$("clock").value=t.toFixed(2);if($("head"))$("head").style.left=t*+$("zoom").value+"px"}
function pause(){playing=false;cancelAnimationFrame(raf);for(const a of assets)a.el.pause?.()}
async function play(){if(playing){pause();return}if(t>=length())t=0;if(!ac){ac=new AudioContext();destination=ac.createMediaStreamDestination()}const s=currentSession();await ac.resume();assertCurrent(s);playing=true;const base=t,started=performance.now();const tick=()=>{if(!playing)return;t=base+(performance.now()-started)/1000;if(t>=length()){t=length();pause();draw();return}for(const a of assets.filter(x=>x.kind!=="image")){const c=clips.find(c=>c.asset===a.id&&c.start<=t&&end(c)>t);if(!c){a.el.pause();continue}if(!a.node){a.node=ac.createMediaElementSource(a.el);a.gain=ac.createGain();a.node.connect(a.gain);a.gain.connect(ac.destination);a.gain.connect(destination)}a.gain.gain.value=c.volume;if(Math.abs(a.el.currentTime-(t-c.start+c.offset))>.25)a.el.currentTime=t-c.start+c.offset;if(a.el.paused)a.el.play().catch(e=>status(e.message))}draw();raf=requestAnimationFrame(tick)};tick()}
$("files").onchange=guard(async()=>{const s=currentSession();for(const f of $("files").files)await add(f,f.name,f.type,undefined,s);assertCurrent(s);$("files").value="";renderAssets();render()});
function jumpSlide(direction){pause();const starts=[...new Set(clips.filter(c=>c.track==="Video").map(c=>c.start))].sort((a,b)=>a-b);if(!starts.length){status("Place an image first.");return}const epsilon=.025;const target=direction<0?starts.filter(s=>s<t-epsilon).at(-1):starts.find(s=>s>t+epsilon);if(target===undefined)return;t=target;draw();const root=$("timeline"),x=t*+$("zoom").value;if(x<root.scrollLeft||x>root.scrollLeft+root.clientWidth-20)root.scrollLeft=Math.max(0,x-40);}
$("prevSlide").onclick=guard(()=>jumpSlide(-1));
$("forwardSlide").onclick=guard(()=>jumpSlide(1));
$("play").onclick=guard(play);$("seek").oninput=()=>{pause();t=+$("seek").value;draw()};$("zoom").oninput=render;
$("split").onclick=guard(()=>{const next=splitClip(clips,selected,t,uid());checkpoint();clips=next;render()});
$("remove").onclick=guard(()=>{checkpoint();clips=clips.filter(c=>c.id!==selected);selected=null;render()});
$("duplicate").onclick=guard(()=>{const c=clips.find(x=>x.id===selected);if(!c)return;checkpoint();clips.push({...c,id:uid(),start:end(c)});render()});
$("apply").onclick=guard(()=>{const c=clips.find(x=>x.id===selected);if(!c)return;const start=+$("start").value,duration=+$("duration").value,volume=+$("volume").value;if(start<0||duration<=0||volume<0||volume>2||![start,duration,volume].every(Number.isFinite))throw Error("Invalid clip values");const a=assets.find(x=>x.id===c.asset);if(a&&a.kind!=="image"&&c.offset+duration>a.duration+.01)throw Error("Clip exceeds source duration");checkpoint();Object.assign(c,{start,duration,volume,transition:$("transition").value});render()});
$("undo").onclick=guard(()=>{if(history.length){future.push(structuredClone({clips,queue,placed,sequenceId}));({clips,queue,placed,sequenceId}=history.pop());render();queueRender()}});$("redo").onclick=guard(()=>{if(future.length){history.push(structuredClone({clips,queue,placed,sequenceId}));({clips,queue,placed,sequenceId}=future.pop());render();queueRender()}});
$("distribute").onclick=guard(()=>{const ids=[...$("assets").querySelectorAll("input:checked")].map(x=>x.value).filter(id=>assets.find(a=>a.id===id)?.kind==="image"),s=+$("from").value,e=+$("to").value;const next=distribute(ids,s,e,(id,start,d)=>make(id,start,d));checkpoint();clips=[...replaceInterval(clips,"Video",s,e,uid),...next];render()});
$("save").onclick=guard(async()=>{
 const s=currentSession();
 await store("project",{clips,queue,placed,sequenceId,assets:assets.map(({id,name,blob,type})=>({id,name,blob,type})),
  song:song?{title:projectTitle(),asset:song.asset}:null,backgrounds,titleArt,endArt,lyrics:$("lyrics").value},s);
 assertCurrent(s);status("Project saved in this browser");
});
$("open").onclick=guard(async()=>{
 const s=currentSession(),p=await read("project",s);assertCurrent(s);if(!p)throw Error("No saved project");
 pause();for(const a of assets)URL.revokeObjectURL(a.url);assets=[];clips=[];queue=[];selected=null;t=0;
 for(const a of p.assets)await add(a.blob,a.name,a.type,a.id,s);
 assertCurrent(s);clips=p.clips;queue=p.queue||[];placed=p.placed||0;sequenceId=p.sequenceId||null;
 song=p.song||null;$("own-title").value=song?.title||"";$("lyrics").value=p.lyrics||"";
 backgrounds=p.backgrounds||[];titleArt=p.titleArt||null;endArt=p.endArt||null;
 queueRender();history=[];future=[];renderAssets();renderGallery();render();status("Project opened");
});
$("brand").onclick=guard(async()=>{
 const s=currentSession(),value={character:$("character").files[0]||brand.character,logo:$("logo").files[0]||brand.logo};
 if(!value.character&&!value.logo)throw Error("Select a character reference or logo");
 await store("brand",value,s);assertCurrent(s);brand=value;showBrand();status("Branding saved locally");
});
function listSongs(){const q=$("search").value.toLowerCase();$("songs").replaceChildren();songs.forEach((s,i)=>{if(!s.title.toLowerCase().includes(q))return;const o=document.createElement("option");o.value=i;o.textContent=s.title;$("songs").append(o)})}
$("search").oninput=listSongs;
$("loadSong").onclick=guard(async()=>{
 if(!privateCatalog)throw Error("Administrator access required");
 const s=currentSession(),user=auth.currentUser,current=songs[+$("songs").value];
 if(!current)throw Error("Choose a song");
 const {getAudioIndex,audioLink}=await import("./audio-catalog.js");assertCurrent(s);
 const file=current.file?.split("/").pop(),paths=await getAudioIndex(),key=paths.find(p=>p.split("/").pop()===file);
 assertCurrent(s);if(!privateCatalog||!key)throw Error("Song audio not found");
 let r;try{r=await fetch(audioLink(key));if(!r.ok)throw Error("Audio unavailable");}
 catch{assertCurrent(s);const id=await user.getIdToken();assertCurrent(s);r=await fetch("https://princesstg-voice-studio.transgirl1991.workers.dev/song?url="+encodeURIComponent(audioLink(key)),{headers:{Authorization:"Bearer "+id}});}
 if(!r.ok)throw Error("Song download failed");
 const a=await add(await r.blob(),current.title,"audio/mpeg",undefined,s);
 assertCurrent(s);song={title:current.title,asset:a.id,catalogue:true};
 $("own-title").value=current.title;$("lyrics").value=Array.isArray(current.lyrics)?current.lyrics.join("\n"):current.lyrics||"";
 renderAssets();await restoreArt(s);assertCurrent(s);status("Song and lyrics loaded");
});
function showBrand(){const root=$("brandPreview");root.replaceChildren();for(const k of ["character","logo"]){if(!brand[k])continue;const img=document.createElement("img");img.src=URL.createObjectURL(brand[k]);img.onload=()=>URL.revokeObjectURL(img.src);img.alt=k;root.append(img)}}
function renderGallery(){const root=$("artGallery");root.replaceChildren();for(let i=0;i<12;i++){const id=i===0?titleArt:i===11?endArt:backgrounds[i-1],a=assets.find(x=>x.id===id);const b=document.createElement("button");b.type="button";b.className="artTile";b.textContent=(i+1)+" · "+(i===0?"Title":i===11?"End":"BG "+i);if(a){const img=document.createElement("img");img.src=a.url;b.prepend(img);b.draggable=true;b.ondragstart=e=>e.dataTransfer.setData("text/plain",a.id);b.onclick=()=>{pause();ctx.fillStyle="black";ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);cover(a.el)}}else b.disabled=true;root.append(b)}}
async function restoreArt(s=currentSession()){assertCurrent(s);if(!song?.catalogue)return;const saved=await read("art:"+song.title+":"+$("artQuality").value,s)||[];assertCurrent(s);titleArt=null;endArt=null;backgrounds=[];{for(let i=0;i<Math.min(saved.length,12);i++){if(!saved[i])continue;const a=await add(saved[i],song.title+" "+(i===0?"Title":i===11?"End screen":"Background "+i),"image/png",undefined,s);assertCurrent(s);if(i===0)titleArt=a.id;else if(i===11)endArt=a.id;else backgrounds[i-1]=a.id}}renderAssets();renderGallery()}
$("artQuality").onchange=guard(async()=>{if(!artBusy)await restoreArt()});
async function generateArtwork(count){if(!privateCatalog)throw Error("Use Generate Image for public artwork");if(artBusy)throw Error("Artwork generation already running");if(!song?.catalogue||!brand.character||!brand.logo)throw Error("Load a song and save branding first");const quality=$("artQuality").value;if(!confirm("Prepare "+count+" images at "+quality+" quality? Only missing images will be billed."))return;artBusy=true;const s=currentSession(),user=auth.currentUser,current=song,lyrics=$("lyrics").value.slice(0,3500);try{const key="art:"+current.title+":"+quality;const saved=await read(key,s)||[];assertCurrent(s);for(let i=0;i<count;i++){assertCurrent(s);let blob=saved[i];if(!blob){status("Generating artwork "+(i+1)+" of "+count);const form=new FormData();form.set("requestId",crypto.randomUUID());form.set("image",brand.character);form.set("quality",quality);form.set("prompt","Create an original cinematic anime illustration, not a reference sheet or collage. Preserve the character design from the supplied reference. Wide composition, keep important details inside central 16:9 crop. No text or logos; these are overlaid separately. Song: "+current.title+"\nLyrics for mood: "+lyrics+"\nScene "+i+": "+["dramatic title composition","wide landscape","intimate portrait","dynamic action","dreamlike environment","dramatic lighting","quiet reflective moment","symbolic scenery","low angle scene","night atmosphere","hopeful finale","distinct closing illustration with open center for subscribe message"][i]);let res;try{const token=await user.getIdToken();assertCurrent(s);res=await fetch("https://princesstg-ai.transgirl1991.workers.dev/images",{method:"POST",headers:{Authorization:"Bearer "+token},body:form})}catch{throw Error("Connection lost on image "+(i+1)+" of "+count+". Completed images are saved. Click Generate again to resume. The interrupted request may have been billed.")}if(!res.ok)throw Error((await res.json().catch(()=>({}))).error||"AI request failed "+res.status);blob=await res.blob();saved[i]=blob;await store(key,saved,s)}assertCurrent(s);const name=current.title+" "+(i===0?"Title":i===11?"End screen":"Background "+i);const a=assets.find(x=>x.name===name&&x.blob===blob)||await add(blob,name,"image/png",undefined,s);assertCurrent(s);if(i===0)titleArt=a.id;else if(i===11)endArt=a.id;else backgrounds[i-1]=a.id;renderGallery();renderAssets()}status("Artwork ready. Build lyric timeline when ready.")}finally{if(isCurrent(s))artBusy=false}}
$("generateArt").onclick=guard(()=>generateArtwork(12));
$("testArt").onclick=guard(()=>generateArtwork(1));
let queue=[],placed=0,sequenceId=null;
function queueRender(){const root=$("slideQueue");root.replaceChildren();queue.forEach((s,i)=>{const b=document.createElement("button");b.className="queueTile"+(i<placed?" done":"");const a=assets.find(x=>x.id===s.asset);if(a){const img=document.createElement("img");img.src=a.url;b.append(img)}const label=document.createElement("span");label.textContent=(i+1)+". "+(s.blank?"Instrumental (no lyrics)":s.text);b.append(label);b.draggable=true;b.ondragstart=e=>e.dataTransfer.setData("application/x-slide",String(i));b.onclick=guard(()=>{if(i===placed)placeNext(t)});root.append(b)});$("nextImage").textContent=placed<queue.length?"Next image ("+(placed+1)+"/"+queue.length+")":"All slides placed";$("nextImage").disabled=queue.length>0&&placed>=queue.length}
function placeNext(at){if(placed>=queue.length)throw Error("No remaining slides. Prepare the lyric timeline first.");const prev=clips.filter(c=>c.sequence===sequenceId&&c.slide===placed-1);if(prev.length&&at<=prev[0].start)throw Error("Move playhead after previous slide");checkpoint();for(const c of prev)c.duration=at-c.start;const s=queue[placed],duration=Math.max(.5,length()-at,placed===queue.length-1?3:0);const tag={sequence:sequenceId,slide:placed};clips.push({...make(s.asset,at,duration),...tag,transition:placed?"Crossfade":"None"},{...make(null,at,duration,"Text"),...tag,text:s.text,position:s.position||"bottom"});if(s.title&&song?.catalogue&&privateCatalog)clips.push({...make(null,at,duration,"Text"),...tag,text:"STARLIGHT REBELLION",position:"top"});if(s.logo)clips.push({...make(s.logo,at,duration,"Text"),...tag});placed++;render();queueRender()}
function backspaceSlide(){if(!placed){status("No placed slides to remove.");return}pause();const index=placed-1,removed=clips.filter(c=>c.sequence===sequenceId&&c.slide===index);if(!removed.length)throw Error("Last slide is missing");const at=removed[0].start;checkpoint();clips=clips.filter(c=>!(c.sequence===sequenceId&&c.slide===index));placed--;if(queue[index]?.blank)queue.splice(index,1);const prev=clips.filter(c=>c.sequence===sequenceId&&c.slide===placed-1);const finish=Math.max(at+.5,...clips.filter(c=>c.track==="Music").map(end));for(const c of prev)c.duration=finish-c.start;t=at;selected=null;render();queueRender();status("Last slide removed. Reposition playhead and place the next slide again.")}
$("backspaceImage").onclick=guard(backspaceSlide);
document.addEventListener("keydown",e=>{if(!allowed||recording||e.key!=="Backspace"||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target?.closest?.("input,textarea,select,[contenteditable]"))return;e.preventDefault();guard(backspaceSlide)()});
$("addBlank").onclick=guard(async()=>{if(!queue.length)await prepareQueue();if(!queue.length||placed>=queue.length)throw Error("Prepare slides first or insert a blank before the ending.");const prev=clips.find(c=>c.sequence===sequenceId&&c.slide===placed-1);if(prev&&t<=prev.start)throw Error("Move playhead after previous slide");const asset=queue[Math.max(0,placed-1)].asset;queue.splice(placed,0,{asset,text:"",blank:true});placeNext(t);});
$("nextImage").onclick=guard(async()=>{if(!queue.length){await prepareQueue();if(!queue.length)return;}placeNext(t)});
async function prepareQueue(){const s=currentSession();const a=assets.find(x=>x.id===song?.asset);if(!a)throw Error("Load song first");const lines=$("lyrics").value.split(/\r?\n/).map(line=>line.replace(/^(?:\[\d{1,3}:\d{2}(?:[.:]\d{1,3})?\])+\s*/,"").trim()).filter(line=>line&&!/^\[.*\]$/.test(line));if(!lines.length)throw Error("No lyric lines");const bg=backgrounds.filter(Boolean);if(!bg.length)throw Error("Upload or generate backgrounds first");if(clips.some(c=>c.track!=="Music")&&!confirm("Replace current timeline with manual lyric placement?"))return;pause();let logo=null;const logoFile=$("logo").files[0]||brand.logo;if(logoFile)logo=(await add(logoFile,"Project logo",logoFile.type,undefined,s)).id;assertCurrent(s);checkpoint();sequenceId=uid();queue=[{asset:titleArt||bg[0],text:projectTitle(),title:true,position:"center",logo},...lines.map((text,i)=>({asset:bg[i%bg.length],text})),{asset:endArt||bg[0],text:song.catalogue&&privateCatalog?"Please like and subscribe":"Thank you for watching",position:"center",logo}];placed=0;clips=[make(a.id,0,a.duration,"Music")];t=0;selected=null;queueRender();renderAssets();render();status("Ready. Click Next image at each lyric cue.")}
$("build").onclick=guard(prepareQueue);
$("prepareTop").onclick=guard(prepareQueue);
function projectTitle(){return $("own-title").value.trim()||song?.title||"Starlight Video";}
function exportFilename(ext){const name=String(projectTitle()).replace(/[<>:"/\\|?*\x00-\x1f]/g,"_").trim().replace(/[. ]+$/g,"");return (name||"starlight-video")+"."+ext}
function downloadVideo(blob,filename){
 const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download=filename;
 link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function getExportSettings(){
 const quality=$("quality").value, settings=exportSettings(tier,quality);
 if(!settings){upgradeDialog(quality==="Low"?"flowey":"aqualily",{feature:quality+"-quality video export"});return null;}
 ctx.canvas.width=settings.width;ctx.canvas.height=settings.height;return settings;
}
const realtimeExport=guard(async()=>{
 if(recording||!length())throw Error("No timeline or export already running");
 const settings=getExportSettings();if(!settings)return;
 const s=currentSession();pause();t=0;if(!ac){ac=new AudioContext();destination=ac.createMediaStreamDestination();}
 await ac.resume();assertCurrent(s);
 const mime=["video/mp4","video/webm;codecs=vp9,opus","video/webm"].find(x=>globalThis.MediaRecorder?.isTypeSupported(x));
 if(!mime)throw Error("Browser cannot encode video");
 const stream=ctx.canvas.captureStream(30);for(const tr of destination.stream.getAudioTracks())stream.addTrack(tr);
 let rec;try{rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:settings.bitrate});}catch(e){stream.getVideoTracks().forEach(x=>x.stop());throw e;}
 const chunks=[],filename=exportFilename(mime.includes("mp4")?"mp4":"webm");recording=rec;stopRequested=false;
 rec.ondataavailable=e=>{if(isCurrent(s)&&e.data.size)chunks.push(e.data)};
 rec.onstop=()=>{
  if(recording===rec)recording=null;stream.getVideoTracks().forEach(x=>x.stop());
  if(!isCurrent(s))return;
  if(stopRequested){status("Export cancelled");return;}
  downloadVideo(new Blob(chunks,{type:mime}),filename);status("Export complete");
 };
 draw();rec.start(1000);
 const timer=setInterval(()=>{if(!isCurrent(s)||!playing||stopRequested){clearInterval(timer);if(rec.state!=="inactive")rec.stop()}},100);
 try{await play();assertCurrent(s);status("Exporting in real time. Keep this tab visible.");}
 catch(e){clearInterval(timer);stopRequested=true;if(rec.state!=="inactive")rec.stop();throw e;}
});
$("export").onclick=guard(async()=>{
 if(recording||!length())throw Error("No timeline or export already running");
 if(!globalThis.VideoEncoder||!globalThis.AudioEncoder){if(confirm("Offline encoding unavailable. Use real-time export?"))await realtimeExport();return;}
 const settings=getExportSettings();if(!settings)return;
 const s=currentSession(),saved=t,filename=exportFilename("mp4"),job={offline:true};
 pause();stopRequested=false;recording=job;
 try{
  const {exportOffline}=await import("./video-export.mjs");assertCurrent(s);
  const blob=await exportOffline({canvas:ctx.canvas,clips,assets,duration:length(),bitrate:settings.bitrate,
   drawAt:async time=>{
    assertCurrent(s);t=time;for(const c of active(clips,t,"Video")){
     const a=assets.find(x=>x.id===c.asset);if(a?.kind!=="video")continue;
     const target=Math.min(a.duration-.001,Math.max(0,t-c.start+c.offset));
     if(Math.abs(a.el.currentTime-target)>.001)await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{a.el.removeEventListener("seeked",done);reject(Error("Video seek timed out"))},10000);
      function done(){clearTimeout(timer);resolve();}a.el.addEventListener("seeked",done,{once:true});a.el.currentTime=target;
     });
     assertCurrent(s);
    }draw();
   },cancelled:()=>!isCurrent(s)||stopRequested,progress:v=>{if(isCurrent(s))status(v);}});
  assertCurrent(s);if(stopRequested){status("Export cancelled");return;}
  downloadVideo(blob,filename);status("Offline MP4 export complete");
 }catch(e){
  if(!isCurrent(s))return;
  if(stopRequested){status("Export cancelled");return;}
  if(/offline encoding unsupported|failed to fetch dynamically imported module/i.test(e.message)){
   if(recording===job)recording=null;
   if(confirm("Offline MP4 encoding is unavailable. Export in real time instead?"))await realtimeExport();
   return;
  }
  throw e;
 }finally{if(recording===job)recording=null;if(isCurrent(s)&&!recording){t=saved;draw();}}
});
$("stop").onclick=()=>{stopRequested=true;pause()};
function resetStudio(){
 showDeviceSongs([]);
 pause();stopRequested=true;batchJob=null;artBusy=false;
 for(const a of assets){a.node?.disconnect();a.gain?.disconnect();URL.revokeObjectURL(a.url);}
 assets=[];clips=[];queue=[];placed=0;sequenceId=null;history=[];future=[];song=null;songs=[];brand={};backgrounds=[];
 titleArt=endArt=null;selected=null;t=0;
 for(const id of ["own-title","own-song","own-backgrounds","own-lyrics","lyrics","files","character","logo","search","creative-image-prompt"])$(id).value="";
 $("creative-image-count").value=3;$("creative-image-panel").open=false;
 $("creative-image-cost").textContent="";$("creative-image-stop").disabled=true;
 for(const id of ["creative-image-batch","creative-image-generate"])$(id).disabled=false;
 $("quality").value="Low";$("creative-image-quality").value="low";
 showBrand();listSongs();renderAssets();renderGallery();queueRender();render();
}
let batchJob=null,expiryTimer=0;
async function applyMembership(m){
 clearTimeout(expiryTimer);
 const expiry=Number(m.expiresAt);if(m.ready&&m.active&&!m.staff&&expiry>Date.now())expiryTimer=setTimeout(()=>applyMembership(m),Math.min(2147480000,expiry-Date.now()+20));
 const newScope=m.uid||null,nextTier=currentTier(m),nextCatalog=!!(m.ready&&m.active&&m.staff),nextAllowed=!!(m.ready&&canEditVideo(nextTier));
 const cold=scope!==newScope||(!allowed&&nextAllowed);
 if(scope!==newScope||allowed!==nextAllowed||tier!==nextTier||privateCatalog!==nextCatalog){
  const reset=scope!==newScope||!nextAllowed||(privateCatalog&&!nextCatalog);
  ++epoch;scope=newScope;allowed=nextAllowed;tier=nextTier;privateCatalog=nextCatalog;
  if(reset)resetStudio();
  else{stopRequested=true;pause();batchJob=null;artBusy=false;$("creative-image-stop").disabled=true;for(const id of ["creative-image-batch","creative-image-generate"])$(id).disabled=false;}
 }
 $("studio").hidden=!allowed;
 $("import-voice-studio").hidden=!allowed||!isLocalCommunity||localVideo||!meetsTier(tier,"aqualily");
 $("studio-upgrade").hidden=allowed||!!(m.uid&&!m.ready);
 $("private-catalog").hidden=$("private-artwork").hidden=!privateCatalog;
 if(!meetsTier(tier,"aqualily")){$("quality").value="Low";$("creative-image-quality").value="low";}
 if(cold||!allowed)status(allowed?(localVideo?"Local test mode. Editing and export won’t use credits.":"Ready"):m.error?"Membership unavailable. Reload to retry.":m.ready?"Requires Flowey membership":m.uid?"Checking membership…":"Sign in to use Video Studio");
 if(!allowed)return;
 const s=currentSession();try{
  if(cold){const value=await read("brand",s)||{};assertCurrent(s);brand=value;showBrand();await refreshDeviceSongs(s).catch(()=>{});assertCurrent(s);}
  if(privateCatalog&&!songs.length){const {loadAllSongs}=await import("./song-data.js");assertCurrent(s);const list=await loadAllSongs("../audioPlayer/audio/song-details.json");assertCurrent(s);if(privateCatalog){songs=list;listSongs();}}
 }catch(e){if(isCurrent(s))status(e.message)}
}
if(localVideo){
 for(const id of ["creative-image-open","creative-image-panel"]){const el=$(id);el.hidden=true;el.style.display="none";}
 for(const id of ["creative-image-open","creative-image-generate","creative-image-batch"])$(id).disabled=true;
 queueMicrotask(()=>void applyMembership({uid:localCommunityUser.uid,ready:true,active:true,staff:false,tier:localCommunityUser.tier}));
}else watchSelfMembership(applyMembership);
$("studio-upgrade").onclick=()=>upgradeDialog("flowey",{feature:"Video Studio"});
$("import-voice-studio").onclick=guard(async()=>{
 if(!isLocalCommunity||localVideo||!meetsTier(tier,"aqualily"))throw Error("This local handoff requires an Aqualily or Marina account.");
 const s=currentSession(),b=$("import-voice-studio");
 if(b.disabled)return;
 b.disabled=true;
 try{
  const project=await readProductionHandoff(s.owner);assertCurrent(s);
  if(!project)throw Error("No pending Voice Studio handoff for this account on this browser.");
  // Put the new assets after the existing timeline, rather than overwriting a project.
  const a=await add(project.blob,project.title+".wav","audio/wav",undefined,s);assertCurrent(s);
  const at=length(),rows=productionVideoClips({audioId:a.id,title:project.title,at,duration:project.duration,cues:project.cues,id:uid});
  pause();checkpoint();clips.push(...rows);selected=rows[0].id;t=at;
  renderAssets();render();
  await removeProductionHandoff(s.owner,project.id).catch(()=>{});
  assertCurrent(s);status("Imported audio and "+project.cues.length+" aligned captions at "+at.toFixed(2)+" s. Save to keep this project.");
 }finally{b.disabled=false;}
});
function showDeviceSongs(rows){
 const select=$("device-song"),old=select.value;
 select.replaceChildren(new Option(rows.length?"Choose a song":"No songs on this device",""));
 for(const row of rows)select.append(new Option(row.title,row.id));
 if(rows.some(x=>x.id===old))select.value=old;
 select.disabled=!rows.length;$("load-device-song").disabled=!select.value;
}
async function refreshDeviceSongs(s=currentSession()){
 assertCurrent(s);
 const rows=await listDeviceMusic(s.owner);assertCurrent(s);
 showDeviceSongs(rows);return rows;
}
$("device-song").onchange=()=>{$("load-device-song").disabled=!$("device-song").value;};
$("refresh-device-songs").onclick=guard(async()=>{
 const rows=await refreshDeviceSongs();status(rows.length?"Local Music refreshed.":"Add your own songs under Profile → Local Music.");
});
$("load-device-song").onclick=guard(async()=>{
 const s=currentSession(),id=$("device-song").value;
 if(!id)return;
 const row=await getDeviceMusic(s.owner,id);assertCurrent(s);
 if(!row){await refreshDeviceSongs(s);throw Error("That track was removed from this browser.");}
 const a=await add(row.blob,row.title,row.mime,undefined,s);assertCurrent(s);
 song={title:row.title,asset:a.id};
 $("own-title").value=row.title;renderAssets();status("Local song loaded. Add backgrounds and lyrics.");
});
$("own-song").onchange=guard(async()=>{
 const s=currentSession(),f=$("own-song").files[0];if(!f)return;
 const a=await add(f,f.name,f.type,undefined,s);assertCurrent(s);
 song={title:$("own-title").value.trim()||f.name.replace(/\.[^.]+$/,""),asset:a.id};
 $("own-song").value="";renderAssets();status("Song loaded. Add backgrounds and lyrics.");
});
$("own-backgrounds").onchange=guard(async()=>{
 const s=currentSession();for(const f of $("own-backgrounds").files){
  const a=await add(f,f.name,f.type,undefined,s);assertCurrent(s);backgrounds.push(a.id);
 }
 $("own-backgrounds").value="";renderAssets();renderGallery();
});
$("own-lyrics").onchange=guard(async()=>{
 const s=currentSession(),file=$("own-lyrics").files[0];if(!file)return;if(file.size>512000)throw Error("Choose a smaller text lyrics file.");
 const lyrics=await file.text();assertCurrent(s);$("lyrics").value=lyrics;$("own-lyrics").value="";status("Lyrics imported locally");
});
$("creative-image-open").onclick=guard(()=>{$("creative-image-panel").open=true;$("creative-image-prompt").focus();});
$("creative-image-stop").onclick=guard(()=>{if(batchJob){batchJob.stop=true;status("Stopping after this image…");}});
const creativeEndpoint="https://princesstg-ai.transgirl1991.workers.dev/creative/";
async function generatePublicImages(kind){
 if(localVideo){status("AI generation is disabled in the local preview. Upload or import images instead.");return;}
 if(batchJob)return;
 const s=currentSession(),user=auth.currentUser,quality=$("creative-image-quality").value;
 const required=quality==="low"?"flowey":"aqualily";
 if(!meetsTier(tier,required)){upgradeDialog(required,{feature:"AI image generation at "+quality+" quality"});return;}
 const plan=publicImagePlan({kind,quality,prompt:$("creative-image-prompt").value,images:$("creative-image-count").valueAsNumber},tier);
 const controls=["creative-image-generate","creative-image-batch"].map($);
 controls.forEach(el=>el.disabled=true);
 const job={stop:false};batchJob=job;
 let finished=0,charged=0,confirmedCharges=0;
 try{
  const headers={Authorization:"Bearer "+await user.getIdToken(),"Content-Type":"application/json"};
  assertCurrent(s);const q=await fetch(creativeEndpoint+"image-prices",{headers,cache:"no-store"});
  const quote=await q.json().catch(()=>({}));assertCurrent(s);
  if(!q.ok)throw Error(quote.error||"Pricing unavailable");
  const unit=quote.prices?.[quality];
  if(!Number.isSafeInteger(unit)||unit<1||!Number.isSafeInteger(unit*plan.length))throw Error("Pricing unavailable");
  const total=unit*plan.length;
  $("creative-image-cost").textContent=plan.length+" × "+unit+" = "+total+" Creative Credits";
  if(!confirm("Generate "+plan.length+" image"+(plan.length===1?"":"s")+" for up to "+total+" Creative Credits? The prompt is sent to OpenAI."))return;
  $("creative-image-stop").disabled=plan.length<2;
  for(const part of plan){
   assertCurrent(s);if(job.stop)break;
   status("Generating image "+(finished+1)+" of "+plan.length+"…");
   const r=await fetch(creativeEndpoint+"images",{method:"POST",headers,body:JSON.stringify({prompt:part.prompt,quality,requestId:uid(),maxCredits:unit})});
   if(!r.ok)throw Error((await r.json().catch(()=>({}))).error||"Image generation failed");
   const billed=r.headers.get("X-Creative-Credits");
   if(billed!==null&&/^\d+$/.test(billed)&&Number.isSafeInteger(+billed)&&+billed<=unit){charged+=+billed;confirmedCharges++;}
   const image=await add(await r.blob(),part.label,"image/png",undefined,s);
   assertCurrent(s);finished++;
   if(part.role==="title")titleArt=image.id;
   else if(part.role==="ending")endArt=image.id;
   else backgrounds.push(image.id);
   renderGallery();renderAssets();render();
  }
  status(finished+" image"+(finished===1?"":"s")+" added locally."+ (confirmedCharges===finished&&finished?" "+charged+" Creative Credits used.":"")+" Save project to keep "+(finished===1?"it.":"them."));
 }catch(e){
  if(isCurrent(s))status((finished?finished+" image"+(finished===1?"":"s")+" added locally. Save to keep them. ":"")+e.message);
 }finally{
  if(batchJob===job){batchJob=null;$("creative-image-stop").disabled=true;controls.forEach(el=>el.disabled=false);}
 }
}
$("creative-image-generate").onclick=guard(()=>generatePublicImages("single"));
$("creative-image-batch").onclick=guard(()=>generatePublicImages("batch"));
