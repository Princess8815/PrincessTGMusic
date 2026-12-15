
import {
 MODEL_IDS,MIX_RATE,editsDefault,settings,readPronunciations,spokenText,takeKey,normalizeEdits,splitEdits,moveRow,editedWav
} from "./member-flowey-core.mjs";

const PAID=new Set(["flowey","aqualily","marina"]);
const cap=1000,cacheBytes=30_000_000;
const storageKey=(uid,scope="")=>"ptg-member-flowey-v1:"+uid+(scope?":"+scope:"");
export function mountMemberFlowey(container,{getContext,generate,loadSong,loadBed,attemptsRemaining,status=()=>{},onChange=()=>{}}){
 if(!container||typeof getContext!=="function"||typeof generate!=="function")throw Error("Flowey editor requires a container, member context, and generation adapter.");
 const root=container.ownerDocument??document;
 const node=(tag,text)=>{const el=root.createElement(tag);if(text!=null)el.textContent=text;return el;};
 const label=(text,input)=>{const el=node("label");el.append(node("span",text),input);return el;};
 let version=0,scope="",rows=[],busy=false,options=settings(),terms=[],casts={},activeCast="",aliases={},normalize=false,duck=false,nextId=1,previewURL="",cache=new Map(),cachedBytes=0;
 const context=()=>getContext()??{};
 const keyScope=ctx=>ctx.uid?String(ctx.uid)+"\0"+String(ctx.workspaceId??""):"";
 const active=ctx=>!!ctx.uid&&PAID.has(ctx.tier);
 const report=message=>{messageBox.textContent=message;status(message);};
 const messageBox=node("p");messageBox.setAttribute("role","status");
 const audio=node("audio");audio.controls=true;audio.hidden=true;
 const download=node("a","Download edited WAV");download.hidden=true;download.download="starlight-edited-script.wav";
 const body=node("div");container.classList.add("member-flowey");
 container.replaceChildren(body,messageBox,audio,download);
 const resetPreview=()=>{if(previewURL)URL.revokeObjectURL(previewURL);previewURL="";audio.pause();audio.removeAttribute("src");audio.hidden=true;download.hidden=true;download.removeAttribute("href");};
 function reset(){
  version++;scope="";rows=[];cache=new Map();cachedBytes=0;busy=false;options=settings();terms=[];casts={};aliases={};activeCast="";normalize=false;duck=false;
  resetPreview();body.replaceChildren();messageBox.textContent="";container.hidden=true;
 }
 function assertScope(expected){
  const ctx=context();
  if(expected!==version||!active(ctx)||keyScope(ctx)!==scope)throw Error("Voice Studio sign-in changed. Reopen the editor.");
  return ctx;
 }
 function readStore(ctx){
  try{
   const state=JSON.parse(localStorage.getItem(storageKey(ctx.uid,ctx.workspaceId))||"{}");
   const entries=Object.entries(state.casts??{}).slice(0,30).filter(([n,v])=>n.trim()&&n.length<=60&&v&&typeof v==="object"&&Array.isArray(v.aliases));
   casts=Object.fromEntries(entries);
   activeCast=Object.hasOwn(casts,state.activeCast)?state.activeCast:"";
   if(activeCast)restoreCast(activeCast);
  }catch{casts={};activeCast="";aliases={};terms=[];}
 }
 function writeStore(){
  const ctx=assertScope(version);
  try{localStorage.setItem(storageKey(ctx.uid,ctx.workspaceId),JSON.stringify({casts,activeCast}));}
  catch{throw Error("Couldn’t save casts in this browser.");}
 }
 function restoreCast(name){
  activeCast=name;
  const set=Object.hasOwn(casts,name)?casts[name]:null;
  aliases=Object.fromEntries((set?.aliases??[]).filter(x=>Array.isArray(x)&&typeof x[0]==="string"&&typeof x[1]==="string").slice(0,30));
  terms=readPronunciations(String(set?.pronunciation??"").slice(0,8000));
 }
 function capture(){
  const ctx=context(),fresh=keyScope(ctx);
  if(!active(ctx)){if(scope)reset();return null;}
  if(scope!==fresh){reset();scope=fresh;readStore(ctx);}
  container.hidden=false;return ctx;
 }
 const cacheKey=(part,opts=options)=>takeKey(part,opts,terms);
 function findTake(k){return cache.get(k)?.at(-1)??null;}
 function getCached(part,opts=options){return capture()?findTake(cacheKey(part,opts))?.blob??null:null;}
 function addTake(part,blob,opts=options){
  if(!(blob instanceof Blob)||!blob.size||blob.size>2_500_000)throw Error("The generated take is missing or too large.");
  const key=cacheKey(part,opts),pile=cache.get(key)??[],take={id:String(nextId++),key,blob};
  while(pile.length>=4)cachedBytes-=pile.shift().blob.size;
  pile.push(take);cachedBytes+=blob.size;cache.delete(key);cache.set(key,pile);
  while(cachedBytes>cacheBytes&&cache.size>1){const first=cache.keys().next().value;for(const t of cache.get(first))cachedBytes-=t.blob.size;cache.delete(first);}
  return take;
 }
 function remember(part,blob,opts=options){if(!capture())return null;return addTake(part,blob,opts);}
 function resolveAliases(voices=context().voices??[]){
  if(!capture())return [...voices];
  const existing=new Set(voices.map(v=>String(v.name).trim().toLowerCase()));
  return [...voices,...Object.entries(aliases).flatMap(([name,id])=>voices.some(v=>v.id===id)&&!existing.has(name.toLowerCase())?[{id,name}]:[])];
 }
 function rowSelection(row){
  return row.takes.find(t=>t.id===row.selected)??null;
 }
 function linkTake(row,take){if(!row.takes.some(t=>t.id===take.id))row.takes=[...row.takes,take].slice(-4);row.selected=take.id;}
 function prepareRow(part,prior){
  const row=prior??{id:String(nextId++),edits:{...editsDefault},takes:[],selected:"",options:{...options}};
  const result={...row,...part,id:row.id,partId:part.id,options:row.options};
  if(part.type==="speech"&&!rowSelection(result)){
   const cached=findTake(cacheKey(result,result.options));if(cached)linkTake(result,cached);
  }
  return result;
 }
 function load(parts){
  if(!capture())return false;
  if(busy)throw Error("Wait for the current edit to finish.");
  if(!Array.isArray(parts)||parts.length>50)throw Error("The editor can load up to 50 clips.");
  const prior=[...rows];
  rows=parts.map(part=>{
   const j=prior.findIndex(r=>r.type===part.type&&(part.type==="speech"?r.voiceId===part.voiceId&&r.text===part.text:r.partId===part.id));
   return prepareRow(part,j<0?null:prior.splice(j,1)[0]);
  });
  resetPreview();render();onChange(getState());return true;
 }
 async function generateRow(row,{force=false,expected=version}={}){
  const ctx=assertScope(expected),opts=settings(row.options),text=spokenText(row.text,terms).trim();
  if(!ctx.voices?.some(v=>v.id===row.voiceId))throw Error("Select a voice from your connected workspace.");
  if(!text||[...text].length>cap)throw Error("Use up to 1,000 spoken characters per line.");
  const selected=rowSelection(row),key=cacheKey(row,opts),hit=!force?(selected?.key===key?selected:findTake(key)):null;
  if(hit){linkTake(row,hit);return {reused:true,blob:hit.blob};}
  const blob=await generate({voiceId:row.voiceId,text,...opts,signal:undefined});
  assertScope(expected);
  const take=addTake(row,blob,opts);linkTake(row,take);
  return {reused:false,blob};
 }
 function needsGeneration(row){return row.type==="speech"&&rowSelection(row)?.key!==cacheKey(row,row.options)&&!findTake(cacheKey(row,row.options));}
 async function generateAll({maxAttempts=Infinity}={}){
  const expected=version;assertScope(expected);
  const missing=rows.filter(needsGeneration),distinct=new Set(missing.map(r=>cacheKey(r,r.options))).size;
  const remaining=typeof attemptsRemaining==="function"?await attemptsRemaining():maxAttempts;
  assertScope(expected);
  if(distinct>remaining)throw Error("Not enough generation attempts remain for the missing lines.");
  // Resolve the entire queue before the first billed call.
  const ctx=context();
  for(const row of rows.filter(x=>x.type==="speech")){
   if(!ctx.voices?.some(v=>v.id===row.voiceId))throw Error("Select a workspace voice for every spoken line.");
   const spoken=spokenText(row.text,terms).trim();
   if(!spoken||[...spoken].length>cap)throw Error("Use up to 1,000 spoken characters per line.");
  }
  let reused=0,created=0;
  for(const row of rows.filter(r=>r.type==="speech")){const r=await generateRow(row,{expected});r.reused?reused++:created++;}
  return {reused,created};
 }
 async function decode(blob){
  if(!(blob instanceof Blob)||!blob.size)throw Error("A local clip is missing.");
  try{return await new OfflineAudioContext(2,1,MIX_RATE).decodeAudioData(await blob.arrayBuffer());}
  catch{throw Error("This browser couldn’t decode an audio clip.");}
 }
 async function buffered(row,expected){
  let blob;
  if(row.type==="speech"){
   const take=rowSelection(row);
   if(!take)throw Error("Generate and select a take for every spoken line.");
   if(take.key!==cacheKey(row,row.options)&&!row.useOld)throw Error("A spoken line changed. Regenerate it or explicitly select a previous take.");
   blob=take.blob;
  }else blob=row.blob??(await loadSong?.(row.partId))?.blob;
  assertScope(expected);
  const buffer=await decode(blob);
  assertScope(expected);return {type:row.type,buffer,edits:row.edits};
 }
 async function exportWav({selected,includeBed=true}={}){
  const expected=version;assertScope(expected);const chosen=selected?[selected]:rows,entries=[];
  // Avoid holding an unbounded sequence of decoded clips in memory.
  let frames=0;
  for(const row of chosen){
   const e=await buffered(row,expected);frames+=e.buffer.length;
   if(frames>MIX_RATE*600)throw Error("Use less than ten minutes of source audio in one edit.");
   entries.push(e);
  }
  const bedFile=includeBed&&loadBed?await loadBed():null,bed=bedFile?.blob?await decode(bedFile.blob):null;
  assertScope(expected);
  return {blob:editedWav(entries,{normalize,duck,bed,bedGain:bedFile?.gain}),attribution:entries.length&&bedFile?.attribution?[...bedFile.attribution]:[]};
 }
 function getState(){return {options:{...options},pronunciations:terms.map(x=>[...x]),casts:Object.keys(casts),aliases:{...aliases},rows:rows.map(r=>({
  type:r.type,id:r.id,partId:r.partId,title:r.title,voiceId:r.voiceId,text:r.text,edits:{...r.edits},options:{...r.options},selected:r.selected,selectedBlob:rowSelection(r)?.blob??null
 }))};}
 function button(text,fn,disable=false){
  const b=node("button",text);b.type="button";b.disabled=busy||disable;
  b.addEventListener("click",async()=>{
   if(busy)return;
   const expected=version;
   try{assertScope(expected);busy=true;render();await fn(expected);}
   catch(e){if(expected===version)report(e?.message||"This edit couldn’t be completed.");}
   finally{if(expected===version){busy=false;render();onChange(getState());}}
  });return b;
 }
 function select(choices,value){
  const el=node("select");
  for(const [id,name] of choices){const opt=node("option",name);opt.value=id;el.append(opt);}
  el.value=value;return el;
 }
 function field(value,{min,max,step,type="number"}={}){
  const el=node("input");el.type=type;el.value=value??"";
  if(min!=null)el.min=min;if(max!=null)el.max=max;if(step!=null)el.step=step;
  return el;
 }
 function group(...items){const el=node("div");el.className="row";el.append(...items);return el;}
 function showSample(result){
  resetPreview();previewURL=URL.createObjectURL(result.blob);audio.src=previewURL;audio.hidden=false;download.href=previewURL;download.hidden=false;
  void audio.play().catch(()=>{});
 }
 function renderCasts(){
  const block=node("details"),summary=node("summary","Character casts and pronunciations");block.append(summary);
  if(busy){block.append(node("p","Finish the current edit first."));return block;}
  const castNames=Object.keys(casts),castPick=select([["","Start a new cast"],...castNames.map(x=>[x,x])],activeCast),title=field(activeCast,{type:"text"});
  title.maxLength=60;castPick.onchange=()=>{restoreCast(castPick.value);render();};
  const alias=field("",{type:"text"});alias.maxLength=60;
  const pairs=(context().voices??[]).map(v=>[v.id,v.name]),voice=select(pairs,pairs[0]?.[0]);
  const pronunciation=node("textarea");pronunciation.rows=4;pronunciation.maxLength=8000;
  pronunciation.placeholder="Aqualily = AH-qua-lily";pronunciation.value=terms.map(([a,b])=>a+" = "+b).join("\n");
  pronunciation.onchange=()=>{try{terms=readPronunciations(pronunciation.value);resetPreview();}catch(e){report(e.message);}};
  const pending={...aliases};
  const putAlias=()=>{
   const a=alias.value.replace(/[\[\]\r\n]/g," ").trim();
   if(!a||!pairs.some(([id])=>id===voice.value))throw Error("Enter a speaker alias and select a workspace voice.");
   if(pairs.some(([,name])=>name.trim().toLowerCase()===a.toLowerCase()))throw Error("That alias matches an existing voice name.");
   const exists=Object.keys(pending).find(n=>n.toLowerCase()===a.toLowerCase());
   if(!exists&&Object.keys(pending).length>=30)throw Error("Use up to 30 aliases per cast.");
   if(exists)delete pending[exists];Object.defineProperty(pending,a,{value:voice.value,enumerable:true,configurable:true,writable:true});
   aliases={...pending};report("Alias added. Save this cast to keep it on this device.");
  };
  const list=node("ul");
  for(const [a,id] of Object.entries(aliases)){
   const line=node("li",a+" → "+(pairs.find(([k])=>k===id)?.[1]??"voice no longer available"));
   line.append(" ",button("Remove",()=>{delete aliases[a];}));list.append(line);
  }
  block.append(label("Saved cast",castPick),group(label("Cast name",title),label("New speaker alias",alias),label("Workspace voice",voice),
   button("Add alias",putAlias)),list,label("Pronunciation replacements",pronunciation),
   group(button("Save cast",()=>{
    const name=title.value.trim();if(!name)throw Error("Name your cast first.");
    if(!Object.hasOwn(casts,name)&&castNames.length>=30)throw Error("This device already has 30 casts.");
    terms=readPronunciations(pronunciation.value);
    Object.defineProperty(casts,name,{value:{aliases:Object.entries(aliases),pronunciation:pronunciation.value},enumerable:true,configurable:true,writable:true});
    activeCast=name;writeStore();report("Cast saved on this device.");
   }),button("Delete saved cast",()=>{delete casts[activeCast];activeCast="";writeStore();report("Cast removed from this device.");},!activeCast)));
  return block;
 }
 function renderRow(row,index){
  const card=node("article");card.className="member-flowey-clip";
  const name=node("h3",String(index+1)+". "+(row.type==="speech"?"Spoken line":row.title||"Local song"));card.append(name);
  const edit=(key,value)=>{row.edits={...row.edits,[key]:value};resetPreview();};
  if(row.type==="speech"){
   const text=node("textarea");text.rows=2;text.maxLength=cap;text.value=row.text;
   text.onchange=()=>{row.text=text.value;row.useOld=false;resetPreview();};
   const voices=(context().voices??[]).map(v=>[v.id,v.name]),voice=select(voices,row.voiceId);
   voice.onchange=()=>{row.voiceId=voice.value;row.useOld=false;resetPreview();};
   const model=select(MODEL_IDS,row.options.modelId);
   model.onchange=()=>{row.options=settings({...row.options,modelId:model.value});row.useOld=false;resetPreview();};
   const set=(name,min,max,step)=>{const el=field(row.options[name],{min,max,step});el.onchange=()=>{row.options=settings({...row.options,[name]:el.valueAsNumber});row.useOld=false;resetPreview();};return el;};
   const chosen=rowSelection(row),take=select([["","No take selected"],...row.takes.map((t,i)=>[t.id,"Take "+(i+1)+(t.key===cacheKey(row,row.options)?"":" · earlier text/settings")])],row.selected);
   take.onchange=()=>{row.selected=take.value;row.useOld=!!take.value;resetPreview();};
   const btn=button(chosen?"Regenerate this line":"Generate this line",async expected=>{
    const r=await generateRow(row,{force:!!chosen,expected});report(r.reused?"Reused the saved take.":"New take ready for this line.");
   });
   card.append(label("Dialogue",text),group(label("Voice",voice),label("Model",model),label("Pace",set("pace",.7,1.2,.05)),
    label("Stability",set("stability",0,1,.05)),label("Style",set("style",0,1,.05))),
    group(label("Choose a take",take),btn,button("Listen to selected take",()=>{
     const curr=rowSelection(row);if(!curr)throw Error("Select a take first.");showSample({blob:curr.blob});download.hidden=true;
    },!chosen)));
  }
  const detail=node("details");detail.append(node("summary","Trim, fades, and spacing"));
  const controls=[["start","Trim from (s)",0,600,.01],["end","Trim to (s)",0,600,.01],["fadeIn","Fade in (s)",0,30,.01],["fadeOut","Fade out (s)",0,30,.01],["gain","Volume (×)",0,2,.05],["gap","Pause after (s)",0,30,.01]];
  detail.append(group(...controls.map(([key,title,min,max,step])=>{const e=field(row.edits[key],{min,max,step});e.onchange=()=>edit(key,Number.isFinite(e.valueAsNumber)?e.valueAsNumber:null);return label(title,e);})));
  const split=field("",{min:0,max:600,step:.01});
  detail.append(group(label("Split at source time (s)",split),button("Split clip",async expected=>{
   const e=await buffered(row,expected),[left,right]=splitEdits(row.edits,split.valueAsNumber,e.buffer.length/MIX_RATE);
   const to=rows.indexOf(row);row.edits=left;rows.splice(to+1,0,{...row,id:String(nextId++),edits:right,takes:[...row.takes]});resetPreview();
  },rows.length>=50)));
  card.append(detail,group(button("Move up",()=>{rows=moveRow(rows,index,-1);resetPreview();},index===0),button("Move down",()=>{rows=moveRow(rows,index,1);resetPreview();},index===rows.length-1),
   button("Preview selected edit",async()=>{showSample(await exportWav({selected:row,includeBed:false}));download.hidden=true;}),button("Remove clip",()=>{rows=rows.filter(r=>r.id!==row.id);resetPreview();})));
  return card;
 }
 function render(){
  if(!scope)return;
  const previousOpen=[...body.querySelectorAll("details")].map(el=>el.open);
  const top=node("h2","Flowey editing tools");
  const desc=node("p","Edit one line without replacing the rest. Takes and edits stay in this tab; saved casts stay on this device.");
  body.replaceChildren(top,desc,renderCasts());
  if(rows.length){
   const total=rows.filter(r=>r.type==="speech").length,need=new Set(rows.filter(needsGeneration).map(r=>cacheKey(r,r.options))).size;
   body.append(node("p",rows.length+" clips · "+total+" spoken lines · "+need+" new takes needed"));
   const normal=field("",{type:"checkbox"});normal.checked=normalize;normal.onchange=()=>{normalize=normal.checked;resetPreview();};
   const bedDuck=field("",{type:"checkbox"});bedDuck.checked=duck;bedDuck.onchange=()=>{duck=bedDuck.checked;resetPreview();};
   body.append(group(label("Even out dialogue volume",normal),...(loadBed?[label("Lower background under speech",bedDuck)]:[]),
    button("Generate missing takes",async()=>{const r=await generateAll();report(r.created+" generated; "+r.reused+" reused.");},!total),
    button("Preview edited script",async()=>{const result=await exportWav();const protectedBlob=result.attribution.length&&loadBed?(await import("./member-music-credit.mjs")).withPrincessTGMusicCredit:null;
     if(protectedBlob)result.blob=await protectedBlob(result.blob,result.attribution);
     showSample(result);report("Edited WAV is ready.");})));
   if(!busy)for(const [i,row] of rows.entries())body.append(renderRow(row,i));
  }else body.append(node("p","Load your script to start editing clips."));
  if(busy)body.append(node("p","Working…"));
  [...body.querySelectorAll("details")].forEach((el,i)=>{if(previousOpen[i])el.open=true;});
 }
 function refresh(){if(!capture())return false;render();return true;}
 return {load,reset,refresh,generateAll,exportWav,resolveAliases,getState,cacheKey,getCached,remember};
}

