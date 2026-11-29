import {LIMITS,TERRAIN,key,grid,newMap,inside,cell,put,resize,line,rectangle,resolve,validate,encode,decode,setSpecial,specialState,normalizeSpecial} from "./map-editor-core.mjs";
const $=id=>document.getElementById(id);
const svg=$("map-canvas"),viewport=$("viewport");
const NS="http://www.w3.org/2000/svg";
const storageKey="ptg-map-editor-draft-v1";
let map=newMap(),path=[],selected=null,terrain="grass",gesture=null,dirty=false;
let undo=[],redo=[],saveTimer;
const fields=["label","region","climate","entity","exit","elevation","notes"];
const current=()=>resolve(map,path);
const status=t=>{$("map-status").textContent=t;};
const element=(tag,attrs={})=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e;};
function snapshot(){return {map:structuredClone(map),path:[...path],selected:selected&&[...selected]};}
function buttons(){$("undo-map").disabled=!undo.length;$("redo-map").disabled=!redo.length;}
function draft(){
 dirty=true;clearTimeout(saveTimer);
 saveTimer=setTimeout(()=>{try{localStorage.setItem(storageKey,encode(map));status("Draft saved in this browser. Download a file for a portable copy.");}catch{status("Browser draft could not be saved. Download your .ptgmap file.");}},600);
}
function record(before){
 try{validate(map);}catch(e){map=before.map;path=before.path;selected=before.selected;renderAll();status(e.message);return false;}
 undo.push(before);if(undo.length>12)undo.shift();redo=[];buttons();draft();return true;
}
function change(fn){const before=snapshot();try{fn();if(record(before))renderAll();}catch(e){map=before.map;path=before.path;selected=before.selected;renderAll();status(e.message);}}
function restore(from,to){if(!from.length)return;to.push(snapshot());const s=from.pop();map=s.map;path=s.path;selected=s.selected;draft();renderAll();}
$("undo-map").onclick=()=>restore(undo,redo);
$("redo-map").onclick=()=>restore(redo,undo);
try{const saved=localStorage.getItem(storageKey);if(saved){map=decode(saved);status("Restored your local draft.");}}catch{status("Local draft could not be loaded. Open a saved .ptgmap file.");}
function navigate(p){path=p;selected=null;gesture=null;viewport.scrollTop=viewport.scrollLeft=0;renderAll();svg.focus();}
function siblingTarget(dx,dy){
 if(!path.length)return null;
 const parentPath=path.slice(0,-1),g=resolve(map,parentPath),[x,y]=path.at(-1).split(",").map(Number);
 const k=key(x+dx,y+dy);
 return inside(g,x+dx,y+dy)&&g.cells[k]?.child?[...parentPath,k]:null;
}
function moveSibling(dx,dy){
 const target=siblingTarget(dx,dy);
 if(target){navigate(target);svg.focus();}else status("No attached grid in that direction.");
}
for(const b of document.querySelectorAll("[data-sibling]")){
 const [dx,dy]=b.dataset.sibling.split(",").map(Number);b.onclick=()=>moveSibling(dx,dy);
}
function renderNav(){
 const nav=$("breadcrumbs");nav.replaceChildren();
 for(let i=0;i<=path.length;i++){
  const p=path.slice(0,i),b=document.createElement("button");
  b.textContent=(i?path[i-1]+" · ":"")+resolve(map,p).name;b.disabled=i===path.length;b.onclick=()=>navigate(p);nav.append(b);
 }
 $("sibling-nav").hidden=!path.length;
 for(const b of document.querySelectorAll("[data-sibling]")){const [dx,dy]=b.dataset.sibling.split(",").map(Number);b.disabled=!siblingTarget(dx,dy);}
 $("grid-heading").textContent=current().name+" · "+current().width+" × "+current().height+" · Depth "+path.length+"/"+LIMITS.depth;
}
function renderBoard(){
 const g=current(),scale=Number($("view-zoom").value);
 svg.setAttribute("viewBox","0 0 "+g.width+" "+g.height);
 svg.setAttribute("width",g.width*scale);svg.setAttribute("height",g.height*scale);
 const fragment=document.createDocumentFragment();
 fragment.append(element("rect",{width:g.width,height:g.height,fill:TERRAIN.empty}));
 for(const [k,c] of Object.entries(g.cells)){
  const [x,y]=k.split(",").map(Number);
  if(c.terrain||c.color)fragment.append(element("rect",{x,y,width:1,height:1,fill:c.color||TERRAIN[c.terrain]||TERRAIN.empty}));
  
  if(c.child)fragment.append(element("rect",{x:x+.08,y:y+.08,width:.84,height:.84,rx:.08,fill:"none",stroke:"#7c3aed","stroke-width":.10}));
  if(c.label||c.entity||c.notes||c.exit){
   const mark=element("circle",{cx:x+.83,cy:y+.17,r:.10,fill:"#facc15",stroke:"#422006","stroke-width":.03});fragment.append(mark);
  }
  if($("show-labels").checked&&scale>=26){
   const label=element("text",{x:x+.5,y:y+.69,"font-size":.23,"text-anchor":"middle",fill:"#182132","paint-order":"stroke",stroke:"#ffffff","stroke-width":.025});
   const name=c.label||c.terrain||"";label.textContent=name.length>9?name.slice(0,8)+"…":name;fragment.append(label);
  }
 }
 if($("show-grid").checked){
  const defs=element("defs"),pattern=element("pattern",{id:"cell-lines",width:1,height:1,patternUnits:"userSpaceOnUse"});
  pattern.append(element("path",{d:"M1 0H0V1",fill:"none",stroke:"#475569","stroke-opacity":.35,"stroke-width":.025}));defs.append(pattern);fragment.append(defs,element("rect",{width:g.width,height:g.height,fill:"url(#cell-lines)","pointer-events":"none"}));
 }
 // Draw gold above terrain and grid lines, with a soft halo and a crisp core.
 for(const [k,c] of Object.entries(g.cells)){
  const state=specialState(c);if(state==="none")continue;
  const [x,y]=k.split(",").map(Number),attrs={x:x+.055,y:y+.055,width:.89,height:.89,rx:.09,fill:"none","pointer-events":"none"};
  fragment.append(element("rect",{...attrs,stroke:"#ffbf00","stroke-width":.20,"stroke-opacity":.28}),element("rect",{...attrs,stroke:"#ffd54a","stroke-width":.10,"stroke-opacity":.85,...(state==="partial"?{"stroke-dasharray":".14 .10"}:{})}),element("rect",{...attrs,stroke:"#fff3b0","stroke-width":.035,...(state==="partial"?{"stroke-dasharray":".14 .10"}:{})}));
 }
 if($("show-coordinates").checked){
  const step=Math.max(1,Math.ceil(24/scale));
  for(let y=0;y<g.height;y+=step)for(let x=0;x<g.width;x+=step){
   const t=element("text",{x:x+.5,y:y+.30,"font-size":Math.min(.28,10/scale),"font-weight":600,"text-anchor":"middle",fill:"#172033",stroke:"#fff","stroke-width":.035,"paint-order":"stroke","pointer-events":"none"});
   t.textContent=x+","+y;fragment.append(t);
  }
 }
 if(selected)fragment.append(element("rect",{x:selected[0]+.035,y:selected[1]+.035,width:.93,height:.93,fill:"none",stroke:"#2563eb","stroke-width":.09}));
 if(gesture&&["line","rectangle"].includes(gesture.tool)){
  const [x,y]=gesture.start,[a,b]=gesture.end;
  if(gesture.tool==="rectangle")fragment.append(element("rect",{x:Math.min(x,a),y:Math.min(y,b),width:Math.abs(x-a)+1,height:Math.abs(y-b)+1,fill:TERRAIN[terrain],"fill-opacity":.45,stroke:"#2563eb","stroke-width":.06}));
  else fragment.append(element("line",{x1:x+.5,y1:y+.5,x2:a+.5,y2:b+.5,stroke:TERRAIN[terrain],"stroke-width":.7,"stroke-opacity":.65,"stroke-linecap":"round"}));
 }
 svg.replaceChildren(fragment);
}
function inspector(){
 const active=!!selected;$("cell-fields").disabled=!active;
 $("selection-label").textContent=active?"Cell ("+selected.join(", ")+")":"Select a cell.";
 $("coordinates").textContent=active?"X: "+selected[0]+" · Y: "+selected[1]:"No cell selected.";
 if(!active)return;
 const c=cell(current(),...selected)||{};
 $("cell-terrain").value=c.terrain||"empty";for(const f of fields)$("cell-"+f).value=c[f]||"";
 $("cell-member-only").checked=c.memberOnly===true;
 $("cell-member-only").indeterminate=specialState(c)==="partial";
 $("special-hint").textContent=specialState(c)==="partial"?"Some attached cells are Special. Check to mark all.":"Gold glow = Special. Changes apply immediately to descendants.";
 if(c.color)$("paint-color").value=c.color;
 $("cell-walkable").value=c.walkable===undefined?"":String(c.walkable);
 $("open-child").textContent=c.child?"Open attached grid: "+c.child.name:"Create attached grid";
 $("delete-child").disabled=!c.child;
}
function renderAll(){
 $("project-name").value=map.name;$("project-notes").value=map.notes;
 const g=current();$("grid-name").value=g.name;$("grid-width").value=g.width;$("grid-height").value=g.height;$("grid-notes").value=g.notes;
 renderNav();renderBoard();inspector();buttons();
}
for(const [id,target,prop] of [["project-name","map","name"],["project-notes","map","notes"],["grid-name","grid","name"],["grid-notes","grid","notes"]]){
 $(id).onchange=()=>change(()=>{(target==="map"?map:current())[prop]=$(id).value;});
}
$("resize-grid").onclick=()=>change(()=>{resize(current(),Number($("grid-width").value),Number($("grid-height").value));normalizeSpecial(map);if(selected&&!inside(current(),...selected))selected=null;});
$("cell-member-only").onchange=()=>{if(selected){const checked=$("cell-member-only").checked;change(()=>setSpecial(map,path,...selected,checked));}};
$("apply-cell").onclick=()=>{if(!selected)return;change(()=>{
 const patch={terrain:$("cell-terrain").value};for(const f of fields)patch[f]=$("cell-"+f).value;
 
 const w=$("cell-walkable").value;patch.walkable=w===""?undefined:w==="true";
 if(patch.terrain!=="custom")patch.color=undefined;else patch.color=$("paint-color").value;
 put(current(),...selected,patch);
});};
function openChild(){
 if(!selected)return;
 const k=key(...selected),c=cell(current(),...selected);
 if(c?.child){navigate([...path,k]);return;}
 if(path.length>=LIMITS.depth){status("Maximum nesting depth reached.");return;}
 change(()=>{put(current(),...selected,{child:grid(c?.label||"Cell "+k,Number($("child-width").value),Number($("child-height").value))});if(c?.memberOnly)normalizeSpecial(map);path.push(k);selected=null;});
}
$("open-child").onclick=openChild;
$("delete-child").onclick=()=>{if(selected&&cell(current(),...selected)?.child&&confirm("Delete this attached grid and all its descendants?"))change(()=>put(current(),...selected,{child:undefined}));};
$("clear-cell").onclick=()=>{if(selected&&confirm("Clear terrain and information? Attached grids will be preserved."))change(()=>{const g=current(),k=key(...selected),child=g.cells[k]?.child;setSpecial(map,path,...selected,false);delete g.cells[k];if(child)put(g,...selected,{child});});};
for(const [name,color] of Object.entries(TERRAIN)){
 const option=document.createElement("option");option.value=name;option.textContent=name;$("cell-terrain").append(option);
 const b=document.createElement("button");b.type="button";b.textContent=name;b.className="ptgm-swatch";b.style.setProperty("--swatch",color);b.setAttribute("aria-pressed",String(name===terrain));
 b.onclick=()=>{terrain=name;for(const el of $("terrain-palette").children)el.setAttribute("aria-pressed",String(el===b));if($("tool").value==="select")$("tool").value="brush";};$("terrain-palette").append(b);
}
$("view-zoom").oninput=renderBoard;$("show-grid").onchange=renderBoard;$("show-coordinates").onchange=renderBoard;$("show-labels").onchange=renderBoard;
$("fit-grid").onclick=()=>{const g=current();$("view-zoom").value=Math.max(4,Math.min(80,Math.floor(Math.min(viewport.clientWidth/g.width,viewport.clientHeight/g.height))));renderBoard();};
function point(e){
 const r=svg.getBoundingClientRect(),g=current(),x=Math.floor((e.clientX-r.left)*g.width/r.width),y=Math.floor((e.clientY-r.top)*g.height/r.height);
 return inside(g,x,y)?[x,y]:null;
}
function paint(points,tool){for(const [x,y] of points){if(inside(current(),x,y))put(current(),x,y,tool==="erase"?{terrain:undefined,color:undefined}:{terrain,color:terrain==="custom"?$("paint-color").value:undefined});}}
svg.addEventListener("pointerdown",e=>{
 if(e.button!==0||gesture)return;const p=point(e);if(!p)return;
 selected=p;const tool=$("tool").value;
 if(tool==="select"){renderBoard();inspector();return;}
 e.preventDefault();svg.setPointerCapture(e.pointerId);gesture={tool,start:p,end:p,before:snapshot()};
 if(tool==="brush"||tool==="erase")paint([p],tool);renderBoard();inspector();
});
svg.addEventListener("pointermove",e=>{
 if(!gesture)return;const p=point(e);if(!p)return;
 if(p[0]===gesture.end[0]&&p[1]===gesture.end[1])return;
 if(["brush","erase"].includes(gesture.tool))paint(line(...gesture.end,...p),gesture.tool);
 gesture.end=p;renderBoard();
});
svg.addEventListener("pointerup",()=>{
 if(!gesture)return;const g=gesture;gesture=null;
 if(g.tool==="line")paint(line(...g.start,...g.end),g.tool);
 if(g.tool==="rectangle")paint(rectangle(...g.start,...g.end),g.tool);
 selected=g.end;record(g.before);renderAll();
});
svg.addEventListener("pointercancel",()=>{if(!gesture)return;map=gesture.before.map;path=gesture.before.path;selected=gesture.before.selected;gesture=null;renderAll();});
svg.addEventListener("dblclick",()=>{if($("tool").value==="select")openChild();});
svg.addEventListener("keydown",e=>{
 if(e.key==="Enter"&&selected){e.preventDefault();openChild();return;}
 const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
 if(!dirs[e.key])return;e.preventDefault();const d=dirs[e.key];if(path.length&&(e.altKey||!selected)){moveSibling(...d);return;}const p=selected||[0,0],g=current();selected=[Math.max(0,Math.min(g.width-1,p[0]+d[0])),Math.max(0,Math.min(g.height-1,p[1]+d[1]))];renderBoard();inspector();
});
$("new-map").onclick=()=>{if(dirty&&!confirm("Start a new map? Download your current map first if needed."))return;change(()=>{map=newMap();path=[];selected=null;});};
$("open-map").onclick=()=>$("map-file").click();
$("map-file").onchange=async()=>{
 const file=$("map-file").files[0];$("map-file").value="";if(!file)return;
 try{if(file.size>LIMITS.bytes)throw Error("File exceeds 32 MiB");const next=decode(await file.text());change(()=>{map=next;path=[];selected=null;});status("Opened "+file.name);}catch(e){status("Cannot open map: "+e.message);}
};
$("save-map").onclick=()=>{
 try{const data=encode(map),url=URL.createObjectURL(new Blob([data],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download=(map.name.replace(/[^a-z0-9_-]+/gi,"-").replace(/^-+|-+$/g,"")||"world")+".ptgmap";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);dirty=false;status("Map exported. Your file contains every attached grid.");}catch(e){status(e.message);}
};
window.addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue="";}});
renderAll();
