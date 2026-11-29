import {verifyStaff,watchStaffRole} from "../../script/staff-auth.js";
import {db} from "../../script/firebase.js";
import {doc,runTransaction,serverTimestamp} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {loadWorld} from "./world.js";
import {readRpgCollection} from "./monster-config.js";
import {CLIMATES,WATER_TYPES,defaultGeography,validGeography,areaAt} from "./geography.js";
const $=id=>document.getElementById("rpg-geo-"+id),canvas=$("map"),ctx=canvas.getContext("2d"),status=$("status");
const hues=["#86b875","#d9b56f","#78b6cf","#ba91c8","#d9857d","#a0b9aa","#e6d782","#91a2d7"];
const waterColors={River:"#477da8",Pond:"#38a6b3",Lake:"#384fbd",Ocean:"#183c7b",Swamp:"#6b8e52",Stream:"#75c9d8"};
let world,draft,baseline,allowed=false,busy=false,epoch=0,clean="",size=10;
const opts=(el,rows,value)=>{el.replaceChildren(...rows.map(([id,name])=>{const o=document.createElement("option");o.value=id;o.textContent=name;return o;}));if(value!==undefined)el.value=value;};
const canEdit=()=>allowed&&!busy;
const dirty=()=>JSON.stringify(draft)!==clean;
const color=id=>hues[Object.keys(draft.regions).indexOf(id)%hues.length]??"#999";
function regionFields(){const r=draft.regions[$("region").value];$("name").value=r.name;$("climate").value=r.climate;}
function areaFields(){const a=draft.areas[$("area").value];$("water-default").value=a.water;}
function setup(){opts($("region"),Object.entries(draft.regions).map(([id,r])=>[id,r.name]));opts($("area"),world.regions.map(a=>[a.id,a.name]));opts($("climate"),CLIMATES.map(c=>[c,c]));opts($("water-default"),WATER_TYPES.map(c=>[c,c]));opts($("brush"),[["","Erase override"],...WATER_TYPES.map(c=>[c,c])],"River");regionFields();areaFields();draw();}
function draw(){if(!draft)return;const water=$("mode").value==="water";size=Math.max(5,Math.min(12,Math.floor(950/world.width)));canvas.width=world.width*size;canvas.height=world.height*size;
 ctx.fillStyle="#274c62";ctx.fillRect(0,0,canvas.width,canvas.height);
 for(const a of world.regions){const config=draft.areas[a.id],w=a.endX-a.startX,h=a.endY-a.startY;ctx.fillStyle=color(config.region);ctx.fillRect(a.startX*size,a.startY*size,w*size,h*size);
  for(let y=a.startY;y<a.endY;y++)for(let x=a.startX;x<a.endX;x++){const tile=world.tiles[y][x],type=draft.waterTiles[a.id+":"+(x-a.startX)+","+(y-a.startY)]??config.water;ctx.fillStyle=tile==="W"?waterColors[type]:tile==="P"||tile==="B"?"#cbbb8a":world.treeByTile?.[tile]?"#375f3c99":world.rockByTile?.[tile]?"#50565a99":"#0000";ctx.fillRect(x*size,y*size,size,size);}
  ctx.strokeStyle=a.id===$("area").value?"#fff4a6":"#fff";ctx.lineWidth=a.id===$("area").value?3:1.5;ctx.strokeRect(a.startX*size+1,a.startY*size+1,w*size-2,h*size-2);
  if(!water){const x=(a.startX+w/2)*size,y=(a.startY+h/2)*size;ctx.font="bold 12px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";for(const [i,text] of [a.name,draft.regions[config.region].name,draft.regions[config.region].climate].entries()){const width=Math.min(w*size-8,ctx.measureText(text).width+8);ctx.fillStyle="#142d2fe8";ctx.fillRect(x-width/2,y+i*15-7,width,14);ctx.fillStyle="#fff1cf";ctx.fillText(text,x,y+i*15,width-4);}}
 }
 $("summary").textContent=world.regions.find(a=>a.id===$("area").value)?.name+" → "+draft.regions[draft.areas[$("area").value].region].name+" · "+(dirty()?"Unsaved changes":"Saved configuration");
 const legend=$("legend");legend.replaceChildren(...(water?Object.entries(waterColors):Object.entries(draft.regions).map(([id,r])=>[r.name,color(id)])).map(([name,c])=>{const e=document.createElement("span"),sw=document.createElement("i");sw.style.background=c;e.append(sw,document.createTextNode(name));return e;}));$("save").disabled=!canEdit()||!validGeography(draft,world);
}
function assign(){if(!canEdit())return;draft.areas[$("area").value].region=$("region").value;draw();}
$("region").onchange=regionFields;$("area").onchange=()=>{areaFields();draw();};$("mode").onchange=draw;$("assign").onclick=assign;
$("new").onclick=()=>{if(!canEdit()||Object.keys(draft.regions).length>=30)return;let n=1;while(Object.hasOwn(draft.regions,"region_"+n))n++;const id="region_"+n;draft.regions[id]={name:"Region "+n,climate:"Moderate"};opts($("region"),Object.entries(draft.regions).map(([id,r])=>[id,r.name]),id);regionFields();draw();};
$("update").onclick=()=>{if(!canEdit())return;const id=$("region").value,name=$("name").value.trim(),climate=$("climate").value;if(!name||name.length>60||!CLIMATES.includes(climate)){status.textContent="Enter a region name and climate.";return;}draft.regions[id]={name,climate};opts($("region"),Object.entries(draft.regions).map(([id,r])=>[id,r.name]),id);draw();};
$("water-apply").onclick=()=>{if(!canEdit())return;draft.areas[$("area").value].water=$("water-default").value;draw();};
canvas.addEventListener("click",e=>{if(!canEdit())return;const rect=canvas.getBoundingClientRect(),x=Math.floor((e.clientX-rect.left)*canvas.width/rect.width/size),y=Math.floor((e.clientY-rect.top)*canvas.height/rect.height/size),a=areaAt(world,x,y);if(!a)return;$("area").value=a.id;areaFields();if($("mode").value==="area"){assign();return;}if(world.tiles[y]?.[x]!=="W"){status.textContent="Select an actual water tile.";draw();return;}const key=a.id+":"+(x-a.startX)+","+(y-a.startY),type=$("brush").value;if(type){if(!Object.hasOwn(draft.waterTiles,key)&&Object.keys(draft.waterTiles).length>=2000){status.textContent="Water override limit reached.";return;}draft.waterTiles[key]=type;}else delete draft.waterTiles[key];draw();});
async function load(){if(busy)return;const run=++epoch;status.textContent="Loading world map…";try{if(!await verifyStaff())throw Error("Staff required");const [w,docs]=await Promise.all([loadWorld({placements:false}),readRpgCollection("rpgGeography")]);if(run!==epoch)return;world=w;baseline=docs.world?.config??null;draft=structuredClone(validGeography(baseline,w)?baseline:w.geography??defaultGeography(w));clean=JSON.stringify(draft);allowed=true;setup();$("content").hidden=false;status.textContent="Changes apply to new game sessions.";}catch(e){if(run===epoch){allowed=false;$("content").hidden=true;status.textContent="Unable to load world geography. Check staff access and rules.";console.error(e);}}}
$("reload").onclick=()=>{if(!dirty()||confirm("Discard unsaved map edits?"))void load();};
$("save").onclick=async()=>{if(!canEdit()||!validGeography(draft,world))return;const run=epoch,config=structuredClone(draft);busy=true;draw();try{if(!await verifyStaff()||run!==epoch)throw Error("Access changed");const ref=doc(db,"rpgGeography","world");await runTransaction(db,async tx=>{const snap=await tx.get(ref);if(JSON.stringify(snap.data()?.config??null)!==JSON.stringify(baseline))throw Error("Concurrent edit");tx.set(ref,{config,updatedAt:serverTimestamp()});});if(run!==epoch)return;baseline=config;clean=JSON.stringify(config);status.textContent="World geography saved.";}catch(e){status.textContent="Save failed. Reload if another administrator edited the map.";console.error(e);}finally{busy=false;if(run===epoch)draw();}};
document.getElementById("rpg-admin-tab-geography").addEventListener("click",()=>{if(!allowed)void load();});watchStaffRole(access=>{if(access===null)return;if(!access){allowed=false;epoch++;$("content").hidden=true;return;}if(!allowed&&!document.getElementById("rpg-admin-panel-geography").hidden)void load();});
