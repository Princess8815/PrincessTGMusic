import {auth,db,usingLocalFirebaseEmulators} from "./firebase.js";
import {watchOwnerRole} from "./staff-auth.js";
import {isActiveOwner} from "./owner-access.js";
import {loadAllSongs} from "./song-data.js";
import {songAlbums,albumKey} from "./song-albums.js";
import {collection,getDocsFromServer,doc,getDocFromServer} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
const $=id=>document.getElementById(id);
const key=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
const root="../assets/cd-printables/";
const special=[
 {name:"God's Love",front:root+"gods-love-front.png"},
 {name:"Braking The Roolz",front:root+"braking-the-roolz-front.jpg",back:root+"braking-the-roolz-back.jpg"},
 {name:"Music From The Year",front:root+"music-from-the-year-front.jpg",back:root+"music-from-the-year-back.jpg"}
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
async function image(url){
 const i=new Image();i.src=url;await i.decode();return i;
}
function orderedTracks(a){
 const slug=s=>String(s||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
 const rank=new Map((Array.isArray(a.trackOrder)?a.trackOrder:[]).map((id,i)=>[String(id),i]));
 const members=songs.filter(s=>songAlbums(s).some(n=>albumKey(n)===albumKey(a.name)||key(n)===key(a.name)));
 const position=s=>rank.get(String(s.pageId||slug(s.title)))??rank.get(String(s.title))??Infinity;
 return members.sort((x,y)=>position(x)-position(y)||String(x.title).localeCompare(String(y.title))).map(s=>String(s.title||"Untitled"));
}
function generatedBack(a,front,tracks){
 if(!tracks.length)throw Error("No songs found in the album catalog. Cannot create a complete tracklist.");
 // Keep the actual artwork as a printable image layer, rather than reading
 // its pixels or exporting a canvas; this works with remote Firebase covers.
 const panel=document.createElement("div");panel.className="generated-back";
 const art=front.cloneNode();art.className="back-art";art.alt="";panel.append(art);
 const shade=document.createElement("div");shade.className="back-shade";panel.append(shade);
 const content=document.createElement("div");content.className="back-content";
 const heading=document.createElement("header");const label=document.createElement("small");label.textContent="STARLIGHT REBELLION";
 const title=document.createElement("h2");title.textContent=a.name;
 const artist=document.createElement("p");artist.textContent="PrincessTG";
 heading.append(label,title,artist);content.append(heading);
 const list=document.createElement("ol");list.className="back-tracks";
 const columns=tracks.length>18?2:1;
 list.style.setProperty("--columns",String(columns));
 for(const [i,t] of tracks.entries()){
  const li=document.createElement("li"),n=document.createElement("span"),name=document.createElement("span");
  n.className="track-number";n.textContent=String(i+1).padStart(2,"0");name.className="track-name";name.textContent=t;li.append(n,name);list.append(li);
 }
 content.append(list);
 const foot=document.createElement("footer");foot.textContent="PrincessTG Creations · Written by Kirstin Lathrop";content.append(foot);panel.append(content);
 return panel;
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
 let front=frontOverride||a.front||a.coverUrl,back=backOverride||a.back||a.backCoverUrl||a.backImageUrl;
 if(frontOverride&&!backOverride)back="";
 try{
  if(!front)throw Error("No front artwork available. Choose a local image.");
  let first;
  try{first=await image(front);}catch(e){if(!frontOverride&&a.coverUrl&&a.coverUrl!==front){first=await image(a.coverUrl);$("warning").textContent="Custom print artwork unavailable; using catalog cover.";}else throw e;}
  const pages=[{img:first,back:false}];
  let reverse=null;
  if(back){try{reverse=await image(back);}catch{if(backOverride)throw Error("Custom back artwork could not load.");$("warning").textContent="Saved back unavailable; generating a matching tracklist back.";}}
  if(!reverse){reverse=generatedBack(a,first,orderedTracks(a));if(!Array.isArray(a.trackOrder)||!a.trackOrder.length)$("warning").textContent="No saved album track order; using the CD Burning Studio alphabetical fallback.";}
  pages.push({img:reverse,back:true});
  if(v!==renderVersion||!allowed)return;
  for(const p of pages){const section=document.createElement("section");section.className="sheet"+(p.back?" back":"");for(let j=0;j<2;j++){const img=p.img.cloneNode(true);if(img.tagName==="IMG")img.alt=a.name+(p.back?" back":" front");section.append(img);} $("sheets").append(section);}
  $("sheets").hidden=false;for(const panel of $("sheets").querySelectorAll(".generated-back"))fitTracklist(panel);$("print").disabled=false;$("status").textContent="Ready to print "+a.name+".";
 }catch(e){if(v===renderVersion){$("sheets").hidden=true;$("warning").textContent=e.message||"Artwork could not load.";}}
}
$("album").onchange=()=>{resetFiles();void render();};
for(const side of ["front","back"]){$(side+"-file").onchange=()=>{const f=$(side+"-file").files[0];const old=side==="front"?frontOverride:backOverride;if(old)URL.revokeObjectURL(old);const url=f?URL.createObjectURL(f):"";if(side==="front")frontOverride=url;else {backOverride=url;}void render();};}
$("print").onclick=async()=>{try{await owner();if(allowed&&!$("print").disabled)window.print();}catch(e){$("status").textContent=e.message;}};
watchOwnerRole(async ok=>{
 const g=++generation;allowed=false;++renderVersion;$("options").hidden=true;$("sheets").hidden=true;$("print").disabled=true;
 if(ok!==true){$("status").textContent=ok===null?"Checking owner…":"Owner access required.";return;}
 try{
  await owner();const [snap,loadedSongs]=await Promise.all([getDocsFromServer(collection(db,"albums")),loadAllSongs(new URL("../audioPlayer/audio/song-details.json",import.meta.url).href,{strict:true,refresh:true})]);if(g!==generation)return;songs=loadedSongs;
  const map=new Map(snap.docs.map(d=>d.data()).filter(a=>a.name).map(a=>[key(a.name),a]));
  for(const a of special){const k=key(a.name);map.set(k,{...map.get(k),...a});}
  albums=[...map.values()].sort((a,b)=>a.name.localeCompare(b.name));
  $("album").replaceChildren(new Option("Choose album","-1"),...albums.map((a,i)=>new Option(a.name,String(i))));
  allowed=true;$("options").hidden=false;$("status").textContent="Choose an album.";
 }catch(e){$("status").textContent=e.message;}
});
