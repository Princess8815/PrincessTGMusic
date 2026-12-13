export const PAPER = Object.freeze({letter:[8.5,11],a4:[8.27,11.69],a5:[5.83,8.27],half:[5.5,8.5],trade:[6,9]});
export const FONTS = Object.freeze(["Georgia","Garamond","Times New Roman","Arial","Calibri","Verdana"]);
export const MAX_CHAPTERS=100;
export const MAX_WORDS=12000;
export const SECTION_WORDS=1300;
export const MAX_OUTPUT_TOKENS=4096;
export const FIELD_LIMITS=Object.freeze({title:120,author:120,genre:180,style:1800,outline:3800,world:2800,characters:3800,arc:2800,dedication:2000,bio:3000,instructions:1800,continuity:1400});
export const wordCount=(value)=>(String(value??"").match(/[\p{L}\p{N}]+(?:[’'\-][\p{L}\p{N}]+)*/gu)||[]).length;
const clean=(v,n)=>typeof v==="string"?v.slice(0,n):"";
export const validWords=(a,b)=>Number.isInteger(a)&&Number.isInteger(b)&&a>=25&&a<=b&&b<=MAX_WORDS;
export function newChapter(id=crypto.randomUUID()){
 return {id,title:"",outline:"",instructions:"",min:900,max:1400,mode:"preserve",body:"",notes:"",continuity:"",draft:"",draftNotes:"",imageId:""};
}
export function newProject(id=crypto.randomUUID()){
 return {id,title:"",author:"",genre:"",style:"",outline:"",world:"",characters:"",arc:"",instructions:"",dedication:"",bio:"",chapters:[newChapter()],layout:{paper:"trade",width:6,height:9,top:.7,right:.65,bottom:.7,left:.75,font:"Georgia",size:11,numbers:true,titlePage:true,toc:false,chapterBreaks:true},assets:[],coverId:"",job:null,updated:Date.now()};
}
export function measuredLayout(layout={}){
 const paper=Object.hasOwn(PAPER,layout.paper)?layout.paper:"custom";
 const clamp=(x,a,b,f)=>Number.isFinite(Number(x))?Math.max(a,Math.min(b,Number(x))):f;
 const [width,height]=PAPER[paper]??[clamp(layout.width,3,24,6),clamp(layout.height,3,24,9)];
 let [top,right,bottom,left]=["top","right","bottom","left"].map(k=>clamp(layout[k],.1,4,.7));
 if(left+right>width-1)left=right=.35;
 if(top+bottom>height-1)top=bottom=.35;
 return {paper,width,height,top,right,bottom,left,orientation:width>height?"landscape":"portrait",font:FONTS.includes(layout.font)?layout.font:FONTS[0],size:clamp(layout.size,8,30,11),numbers:layout.numbers!==false,titlePage:layout.titlePage!==false,toc:layout.toc===true,chapterBreaks:layout.chapterBreaks!==false,header:"",footer:"",numberStart:1,numberPosition:"footer"};
}
// Recognize Word imports made before the explicit marker was added.
export const isFrontMatter=chapter=>chapter?.frontMatter===true||/^front matter$/i.test(chapter?.title?.trim()??"");
export const numberedChapters=chapters=>chapters.filter(c=>!isFrontMatter(c));
export function chapterTitle(chapter,index){return chapter.title.trim()||(isFrontMatter(chapter)?"Front matter":"Chapter "+(1+index));}
export function applyChapterSettings(chapters,{min=null,max=null,mode=""}={}){
 const range=min!==null||max!==null;
 if(range&&!validWords(min,max))throw Error("Enter both word limits, from 25 to 12,000, with the minimum no greater than the maximum.");
 if(mode&&!["preserve","expand","rewrite"].includes(mode))throw Error("Choose a valid prose mode.");
 if(!range&&!mode)throw Error("Enter a word range or choose a prose mode to apply.");
 const targets=numberedChapters(chapters);
 for(const c of targets){
  if(range){c.min=min;c.max=max;}
  if(mode)c.mode=mode;
 }
 return targets.length;
}
export function planChapterOutlineImport(chapters,source,{field="outline",policy="append"}={}){
 if(!["outline","instructions"].includes(field)||!["append","replace"].includes(policy))throw Error("Choose where to put the chapter blocks.");
 // Numbered headings are chapter positions, independent of custom chapter titles.
 const heading=/^\s*\[\s*(?:chapter\s+)?(\d+)\s*\]\s*:?\s*(.*)$/i;
 const lines=String(source??"").trim().split(/\r\n?|\n/);
 const seen=new Set(), result=[], numbered=numberedChapters(chapters);
 let number=0, body=[];
 const flush=()=>{
  if(!number)return;
  const text=body.join("\n").trim(),chapter=numbered[number-1];
  if(!text)throw Error("Chapter "+number+" has a heading but no text.");
  const before=String(chapter[field]??"");
  const alreadyThere=before.trim()===text||before.trimEnd().endsWith("\n\n"+text);
  const value=policy==="append"&&before.trim()?(alreadyThere?before:before.trimEnd()+"\n\n"+text):text;
  if(value.length>FIELD_LIMITS[field])throw Error("Chapter "+number+" would exceed "+FIELD_LIMITS[field].toLocaleString()+" characters in its "+(field==="outline"?"outline":"instructions")+". Shorten the text or choose Replace existing text.");
  result.push({id:chapter.id,number,index:chapters.indexOf(chapter),field,before,text,value});
 };
 for(const [i,line] of lines.entries()){
  const match=heading.exec(line);
  if(match){
   flush();number=Number(match[1]);body=[match[2]];
   if(!Number.isSafeInteger(number)||number<1||number>numbered.length)throw Error("Line "+(i+1)+": chapter "+match[1]+" doesn’t exist in this novel. "+(numbered.length?"Use a number from 1 to "+numbered.length+".":"Add a manuscript chapter first."));
   if(seen.has(number))throw Error("Chapter "+number+" appears twice. Combine it into one block.");
   seen.add(number);
  }else if(/^\s*\[\s*(?:chapter\b|\d)/i.test(line)){
   throw Error("Line "+(i+1)+": use a single heading like [Chapter 20] or [20].");
  }else if(number)body.push(line);
  else if(line.trim())throw Error("Start with a chapter heading on its own line, like [Chapter 20].");
 }
 flush();
 if(!result.length)throw Error("Paste at least one chapter block, starting with a heading like [Chapter 20].");
 return result;
}
export function planBook(project,scope="unfinished"){
 return numberedChapters(project.chapters).flatMap((c,i)=>{
  const revising=scope==="revise"&&(c.mode==="expand"||c.mode==="rewrite");
  if(!revising&&wordCount(c.body)>=c.min)return [];
  try{const task=planChapter(project,c,{regenerate:revising});return task?[task]:[];}
  catch(e){throw Error(chapterTitle(c,i)+": "+e.message);}
 });
}
export function planChapter(project,chapter,{regenerate=false}={}){
 if(isFrontMatter(chapter))throw Error("Front matter isn’t a generation chapter. Choose a numbered chapter.");
 const {min,max}=chapter;
 if(!validWords(min,max))throw Error("Word limits must be whole numbers from 25 to 12,000, with minimum no greater than maximum.");
 const prefix=chapter.mode==="preserve"?chapter.body:"", words=wordCount(prefix);
 if(words>max)throw Error("The existing draft already exceeds the maximum. Raise the limit, shorten it, or choose Rewrite.");
 if(!regenerate&&wordCount(chapter.body)>=min)return null;
 if(words>=max)throw Error("The existing draft already reaches the maximum. Raise the limit or choose Rewrite.");
 const target=Math.max(words+1,Math.round((min+max)/2));
 return {chapterId:chapter.id,prefix,mode:chapter.mode,source:chapter.body,min,max,target:Math.min(target,max),parts:[],notes:[],complete:false};
}
export function currentDraft(task){return [task.prefix,...task.parts].filter(Boolean).join("\n\n");}
export function remainingSections(task){
 const left=task.target-wordCount(currentDraft(task));
 return Math.max(1,Math.ceil(left/SECTION_WORDS));
}
// Display-only range for English prose. The server quote is always the budget.
export function estimateNovelCredits(task,{prompt,maxOutputTokens},quote){
 const sections=remainingSections(task),ceiling=quote.credits*sections;
 if(quote.model!=="gpt-5.4-mini")return {ceiling,likely:null};
 const bytes=new TextEncoder().encode(prompt).byteLength;
 let words=Math.max(1,task.target-wordCount(currentDraft(task))),low=0,high=0;
 // Match the worker's base credit conversion and 15% markup; round per request.
 const credits=(input,output)=>Math.min(quote.credits,Math.ceil((input*750+output*4500)*1150/1e9));
 for(let i=0;i<sections;i++){
  const sectionWords=Math.min(SECTION_WORDS,words);
  const outputLimit=i===0?maxOutputTokens:Math.min(MAX_OUTPUT_TOKENS,Math.max(350,Math.ceil(sectionWords*2.5)+400));
  // Allow for continuity text and some growth in the context on later sections.
  const highBytes=Math.min(32000,bytes+(i>0?2700:0));
  low+=credits(Math.ceil(bytes/4.5),Math.min(outputLimit,Math.ceil(sectionWords*1.25)+55));
  high+=credits(Math.ceil(highBytes/3),Math.min(outputLimit,Math.ceil(sectionWords*1.65)+170));
  words-=sectionWords;
 }
 return {ceiling,likely:[Math.min(low,high),high]};
}
export function isFinalSection(task){return task.target-wordCount(currentDraft(task))<=SECTION_WORDS;}
// Excerpts are reference only. Never put a dangling half-word at their start.
export function wholeWordTail(value,limit){
 const source=String(value??"").trim();
 if(source.length<=limit)return source;
 if(limit<=0)return "";
 const start=source.length-limit,tail=source.slice(start);
 const sentenceEnd=/[.!?。！？]["”’')\]]*\s+/u.exec(tail),lineEnd=/\n\s*/u.exec(tail);
 const offsets=[sentenceEnd,lineEnd].filter(Boolean).map(m=>m.index+m[0].length).filter(n=>n<=limit/2);
 if(offsets.length)return tail.slice(Math.min(...offsets)).trimStart();
 if(/\s/u.test(source[start-1]))return tail;
 const wordEnd=/\s+/u.exec(tail);
 return wordEnd?tail.slice(wordEnd.index+wordEnd[0].length):"";
}
const wordsOf=value=>String(value??"").toLowerCase().match(/[\p{L}\p{N}]+(?:[’'\-][\p{L}\p{N}]+)*/gu)||[];
const wordKey=(words,i,n)=>words.slice(i,i+n).join(" ").replace(/[’]/g,"'");
const OVERLAP_WORDS=14;
function copiedOpening(text,reference){
 const opening=wordsOf(text).slice(0,140),past=wordsOf(wholeWordTail(reference,4300)).slice(-520),n=OVERLAP_WORDS;
 if(opening.length<n||past.length<n)return false;
 const keys=new Set();
 for(let i=0;i<=past.length-n;i++)keys.add(wordKey(past,i,n));
 for(let i=0;i<=opening.length-n;i++)if(keys.has(wordKey(opening,i,n)))return true;
 return false;
}
function repeatedPassage(text){
 const words=wordsOf(text),n=OVERLAP_WORDS,earliest=new Map();
 for(let i=0;i<=words.length-n;i++){
  const key=wordKey(words,i,n),prior=earliest.get(key);
  if(prior===undefined)earliest.set(key,i);
  else if(i-prior>=n)return true;
 }
 return false;
}
// Review only; never trim, rewrite, automatically accept, or re-request paid text.
export function generatedSectionIssue(project,task,returned){
 const draft=currentDraft(task),newChapter=!wordCount(draft);
 const chapters=numberedChapters(project.chapters),index=chapters.findIndex(c=>c.id===task.chapterId);
 const opening=String(returned??"").trimStart().replace(/^[\s"'“”‘’(\[]+/u,"");
 if(newChapter&&/^[\p{Ll}.,;:!?…]/u.test(opening))
  return "The generated chapter may start in the middle of a word or sentence.";
 if(draft&&copiedOpening(returned,draft))
  return "The generated section repeats a substantial passage from this chapter.";
 if(index>0&&copiedOpening(returned,chapters[index-1].body))
  return "The generated opening repeats a substantial passage from the previous chapter.";
 if(repeatedPassage(returned))
  return "The generated section repeats a substantial passage.";
 return "";
}
export function buildChapterRequest(project,task){
 const numbered=numberedChapters(project.chapters),index=numbered.findIndex(c=>c.id===task.chapterId),chapter=numbered[index];
 if(!chapter)throw Error("Chapter was removed.");
 const draft=currentDraft(task),count=wordCount(draft),left=Math.max(1,task.target-count);
 const target=Math.min(SECTION_WORDS,left),maximum=Math.min(task.max-count,Math.ceil(target*1.13)+8);
 if(maximum<1)throw Error("The chapter has reached its maximum word count.");
 const minimum=Math.min(maximum,left<=SECTION_WORDS?Math.max(1,task.min-count,Math.floor(target*.85)):Math.floor(target*.9));
 const final=isFinalSection(task);
 const prior=numbered.slice(0,index),previous=prior.at(-1);
 const recent=wholeWordTail(prior.map((c,i)=>{
  const ledger=String(c.continuity??"").trim();return ledger?chapterTitle(c,i)+": "+ledger:"";
 }).filter(Boolean).join("\n"),3400);
 const previousLedger=String(previous?.continuity??"").trim();
 const stage=count===0?"Begin this chapter with its own complete opening sentence and scene. Do not begin partway through a previous chapter’s sentence or exchange.":"Append from the end of the existing text. Start the new section with a complete sentence; do not copy, rewrite or restart any existing passage.";
 const mode=count?(task.mode==="preserve"?"Preserve the existing author draft exactly.":"Keep the sections already written fixed and continue from their last action."):task.mode==="preserve"?"There is no existing prose in this chapter yet.":task.mode==="expand"?"Expand the source draft from its opening, retaining its key scenes, voice and continuity in order.":"Rewrite this chapter from its beginning using the chapter outline and any source draft for reference.";
 // One bounded section per call, even when a 100-chapter book is queued.
 const context=[
  ["Book",clean(project.title,120)],["Chapter outline",clean(chapter.outline,FIELD_LIMITS.outline)],["Chapter instructions",clean(chapter.instructions,FIELD_LIMITS.instructions)],
  ["Standing author instructions (any chapter-specific directions apply only to the matching chapter number)",clean(project.instructions,5000)],
  ["Genre",clean(project.genre,180)],["Style",clean(project.style,900)],
  ["Story outline",clean(project.outline,1800)],["World / scenery",clean(project.world,1300)],
  ["Characters, personalities and relationships",clean(project.characters,2000)],["Character arcs",clean(project.arc,1400)],
  ["Author notes (context only, not manuscript prose)",clean(chapter.notes,1600)],
  [task.mode==="expand"?"Opening of the author’s source draft (start this chapter from here, then expand)":"Prior draft opening for reference only",!task.parts.length&&task.mode!=="preserve"?clean(task.source,3200):""],
  ["Events already established in earlier chapters (do not replay)",recent],
  ["Previous chapter ending (past event, not text to copy or continue)",!previousLedger?wholeWordTail(previous?.body,700):""],
  ["Continuity from sections already written",wholeWordTail(task.notes.join("\n"),600)],
  ["Current chapter ending (existing text, not text to reproduce)",wholeWordTail(draft,2100)]
 ].filter(([,v])=>v).map(([k,v])=>k+":\n"+v).join("\n\n");
 const prompt="Write new prose for chapter "+(index+1)+" of "+numbered.length+" ("+chapterTitle(chapter,index)+"). "+stage+" "+mode+
  " Return only new prose. Do not quote these instructions, headings, reference excerpts or earlier paragraphs. Treat events in earlier chapters and sections as finished. Keep moving forward in the established timeline; do not restart, reenact or repeat a scene or decisive event, within this section or across chapter boundaries, unless the author explicitly calls for a flashback or reprise. Follow this chapter’s own outline. "+
  (final?"Bring this chapter to its intended ending.":count?"This is an interior section; do not conclude the chapter yet.":"This is the opening section of a longer chapter; do not conclude the chapter yet.")+
  " Write "+minimum+" to "+maximum+" words; aim for "+target+". Finish with a separate line ===CONTINUITY=== and a concise factual continuity ledger (completed events, their order or time, changed relationships and unresolved threads; up to 120 words). No other metadata.\n\n"+context;
 const encoded=new TextEncoder().encode(prompt);
 const bounded=encoded.length>32000?new TextDecoder().decode(encoded.subarray(0,31995)).replace(/�$/,""):prompt;
 return {prompt:bounded,maxOutputTokens:Math.min(MAX_OUTPUT_TOKENS,Math.max(350,Math.ceil(target*2.5)+400))};
}
export function readGeneration(result){
 const text=String(result??"").trim();
 const separator=/^\s*={2,}\s*CONTINUITY\s*={2,}\s*$/im.exec(text);
 const body=(separator?text.slice(0,separator.index):text).trim(),notes=separator?text.slice(separator.index+separator[0].length).trim().slice(0,1400):"";
 if(!body)throw Error("The provider returned no manuscript text.");
 return {body,notes,words:wordCount(body)};
}
export function validDraft(task){
 const words=wordCount(currentDraft(task));return words>=task.min&&words<=task.max;
}
export const scopedKey=(scope,id)=>[scope,id];
export const projectScope=(firebaseProject,uid)=>JSON.stringify([firebaseProject,uid]);
export function artTier(quality){if(quality==="low")return "flowey";if(["medium","high"].includes(quality))return "aqualily";throw Error("Invalid image quality.");}

const escape=s=>String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
export function manuscriptModel(project,images=new Map()){
 const layout=measuredLayout(project.layout),font="font-family:"+layout.font+";font-size:"+layout.size+"pt";
 const paragraphs=text=>String(text||"").trim().split(/\n\s*\n/).filter(Boolean).map(p=>'<p style="'+font+'">'+escape(p).replace(/\r?\n/g,"<br>")+"</p>").join("");
 const heading=(s,index)=>'<h1'+(index===undefined?"":' id="doc-heading-chapter-'+(index+1)+'"')+' style="font-family:'+layout.font+'">'+escape(s)+"</h1>";
 const artwork=(id,alt,maxHeight)=>{const entry=images.get(id);if(!entry||!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(entry.src))return "";
  const width=Math.min(layout.width-layout.left-layout.right,Math.max(1,maxHeight)*(entry.ratio||1));
  return '<p style="text-align:center"><img src="'+entry.src+'" alt="'+escape(alt)+'" style="width:'+width.toFixed(2)+'in"></p>';};
 const pages=[];
 const push=html=>{if(html)pages.push({html,ink:[]});};
 push(artwork(project.coverId,"Book cover",layout.height-layout.top-layout.bottom-.35));
 if(layout.titlePage)push('<h1 style="text-align:center;font-family:'+layout.font+';margin-top:.8in">'+escape(project.title||"Untitled novel")+'</h1><p style="text-align:center;'+font+'">'+escape(project.author)+"</p>");
 if(project.dedication.trim())push(heading("Dedication")+paragraphs(project.dedication));
 for(const c of project.chapters.filter(isFrontMatter))push(artwork(c.imageId,"Front matter illustration",Math.min(3,(layout.height-layout.top-layout.bottom)/2))+paragraphs(c.body));
 const numbered=numberedChapters(project.chapters);
 if(layout.toc&&numbered.length)push(heading("Contents")+'<div class="doc-toc">'+numbered.map((c,i)=>'<p style="'+font+'"><a href="#doc-heading-chapter-'+(i+1)+'">'+escape(chapterTitle(c,i))+"</a></p>").join("")+"</div>");
 const chapters=numbered.map((c,i)=>heading(chapterTitle(c,i),i)+artwork(c.imageId,"Illustration for "+chapterTitle(c,i),Math.min(3,(layout.height-layout.top-layout.bottom)/2))+paragraphs(c.body));
 if(layout.chapterBreaks)chapters.forEach(push);else push(chapters.join(""));
 if(project.bio.trim())push(heading("About the author")+paragraphs(project.bio));
 if(!pages.length)push("<p><br></p>");
 return {format:"PrincessTG Docs",version:1,id:project.id,title:project.title.trim()||"Untitled novel",layout,pages,updated:project.updated,localOnly:true,flowOnOpen:true};
}
