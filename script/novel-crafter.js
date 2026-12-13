import {auth,db} from "./firebase.js";
import {watchSelfMembership} from "./staff-membership.js";
import {currentTier,upgradeDialog} from "./membership-ui.js";
import {meetsTier} from "./membership-tiers.mjs";
import {createNovelStore} from "./novel-store.mjs";
import {makeDocx} from "./docs-word-export.js";
import {readNovelDocx,splitWordChapters} from "./novel-docx-import.mjs";
import {
 MAX_CHAPTERS,applyChapterSettings,artTier,buildChapterRequest,chapterTitle,currentDraft,estimateNovelCredits,generatedSectionIssue,isFinalSection,isFrontMatter,manuscriptModel,
 measuredLayout,newChapter,newProject,numberedChapters,planBook,planChapter,planChapterOutlineImport,projectScope,readGeneration,
 validDraft,validWords,wordCount
} from "./novel-core.mjs?v=cost-estimate-1";

const $=id=>document.getElementById(id);
const API="https://princesstg-ai.transgirl1991.workers.dev/creative/";
const local=createNovelStore(indexedDB,IDBKeyRange);
const form={
 project:[...document.querySelectorAll("[data-project]")],
 chapter:[...document.querySelectorAll("[data-chapter]")],
 layout:[...document.querySelectorAll("[data-layout]")]
};
const wordDialog=$("word-import-dialog");
const app=$("novel-app"), option=(text,value)=>new Option(text,value);
const fmt=n=>new Intl.NumberFormat().format(n);
const setStatus=text=>{$("novel-status").textContent=text;};
let owner=null,membership=null,project=null,books=[],selected=0,generation=0;
let accountControllers=new Set(),thumbs=[],saveTimer=null,storageQueue=Promise.resolve(),opening=false;
let estimate=null,imageQuote=null,quoting=false,artBusy=false,exporting=false,running=false,stop=null,draftReview=false;
let outlinePreview=null;
let wordPreview=null,wordBlocks=null,wordEpoch=0,wordBusy=false,wordSaving=false;

const here=(ctx,p)=>!!ctx&&owner===ctx&&auth.currentUser?.uid===ctx.uid&&(!p||project===p);
const chapter=()=>project?.chapters[selected];
const pausedReview=()=>!running&&project?.job?.blockedReview?.chapterId===chapter()?.id&&!!project?.job?.blockedReview;
function reviewSelection(book){return Math.max(0,book.chapters.findIndex(c=>c.id===book.job?.blockedReview?.chapterId));}
function resolveReview(){if(pausedReview()){delete project.job.blockedReview;project.job.review=Math.max(0,project.job.review-1);project.job.detail="Draft review resolved. Resume when you’re ready.";}}
const sectionTitle=c=>chapterTitle(c,numberedChapters(project.chapters).indexOf(c));
const tier=()=>membership?.ready?currentTier(membership):null;
function eligible(required){
 const actual=tier();
 if(!actual)throw Error("Membership is still loading. Manual writing and export are available.");
 if(!meetsTier(actual,required)){upgradeDialog(required);return false;}
 return true;
}
function requireWorkspace(){
 if(!here(owner,project)||opening)throw Error("Open a signed-in local workspace first.");
 return [owner,project];
}
function fieldValue(el){return el.type==="number"?el.valueAsNumber:el.type==="checkbox"?el.checked:el.value;}
function fill(el,v){if(el.type==="checkbox")el.checked=!!v;else el.value=v??"";}
function fieldTargets(){return {project,chapter:chapter(),layout:project?.layout};}
function fieldControls(){
 const targets=fieldTargets();
 for(const [group,els] of Object.entries(form))for(const el of els)fill(el,targets[group]?.[el.dataset[group]]);
 const l=measuredLayout(project.layout);
 if(project.layout.paper!=="custom"){
  fill(document.querySelector('[data-layout="width"]'),l.width);
  fill(document.querySelector('[data-layout="height"]'),l.height);
 }
}
function readDraftStatus(){
 const c=chapter();if(!c)return;
 const count=wordCount(c.body);
 const range=validWords(c.min,c.max);
 const msg=isFrontMatter(c)?"Front matter · excluded from chapter generation.":!range?"Set a valid minimum and maximum.":count<c.min?"Below the minimum.":count>c.max?"Above the maximum.":"In range.";
 $("chapter-words").textContent=fmt(count)+" words · "+msg;
 $("book-words").textContent=fmt(numberedChapters(project.chapters).reduce((sum,x)=>sum+wordCount(x.body),0))+" book words";
 if(c.draft)$("draft-count").textContent=fmt(wordCount(c.draft))+" draft words. Using it replaces the current chapter."+(c.draftIssue?" "+c.draftIssue:"");
}
function resetOutlinePreview(){
 outlinePreview=null;
 $("bulk-outline-apply").disabled=true;
 $("bulk-outline-matches").replaceChildren();
 $("bulk-outline-matches").hidden=true;
 $("bulk-outline-status").textContent="";
}
function resetBulkSettings(){
 resetOutlinePreview();
 $("bulk-outline-source").value="";
 $("bulk-outline-field").value="outline";
 $("bulk-outline-policy").value="append";
 for(const id of ["bulk-min","bulk-max","bulk-mode"])$(id).value="";
 $("bulk-status").textContent="";
 $("whole-book-scope").value="unfinished";
}
function refreshBooks(){
 if(project){
  const i=books.findIndex(p=>p.id===project.id),name=project.title.trim()||"Untitled novel";
  if(i<0)books.unshift({id:project.id,title:name});else books[i]={id:project.id,title:name};
 }
 $("projects").replaceChildren(...books.map(b=>option(b.title,b.id)));
 $("projects").value=project?.id||"";
}
function refreshChapters(){
 $("chapters").replaceChildren(...project.chapters.map(c=>option(sectionTitle(c)+(c.draftIssue?" · review draft":""),c.id)));
 $("chapters").value=chapter().id;
}
function refreshJob(){
 const job=project?.job;
 $("job-controls").hidden=!job;
 if(job){
  $("job-progress").max=job.tasks.length;
  $("job-progress").value=job.cursor;
  const t=job.tasks[job.cursor], c=t&&project.chapters.find(x=>x.id===t.chapterId);
  $("job-label").textContent=[job.cursor+" of "+job.tasks.length+" chapters processed",c?sectionTitle(c):"",fmt(job.spent)+" / "+fmt(job.limit)+" credits",job.detail||""].filter(Boolean).join(" · ");
 }
 $("pause-job").disabled=!running||!!stop;
 $("resume-job").disabled=running||!job||artBusy||!!job?.blockedReview;
 $("open-flagged-draft").hidden=!job?.blockedReview||running;
 $("cancel-job").disabled=!job||stop==="cancel";
 $("forget-request").hidden=!job?.pending||running;
}
function syncControls(){
 if(!project)return;
 const locked=running||!!project.job||quoting||opening||artBusy||exporting;
 document.querySelectorAll("[data-project],[data-chapter],[data-layout]").forEach(e=>{e.disabled=locked;});
 for(const id of ["new-project","import-word","import-word-generation","projects","delete-project","add-chapter","delete-chapter","move-up","move-down","generate-chapter","generate-book","whole-book-scope","bulk-min","bulk-max","bulk-mode","bulk-apply","bulk-outline-source","bulk-outline-field","bulk-outline-policy","bulk-outline-preview","restore-draft"])
  $(id).disabled=locked;
 for(const id of ["accept-draft","discard-draft","candidate"])$(id).disabled=locked&&!pausedReview();
 for(const id of ["art-role","art-quality","art-prompt","image-quote","art-file","image-send"])$(id).disabled=locked||artBusy;
 $("generate-chapter").disabled=locked||isFrontMatter(chapter());
 $("bulk-outline-apply").disabled=locked||!outlinePreview?.some(entry=>entry.before!==entry.value);
 $("move-up").disabled=locked||selected===0;
 $("move-down").disabled=locked||selected===project.chapters.length-1;
 $("delete-chapter").disabled=locked||project.chapters.length===1;
 $("add-chapter").disabled=locked||project.chapters.length>=MAX_CHAPTERS;
 const custom=project.layout.paper==="custom";
 for(const field of ["width","height"])document.querySelector('[data-layout="'+field+'"]').disabled=locked||!custom;
 $("start-job").disabled=!estimate||locked||artBusy;
 $("start-job").textContent=estimate?.whole?"Generate book":estimate?"Generate chapter":"Generate with this credit limit";
 $("image-send").hidden=!imageQuote;
 $("export-word").disabled=exporting||opening;
 $("export-ptg").disabled=exporting||opening;
 refreshJob();
}
function renderDraft(){
 const c=chapter(), details=$("draft-review");
 $("restore-draft").hidden=!c?.beforeGeneration;
 details.hidden=!c?.draft;
 details.open=!!c?.draft&&(draftReview||pausedReview());
 $("candidate").value=c?.draft||"";
 readDraftStatus();
}
function clearThumbs(){
 for(const url of thumbs)URL.revokeObjectURL(url);
 thumbs=[];$("art-gallery").replaceChildren();
}
function renderGallery(){
 clearThumbs();
 if(!project)return;
 for(const asset of project.assets){
  const fig=document.createElement("figure"),img=document.createElement("img"),caption=document.createElement("figcaption");
  const url=URL.createObjectURL(asset.blob);thumbs.push(url);img.loading="lazy";img.src=url;img.alt=asset.name;
  const roles=[project.coverId===asset.id?"Cover":"",...project.chapters.flatMap(c=>c.imageId===asset.id?[sectionTitle(c)]:[])].filter(Boolean);
  caption.textContent=asset.name+(roles.length?" · "+roles.join(", "):"");
  fig.append(img,caption);
  for(const [label,fn] of [
   ["Use as cover",()=>{project.coverId=asset.id;}],
   ["Use in chapter",()=>{chapter().imageId=asset.id;}],
   ["Remove",()=>{if(!confirm("Remove this image and its placements?"))return;project.assets=project.assets.filter(a=>a.id!==asset.id);if(project.coverId===asset.id)project.coverId="";for(const c of project.chapters)if(c.imageId===asset.id)c.imageId="";}]
  ]){
   const b=document.createElement("button");b.type="button";b.textContent=label;b.className="quiet";b.disabled=!!project.job||running||artBusy;
   b.addEventListener("click",guard(()=>{if(project.job||running||artBusy)return;fn();changed();renderGallery();}));fig.append(b);
  }
  $("art-gallery").append(fig);
 }
}
function render(){
 if(!project)return;
 refreshBooks();refreshChapters();fieldControls();renderDraft();renderGallery();syncControls();
}
function invalidate(){
 estimate=null;imageQuote=null;$("plan-summary").textContent="";$("image-estimate").textContent="";syncControls();
}
function changed(){
 if(!here(owner,project))return;
 if(outlinePreview)resetOutlinePreview();
 const ctx=owner,p=project;p.updated=Date.now();invalidate();
 clearTimeout(saveTimer);
 saveTimer=setTimeout(()=>void persist(ctx,p).catch(e=>{if(here(ctx,p))setStatus(e.message+" Download a backup to keep your changes.");}),350);
}
function persist(ctx,p){
 const snapshot=structuredClone(p);
 const task=storageQueue.then(()=>local.put(ctx.scope,snapshot));
 storageQueue=task.catch(()=>{});return task;
}
function guard(fn){return async(...args)=>{
 const ctx=owner,p=project;
 try{await fn(...args);}
 catch(e){if(here(ctx,p))setStatus(e.message||"Something went wrong.");}
};}

async function api(ctx,path,{body,init={},spending=false,bytes=false}={}){
 if(!here(ctx))throw Error("Account changed.");
 const controller=new AbortController();accountControllers.add(controller);
 const timer=setTimeout(()=>controller.abort(),spending?180000:20000);
 try{
  const token=await ctx.user.getIdToken();
  if(!here(ctx))throw Error("Account changed.");
  const headers={Authorization:"Bearer "+token};
  if(body!==undefined)headers["Content-Type"]="application/json";
  let r;
  try{r=await fetch(API+path,{...init,headers,signal:controller.signal,cache:"no-store",method:body===undefined?"GET":"POST",body:body===undefined?undefined:JSON.stringify(body)});}
  catch{throw Object.assign(Error(spending?"Connection lost. This request may already have used credits. Check your balance before retrying.":"Could not reach the Creative Credits service."),{uncertain:spending});}
  if(!here(ctx))throw Error("Account changed.");
  if(!r.ok){
   const problem=await r.json().catch(()=>({}));
   throw Object.assign(Error(problem.error||("Creative service returned "+r.status+".")),{httpStatus:r.status,uncertain:spending&&(r.status===409||r.status>=500)});
  }
  if(bytes)return {blob:await r.blob(),credits:Number(r.headers.get("X-Creative-Credits"))||null};
  return await r.json();
 }finally{clearTimeout(timer);accountControllers.delete(controller);}
}
const checkedCredits=quote=>{
 if(!Number.isSafeInteger(quote?.credits)||quote.credits<=0)throw Error("The service did not return a valid credit estimate.");
 return quote.credits;
};
function showWallet(value){
 const isOwner=Number.isSafeInteger(value.ownerAllowanceRemaining);
 $("owner-credits").hidden=!isOwner;
 if(isOwner){
  const field=$("owner-credits-amount");
  if(document.activeElement!==field&&!field.dataset.editing)field.value=String(value.ownerAllowanceRemaining);
  $("owner-credits-status").textContent=fmt(value.ownerAllowanceRemaining)+" owner credits available.";
 }
 $("balance").textContent=membership?.ready&&meetsTier(tier(),"flowey")&&Number.isSafeInteger(value.remaining)
  ?fmt(value.remaining)+" credits available":"";
}
async function balance(ctx){
 if(!here(ctx)||!membership?.ready)return;
 try{const value=await api(ctx,"balance");if(here(ctx))showWallet(value);}
 catch{if(here(ctx))$("balance").textContent="";}
}
$("owner-credits-amount").oninput=e=>{e.target.dataset.editing="yes";};
$("owner-credits-save").onclick=async()=>{
 const ctx=owner,field=$("owner-credits-amount"),button=$("owner-credits-save"),status=$("owner-credits-status");
 if(!here(ctx)||$("owner-credits").hidden||!field.reportValidity())return;
 button.disabled=true;status.textContent="Saving…";
 try{
  const wallet=await api(ctx,"owner-allowance",{body:{remaining:field.valueAsNumber}});
  if(!here(ctx))return;
  delete field.dataset.editing;showWallet(wallet);
  status.textContent="Saved. "+fmt(wallet.ownerAllowanceRemaining)+" owner credits available.";
 }catch(e){if(here(ctx))status.textContent=e.message;}
 finally{if(here(ctx))button.disabled=false;}
};

function clearWorkspace(){
 closeWordPreview();resetBulkSettings();
 $("owner-credits").hidden=true;$("owner-credits").open=false;$("owner-credits-save").disabled=false;
 $("owner-credits-amount").value="";delete $("owner-credits-amount").dataset.editing;$("owner-credits-status").textContent="";
 $("novel-auth").hidden=false;app.hidden=true;
 for(const group of Object.values(form))group.forEach(el=>fill(el,""));
 $("candidate").value="";$("chapters").replaceChildren();$("projects").replaceChildren();$("art-prompt").value="";$("art-file").value="";
 $("balance").textContent="";$("plan-summary").textContent="";$("image-estimate").textContent="";$("novel-status").textContent="";
 clearThumbs();
}
async function openAccount(state){
 const uid=state.uid||null;
 if(uid===owner?.uid){
  membership=state;
  if(!state.ready)$("balance").textContent="";
  else void balance(owner);
  return;
 }
 clearTimeout(saveTimer);
 const old=owner,oldProject=project;
 if(old&&oldProject)void persist(old,oldProject).catch(()=>{});
 const token=++generation;owner=null;membership=state;project=null;books=[];selected=0;opening=true;
 estimate=imageQuote=null;quoting=artBusy=exporting=running=false;stop=null;draftReview=false;
 for(const controller of accountControllers)controller.abort();
 accountControllers=new Set();clearWorkspace();
 if(!uid){
  $("novel-auth").replaceChildren(document.createTextNode("Sign in to keep your novels separate from other accounts in this browser. "));
  const login=document.createElement("a");login.href="./profile.html";login.textContent="Sign in";$("novel-auth").append(login);return;
 }
 const user=auth.currentUser;if(user?.uid!==uid)return;
 const ctx={uid,user,token,scope:projectScope(db.app.options.projectId,uid)};owner=ctx;
 $("novel-auth").textContent="Opening the local workspace for this account…";
 try{
  const list=await local.list(ctx.scope);
  if(!here(ctx))return;
  books=list.map(x=>({id:x.id,title:x.title.trim()||"Untitled novel"}));project=list[0]||newProject();selected=reviewSelection(project);
  if(!list.length)await persist(ctx,project);
  if(!here(ctx))return;
  app.hidden=false;$("novel-auth").hidden=true;opening=false;render();
  setStatus(project.job?.blockedReview?"A generated draft needs review before resuming.":project.job?"Your generation queue was recovered. Review the progress before resuming.":"Ready. Your novel is local to this browser.");
  void balance(ctx);
 }catch(e){if(here(ctx))$("novel-auth").textContent="Novel Crafter could not open local storage. "+e.message;}
}
watchSelfMembership(state=>void openAccount(state));

for(const [group,els] of Object.entries(form))for(const el of els)el.addEventListener("input",()=>{
 if(!here(owner,project)||project.job||running||opening)return;
 const key=el.dataset[group],target=fieldTargets()[group];
 if(group==="chapter"&&key==="title"&&isFrontMatter(target))target.frontMatter=true;
 target[key]=fieldValue(el);
 if(group==="project"&&key==="title")refreshBooks();
 if(group==="chapter"&&key==="title")refreshChapters();
 if(group==="layout"&&key==="paper")fieldControls();
 readDraftStatus();changed();
});
$("chapters").onchange=guard(()=>{
 const i=project.chapters.findIndex(c=>c.id===$("chapters").value);if(i<0)return;
 selected=i;draftReview=false;render();invalidate();
});
$("projects").onchange=guard(async()=>{
 const [ctx,current]=requireWorkspace(),id=$("projects").value;
 opening=true;syncControls();clearTimeout(saveTimer);
 try{
  await persist(ctx,current);const next=await local.get(ctx.scope,id);if(!here(ctx,current))return;
  if(!next)throw Error("This project is no longer in this browser.");
  project=next;selected=reviewSelection(project);draftReview=false;estimate=imageQuote=null;resetBulkSettings();
 }finally{if(here(ctx)){opening=false;render();invalidate();}}
});
$("new-project").onclick=guard(async()=>{
 const [ctx,current]=requireWorkspace();opening=true;syncControls();clearTimeout(saveTimer);
 try{
  const next=newProject();await persist(ctx,current);await persist(ctx,next);
  if(!here(ctx,current))return;project=next;selected=0;draftReview=false;resetBulkSettings();
  setStatus("New novel created.");
 }finally{if(here(ctx)){opening=false;render();invalidate();}}
});
function wordStatus(message){$("word-import-status").textContent=message;}
function resetWordPreview(){
 wordEpoch++;wordPreview=wordBlocks=null;wordBusy=wordSaving=false;
 for(const id of ["word-import-file","word-import-marker","word-import-book-title","word-import-chapter-title","word-import-story","word-import-chapter-notes"])$(id).value="";
 $("word-import-chapter").replaceChildren();$("word-import-review").hidden=true;
 for(const id of ["word-import-headings","word-import-notes","word-import-split"]){$(id).checked=true;$(id).disabled=false;}
 $("word-import-file").disabled=$("word-import-marker").disabled=false;
 $("word-import-parse").disabled=$("word-import-close").disabled=false;$("word-import-confirm").disabled=true;wordStatus("");
}
function closeWordPreview(){
 if(wordDialog.open)wordDialog.close();
 resetWordPreview();
}
$("import-word").onclick=$("import-word-generation").onclick=guard(()=>{
 requireWorkspace();resetWordPreview();wordDialog.showModal();$("word-import-file").focus();
});
$("word-import-close").onclick=()=>{if(!wordSaving)closeWordPreview();};
wordDialog.addEventListener("cancel",e=>{if(wordSaving)e.preventDefault();else resetWordPreview();});
function wordChapter(){
 return wordPreview?.chapters[Number($("word-import-chapter").value)];
}
function wordCounts(){
 const c=wordChapter();if(!c)return;
 $("word-import-counts").textContent=fmt(wordCount(c.body))+" story words · "+fmt(wordCount(c.notes))+" note words";
}
function showWordChapter(){
 const c=wordChapter();if(!c)return;
 $("word-import-chapter-title").value=c.title;$("word-import-story").value=c.body;$("word-import-chapter-notes").value=c.notes;
 wordCounts();
}
$("word-import-chapter").onchange=showWordChapter;
for(const [id,key] of [["word-import-chapter-title","title"],["word-import-story","body"],["word-import-chapter-notes","notes"]]){
 $(id).oninput=()=>{
  const c=wordChapter();if(!c)return;c[key]=$(id).value;
  if(key==="title")$("word-import-chapter").selectedOptions[0].textContent=c.title||"Untitled chapter";
  wordCounts();
 };
}
$("word-import-file").onchange=()=>{
 wordEpoch++;wordBlocks=wordPreview=null;wordBusy=false;
 $("word-import-review").hidden=true;$("word-import-confirm").disabled=true;$("word-import-parse").disabled=false;wordStatus("");
};
for(const id of ["word-import-marker","word-import-headings","word-import-notes","word-import-split"])$(id).oninput=()=>{
 if(wordPreview){$("word-import-confirm").disabled=true;wordStatus("Settings changed. Preview again to apply the new split.");}
 const split=$("word-import-split").checked;$("word-import-marker").disabled=$("word-import-headings").disabled=!split;
};
function wordCurrent(ctx,p,token){return here(ctx,p)&&wordDialog.open&&wordEpoch===token;}
$("word-import-parse").onclick=guard(async()=>{
 const [ctx,p]=requireWorkspace(),f=$("word-import-file").files[0];
 if(!f){wordStatus("Choose a Word .docx file first.");return;}
 if(wordBusy)return;
 const token=++wordEpoch;wordBusy=true;
 $("word-import-parse").disabled=$("word-import-confirm").disabled=true;$("word-import-review").hidden=true;
 wordStatus("Reading the Word file locally…");
 try{
  const blocks=wordBlocks??await readNovelDocx(f);
  if(!wordCurrent(ctx,p,token))return;
  wordBlocks=blocks;
  const chapters=splitWordChapters(blocks,{custom:$("word-import-marker").value,wordHeadings:$("word-import-headings").checked,separateNotes:$("word-import-notes").checked,split:$("word-import-split").checked});
  if(!chapters.length)throw Error("No chapter text or notes were found in this Word file.");
  if(chapters.length>MAX_CHAPTERS)throw Error("Found "+chapters.length+" sections. Turn off Word headings or chapter splitting to stay within the "+MAX_CHAPTERS+"-chapter limit.");
  for(const c of chapters)if(isFrontMatter(c))c.frontMatter=true;
  wordPreview={chapters};
  $("word-import-book-title").value=f.name.replace(/\.docx$/i,"").slice(0,120);
  $("word-import-chapter").replaceChildren(...chapters.map((c,i)=>option(c.title,i)));
  $("word-import-review").hidden=false;$("word-import-confirm").disabled=false;showWordChapter();
  const withNotes=chapters.filter(x=>x.notes).length;
  wordStatus(chapters.length+" "+(chapters.length===1?"section":"sections")+" found"+(withNotes?" · "+withNotes+" with notes":"")+". Review them before importing.");
 }catch(e){if(wordCurrent(ctx,p,token))wordStatus(e.message||"The Word document could not be read.");}
 finally{if(wordCurrent(ctx,p,token)){wordBusy=false;$("word-import-parse").disabled=false;}}
});
$("word-import-confirm").onclick=guard(async()=>{
 const [ctx,current]=requireWorkspace();
 if(!wordPreview||wordBusy||$("word-import-confirm").disabled)return;
 const imported=newProject(),title=$("word-import-book-title").value.trim();
 imported.title=title||"Imported Word manuscript";
 imported.chapters=wordPreview.chapters.map(c=>({...newChapter(),title:c.title.trim(),body:c.body,notes:c.notes,...(isFrontMatter(c)?{frontMatter:true}:{})}));
 const token=wordEpoch;wordBusy=wordSaving=true;opening=true;clearTimeout(saveTimer);syncControls();
 for(const id of ["word-import-parse","word-import-confirm","word-import-close","word-import-file","word-import-marker","word-import-headings","word-import-notes","word-import-split"])$(id).disabled=true;
 wordStatus("Saving the new novel in this browser…");
 try{
  await persist(ctx,current);
  if(!wordCurrent(ctx,current,token))return;
  await persist(ctx,imported);
  if(!here(ctx,current))return;
  project=imported;selected=0;draftReview=false;closeWordPreview();resetBulkSettings();
  setStatus("Imported "+imported.chapters.length+" "+(imported.chapters.length===1?"section":"sections")+" from Word. Chapter notes are separate and the original file is unchanged.");
 }catch(e){if(wordCurrent(ctx,current,token))wordStatus(e.message||"Local storage could not save the novel.");}
 finally{if(here(ctx)){
  opening=false;render();invalidate();
  if(wordCurrent(ctx,current,token)){
   wordBusy=wordSaving=false;$("word-import-close").disabled=$("word-import-parse").disabled=$("word-import-confirm").disabled=false;$("word-import-file").disabled=false;
   $("word-import-split").disabled=$("word-import-notes").disabled=false;
   $("word-import-marker").disabled=$("word-import-headings").disabled=!$("word-import-split").checked;
  }
 }}
});
$("delete-project").onclick=guard(async()=>{
 const [ctx,current]=requireWorkspace();if(!confirm("Permanently delete this novel from this browser? Download a backup first if you need it."))return;
 opening=true;syncControls();clearTimeout(saveTimer);
 try{
  await storageQueue;await local.remove(ctx.scope,current.id);
  const list=await local.list(ctx.scope);if(!here(ctx,current))return;
  books=list.map(x=>({id:x.id,title:x.title.trim()||"Untitled novel"}));project=list[0]||newProject();selected=reviewSelection(project);draftReview=false;resetBulkSettings();
  if(!list.length)await persist(ctx,project);
  if(here(ctx))setStatus("Novel deleted.");
 }finally{if(here(ctx)){opening=false;render();invalidate();}}
});
$("save-project").onclick=guard(async()=>{
 const [ctx,current]=requireWorkspace();await persist(ctx,current);if(here(ctx,current))setStatus("Saved in this browser.");
});
$("add-chapter").onclick=guard(()=>{
 requireWorkspace();if(project.chapters.length>=MAX_CHAPTERS)return;
 project.chapters.push(newChapter());selected=project.chapters.length-1;render();changed();document.querySelector('[data-chapter="title"]').focus();
});
$("delete-chapter").onclick=guard(()=>{
 requireWorkspace();if(project.chapters.length===1||!confirm("Remove this chapter and its writing from the novel?"))return;
 project.chapters.splice(selected,1);selected=Math.min(selected,project.chapters.length-1);render();changed();
});
function move(delta){
 const target=selected+delta;if(target<0||target>=project.chapters.length)return;
 [project.chapters[selected],project.chapters[target]]=[project.chapters[target],project.chapters[selected]];
 selected=target;render();changed();
}
$("move-up").onclick=guard(()=>move(-1));
$("move-down").onclick=guard(()=>move(1));
$("candidate").oninput=()=>{
 if(!here(owner,project)||(project.job&&!pausedReview()))return;chapter().draft=$("candidate").value;draftReview=true;readDraftStatus();changed();
};
$("accept-draft").onclick=guard(()=>{
 if(project.job&&!pausedReview())return;
 const c=chapter(),count=wordCount(c.draft);
 if(!c.draft||!confirm(count<c.min||count>c.max?"This draft is outside the chapter’s word range. Replace the chapter anyway?":"Replace this chapter with the reviewed draft?"))return;
 c.beforeGeneration={body:c.body,continuity:c.continuity};c.body=c.draft;c.continuity=c.draftNotes||c.continuity;c.draft="";c.draftNotes="";c.draftIssue="";
 resolveReview();fieldControls();refreshChapters();renderDraft();changed();
});
$("discard-draft").onclick=guard(()=>{
 if(project.job&&!pausedReview())return;
 if(!confirm("Discard this unaccepted draft? The manuscript is unchanged."))return;
 const c=chapter();c.draft="";c.draftNotes="";c.draftIssue="";
 resolveReview();refreshChapters();renderDraft();changed();
});
$("restore-draft").onclick=guard(()=>{
 const c=chapter();if(!c.beforeGeneration||!confirm("Swap this chapter with its previous version?"))return;
 ({body:c.body,continuity:c.continuity,beforeGeneration:c.beforeGeneration}={...c.beforeGeneration,beforeGeneration:{body:c.body,continuity:c.continuity}});
 fieldControls();renderDraft();changed();
});
window.addEventListener("pagehide",()=>{if(here(owner,project)){clearTimeout(saveTimer);void persist(owner,project).catch(()=>{});}});

async function estimateTasks(ctx,p,tasks){
 const total={ceiling:0,likely:[0,0]};
 // Avoid flooding the service. Quotes are read-only and 4 at a time.
 for(let i=0;i<tasks.length;i+=4){
  if(!here(ctx,p))throw Error("Project changed.");
  const thisGroup=tasks.slice(i,i+4);
  const cost=await Promise.all(thisGroup.map(async task=>{
   const body=buildChapterRequest(p,task),quote=await api(ctx,"text/quote",{body});
   return estimateNovelCredits(task,body,{...quote,credits:checkedCredits(quote)});
  }));
  for(const item of cost){
   total.ceiling+=item.ceiling;
   if(total.likely&&item.likely){total.likely[0]+=item.likely[0];total.likely[1]+=item.likely[1];}
   else total.likely=null;
  }
 }
 return total;
}
function likelyCreditsLabel(likely){
 return likely?(likely[0]===likely[1]?fmt(likely[0]):fmt(likely[0])+"–"+fmt(likely[1]))+" Creative Credits":null;
}
function showNovelEstimate(cost,chapterCount){
 const summary=$("plan-summary"),likely=likelyCreditsLabel(cost.likely);
 const main=document.createElement("strong");
 main.textContent=likely?"Likely cost: about "+likely:"Likely cost: unavailable for this model";
 summary.replaceChildren(main," for "+chapterCount+" chapter"+(chapterCount===1?"":"s")+".",document.createElement("br"),
  "Maximum you authorize: "+fmt(cost.ceiling)+" Creative Credits.",document.createElement("br"),
  "Nothing is charged upfront. Actual usage is charged per section, including the 15% markup and rounding. The queue pauses if a later quote would exceed the maximum.");
}
async function prepareEstimate(whole){
 const [ctx,p]=requireWorkspace();
 if(p.job||quoting||artBusy||!eligible("flowey"))return;
 const scope=$("whole-book-scope").value;
 invalidate();
 const tasks=whole?planBook(p,scope):[planChapter(p,chapter(),{regenerate:true})];
 if(!tasks.length)throw Error(scope==="revise"?"No chapters to generate. Set at least one existing chapter to Expand or Rewrite.":"Every chapter already meets its minimum. Choose Include existing drafts to revise chapters set to Expand or Rewrite.");
 estimate=null;quoting=true;syncControls();$("plan-summary").textContent="Checking Creative Credit prices…";setStatus("Checking Creative Credit prices…");
 try{
  const cost=await estimateTasks(ctx,p,tasks);
  if(!here(ctx,p))return;
  estimate={tasks,credits:cost.ceiling,whole};
  showNovelEstimate(cost,tasks.length);
  setStatus("Review the estimate before generating.");
 }finally{if(here(ctx,p)){quoting=false;syncControls();}}
}
const estimateFrom=(whole)=>guard(async()=>{
 const ctx=owner,p=project;
 try{await prepareEstimate(whole);}
 catch(e){if(here(ctx,p)){$("plan-summary").textContent=e.message;setStatus(e.message);}}
});
$("whole-book-scope").onchange=invalidate;
$("bulk-apply").onclick=guard(()=>{
 const [,p]=requireWorkspace();
 if(p.job||quoting||running||artBusy||exporting)return;
 const status=$("bulk-status");
 const limit=id=>{
  const el=$(id);return el.value===""&&!el.validity.badInput?null:el.valueAsNumber;
 };
 try{
  const n=applyChapterSettings(p.chapters,{min:limit("bulk-min"),max:limit("bulk-max"),mode:$("bulk-mode").value});
  fieldControls();readDraftStatus();changed();
  status.textContent="Applied to "+n+" chapter"+(n===1?"":"s")+". No manuscript text was changed.";
 }catch(e){status.textContent=e.message;}
});
for(const id of ["bulk-outline-source","bulk-outline-field","bulk-outline-policy"])$(id).addEventListener("input",resetOutlinePreview);
$("bulk-outline-preview").onclick=guard(()=>{
 const [,p]=requireWorkspace();
 if(p.job||quoting||running||artBusy||exporting)return;
 resetOutlinePreview();
 const status=$("bulk-outline-status"), matches=$("bulk-outline-matches");
 const field=$("bulk-outline-field").value,policy=$("bulk-outline-policy").value;
 try{
  outlinePreview=planChapterOutlineImport(p.chapters,$("bulk-outline-source").value,{field,policy});
  for(const entry of outlinePreview){
   const item=document.createElement("li"), details=document.createElement("details"), title=document.createElement("summary"), text=document.createElement("p");
   const c=p.chapters[entry.index];
   const action=entry.before===entry.value?"unchanged":!entry.before.trim()?"add":policy==="replace"?"replace existing text":"append";
   title.textContent="Chapter "+entry.number+(c.title.trim()?" · "+c.title.trim():"")+" ("+action+")";
   text.textContent=entry.text;
   details.append(title,text);item.append(details);matches.append(item);
  }
  matches.hidden=false;
  const n=outlinePreview.filter(entry=>entry.before!==entry.value).length;
  status.textContent=n?String(n)+" chapter"+(n===1?"":"s")+" ready to update. Nothing has been saved yet.":"All matched chapters already have this text.";
  syncControls();
 }catch(e){resetOutlinePreview();status.textContent=e.message;}
});
$("bulk-outline-apply").onclick=guard(()=>{
 const [,p]=requireWorkspace();
 if(p.job||quoting||running||artBusy||exporting||!outlinePreview)return;
 const entries=outlinePreview;
 if(entries.some(entry=>p.chapters[entry.index]?.id!==entry.id||String(p.chapters[entry.index][entry.field]??"")!==entry.before)){
  resetOutlinePreview();$("bulk-outline-status").textContent="The chapters changed. Preview the matches again.";return;
 }
 const updates=entries.filter(entry=>entry.before!==entry.value);
 for(const entry of updates)p.chapters[entry.index][entry.field]=entry.value;
 resetOutlinePreview();fieldControls();changed();
 $("bulk-outline-status").textContent="Updated "+updates.length+" chapter"+(updates.length===1?"":"s")+". Your manuscript is unchanged.";
});
$("generate-chapter").onclick=estimateFrom(false);
$("generate-book").onclick=estimateFrom(true);
$("start-job").onclick=guard(async()=>{
 const [ctx,p]=requireWorkspace();if(!estimate||p.job||!eligible("flowey"))return;
 const {tasks,credits}=estimate;estimate=null;
 p.updated=Date.now();p.job={tasks,cursor:0,spent:0,limit:credits,review:0,pending:null,detail:"Starting…"};syncControls();renderGallery();
 await persist(ctx,p);if(here(ctx,p))await runJob();
});
function saveDraft(p,t){
 const c=p.chapters.find(x=>x.id===t.chapterId);
 if(c){c.draft=currentDraft(t);c.draftNotes=t.notes.join("\n").slice(-1400);}
 return c;
}
async function advance(ctx,p,t,needsReview=false,issue=""){
 const job=p.job,c=saveDraft(p,t);
 if(c)c.draftIssue=issue;
 if(c&&!needsReview&&validDraft(t)){
  c.beforeGeneration={body:c.body,continuity:c.continuity};c.body=c.draft;c.continuity=c.draftNotes||c.continuity;c.draft="";c.draftNotes="";
 }else job.review++;
 t.complete=true;job.cursor++;job.detail=c&&!needsReview&&validDraft(t)?"Chapter saved.":issue||"Chapter needs a length review.";
 await persist(ctx,p);if(here(ctx,p)){fieldControls();renderDraft();refreshJob();}
}
async function runJob(){
 const [ctx,p]=requireWorkspace(),job=p.job;
 if(!job||running||artBusy||!eligible("flowey"))return;
 if(job.blockedReview){setStatus("Review or discard the flagged draft before resuming.");return;}
 if(job.pending){
  setStatus("An earlier request may have reached OpenAI. Check your credit balance, then clear the interrupted request or cancel the queue.");return;
 }
 if(job.needsBudget){
  job.detail="Re-estimating unfinished chapters…";
  running=true;syncControls();
  try{
   const cost=await estimateTasks(ctx,p,job.tasks.slice(job.cursor)),extra=cost.ceiling;
   if(!here(ctx,p))return;
   const likely=likelyCreditsLabel(cost.likely);
   if(!confirm((likely?"Likely cost to finish: about "+likely+".\n\n":"")+"Allow up to "+fmt(extra)+" more Creative Credits for the unfinished chapters?")){job.detail="Waiting for a higher credit limit.";return;}
   job.limit=job.spent+extra;job.needsBudget=false;
   await persist(ctx,p);
  }finally{if(here(ctx,p)){running=false;syncControls();}}
 }
 if(!here(ctx,p))return;
 running=true;stop=null;syncControls();renderGallery();
 try{
  while(here(ctx,p)&&p.job===job&&!stop&&job.cursor<job.tasks.length){
   const task=job.tasks[job.cursor],c=p.chapters.find(x=>x.id===task.chapterId);
   if(!c)throw Error("The chapter no longer exists.");
   const finishing=isFinalSection(task),req=buildChapterRequest(p,task);
   const quote=checkedCredits(await api(ctx,"text/quote",{body:req}));
   if(!here(ctx,p)||stop)return;
   if(job.spent+quote>job.limit){
    job.needsBudget=true;job.detail="Paused before charging: the next quote exceeds the approved limit.";
    setStatus(job.detail+" Resume to see a new estimate.");break;
   }
   const requestId=crypto.randomUUID();
   job.pending={requestId,chapterId:c.id,quote};job.detail="Generating section "+(task.parts.length+1)+"…";
   await persist(ctx,p);if(!here(ctx,p))return;refreshJob();
   // Cancellation clicked before sending does not consume funds.
   if(stop){job.pending=null;break;}
   let result;
   try {result=await api(ctx,"text",{body:{...req,requestId,maxCredits:quote},spending:true});}
   catch(e){
    if(here(ctx,p)&&!e.uncertain)job.pending=null;
    throw e;
   }
   if(!here(ctx,p))return;
   job.pending=null;job.spent+=Number.isSafeInteger(result.credits)&&result.credits>=0?result.credits:quote;
   const returned=readGeneration(result.text),issue=generatedSectionIssue(p,task,returned.body);
   task.parts.push(returned.body);if(returned.notes)task.notes.push(returned.notes);
   saveDraft(p,task);p.updated=Date.now();
   if(issue){
    if(job.cursor+1<job.tasks.length)job.blockedReview={chapterId:c.id};
    selected=p.chapters.indexOf(c);draftReview=true;
    await advance(ctx,p,task,true,issue);
    if(here(ctx,p))setStatus(issue+" Saved for review without changing the accepted manuscript."+
     (job.blockedReview?" Review or discard it before resuming the book.":""));
    break;
   }
   c.draftIssue="";
   const count=wordCount(currentDraft(task));
   // No repeat of the same input or unchecked retries on short/truncated output.
   if(result.truncated||(finishing&&count>=task.min)||task.parts.length>=Math.ceil(task.target/900)+3||count>=task.max)await advance(ctx,p,task,result.truncated===true);
   else{
    job.detail=fmt(count)+" words saved in the review draft.";
    await persist(ctx,p);if(here(ctx,p)){renderDraft();refreshJob();}
   }
  }
  if(!here(ctx,p))return;
  if(stop==="cancel"){
   const current=job.tasks[job.cursor];if(current?.parts.length)saveDraft(p,current);
   p.job=null;setStatus("Remaining generation cancelled. Completed chapters and returned drafts are saved.");
  }else if(job.cursor>=job.tasks.length){
   const review=job.review;
   const issue=p.chapters.find(c=>c.id===job.tasks.at(-1)?.chapterId)?.draftIssue;
   p.job=null;
   setStatus("Generation finished. "+(issue?issue+" Saved for review without changing the accepted manuscript. ":"")+
    (review&&!issue?review+" chapter"+(review===1?" needs":"s need")+" draft review. ":"")+"Used "+fmt(job.spent)+" Creative Credits.");
  }else if(stop==="pause"&&!job.blockedReview){
   job.detail="Paused. Returned sections are saved.";
   setStatus("Paused after the current section. Resume when you’re ready.");
  }
 }catch(e){if(here(ctx,p)){job.detail=e.message;setStatus(e.message);}}
 finally{
  if(here(ctx,p)){
   // The network step may have returned after the operator asked to stop.
   if(stop==="cancel"&&p.job===job&&!job.pending){p.job=null;setStatus("Remaining generation cancelled. Returned drafts were kept.");}
   if(stop==="pause"&&p.job===job&&!job.pending&&!job.blockedReview){job.detail="Paused. Returned sections are saved.";setStatus(job.detail);}
   running=false;stop=null;render();
   await persist(ctx,p).catch(e=>{if(here(ctx,p))setStatus(e.message);});void balance(ctx);
  }
 }
}
$("pause-job").onclick=()=>{if(running){stop="pause";setStatus("Pausing after the current section.");syncControls();}};
$("resume-job").onclick=guard(runJob);
$("open-flagged-draft").onclick=guard(()=>{
 if(!project.job?.blockedReview||running)return;
 selected=reviewSelection(project);draftReview=true;render();
 $("draft-review").scrollIntoView({block:"nearest"});$("candidate").focus();
});
$("cancel-job").onclick=guard(async()=>{
 const [ctx,p]=requireWorkspace();if(!p.job)return;
 if(running){stop="cancel";setStatus("Cancelling after the current section.");syncControls();return;}
 const pending=p.job.pending;
 if(pending&&!confirm("The earlier request may have used credits. Cancel the remaining queue anyway?"))return;
 p.job=null;render();await persist(ctx,p);if(here(ctx,p))setStatus("Queue cancelled. Returned drafts remain in the novel.");
});
$("forget-request").onclick=guard(async()=>{
 const [ctx,p]=requireWorkspace();if(running||!p.job?.pending)return;
 if(!confirm("This request may already have used credits. Clear its local marker so you can resume with a new request?"))return;
 p.job.spent+=p.job.pending.quote;p.job.pending=null;p.job.needsBudget=true;p.job.detail="Interrupted request cleared, with its quote counted conservatively.";
 await persist(ctx,p);if(here(ctx,p)){syncControls();setStatus("Ready to re-estimate the remaining work.");}
});

function roleIdentity(){
 const role=$("art-role").value;return role==="chapter"?{role,cid:chapter().id}:{role,cid:null};
}
async function normalizedArt(blob){
 if(!["image/png","image/jpeg","image/webp"].includes(blob.type)||blob.size>18_000_000)
  throw Error("Choose a PNG, JPEG or WebP image under 18 MB.");
 const image=await createImageBitmap(blob);
 try{
  const scale=Math.min(1,1400/Math.max(image.width,image.height));
  const cv=document.createElement("canvas");cv.width=Math.max(1,Math.round(image.width*scale));cv.height=Math.max(1,Math.round(image.height*scale));
  const paint=cv.getContext("2d");paint.fillStyle="#fff";paint.fillRect(0,0,cv.width,cv.height);paint.drawImage(image,0,0,cv.width,cv.height);
  const small=await new Promise(r=>cv.toBlob(r,"image/jpeg",.86));
  if(!small||small.size>1_500_000)throw Error("This artwork could not be resized. Try a smaller image.");
  return {blob:small,ratio:cv.width/cv.height};
 }finally{image.close();}
}
async function addArt(ctx,p,blob,name,role,cid){
 if(p.assets.length>=16)throw Error("Novel gallery is full. Remove an image before adding another.");
 const data=await normalizedArt(blob);if(!here(ctx,p))return;
 const id=crypto.randomUUID();p.assets.push({id,name,...data});
 if(role==="cover")p.coverId=id;
 else if(role==="chapter"){const target=p.chapters.find(c=>c.id===cid);if(target)target.imageId=id;}
 p.updated=Date.now();await persist(ctx,p);if(here(ctx,p))renderGallery();
}
for(const id of ["art-role","art-quality","art-prompt"])$(id).addEventListener("input",()=>{imageQuote=null;$("image-estimate").textContent="";syncControls();});
$("art-file").onchange=guard(async()=>{
 const [ctx,p]=requireWorkspace(),file=$("art-file").files[0];if(!file||p.job||artBusy)return;
 const {role,cid}=roleIdentity();artBusy=true;syncControls();
 try{
  await addArt(ctx,p,file,file.name,role,cid);if(here(ctx,p))setStatus("Image added and saved locally.");
 }finally{if(here(ctx,p)){artBusy=false;$("art-file").value="";syncControls();renderGallery();}}
});
$("image-quote").onclick=guard(async()=>{
 const [ctx,p]=requireWorkspace(),prompt=$("art-prompt").value.trim(),quality=$("art-quality").value;
 if(p.job||artBusy||!eligible(artTier(quality)))return;
 if(!prompt)throw Error("Enter an artwork prompt.");
 if(p.assets.length>=16)throw Error("Novel gallery is full. Remove an image first.");
 artBusy=true;syncControls();
 try{
  const prices=await api(ctx,"image-prices");if(!here(ctx,p))return;
  const credits=checkedCredits({credits:prices.prices?.[quality]});
  imageQuote={prompt,quality,credits,...roleIdentity()};$("image-estimate").textContent=fmt(credits)+" Creative Credits";
 }finally{if(here(ctx,p)){artBusy=false;syncControls();}}
});
$("image-send").onclick=guard(async()=>{
 const [ctx,p]=requireWorkspace(),q=imageQuote;
 if(!q||p.job||artBusy||!eligible(artTier(q.quality)))return;
 if(!confirm("Generate one image for the estimated "+fmt(q.credits)+" Creative Credits?"))return;
 imageQuote=null;artBusy=true;syncControls();setStatus("Generating image…");
 try{
  const r=await api(ctx,"images",{body:{prompt:q.prompt,quality:q.quality,requestId:crypto.randomUUID(),maxCredits:q.credits},bytes:true,spending:true});
  if(!here(ctx,p))return;
  await addArt(ctx,p,r.blob,q.role==="cover"?"Generated cover":q.role==="chapter"?"Chapter illustration":"Generated artwork",q.role,q.cid);
  if(here(ctx,p))setStatus("Artwork saved locally"+(r.credits!==null?" · "+fmt(r.credits)+" credits":"")+".");
 }finally{if(here(ctx,p)){artBusy=false;$("image-estimate").textContent="";syncControls();renderGallery();void balance(ctx);}}
});
function dataURL(blob){
 return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error("Could not read the local artwork."));r.readAsDataURL(blob);});
}
function download(filename,blob){
 const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename;a.rel="noopener";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
}
async function exportBook(ext){
 const [ctx,p]=requireWorkspace();if(exporting)return;
 const layout=measuredLayout(p.layout);
 if(["width","height","top","bottom","left","right","size"].some(k=>!Number.isFinite(p.layout[k])))throw Error("Enter valid page sizes, margins and font size.");
 if(p.layout.left+p.layout.right>layout.width-1||p.layout.top+p.layout.bottom>layout.height-1)throw Error("Leave at least one inch of printable width and height after setting margins.");
 const value=structuredClone(p);
 exporting=true;syncControls();setStatus("Preparing "+(ext==="docx"?"Word":"PrincessTG Docs")+" download on this device…");
 try{
  const used=new Set([value.coverId,...value.chapters.map(x=>x.imageId)]);
  const images=new Map(await Promise.all(value.assets.filter(a=>used.has(a.id)).map(async a=>[a.id,{src:await dataURL(a.blob),ratio:a.ratio}])));
  const model=manuscriptModel(value,images);
  const file=(model.title.replace(/[<>:"/\\|?*\x00-\x1f]/g,"_").slice(0,110).replace(/[. ]+$/g,"")||"novel")+"."+ext;
  let blob,warnings=[];
  if(ext==="docx")({blob,warnings}=await makeDocx(model));
  else{
   blob=new Blob([JSON.stringify(model)],{type:"application/x-ptgdoc"});
   if(blob.size>25_000_000)throw Error("This project is above the 25 MB PrincessTG Docs import limit. Remove some artwork or download Word instead.");
  }
  if(!here(ctx,p))return;
  download(file,blob);setStatus("Downloaded "+file+"."+(warnings.length?" "+warnings.join(" "):""));
 }finally{if(here(ctx,p)){exporting=false;syncControls();}}
}
$("export-word").onclick=guard(()=>exportBook("docx"));
$("export-ptg").onclick=guard(()=>exportBook("ptgdoc"));
