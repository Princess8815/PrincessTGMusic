import {auth,db,usingLocalFirebaseEmulators} from "./firebase.js";
import {watchOwnerRole} from "./staff-auth.js";
import {isActiveOwner} from "./owner-access.js";
import {collection,getDocsFromServer,doc,getDocFromServer} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
const $=id=>document.getElementById(id);
const key=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
const root="../assets/cd-printables/";
const special=[
 {name:"God's Love",front:root+"gods-love-front.png"},
 {name:"Braking The Roolz",front:root+"braking-the-roolz-front.jpg",back:root+"braking-the-roolz-back.jpg"},
 {name:"Music From The Year",front:root+"music-from-the-year-front.jpg",back:root+"music-from-the-year-back.jpg"}
];
let albums=[],allowed=false,generation=0,renderVersion=0,frontOverride="",backOverride="";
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
async function render(){
 const v=++renderVersion;
 $("print").disabled=true;$("sheets").hidden=true;$("sheets").replaceChildren();$("warning").textContent="";
 const a=albums[Number($("album").value)];
 if(!allowed||!a)return;
 let front=frontOverride||a.front||a.coverUrl,back=backOverride||a.back||a.backCoverUrl||a.backImageUrl;
 $("layout").options[1].disabled=!back;
 if(!back)$("layout").value="front";
 try{
  if(!front)throw Error("No front artwork available. Choose a local image.");
  let first;
  try{first=await image(front);}catch(e){if(!frontOverride&&a.coverUrl&&a.coverUrl!==front){first=await image(a.coverUrl);$("warning").textContent="Custom print artwork unavailable; using catalog cover.";}else throw e;}
  const pages=[{img:first,back:false}];
  if($("layout").value==="duplex"){if(!back)throw Error("No back artwork.");pages.push({img:await image(back),back:true});}
  if(v!==renderVersion||!allowed)return;
  for(const p of pages){const section=document.createElement("section");section.className="sheet"+(p.back?" back":"");for(let j=0;j<2;j++){const img=p.img.cloneNode();img.alt=a.name+(p.back?" back":" front");section.append(img);} $("sheets").append(section);}
  $("sheets").hidden=false;$("print").disabled=false;$("status").textContent="Ready to print "+a.name+".";
 }catch(e){if(v===renderVersion){$("warning").textContent="Artwork could not load. Install the supplied artwork pack or choose a local image.";}}
}
$("album").onchange=()=>{resetFiles();const a=albums[Number($("album").value)];$("layout").value=a?.back||a?.backCoverUrl||a?.backImageUrl?"duplex":"front";void render();};
$("layout").onchange=()=>void render();
for(const side of ["front","back"]){$(side+"-file").onchange=()=>{const f=$(side+"-file").files[0];const old=side==="front"?frontOverride:backOverride;if(old)URL.revokeObjectURL(old);const url=f?URL.createObjectURL(f):"";if(side==="front")frontOverride=url;else {backOverride=url;if(url){$("layout").options[1].disabled=false;$("layout").value="duplex";}}void render();};}
$("print").onclick=async()=>{try{await owner();if(allowed&&!$("print").disabled)window.print();}catch(e){$("status").textContent=e.message;}};
watchOwnerRole(async ok=>{
 const g=++generation;allowed=false;++renderVersion;$("options").hidden=true;$("sheets").hidden=true;$("print").disabled=true;
 if(ok!==true){$("status").textContent=ok===null?"Checking owner…":"Owner access required.";return;}
 try{
  await owner();const snap=await getDocsFromServer(collection(db,"albums"));if(g!==generation)return;
  const map=new Map(snap.docs.map(d=>d.data()).filter(a=>a.name).map(a=>[key(a.name),a]));
  for(const a of special){const k=key(a.name);map.set(k,{...map.get(k),...a});}
  albums=[...map.values()].sort((a,b)=>a.name.localeCompare(b.name));
  $("album").replaceChildren(new Option("Choose album","-1"),...albums.map((a,i)=>new Option(a.name,String(i))));
  allowed=true;$("options").hidden=false;$("status").textContent="Choose an album.";
 }catch(e){$("status").textContent=e.message;}
});
