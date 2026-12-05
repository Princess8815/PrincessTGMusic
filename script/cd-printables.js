import {auth,db,usingLocalFirebaseEmulators} from "./firebase.js";
import {watchOwnerRole} from "./staff-auth.js";
import {isActiveOwner} from "./owner-access.js";
import {loadAllSongs} from "./song-data.js";
import {songAlbums,albumKey,firestoreAlbumDirectory} from "./song-albums.js";
import {printTheme,balancedVolumes,splitVolumes} from "./cd-print-layout.js";
import {collection,getDocsFromServer,doc,getDocFromServer} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
const $=id=>document.getElementById(id);
const key=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
const root=new URL("../assets/cd-printables/",import.meta.url).href;
const imageRoot=new URL("../images/",import.meta.url).href;
// Resolve static art relative to the module, not the page or clean URL.
function artworkCandidates(...values){
 const urls=[];
 for(const value of values){
  if(typeof value!=="string"||!value.trim())continue;
  const url=new URL(value,import.meta.url);
  urls.push(url.href);
  if(url.href.startsWith(root)||url.href.startsWith(imageRoot)){
   const base=url.href.startsWith(root)?root:imageRoot;
   const name=url.href.slice(base.length);
   if(name&&!name.includes("/")){
    urls.push(new URL(name,root).href,new URL(name,imageRoot).href,new URL("cd-printables/"+name,imageRoot).href);
   }
  }
 }
 return [...new Set(urls)];
}
async function firstArtwork(...values){
 for(const url of artworkCandidates(...values)){try{return await image(url);}catch{/* Try the next saved location. */}}
 return null;
}
const special=[
 {name:"God's Love",front:root+"gods-love-front.png"},
 {name:"Braking The Roolz",front:root+"braking-the-roolz-front.jpg",back:root+"braking-the-roolz-back.jpg"},
 {name:"Music From The Year",front:root+"music-from-the-year-front.jpg",back:root+"music-from-the-year-back.jpg"}
];
const illustratedAlbums=[
  {
    "name": "God's Love",
    "front": "../images/gods-love.png",
    "illustration": "gods-love-back.png"
  },
  {
    "name": "Confrontation",
    "front": "../images/confrontation.png",
    "illustration": "confrontation-back.png"
  },
  {
    "name": "Another Season",
    "front": "../images/another-season.png",
    "illustration": "another-season-back.png"
  },
  {
    "name": "Moving On",
    "front": "../images/Moving%20On.jpg",
    "illustration": "moving-on-back.png"
  },
  {
    "name": "Fight For Love",
    "front": "../images/fight%20for%20love.png",
    "illustration": "fight-for-love-back.png"
  },
  {
    "name": "Fire And Peace",
    "front": "../images/fire%20and%20peace.jpg",
    "illustration": "fire-and-peace-back.png"
  },
  {
    "name": "Empowerment",
    "front": "../images/empowerment.png",
    "illustration": "empowerment-back.png"
  },
  {
    "name": "Pride",
    "front": "../images/pride.png",
    "illustration": "pride-back.png"
  },
  {
    "name": "Hope",
    "front": "../images/hope.png",
    "illustration": "hope-back.png"
  },
  {
    "name": "7 Songs in 7 Days",
    "front": "../images/7-songs-in-7-days.png",
    "illustration": "7-songs-in-7-days-back.png"
  }
];
let songs=[],albums=[],allowed=false,generation=0,renderVersion=0,frontOverride="",backOverride="";
async function owner(){
 const u=auth.currentUser;
 if(!u||usingLocalFirebaseEmulators)throw Error("Live owner login required.");
 const s=await getDocFromServer(doc(db,"users",u.uid));
 if(auth.currentUser?.uid!==u.uid||!isActiveOwner(s.data()))throw Error("Owner access required.");
}
function resetFiles(){
 for(const u of [frontOverride,backOverride])if(u)URL.revokeObjectURL(u);
 frontOverride=backOverride="";
 $("front-file").value=$("back-file").value="";
}
// Rasterize just the artwork to the physical insert's required resolution.
// The catalog originals remain untouched; tracklist text stays vector-sharp.
async function image(url){
 const i=new Image();
 const resolved=new URL(url,location.href);
 if(resolved.origin!==location.origin&&!["blob:","data:"].includes(resolved.protocol))i.crossOrigin="anonymous";
 i.src=resolved.href;
 try{await i.decode();}catch(error){
  if(resolved.hostname!=="firebasestorage.googleapis.com")throw error;
  // Storage may not have canvas CORS configured. Preserve printable artwork.
  const original=new Image();original.src=resolved.href;await original.decode();return original;
 }
 const dpi=Number($("print-resolution").value)||200;
 const max=Math.round(120/25.4*dpi);
 const scale=Math.min(1,max/Math.max(i.naturalWidth,i.naturalHeight));
 const canvas=document.createElement("canvas");
 canvas.width=Math.max(1,Math.round(i.naturalWidth*scale));canvas.height=Math.max(1,Math.round(i.naturalHeight*scale));
 const ctx=canvas.getContext("2d",{alpha:false});
 ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.imageSmoothingQuality="high";
 ctx.drawImage(i,0,0,canvas.width,canvas.height);
 const data=canvas.toDataURL("image/jpeg",.88);
 const optimized=new Image();optimized.src=data;await optimized.decode();
 return optimized;
}
function orderedTracks(a){
 const slug=s=>String(s||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
 const rank=new Map((Array.isArray(a.trackOrder)?a.trackOrder:[]).map((id,i)=>[String(id),i]));
 const members=songs.filter(s=>songAlbums(s).some(n=>albumKey(n)===albumKey(a.name)||key(n)===key(a.name)));
 const position=s=>rank.get(String(s.pageId||slug(s.title)))??rank.get(String(s.title))??Infinity;
 return members.sort((x,y)=>position(x)-position(y)||String(x.title).localeCompare(String(y.title))).map(s=>String(s.title||"Untitled"));
}
// Decorative original vector art, generated in code rather than flattened into a tracklist image.
const motifs={
 notes:'<path d="M8 23V7l13-3v15M8 12l13-3"/><ellipse cx="5" cy="23" rx="3" ry="2"/><ellipse cx="18" cy="19" rx="3" ry="2"/>',
 orbit:'<circle cx="14" cy="14" r="10"/><ellipse cx="14" cy="14" rx="14" ry="5" transform="rotate(-30 14 14)"/><path d="M4 14h20M14 4c-7 6-7 14 0 20M14 4c7 6 7 14 0 20"/>',
 mountain:'<path d="M1 24 10 6l5 9 4-7 9 16ZM7 12l3 3 3-3M16 13l3 3 3-3"/>',
 piano:'<rect x="2" y="5" width="24" height="18" rx="2"/><path d="M7 5v18M12 5v18M17 5v18M22 5v18M5 5v9h4V5M15 5v9h4V5"/>',
 heart:'<path d="M14 25 3 13C-3 4 8 0 14 8c6-8 17-4 11 5Z M14 8l-3 7 5 2-2 8"/>',
 snow:'<path d="M14 1v26M3 7l22 14M3 21 25 7M10 4l4 4 4-4M10 24l4-4 4 4M3 12l6-1-1-6M20 23l-1-6 6-1M3 16l6 1-1 6M20 5l-1 6 6 1"/>',
 rain:'<path d="M6 1 1 10M16 1 8 15M26 1 16 18M27 11 18 27M12 20 8 27"/><path d="M2 25q6-3 12 0t12 0"/>',
 chain:'<path d="M10 4 4 10a5 5 0 0 0 7 7l3-3M18 24l6-6a5 5 0 0 0-7-7l-3 3M10 18l8-8M14 2l1 5M26 6l-5 2M2 22l5-2"/>',
 book:'<path d="M14 7C9 3 4 3 1 5v18c5-3 9-2 13 1 4-3 8-4 13-1V5c-3-2-8-2-13 2v17M5 10l5 1M5 15l5 1M18 11l5-1M18 16l5-1"/>'
};
function decorate(panel,theme){
 const [base,accent,secondary,gold,motif]=theme;
 panel.classList.add("themed");
 for(const [k,v] of Object.entries({base,accent,secondary,gold}))panel.style.setProperty("--"+k,v);
 const ns="http://www.w3.org/2000/svg";
 const svg=document.createElementNS(ns,"svg");
 svg.setAttribute("viewBox","0 0 118 118");svg.setAttribute("class","theme-decoration");svg.setAttribute("aria-hidden","true");
 const shape=motifs[motif];
 svg.innerHTML='<defs><pattern id="motif-'+motif+'" width="28" height="28" patternUnits="userSpaceOnUse"><g stroke="'+accent+'" fill="none" stroke-width=".65" opacity=".28" transform="translate(5 5) scale(.65)">'+shape+'</g></pattern></defs><rect width="118" height="118" fill="url(#motif-'+motif+')"/><g fill="none" stroke="'+gold+'" stroke-width=".4" opacity=".8"><path d="M1 15V1h14M103 1h14v14M1 103v14h14M103 117h14v-14"/><circle cx="5" cy="5" r="2"/><circle cx="113" cy="113" r="2"/></g>';
 // Avoid document-wide SVG id collisions when identical backs are cloned.
 const pattern=svg.querySelector("pattern"),rect=svg.querySelector("rect");
 pattern.removeAttribute("id");rect.removeAttribute("fill");
 svg.querySelector("defs").remove();rect.remove();
 for(let x=0;x<118;x+=20)for(let y=0;y<118;y+=20){
  const g=document.createElementNS(ns,"g");
  g.setAttribute("transform","translate("+x+" "+y+") scale(.68)");
  g.setAttribute("fill","none");g.setAttribute("stroke",accent);g.setAttribute("stroke-width",".6");g.setAttribute("opacity",".3");g.innerHTML=shape;svg.append(g);
 }
 panel.append(svg);
}
function volumeTitle(volume){return [volume.label,volume.name].filter(Boolean).join(" · ");}
function volumeFront(front,volume){
 if(!volumeTitle(volume))return front;
 const panel=document.createElement("div");panel.className="volume-front";panel.append(front.cloneNode());
 const tag=document.createElement("div");tag.className="volume-tag";tag.textContent=volumeTitle(volume);panel.append(tag);return panel;
}
function generatedBack(a,front,tracks,volume,theme){
 if(!tracks.length)throw Error("No songs found in the album catalog. Cannot create a complete tracklist.");
 // Keep the actual artwork as a printable image layer, rather than reading
 // its pixels or exporting a canvas; this works with remote Firebase covers.
 const panel=document.createElement("div");panel.className="generated-back";if(theme)decorate(panel,theme);
 const art=front.cloneNode();art.className="back-art";art.alt="";panel.append(art);
 const shade=document.createElement("div");shade.className="back-shade";panel.append(shade);
 const content=document.createElement("div");content.className="back-content";
 const heading=document.createElement("header");const label=document.createElement("small");label.textContent="STARLIGHT REBELLION";
 const title=document.createElement("h2");title.textContent=a.name;
 const artist=document.createElement("p");artist.textContent="PrincessTG";
 heading.append(label,title,artist);if(volume&&volumeTitle(volume)){const subtitle=document.createElement("p");subtitle.className="volume-subtitle";subtitle.textContent=volumeTitle(volume);heading.append(subtitle);}content.append(heading);
 const list=document.createElement("ol");list.className="back-tracks";
 const columns=tracks.length>16?2:1;
 list.style.setProperty("--columns",String(columns));
 for(const [i,t] of tracks.entries()){
  const li=document.createElement("li"),n=document.createElement("span"),name=document.createElement("span");
  n.className="track-number";n.textContent=String(i+1).padStart(2,"0");name.className="track-name";name.textContent=t;li.append(n,name);list.append(li);
 }
 content.append(list);
 const foot=document.createElement("footer");foot.textContent="PrincessTG Creations · Written by Kirstin Lathrop";content.append(foot);panel.append(content);
 return panel;
}
function currentAlbum(){return albums[Number($("album").value)];}
function setupVolumes(reset=false){
 const a=currentAlbum(),tracks=a?orderedTracks(a):[];
 $("volume-settings").hidden=!a;
 if(!a)return;
 const input=$("volume-count");input.max=String(Math.max(1,tracks.length));input.disabled=!tracks.length;
 const count=reset?1:Math.min(Math.max(1,Math.trunc(Number(input.value)||1)),Math.max(1,tracks.length));
 input.value=String(count);
 const previous=reset?[]:[...$("volume-rows").querySelectorAll(".volume-name")].map(n=>n.value);
 const counts=tracks.length?balancedVolumes(tracks.length,count):[0];
 $("volume-rows").replaceChildren();
 for(let i=0;i<count;i++){
  const row=document.createElement("div");row.className="volume-row";
  const label=document.createElement("label");label.textContent="Volume "+(i+1)+" tracks ";
  const n=document.createElement("input");n.type="number";n.className="volume-tracks";n.min="1";n.max=String(Math.max(1,tracks.length));n.step="1";n.value=String(counts[i]);n.disabled=count===1;label.append(n);
  const nameLabel=document.createElement("label");nameLabel.textContent="Optional name ";
  const name=document.createElement("input");name.className="volume-name";name.maxLength=60;name.placeholder="e.g. Dawn";name.value=previous[i]||"";nameLabel.append(name);
  row.append(label,nameLabel);$("volume-rows").append(row);
  n.onchange=name.onchange=()=>{updateVolumeSummary();void render();};
 }
 $("volume-print").replaceChildren(new Option("All volumes","all"),...Array.from({length:count},(_,i)=>new Option("Volume "+(i+1),String(i))));
 $("volume-print").disabled=count===1;updateVolumeSummary();
}
function updateVolumeSummary(){
 const a=currentAlbum(),tracks=a?orderedTracks(a):[],counts=[...$("volume-rows").querySelectorAll(".volume-tracks")].map(n=>Number(n.value));
 const total=counts.reduce((a,b)=>a+b,0);
 $("volume-summary").textContent=tracks.length+" catalog songs · "+total+" assigned"+(total!==tracks.length?" · Adjust track counts to match.":"");
}
function fitTracklist(panel){
 const list=panel.querySelector(".back-tracks"),heading=panel.querySelector("h2");
 if(!list)return;
 for(let size=7;size>=3.4;size-=.15){heading.style.fontSize=size+"mm";if(heading.scrollHeight<=heading.clientHeight+1)break;}
 for(let size=3.7;size>=1.65;size-=.1){
  list.style.fontSize=size+"mm";
  if(list.scrollHeight<=list.clientHeight+1&&list.scrollWidth<=list.clientWidth+1)return;
 }
 throw Error("This album has too many tracks or long titles to fit legibly on one back cover.");
}
async function render(){
 const v=++renderVersion;
 $("print").disabled=true;$("sheets").hidden=true;$("sheets").replaceChildren();$("warning").textContent="";
 const a=albums[Number($("album").value)];
 if(!allowed||!a)return;
 try{
  const slug=String(a.name).normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
  const extensions=["png","jpg","jpeg","webp"];
  const first=frontOverride?await firstArtwork(frontOverride):await firstArtwork(a.coverUrl,a.front,...extensions.map(ext=>imageRoot+slug+"."+ext),...extensions.map(ext=>root+slug+"-front."+ext));
  if(!first)throw Error("No front artwork could load. Choose a local image.");
  const tracks=orderedTracks(a);
  const names=[...$("volume-rows").querySelectorAll(".volume-name")].map(n=>n.value);
  const counts=[...$("volume-rows").querySelectorAll(".volume-tracks")].map(n=>Number(n.value));
  const volumes=tracks.length?splitVolumes(tracks,counts,names):[{number:1,label:"",name:names[0]||"",tracks:[]}];
  const theme=printTheme(a.name);
  let reverse=null;
  if(backOverride){
   reverse=await firstArtwork(backOverride);
   if(!reverse)throw Error("Custom back artwork could not load.");
  }else if(!frontOverride&&!theme){
   reverse=await firstArtwork(a.backCoverUrl,a.backImageUrl,a.back);
   if(!reverse&&!a.illustration)reverse=await firstArtwork(...extensions.map(ext=>root+slug+"-back."+ext));
  }
  const illustration=a.illustration?await firstArtwork(root+a.illustration):null;
  const selected=$("volume-print").value;
  const pages=[];
  for(const volume of volumes){
   if(selected!=="all"&&Number(selected)!==volume.number-1)continue;
   const split=volumes.length>1||Boolean(volume.name);
   const useFinishedBack=reverse&&!split;
   let back=reverse;
   if(!useFinishedBack){
    if(a.name==="7 Songs in 7 Days"&&tracks.length!==7)throw Error("The seven-song album needs its actual seven tracks assigned in the catalog before printing.");
    // A finished full-album back cannot safely be reused for split discs.
    // Use the dedicated illustration or the front as a fresh background.
    const art=(backOverride&&reverse)||illustration||first;
    back=generatedBack(a,art,volume.tracks,volume,backOverride?null:theme);
    if(illustration&&!theme&&!backOverride)back.classList.add("illustrated");
   }
   pages.push({img:volumeFront(first,volume),back:false},{img:back,back:true});
  }
  if(v!==renderVersion||!allowed)return;
  if(!Array.isArray(a.trackOrder)||!a.trackOrder.length)$("warning").textContent="No saved album track order; using alphabetical order.";
  for(const p of pages){const section=document.createElement("section");section.className="sheet"+(p.back?" back":"");for(let j=0;j<2;j++){const img=p.img.cloneNode(true);if(img.tagName==="IMG")img.alt=a.name+(p.back?" back":" front");section.append(img);} $("sheets").append(section);}
  $("sheets").hidden=false;for(const panel of $("sheets").querySelectorAll(".generated-back"))fitTracklist(panel);$("print").disabled=false;$("status").textContent="Ready to print "+a.name+".";
 }catch(e){if(v===renderVersion){$("sheets").hidden=true;$("warning").textContent=e.message||"Artwork could not load.";}}
}
$("album").onchange=()=>{resetFiles();setupVolumes(true);void render();};
$("volume-count").onchange=()=>{setupVolumes();void render();};
$("volume-print").onchange=()=>void render();
$("print-resolution").onchange=()=>void render();
for(const side of ["front","back"]){$(side+"-file").onchange=()=>{const f=$(side+"-file").files[0];const old=side==="front"?frontOverride:backOverride;if(old)URL.revokeObjectURL(old);const url=f?URL.createObjectURL(f):"";if(side==="front")frontOverride=url;else {backOverride=url;}void render();};}
$("print").onclick=async()=>{try{await owner();if(allowed&&!$("print").disabled)window.print();}catch(e){$("status").textContent=e.message;}};
watchOwnerRole(async ok=>{
 const g=++generation;allowed=false;++renderVersion;$("options").hidden=true;$("sheets").hidden=true;$("print").disabled=true;
 if(ok!==true){$("status").textContent=ok===null?"Checking owner…":"Owner access required.";return;}
 try{
  await owner();
  const [enums,snap,loadedSongs]=await Promise.all([
   getDocFromServer(doc(db,"enums","albums")),
   getDocsFromServer(collection(db,"albums")),
   loadAllSongs(new URL("../audioPlayer/audio/song-details.json",import.meta.url).href,{strict:true,refresh:true})
  ]);
  if(g!==generation)return;songs=loadedSongs;
  const names=enums.exists()?enums.data().values:[];
  const directory=firestoreAlbumDirectory(names,snap.docs.map(d=>({...d.data(),id:d.id})));
  // Legacy art is only a fallback for albums that exist in Firestore.
  const legacy=new Map();
  for(const a of [...illustratedAlbums,...special]){
   const k=key(a.name);legacy.set(k,{...legacy.get(k),...a});
  }
  albums=directory.map(a=>({...legacy.get(key(a.name)),...a}));
  $("album").replaceChildren(new Option("Choose album","-1"),...albums.map((a,i)=>new Option(a.name,String(i))));setupVolumes(true);
  allowed=true;$("options").hidden=false;$("status").textContent=albums.length?"Choose an album. ("+albums.length+" in Firestore)":"No albums found in Firestore.";
 }catch(e){$("status").textContent=e.message;}
});
