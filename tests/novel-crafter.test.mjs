import test from "node:test";
import assert from "node:assert/strict";
import {
 applyChapterSettings,artTier,buildChapterRequest,currentDraft,estimateNovelCredits,generatedSectionIssue,isFinalSection,manuscriptModel,measuredLayout,newChapter,
 newProject,planBook,planChapter,planChapterOutlineImport,projectScope,readGeneration,remainingSections,scopedKey,validDraft,validWords,wholeWordTail,wordCount
} from "../script/novel-core.mjs";
import {isLocalNovelWord,LOCAL_NOVEL_MARKER,zipStore} from "../script/docs-word-export.js";

test("word count handles contractions, hyphenation, accented and non-Latin prose",()=>{
 assert.equal(wordCount("She’s a well-known author. Café, 日本語!"),6);
 assert.equal(wordCount("… —"),0);
 assert.equal(validWords(45,44),false);
 assert.equal(validWords(25,12000),true);
 assert.equal(validWords(25,12001),false);
});
test("chapter jobs preserve author prose and skip already complete chapters",()=>{
 const p=newProject(),c=p.chapters[0];
 Object.assign(c,{body:"Original prose, exactly.",min:25,max:120,outline:"An earned revelation"});
 const task=planChapter(p,c);
 const q=buildChapterRequest(p,task);
 assert.equal(task.prefix,c.body);
 assert.match(q.prompt,/Original prose, exactly\./);
 assert.match(q.prompt,/An earned revelation/);
 assert.ok(q.maxOutputTokens>=64&&q.maxOutputTokens<=4096);
 task.parts.push("fresh ".repeat(25).trim());assert.ok(validDraft(task));
 assert.ok(currentDraft(task).startsWith(c.body+"\n\n"));
 c.body="word ".repeat(90);
 assert.equal(planChapter(p,c),null);
 c.mode="rewrite";
 assert.equal(planChapter(p,c,{regenerate:true}).prefix,"");
});
test("full-length chapters are externally billed section by section, with prior continuity",()=>{
 const p=newProject();p.chapters[0].title="The bridge";p.chapters[0].continuity="Tessa knows who took the key.";
 p.chapters[0].body="She watched the floodwater go under the bridge.";
 const c=newChapter();p.chapters.push(c);Object.assign(c,{min:8000,max:10000});
 const task=planChapter(p,c);
 assert.ok(remainingSections(task)>5);
 const req=buildChapterRequest(p,task);
 assert.match(req.prompt,/opening section of a longer chapter/);
 assert.match(req.prompt,/Tessa knows who took the key\./);
 assert.doesNotMatch(req.prompt,/watched the floodwater/);
 p.chapters[0].continuity="";
 assert.match(buildChapterRequest(p,task).prompt,/watched the floodwater/);
 const response=readGeneration("The lantern did not flicker.\n\n===CONTINUITY===\nA hidden survivor appeared.");
 assert.equal(response.body,"The lantern did not flicker.");
 assert.equal(response.notes,"A hidden survivor appeared.");
 assert.equal(response.words,5);
 for(const key of ["characters","outline","world","arc","style","instructions"])p[key]="🐲".repeat(3000);
 c.outline="🧊".repeat(2800);c.instructions="🧊".repeat(1800);
 assert.ok(new TextEncoder().encode(buildChapterRequest(p,task).prompt).byteLength<=32000);
});
test("PTG document stays local and contains an escaped continuous full-length manuscript",()=>{
 const p=newProject();Object.assign(p,{title:"The <Flood>",author:"Tessa",dedication:"For <friends>",bio:"A storyteller"});
 const fixture="She opened the old wooden door and stepped inside. ";
 p.chapters=Array.from({length:55},(_,i)=>Object.assign(newChapter(),{title:"Chapter "+(i+1),body:fixture.repeat(220)+ "\n\nEnd of chapter "+(i+1)}));
 p.layout.toc=true;p.layout.paper="a5";
 let value=manuscriptModel(p);
 assert.ok(value.localOnly&&value.flowOnOpen);assert.equal(value.format,"PrincessTG Docs");
 assert.deepEqual([value.layout.width,value.layout.height],[5.83,8.27]);
 assert.equal(value.pages.length,59);assert.match(value.pages[0].html,/&lt;Flood&gt;/);
 assert.match(value.pages[2].html,/#doc-heading-chapter-55/);
 assert.match(value.pages.at(-2).html,/End of chapter 55/);
 const exported=value.pages.map(x=>x.html).join("");
 assert.equal((exported.match(/She opened/g)||[]).length,55*220);
 p.layout.chapterBreaks=false;value=manuscriptModel(p);
 assert.equal(value.pages.length,5);assert.match(value.pages[3].html,/End of chapter 55/);
 assert.ok(new Blob([JSON.stringify(value)]).size<25_000_000);
});
test("cover and illustrations use local image data and never insert HTML from text",()=>{
 const p=newProject();p.coverId="a";p.chapters[0].imageId="b";p.chapters[0].body="<script>send it</script>";
 const value=manuscriptModel(p,new Map([["a",{src:"data:image/jpeg;base64,ABCD",ratio:1}],["b",{src:"https://example.com/picture.jpg",ratio:1}]]));
 assert.match(value.pages[0].html,/data:image\/jpeg;base64,ABCD/);
 assert.doesNotMatch(value.pages.at(-1).html,/https:\/\/example|<script>/);
 assert.match(value.pages.at(-1).html,/&lt;script&gt;/);
 const custom=measuredLayout({paper:"custom",width:6,height:9,left:4,right:4});
 assert.ok(custom.left+custom.right<custom.width-1);
 assert.equal(artTier("low"),"flowey");assert.equal(artTier("high"),"aqualily");
});
test("local storage keys cannot collide across Firebase projects or user IDs",()=>{
 assert.notEqual(projectScope("a|b","c"),projectScope("a","b|c"));
 assert.notDeepEqual(scopedKey(projectScope("project","alice"),"same"),scopedKey(projectScope("project","bob"),"same"));
});
test("a local novel DOCX marker is verified in the ZIP directory, not manuscript text",async()=>{
 const marked=zipStore([["word/document.xml","text"],[LOCAL_NOVEL_MARKER,"<novel/>"]]);
 const unmarked=zipStore([["word/document.xml",LOCAL_NOVEL_MARKER]]);
 assert.equal(isLocalNovelWord(await marked.arrayBuffer()),true);
 assert.equal(isLocalNovelWord(await unmarked.arrayBuffer()),false);
 assert.equal(isLocalNovelWord(new ArrayBuffer(3)),false);
});

test("bulk settings preserve manuscript and notes, and invalid settings change nothing",()=>{
 const p=newProject(), c=p.chapters[0], second=newChapter();
 p.chapters.push(second);
 Object.assign(c,{body:"Keep this draft.",notes:"Keep these notes.",beforeGeneration:{body:"An older draft."},mode:"preserve",min:40,max:70});
 second.mode="rewrite";
 assert.equal(applyChapterSettings(p.chapters,{min:2000,max:4000}),2);
 assert.deepEqual(p.chapters.map(c=>[c.min,c.max,c.mode]),[[2000,4000,"preserve"],[2000,4000,"rewrite"]]);
 applyChapterSettings(p.chapters,{mode:"expand"});
 const snapshot=structuredClone(p);
 for(const update of [{min:5000,max:4000,mode:"rewrite"},{max:4000},{min:25.5,max:60},{mode:"other"},{}]){
  assert.throws(()=>applyChapterSettings(p.chapters,update));
  assert.deepEqual(p,snapshot);
 }
 assert.deepEqual([c.body,c.notes,c.beforeGeneration.body,c.mode],["Keep this draft.","Keep these notes.","An older draft.","expand"]);
});

test("whole-book revision includes finished Expand and Rewrite chapters, but skips finished Preserve",()=>{
 const p=newProject();
 p.chapters=["preserve","expand","rewrite","preserve"].map((mode,i)=>Object.assign(newChapter(),{min:2000,max:4000,title:"Custom title "+i,mode,body:"word ".repeat(i===3?50:2230)}));
 assert.deepEqual(planBook(p).map(t=>t.chapterId),[p.chapters[3].id]);
 const revised=planBook(p,"revise");
 assert.deepEqual(revised.map(t=>t.chapterId),p.chapters.slice(1).map(c=>c.id));
 assert.equal(revised[0].prefix,"");
 assert.equal(revised[2].prefix,p.chapters[3].body);
 assert.match(buildChapterRequest(p,revised[0]).prompt,/chapter 2 of 4 \(Custom title 1\)/);
 assert.match(buildChapterRequest(p,revised[0]).prompt,/Expand the source draft/);
 p.chapters[1].min=5000;
 assert.throws(()=>planBook(p,"revise"),/Custom title 1: Word limits/);
});

test("shared instructions past the old cutoff apply in every section",()=>{
 const p=newProject(), c=p.chapters[0];
 p.instructions="Keep the established facts. ".repeat(125)+"Chapter 19: Use the agreed ending.";
 Object.assign(c,{min:2000,max:4000,title:"Without the camera"});
 const task=planChapter(p,c);
 for(const part of ["","word ".repeat(1300)]){
  if(part)task.parts.push(part);
  const {prompt}=buildChapterRequest(p,task);
  assert.match(prompt,/Chapter 19: Use the agreed ending\./);
  assert.match(prompt,/matching chapter number/);
 }
});

test("a revision with a 2,000–4,000 word range still plans an ending after crossing the minimum",()=>{
 const p=newProject(), c=p.chapters[0];
 Object.assign(c,{min:2000,max:4000,mode:"rewrite"});
 const task=planChapter(p,c);
 assert.equal(isFinalSection(task),false);
 task.parts.push("new ".repeat(1300), "next ".repeat(1300));
 assert.equal(validDraft(task),true);
 assert.equal(isFinalSection(task),true);
 assert.match(buildChapterRequest(p,task).prompt,/Bring this chapter to its intended ending/);
});

test("bulk chapter outline preview routes numbered text without modifying the project",()=>{
 const p=newProject();
 p.chapters=Array.from({length:28},(_,i)=>({...newChapter(),title:"Custom title "+(i+1),body:"Draft "+(i+1)}));
 p.chapters[19].outline="Existing.";
 const snapshot=structuredClone(p);
 const source="[Chapter 20]\r\nTake the diary.\r\n\r\nLeave by the stairs.\r\n[28]: Take a photo.";
 const entries=planChapterOutlineImport(p.chapters,source);
 assert.deepEqual(entries.map(e=>[e.id,e.number,e.field,e.value]),[
  [p.chapters[19].id,20,"outline","Existing.\n\nTake the diary.\n\nLeave by the stairs."],
  [p.chapters[27].id,28,"outline","Take a photo."]
 ]);
 assert.deepEqual(p,snapshot);
 const alternative=planChapterOutlineImport(p.chapters,source,{field:"instructions",policy:"replace"});
 assert.equal(alternative[0].field,"instructions");
 assert.equal(alternative[0].value,"Take the diary.\n\nLeave by the stairs.");
 p.chapters[19].outline=entries[0].value;
 assert.equal(planChapterOutlineImport(p.chapters,source)[0].value,entries[0].value);
});
test("bulk chapter outline validation catches bad numbers, duplicates, empty blocks and oversized edits",()=>{
 const p=newProject();p.chapters.push(newChapter());
 p.chapters[0].instructions="a".repeat(1798);
 for(const [source, pattern] of [
  ["Intro\n[1]\nA",/Start with/],
  ["[0]\nA",/doesn’t exist/],
  ["[3]\nA",/doesn’t exist/],
  ["[Chapter 1–2]\nA",/single heading/],
  ["[1]\n[2]\nA",/no text/],
  ["[1]\nA\n[Chapter 01]\nB",/appears twice/],
  ["",/Paste at least one/]
 ])assert.throws(()=>planChapterOutlineImport(p.chapters,source),pattern);
 assert.throws(()=>planChapterOutlineImport(p.chapters,"[1]\nToo long",{field:"instructions"}),/1,800/);
 assert.equal(planChapterOutlineImport(p.chapters,"[1]\nShort",{field:"instructions",policy:"replace"})[0].value,"Short");
});
test("a full-length bulk outline reaches only its own chapter's generation request",()=>{
 const p=newProject();p.chapters.push(newChapter());
 const outline="a".repeat(3700)+" First chapter marker.";
 const instructions="b".repeat(1750)+" Second chapter marker.";
 p.chapters[0].outline=planChapterOutlineImport(p.chapters,"[1]\n"+outline)[0].value;
 p.chapters[1].instructions=planChapterOutlineImport(p.chapters,"[2]\n"+instructions,{field:"instructions"})[0].value;
 const prompts=p.chapters.map(c=>buildChapterRequest(p,planChapter(p,c)).prompt);
 assert.match(prompts[0],/First chapter marker/);
 assert.doesNotMatch(prompts[0],/Second chapter marker/);
 assert.match(prompts[1],/Second chapter marker/);
 assert.doesNotMatch(prompts[1],/First chapter marker/);
});

test("legacy Word front matter never shifts numbered instructions or generation",()=>{
 const p=newProject(),cover=Object.assign(newChapter(),{title:"Front matter",body:"Original cover copy.",min:40,max:80});
 p.chapters=[cover,...Array.from({length:28},(_,i)=>Object.assign(newChapter(),{title:String(i+1)}))];
 const matches=planChapterOutlineImport(p.chapters,"[1]\nOpen on Halloween.\n[28]\nEnd on the photograph.");
 assert.deepEqual(matches.map(x=>[x.index,x.id,x.number]),[[1,p.chapters[1].id,1],[28,p.chapters[28].id,28]]);
 assert.throws(()=>planChapterOutlineImport(p.chapters,"[29]\nExtra"),/1 to 28/);
 assert.equal(applyChapterSettings(p.chapters,{min:2000,max:4000,mode:"expand"}),28);
 assert.deepEqual([cover.min,cover.max,cover.body],[40,80,"Original cover copy."]);
 const tasks=planBook(p,"revise");
 assert.equal(tasks.length,28);
 assert.equal(tasks[0].chapterId,p.chapters[1].id);
 assert.throws(()=>planChapter(p,cover,{regenerate:true}),/Front matter/);
 const first=buildChapterRequest(p,tasks[0]).prompt;
 assert.match(first,/chapter 1 of 28/);
 assert.doesNotMatch(first,/Original cover copy/);
 assert.match(buildChapterRequest(p,tasks.at(-1)).prompt,/chapter 28 of 28/);
});
test("front matter stays in exports without a chapter anchor or table of contents entry",()=>{
 const p=newProject();
 p.chapters.unshift(Object.assign(newChapter(),{frontMatter:true,title:"Renamed introduction",body:"Unchanged cover text."}));
 p.layout.toc=true;
 const {pages}=manuscriptModel(p);
 assert.match(pages[1].html,/Unchanged cover text/);
 assert.doesNotMatch(pages[1].html,/doc-heading-chapter/);
 assert.match(pages[2].html,/#doc-heading-chapter-1/);
 assert.doesNotMatch(pages[2].html,/Renamed introduction|#doc-heading-chapter-2/);
 assert.match(pages[3].html,/id="doc-heading-chapter-1"/);
});

test("likely text cost uses real billing rates without modifying the hard quote",async()=>{
 const {TEXT_MODEL,textQuote,textBilled}=await import("../workers/ai/creative-pricing.mjs");
 const p=newProject(), c=p.chapters[0];
 Object.assign(c,{min:25,max:75,body:"",mode:"expand",outline:"Describe our campus."});
 const task=planChapter(p,c,{regenerate:true}),req=buildChapterRequest(p,task);
 const quote={model:TEXT_MODEL,credits:textQuote(req)};
 const result=estimateNovelCredits(task,req,quote);
 const bytes=new TextEncoder().encode(req.prompt).length;
 assert.equal(result.ceiling,quote.credits);
 assert.deepEqual(result.likely,[
  textBilled({input_tokens:Math.ceil(bytes/4.5),output_tokens:118}),
  textBilled({input_tokens:Math.ceil(bytes/3),output_tokens:253})
 ]);
 assert.deepEqual(estimateNovelCredits(task,req,{...quote,model:"other"}),{ceiling:quote.credits,likely:null});
});
test("book cost estimates make the shorter final section count less but keep its safety allowance",async()=>{
 const {TEXT_MODEL,textQuote}=await import("../workers/ai/creative-pricing.mjs");
 const p=newProject(), c=p.chapters[0];
 p.instructions="Preserve the timeline and character voice. ".repeat(90);
 Object.assign(c,{min:2000,max:4000,body:"Draft words here. ".repeat(950),mode:"expand"});
 const task=planChapter(p,c,{regenerate:true}),req=buildChapterRequest(p,task);
 const quote={model:TEXT_MODEL,credits:textQuote(req)};
 const full=estimateNovelCredits(task,req,quote);
 const longer=estimateNovelCredits({...task,target:3900},req,quote);
 assert.equal(full.ceiling,quote.credits*3);
 assert.equal(full.ceiling,longer.ceiling);
 assert.ok(full.likely[0]<full.likely[1]&&full.likely[1]<full.ceiling);
 assert.ok(full.likely[1]<longer.likely[1]);
});

test("a new chapter opens its own scene instead of appending to its preceding chapter",()=>{
 const p=newProject(),previous=p.chapters[0],c=newChapter();
 p.chapters.push(c);
 previous.body="Somewhere down the dark hallway, Jamie carried the photograph. The bell rang and everyone went home.";
 previous.continuity="The final group photo was taken at midnight. The friends have already left.";
 const req=buildChapterRequest(p,planChapter(p,c));
 assert.match(req.prompt,/Begin this chapter with its own complete opening sentence/);
 assert.match(req.prompt,/There is no existing prose in this chapter yet/);
 assert.match(req.prompt,/do not restart, reenact or repeat a scene/);
 assert.match(req.prompt,/photo was taken at midnight/);
 assert.doesNotMatch(req.prompt,/Jamie carried the photograph/);
 previous.continuity="";
 assert.match(buildChapterRequest(p,planChapter(p,c)).prompt,/Previous chapter ending \(past event, not text to copy or continue\)/);
});

test("truncated context starts at a complete sentence or word, never a fragment",()=>{
 assert.equal(wholeWordTail("They returned the photograph. She taped it up and hid the envelope.",43),"She taped it up and hid the envelope.");
 assert.equal(wholeWordTail("an enormouslylongword and the speakers",22),"and the speakers");
 assert.equal(wholeWordTail("graphemeWithoutSpaces",5),"");
});

test("preserve keeps entire author opening while a later request gets only a whole-word reference tail",()=>{
 const p=newProject(),c=p.chapters[0];
 const prefix="  By the following morning, Tessa had stopped and listened.\n\n"+"Moonlight touched the hallway. ".repeat(150).trim()+"\n ";
 Object.assign(c,{mode:"preserve",min:1000,max:4000,body:prefix});
 const task=planChapter(p,c),req=buildChapterRequest(p,task);
 assert.equal(currentDraft(task),prefix);
 assert.match(req.prompt,/Append from the end of the existing text/);
 assert.match(req.prompt,/Current chapter ending \(existing text, not text to reproduce\):\nMoonlight touched/);
 task.parts.push("She crossed the floor and opened the old window.");
 assert.equal(currentDraft(task),prefix+"\n\nShe crossed the floor and opened the old window.");
 c.body=currentDraft(task);
 assert.match(manuscriptModel(p).pages.at(-1).html,/By the following morning, Tessa had stopped/);
 assert.match(manuscriptModel(p).pages.at(-1).html,/opened the old window/);
});

test("Expand references the original opening before general plot context",()=>{
 const p=newProject(),c=p.chapters[0];p.world="Campus setting notes.";
 Object.assign(c,{body:"By the following morning, Tessa had stopped.",mode:"expand"});
 const task=planChapter(p,c,{regenerate:true}),req=buildChapterRequest(p,task);
 assert.match(req.prompt,/Expand the source draft from its opening/);
 assert.match(req.prompt,/Opening of the author’s source draft[^\n]*:\nBy the following morning/);
 task.parts.push("Tessa left the station.");
 const followup=buildChapterRequest(p,task);
 assert.match(followup.prompt,/continue from their last action/);
 assert.doesNotMatch(followup.prompt,/Expand the source draft from its opening|Opening of the author’s source draft/);
});

test("clipped openings and substantial repeats are flagged for review; good openings and brief echoes are not",()=>{
 const p=newProject(),previous=p.chapters[0],c=newChapter();
 p.chapters.push(c);
 const shot="At twelve precisely Tessa lined everyone up by the west doors to take the final group photograph before the snow started falling.";
 previous.body="Everyone buttoned their coats. "+shot;
 const task=planChapter(p,c);
 for(const broken of ["op and the speakers.","“k,” Jamie said.","y there who knew me.","ograph."]){
  assert.match(generatedSectionIssue(p,task,broken),/middle of a word or sentence/);
 }
 assert.match(generatedSectionIssue(p,task,"For one moment they stood together. "+shot),/previous chapter/);
 const original="Maribel held her lantern against the boarded window so the light could reach the final scrap of paper inside the narrow cabinet.";
 assert.match(generatedSectionIssue(p,task,original+" The building went quiet. "+original),/repeats a substantial passage/);
 assert.equal(generatedSectionIssue(p,task,"“The west doors are locked,” Jamie said. The first train arrived after sunrise."),"");
 assert.equal(generatedSectionIssue(p,task,"街に日が昇った。灯りが消えた。"),"");
 task.parts.push(original);
 assert.match(generatedSectionIssue(p,task,"She held her lantern steady. "+original),/this chapter/);
});
