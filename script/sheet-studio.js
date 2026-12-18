import {MAX_ROWS,MAX_COLS,col,address,coords,cssName,validClass,validId,sheet,workbook,newCell,cleanBook,imageAllowed,evaluator,parseDelimited,encodeDelimited,display,renameSheetReferences,pickFormulaReference} from "./sheet-studio-core.mjs?v=keyboard-formulas-1";

import {importXlsx,exportXlsx} from "./sheet-studio-xlsx.mjs?v=keyboard-formulas-1";

const $=id=>document.getElementById("ss-"+id), app=$("app"), grid=$("grid"), scroll=$("scroll"), status=$("status");
const STORAGE="ptg.sheet-studio.v1";
let book,loadWarning="";
try{const stored=localStorage.getItem(STORAGE);book=stored?cleanBook(JSON.parse(stored)):workbook()}
catch{book=workbook();loadWarning="The browser copy could not be opened. Import a backup if you have one."}
let selected="A1",anchor="A1",past=[],future=[],engine=evaluator(book),imageDraft="",editPoint=null,resize=null,formulaPick=null;
const current=()=>book.sheets.find(x=>x.id===book.active);
const say=s=>{status.textContent=s};
function el(tag,text,cls){const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x}
function btn(text,fn){const x=el("button",text);x.type="button";x.addEventListener("click",fn);return x}
function save(){
  try{localStorage.setItem(STORAGE,JSON.stringify(book));return true}
  catch{say("Browser storage is full or unavailable. Use Save workbook to keep these changes.");return false}
}
function state(){return {book:structuredClone(book),selected,anchor}}
function mutate(fn,note){
  const before=state();
  try{fn()}catch(e){({book,selected,anchor}=before);engine=evaluator(book);throw e}
  past.push(before);if(past.length>24)past.shift();future=[];
  engine=evaluator(book);paint();const saved=save();if(note&&saved)say(note);
}
function history(from,to){
  if(!from.length)return;
  to.push(state());({book,selected,anchor}=from.pop());engine=evaluator(book);paint();save();
}
function active(s){if(!s||s.hidden||s.id===book.active)return;book.active=s.id;anchor=selected="A1";scroll.scrollTop=scroll.scrollLeft=0;paint();save()}
const cell=()=>current().cells[selected];
function editable(s,a){
  const rule=engine.presentation(s,a);
  if(rule.hidden||rule.locked)throw Error(s.name+"!"+a+(rule.hidden?" is hidden.":" is read-only.")+(rule.error?" "+rule.error:" Check Cell rules."));
}
function assign(s,a,raw,mode="value"){
  const m=s.cells[a]??newCell();s.cells[a]={...m,raw,mode};
}
function guarded(fn){try{return fn()}catch(e){say(e.message)}}
function evaluated(s,a){try{return {value:engine.cell(s,a)}}catch(e){return {error:e.message}}}
function labelOf(v){if(Array.isArray(v))return "Array · "+v.length;if(v&&typeof v==="object")return "Object · "+Object.keys(v).length;return display(v)}
function tabBar(){
  const tabs=$("tabs");tabs.replaceChildren();
  for(const s of book.sheets.filter(x=>!x.hidden)){
    const b=btn(s.name,()=>guarded(()=>{commitInline();active(s)}));b.className="sheet-"+cssName(s.name)+" sheet-id-"+s.id;b.dataset.sheetName=s.name;b.setAttribute("aria-pressed",String(s.id===book.active));tabs.append(b);
  }
}
function range(){
  const [ar,ac]=coords(anchor),[sr,sc]=coords(selected);return [Math.min(ar,sr),Math.min(ac,sc),Math.max(ar,sr),Math.max(ac,sc)];
}
function selection({focus=false,reveal=false}={}){
  formulaPick=null;
  const [r0,c0,r1,c1]=range();
  for(const td of grid.querySelectorAll("td[data-coordinate]")){
    const r=+td.dataset.row-1,c=+td.dataset.columnIndex,here=td.dataset.coordinate===selected;
    td.classList.toggle("ss-range",r>=r0&&r<=r1&&c>=c0&&c<=c1);
    td.setAttribute("aria-selected",String(here));td.tabIndex=here?0:-1;
  }
  $("address").value=selected;
  const m=cell();
  const rule=engine.presentation(current(),selected);
  $("inline").value=rule.hidden||m?.mode==="image"?"":m?.raw??"";
  $("inline").disabled=rule.locked||!!m&&["image","code","action"].includes(m.mode);
  $("inline").placeholder=rule.error?"Check Cell rules":rule.hidden?"Contents hidden by rule":rule.locked?"Read-only by rule":m?.mode==="image"?"Open Cell editor to manage the image":m?.mode==="code"||m?.mode==="action"?"Open Cell editor to edit this code":"Type a value or =SUM(A1:A5)";
  $("apply").disabled=$("inline").disabled;
  $("edit").disabled=rule.locked;
  $("rules").title=rule.error||(rule.hidden?"Contents hidden by rule":rule.locked?"Read-only by rule":"Set conditional visibility and editing");
  const td=document.getElementById(selected);
  if(focus)td?.focus({preventScroll:true});if(reveal)td?.scrollIntoView({block:"nearest",inline:"nearest"});
}
function gridPaint(){
  const s=current(),sl="sheet-"+cssName(s.name)+" sheet-id-"+s.id;
  grid.className=sl;grid.dataset.sheetName=s.name;grid.dataset.sheetId=s.id;const externalIds=new Set([...document.querySelectorAll("[id]")].filter(x=>!grid.contains(x)).map(x=>x.id));
  grid.setAttribute("aria-rowcount",s.rows+1);grid.setAttribute("aria-colcount",s.cols+1);
  const cg=el("colgroup");const index=el("col");index.style.width="46px";cg.append(index);
  for(let c=0;c<s.cols;c++){const column=el("col");column.style.width=(s.widths[col(c)]??118)+"px";cg.append(column)}
  const thead=el("thead"),tr=el("tr");tr.append(el("th","↘"));
  for(let c=0;c<s.cols;c++){
    const letter=col(c),th=el("th",letter,"col-"+letter.toLowerCase());th.scope="col";
    const grip=el("span",undefined,"ss-resize");grip.dataset.resizeCol=letter;th.append(grip);tr.append(th);
  }
  thead.append(tr);
  const tbody=el("tbody");
  for(let r=0;r<s.rows;r++){
    const row=el("tr");row.style.height=(s.heights[r+1]??34)+"px";row.className="row-"+(r+1)+" "+sl;
    const heading=el("th",r+1);heading.scope="row";
    const grip=el("span",undefined,"ss-resize ss-resize-row");grip.dataset.resizeRow=r+1;heading.append(grip);row.append(heading);
    for(let c=0;c<s.cols;c++){
      const a=address(r,c),m=s.cells[a],td=el("td",undefined,"row-"+(r+1)+" col-"+col(c).toLowerCase()+" "+sl);
      td.id=a;td.dataset.coordinate=a;td.dataset.row=r+1;td.dataset.column=col(c);td.dataset.columnIndex=c;td.dataset.sheetName=s.name;td.role="gridcell";
      const content=el("div",undefined,"ss-content");content.style.height=(s.heights[r+1]??34)+"px";
      td.append(content);
      if(m){
        td.dataset.cellKey=m.key;td.dataset.kind=m.mode;td.classList.add(...m.classes);
        if(m.domId&&!externalIds.has(m.domId))content.id=m.domId;
        if(m.style.color)content.style.color=m.style.color;
        if(m.style.background)content.style.background=m.style.background;
        if(m.style.align)content.style.textAlign=m.style.align;
        if(m.style.bold)content.style.fontWeight="bold";
        const rule=engine.presentation(s,a);
        if(rule.locked){td.classList.add("ss-locked");td.setAttribute("aria-readonly","true")}
        if(rule.hidden){
          td.classList.add("ss-hidden-cell");td.title=rule.error||"Contents hidden by rule";td.setAttribute("aria-label",a+", contents hidden");
        }else if(m.mode==="image"&&imageAllowed(m.raw)){
          const image=el("img");image.alt="Image in "+a;image.src=m.raw;image.loading="lazy";image.style.objectFit=m.fit;content.append(image);
        }else if(m.mode==="action"){
          const label=m.buttonLabel||"Run";const b=el("button",label);b.type="button";b.disabled=rule.locked;b.dataset.action=a;b.title=m.raw;b.setAttribute("aria-label",label+" (action in "+a+")");content.append(b);
        }else{
          const result=evaluated(s,a);
          content.textContent=result.error?(result.error.startsWith("#DIV/0!")?"#DIV/0!":"#ERROR!"):labelOf(result.value);
          if(result.error){content.classList.add("ss-error");td.title=result.error}
          else if(result.value&&typeof result.value==="object")td.title="Open Cell editor to inspect this result";
          else if(content.textContent)td.title=content.textContent;
        }
      }
      if(m&&engine.presentation(s,a).error)td.title=engine.presentation(s,a).error;
      row.append(td);
    }
    tbody.append(row);
  }
  grid.replaceChildren(cg,thead,tbody);selection();
}
function paint(){if($("name").value!==book.name)$("name").value=book.name;tabBar();gridPaint();$("undo").disabled=!past.length;$("redo").disabled=!future.length}
function choose(a,{extend=false,focus=false,reveal=true}={}){
  const rc=coords(a);if(!rc)return;const [r,c]=rc,s=current();
  if(r>=s.rows||c>=s.cols)mutate(()=>{s.rows=Math.max(s.rows,r+1);s.cols=Math.max(s.cols,c+1)});
  selected=a;if(!extend)anchor=a;selection({focus,reveal});
}
function commitInline(){
  if($("inline").disabled)return;
  const raw=$("inline").value,s=current(),a=selected;
  if((cell()?.raw??"")!==raw)mutate(()=>{editable(s,a);assign(s,a,raw,cell()?.mode==="text"?"text":"value")},"Saved "+a+".");
}
function inline(){commitInline();selection({focus:true});}
function editInline(){
  if($("inline").disabled){openEditor();return;}
  const input=$("inline");input.focus();input.setSelectionRange(input.value.length,input.value.length);
}
function stepCell(key,shift){
  const [r,c]=coords(selected),s=current();
  if(key==="Tab"){
    const next=r*s.cols+c+(shift?-1:1);
    return next<0||next>=s.rows*s.cols?null:address(Math.floor(next/s.cols),next%s.cols);
  }
  const [dr,dc]=key==="Enter"?[shift?-1:1,0]:arrowStep[key];
  return address(Math.max(0,Math.min(s.rows-1,r+dr)),Math.max(0,Math.min(s.cols-1,c+dc)));
}
const arrowStep={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]};
const isGridTarget=n=>n instanceof Element&&n.closest("#ss-grid")&&!n.closest("button");
$("name").addEventListener("change",()=>mutate(()=>{book.name=$("name").value.trim()||"Untitled workbook"}));
$("inline").addEventListener("input",()=>{formulaPick=null});
$("inline").addEventListener("keydown",e=>{
  if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==="Escape"){e.preventDefault();e.stopPropagation();selection({focus:true});say("Edit canceled.");return;}
  if(!["Enter","Tab"].includes(e.key)&&(!Object.hasOwn(arrowStep,e.key)||e.shiftKey))return;
  const next=stepCell(e.key,e.shiftKey);
  if(!next){guarded(commitInline);return;}
  e.preventDefault();guarded(()=>{commitInline();choose(next,{focus:true})});
});
$("apply").onclick=()=>guarded(inline);
$("address").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();const a=e.target.value.trim().toUpperCase();if(coords(a))guarded(()=>{commitInline();choose(a,{focus:true})});else say("Enter a cell from A1 to "+address(MAX_ROWS-1,MAX_COLS-1)+".")}});
grid.addEventListener("click",e=>{
  const td=e.target.closest("td[data-coordinate]");if(!td)return;
  const target=td.dataset.coordinate,input=$("inline"),action=e.target.closest("button[data-action]");
  if(!input.disabled&&input.value!==(cell()?.raw??"")&&cell()?.mode!=="text"){
    const next=pickFormulaReference(input.value,input.selectionStart,input.selectionEnd,target,formulaPick,e.shiftKey);
    if(next){formulaPick=next;input.value=next.raw;input.focus({preventScroll:true});input.setSelectionRange(next.to,next.to);return;}
  }
  guarded(()=>{commitInline();choose(target,{extend:e.shiftKey,focus:!action,reveal:false});if(action)runAction();});
});
grid.addEventListener("dblclick",e=>{if(!formulaPick&&isGridTarget(e.target)&&e.target.closest("td"))openEditor()});
grid.addEventListener("keydown",e=>{
  if(!isGridTarget(e.target))return;
  if(e.isComposing)return;
  if(Object.hasOwn(arrowStep,e.key)||e.key==="Tab"||e.key==="Enter"){
    const next=stepCell(e.key,e.shiftKey);if(!next)return;
    e.preventDefault();choose(next,{extend:e.shiftKey&&Object.hasOwn(arrowStep,e.key),focus:true,reveal:true});
  }else if(e.key==="F2"){e.preventDefault();editInline()}
  else if(["Delete","Backspace"].includes(e.key)){e.preventDefault();guarded(clearRange)}
  else if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key.length===1){e.preventDefault();if($("inline").disabled){openEditor();return}$("inline").focus();$("inline").value=e.key}
});
function clearRange(){
  const [r0,c0,r1,c1]=range(),s=current();
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++)editable(s,address(r,c));
  mutate(()=>{for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){const a=address(r,c),m=s.cells[a];if(m)s.cells[a]={...m,raw:"",mode:"value"}}},"Cleared selected cells.");selection({focus:true});
}
$("clear").onclick=()=>guarded(clearRange);
$("undo").onclick=()=>history(past,future);
$("redo").onclick=()=>history(future,past);
app.addEventListener("keydown",e=>{
  if((e.ctrlKey||e.metaKey)&&!e.target.closest("input,textarea,select,dialog")){
    const k=e.key.toLowerCase();if(k==="z"||k==="y"){e.preventDefault();e.shiftKey||k==="y"?history(future,past):history(past,future);selection({focus:true})}
  }
  if(e.key==="Escape"&&!document.querySelector("dialog[open]")&&app.classList.contains("ss-full"))full(false);
});
function full(on){app.classList.toggle("ss-full",on);$("full").textContent=on?"Exit full screen":"Full screen";$("full").setAttribute("aria-pressed",String(on))}
$("full").onclick=()=>full(!app.classList.contains("ss-full"));

function nextName(stem="Sheet"){
  let i=1,n=stem+" "+i;while(book.sheets.some(s=>s.name.toLowerCase()===n.toLowerCase()))n=stem+" "+ ++i;return n;
}
$("add").onclick=()=>guarded(()=>{
  if(book.sheets.length>=30)throw Error("A workbook can hold up to 30 sheets.");
  mutate(()=>{const s=sheet(nextName());book.sheets.push(s);book.active=s.id;anchor=selected="A1"},"Added a sheet.");
});
function hide(s){
  if(!s.hidden&&book.sheets.filter(x=>!x.hidden).length<=1)throw Error("Keep at least one sheet visible.");
  s.hidden=true;
  if(s.id===book.active){book.active=book.sheets.find(x=>!x.hidden).id;anchor=selected="A1"}
}
function runAction(){
  guarded(()=>{
        const s=current(),m=cell();editable(s,selected);
    const {kind,target,a,raw,mode}=engine.action(s,m.raw);
    if(kind==="GENERATESHEET"){
      mutate(()=>{book.sheets.push(target);book.active=target.id;anchor=selected="A1"},"Generated "+target.name+".");
      scroll.scrollTop=scroll.scrollLeft=0;selection({focus:true});return;
    }
    if(kind==="SETCELL"){
      editable(target,a);
      mutate(()=>{const [r,c]=coords(a);target.rows=Math.max(target.rows,r+1);target.cols=Math.max(target.cols,c+1);assign(target,a,raw,mode)},"Updated "+target.name+"!"+a+".");
      return;
    }
    if(kind==="HIDESHEET"&&!target.hidden&&book.sheets.filter(x=>!x.hidden).length<=1)throw Error("Keep at least one sheet visible.");
    if(kind==="OPENSHEET"){if(target.hidden)throw Error("That sheet is hidden. Show it before opening it.");active(target);say("Opened "+target.name+".");return}
    mutate(()=>kind==="HIDESHEET"?hide(target):target.hidden=false,(kind==="HIDESHEET"?"Hid ":"Showed ")+target.name+".");
  });
}
function rename(s,name){
  name=name.trim();if(!name||book.sheets.some(x=>x!==s&&x.name.toLowerCase()===name.toLowerCase()))throw Error("Enter a unique sheet name.");
  renameSheetReferences(book,s.name,name);s.name=name;
}
function manage(){
  const list=$("sheet-list");list.replaceChildren();
  for(const s of book.sheets){
    const row=el("div"),input=el("input");input.value=s.name;input.maxLength=50;input.setAttribute("aria-label","Name of "+s.name);
    const saveName=()=>{const name=input.value.trim();if(!name||book.sheets.some(x=>x!==s&&x.name.toLowerCase()===name.toLowerCase())){input.setCustomValidity("Enter a unique sheet name.");input.reportValidity();return}mutate(()=>rename(s,name),"Renamed sheet.");manage()};
    input.addEventListener("input",()=>input.setCustomValidity(""));
    input.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();saveName()}});
    const toggle=btn(s.hidden?"Show":"Hide",()=>guarded(()=>{mutate(()=>s.hidden?s.hidden=false:hide(s));manage()}));toggle.disabled=!s.hidden&&book.sheets.filter(x=>!x.hidden).length<=1;
    row.append(input,btn("Rename",saveName),toggle);list.append(row);
  }
}
$("manage").onclick=()=>{manage();$("manage-dialog").showModal()};
$("row").onclick=()=>{const s=current();if(s.rows<MAX_ROWS)mutate(()=>s.rows=Math.min(MAX_ROWS,s.rows+15));else say("Maximum "+MAX_ROWS+" rows.")};
$("col").onclick=()=>{const s=current();if(s.cols<MAX_COLS)mutate(()=>s.cols=Math.min(MAX_COLS,s.cols+5));else say("Maximum "+MAX_COLS+" columns.")};
$("size").onclick=()=>{
  const [r,c]=coords(selected),s=current(),width=$("width"),height=$("height");
  $("width-label").htmlFor=width.id;$("width-label").textContent="Column "+col(c)+" width (px)";
  $("height-label").htmlFor=height.id;$("height-label").textContent="Row "+(r+1)+" height (px)";
  width.value=s.widths[col(c)]??118;height.value=s.heights[r+1]??34;$("size-dialog").showModal();
};
$("size-form").onsubmit=e=>{e.preventDefault();const [r,c]=coords(selected),s=current();mutate(()=>{s.widths[col(c)]=+$("width").value;s.heights[r+1]=+$("height").value});$("size-dialog").close()};
grid.addEventListener("pointerdown",e=>{
  const g=e.target.closest("[data-resize-col],[data-resize-row]");if(!g)return;e.preventDefault();
  const c=g.dataset.resizeCol,r=g.dataset.resizeRow,s=current();
  const target=c?grid.querySelectorAll("col")[coords(c+"1")[1]+1]:grid.rows[+r];
  resize={c,r,s,target,start:c?e.clientX:e.clientY,size:c?s.widths[c]??118:s.heights[r]??34,next:null};
  g.setPointerCapture(e.pointerId);
});
grid.addEventListener("pointermove",e=>{
  if(!resize)return;const {c,start,size,target}=resize;
  const next=Math.round(Math.max(c?60:26,Math.min(c?640:440,size+(c?e.clientX:e.clientY)-start)));
  resize.next=next;target.style[c?"width":"height"]=next+"px";
  if(!c)for(const content of target.querySelectorAll(".ss-content"))content.style.height=next+"px";
});
grid.addEventListener("pointerup",()=>{if(!resize)return;const {s,c,r,next}=resize;resize=null;if(next!=null)mutate(()=>{if(c)s.widths[c]=next;else s.heights[r]=next})});
grid.addEventListener("pointercancel",()=>{resize=null;gridPaint()});

function modeHint(){
  const mode=$("mode").value;
  $("source-wrap").hidden=mode==="image";$("image-wrap").hidden=mode!=="image";$("button-wrap").hidden=mode!=="action";
  $("source-label").textContent=mode==="action"?"Action expression":mode==="code"?"Code expression":"Value or formula";
  $("hint").textContent=mode==="action"?'Examples: openSheet("Sheet 2"), hideSheet("Sheet 2"), showSheet("Sheet 2"), setCell("Sheet 2", "A1", [1,2,3]), or generateSheet("Board", makeGrid(8, 8, "Tile " + COORD)).':mode==="code"?'Example: {name: "Willowfin", values: [2, 4, 6]}. No access to your account, browser or network.':mode==="image"?"PNG, JPEG, GIF, WebP or AVIF, up to 1.5 MB. Resize the row and column for more room.":"Start with = to write a formula. Example: =SUM(B2:B6)";
}
function openEditor(){
  const s=current(),m=cell()??newCell();if(engine.presentation(s,selected).locked){say("This cell is not editable. Select Cell rules to see why.");return}editPoint={sheet:s.id,a:selected};
  $("cell-title").textContent=s.name+" · "+selected;
  $("mode").value=m.mode;$("source").value=m.mode==="image"?"":m.raw;$("id").value=m.domId;$("classes").value=m.classes.join(" ");
  $("fit").value=m.fit;$("color").value=m.style.color??"";$("fill").value=m.style.background??"";$("align").value=m.style.align??"";$("bold").checked=!!m.style.bold;
  $("button-label").value=m.buttonLabel??"";$("cell-error").textContent="";$("image").value="";imageDraft=m.mode==="image"?m.raw:"";$("view-image").hidden=!imageDraft;
  const result=evaluated(s,selected),complex=result.value&&typeof result.value==="object";
  $("result-wrap").hidden=!complex&&!result.error;$("expand").hidden=!complex;
  $("result").textContent=result.error??(complex?JSON.stringify(result.value,null,2):"");
  modeHint();$("cell-dialog").showModal();if(m.mode!=="image")$("source").focus();
}
$("mode").onchange=modeHint;$("edit").onclick=openEditor;
$("image").onchange=()=>{
  const f=$("image").files[0];if(!f)return;
  const point=editPoint;
  if(f.size>1_500_000){$("cell-error").textContent="Choose an image under 1.5 MB.";return}
  const reader=new FileReader();
  reader.onload=()=>{if(editPoint!==point||!$("cell-dialog").open)return;if(!imageAllowed(reader.result)){$("cell-error").textContent="Choose a supported raster image.";return}imageDraft=reader.result;$("view-image").hidden=false;$("cell-error").textContent=""};
  reader.onerror=()=>{$("cell-error").textContent="Could not read the image file."};reader.readAsDataURL(f);
};
$("view-image").onclick=()=>{if(imageAllowed(imageDraft)){$("large-image").src=imageDraft;$("image-dialog").showModal()}};
$("cell-form").onsubmit=e=>{
  e.preventDefault();
  try{
    const s=book.sheets.find(x=>x.id===editPoint.sheet),a=editPoint.a,prev=s.cells[a]??newCell();
    editable(s,a);const mode=$("mode").value,raw=mode==="image"?imageDraft:$("source").value,domId=$("id").value.trim();
    const classes=[...new Set($("classes").value.trim().split(/\s+/).filter(Boolean))],color=$("color").value.trim(),background=$("fill").value.trim();
    if(domId&&(!validId(domId)||[...book.sheets].some(x=>Object.entries(x.cells).some(([addr,m])=>m.domId===domId&&(x.id!==s.id||addr!==a)))||(document.getElementById(domId)&&document.getElementById(domId)?.closest("td")?.id!==a)))throw Error("Use a unique ID starting with a letter or underscore. Coordinate and site IDs are reserved.");
    if(classes.length>12||classes.some(x=>!validClass(x)))throw Error("Use up to 12 CSS classes with letters, digits, underscores or hyphens. Sheet, row, column and site prefixes are reserved.");
    if([color,background].some(x=>x&&!/^#[0-9a-f]{6}$/i.test(x)))throw Error("Colors must be in #rrggbb format.");
    if(mode==="image"&&!imageAllowed(raw))throw Error("Upload a supported image first.");
    if(["code","action"].includes(mode)&&(!raw.trim()||raw.length>4000))throw Error("Enter a code expression of up to 4,000 characters.");
    if(mode==="action")engine.action(s,raw,true);
    mutate(()=>{s.cells[a]={...prev,mode,raw,domId,classes,buttonLabel:$("button-label").value.trim(),fit:$("fit").value,style:{color,background,align:$("align").value,bold:$("bold").checked}}},"Saved "+a+".");
    $("cell-dialog").close();selection({focus:true});
  }catch(err){$("cell-error").textContent=err.message}
};
$("expand").onclick=()=>{
  try{
    const s=current(),result=evaluated(s,selected),v=result.value,[r,c]=coords(selected);
    if(!v||typeof v!=="object")throw Error("Save a formula that returns an object or array first.");
    const rows=Array.isArray(v)?v.map(x=>Array.isArray(x)?x:[x]):Object.entries(v);
    if(!rows.length)return;
    if(r+rows.length>=MAX_ROWS||rows.some(row=>c+row.length>MAX_COLS))throw Error("Not enough room below this cell.");
    for(let i=0;i<rows.length;i++)for(let j=0;j<rows[i].length;j++){
      editable(s,address(r+1+i,c+j));if(s.cells[address(r+1+i,c+j)]?.raw)throw Error("The cells below are not empty. Move the result or clear the destination.");
    }
    mutate(()=>{
      s.rows=Math.max(s.rows,r+rows.length+1);
      rows.forEach((row,i)=>{s.cols=Math.max(s.cols,c+row.length);row.forEach((x,j)=>assign(s,address(r+1+i,c+j),x!==null&&typeof x==="object"?JSON.stringify(x):display(x),typeof x==="string"?"text":x!==null&&["object","boolean"].includes(typeof x)?"code":"value"))});
    },"Expanded below "+selected+".");$("cell-dialog").close();
  }catch(e){$("cell-error").textContent=e.message}
};
let rulePoint=null;
$("rules").onclick=()=>{
  const s=current(),a=selected,m=cell(),rule=engine.presentation(s,a);
  rulePoint={sheet:s.id,a};
  $("rules-title").textContent=s.name+" · "+a+" rules";
  $("hide-if").value=m?.hideIf??"";$("lock-if").value=m?.lockIf??"";
  $("rules-error").textContent=rule.error;
  $("rules-dialog").showModal();
};
$("rules-form").onsubmit=e=>{
  e.preventDefault();
  const s=book.sheets.find(x=>x.id===rulePoint.sheet),a=rulePoint.a,m=s.cells[a]??newCell();
  const hideIf=$("hide-if").value.trim(),lockIf=$("lock-if").value.trim();
  try{
    try{engine.condition(s,hideIf)}catch(err){throw Error("Hide contents: "+err.message)}
    try{engine.condition(s,lockIf)}catch(err){throw Error("Lock editing: "+err.message)}
    mutate(()=>{s.cells[a]={...m,hideIf,lockIf}},"Saved rules for "+a+".");
    $("rules-dialog").close();selection({focus:true});
  }catch(err){$("rules-error").textContent=err.message}
};
app.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>b.closest("dialog").close()));

function pasteText(text){
  if(text.length>2_000_000)throw Error("Paste is too large.");
  const rows=parseDelimited(text,"\t"),[r,c]=coords(selected),s=current();
  if(r+rows.length>MAX_ROWS||rows.some(x=>c+x.length>MAX_COLS))throw Error("Pasted cells do not fit the grid.");
  rows.forEach((row,i)=>row.forEach((_,j)=>editable(s,address(r+i,c+j))));
  mutate(()=>{
    s.rows=Math.max(s.rows,r+rows.length);
    rows.forEach((row,i)=>{s.cols=Math.max(s.cols,c+row.length);row.forEach((raw,j)=>assign(s,address(r+i,c+j),raw.slice(0,20000)))});
  },"Pasted "+rows.length+" row(s).");
}
function copied(){
  const s=current(),[r0,c0,r1,c1]=range(),out=[];
  for(let r=r0;r<=r1;r++){const row=[];for(let c=c0;c<=c1;c++){const a=address(r,c),m=s.cells[a];row.push(engine.presentation(s,a).hidden||m?.mode==="image"?"":m?.raw??"")}out.push(row)}
  return encodeDelimited(out,"\t");
}
grid.addEventListener("paste",e=>{if(e.clipboardData){e.preventDefault();guarded(()=>pasteText(e.clipboardData.getData("text/plain")))}});
grid.addEventListener("copy",e=>{if(e.clipboardData){e.preventDefault();e.clipboardData.setData("text/plain",copied());say("Copied selection.")}});
$("copy").onclick=async()=>{try{await navigator.clipboard.writeText(copied());say("Copied selection.")}catch{selection({focus:true});say("Use Ctrl/Cmd+C on the selected cells.")}};
$("paste").onclick=()=>{$("paste-error").textContent="";$("paste-text").value="";$("paste-dialog").showModal()};
$("paste-form").onsubmit=e=>{e.preventDefault();try{pasteText($("paste-text").value);$("paste-dialog").close();selection({focus:true})}catch(err){$("paste-error").textContent=err.message}};
function download(body,name,type){
  const a=el("a"),url=URL.createObjectURL(new Blob([body],{type}));a.href=url;
  a.download=name.replace(/[\\/:*?"<>|]/g,"-");a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
$("save").onclick=()=>download(JSON.stringify(book),book.name+".ptgsheet","application/json");
$("csv").onclick=()=>{
  const s=current(),keys=Object.keys(s.cells).filter(a=>s.cells[a].raw!=="").map(coords);
  const r=Math.max(0,...keys.map(x=>x[0])),c=Math.max(0,...keys.map(x=>x[1]));
  const rows=Array.from({length:r+1},(_,i)=>Array.from({length:c+1},(_,j)=>{const a=address(i,j);if(engine.presentation(s,a).hidden)return "";const x=evaluated(s,a);return x.error?"#ERROR!":typeof x.value==="object"?display(x.value):x.value}));
  download("\ufeff"+encodeDelimited(rows,",",true),s.name+".csv","text/csv;charset=utf-8");
};
$("xlsx").onclick=async()=>{
  try{const blob=await exportXlsx(structuredClone(book));download(blob,book.name+".xlsx",blob.type);say("Exported calculated values to Excel. Use Save workbook to keep code and images.")}
  catch(e){say(e.message)}
};
$("import").onclick=()=>$("file").click();
$("file").onchange=async()=>{
  const f=$("file").files[0];$("file").value="";if(!f)return;
  try{
    if(f.size>12_000_000)throw Error("Import files must be under 12 MB.");
        if(/\.xlsx$/i.test(f.name)){
      const incoming=await importXlsx(f);
      mutate(()=>{book=cleanBook(incoming.book);anchor=selected="A1"},incoming.omitted?"Opened Excel workbook with unsupported features skipped or replaced with saved values.":"Opened Excel workbook. Undo restores the previous one.");
      return;
    }
    const text=await f.text();
    if(/\.(ptgsheet|json)$/i.test(f.name)){
      const incoming=cleanBook(JSON.parse(text.replace(/^\uFEFF/,"")));
      mutate(()=>{book=incoming;anchor=selected="A1"},"Opened workbook. Undo restores the previous one.");
    }else{
      if(book.sheets.length>=30)throw Error("A workbook can hold up to 30 sheets.");
      const separator=/\.tsv$/i.test(f.name)?"\t":",",rows=parseDelimited(text,separator),name=f.name.replace(/\.[^.]+$/,"").trim().slice(0,50);
      mutate(()=>{
        const s=sheet(name&&!book.sheets.some(x=>x.name.toLowerCase()===name.toLowerCase())?name:nextName("Import"));
        s.rows=Math.max(s.rows,rows.length);
        rows.forEach((row,r)=>{s.cols=Math.max(s.cols,row.length);row.forEach((value,c)=>{if(value)assign(s,address(r,c),value.slice(0,20000))})});
        book.sheets.push(s);book.active=s.id;anchor=selected="A1";
      },"Imported as a new sheet.");
    }
  }catch(e){say(e.message)}
};
paint();if(loadWarning)say(loadWarning);
