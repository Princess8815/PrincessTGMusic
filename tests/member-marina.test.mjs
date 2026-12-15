import test from "node:test";
import assert from "node:assert/strict";
import {makeSeriesDraft,newBatch,runBatch,recoverBatch,approveUncertainRetry,projectRecord,importProject,reviewRecord,importReview,makeMarinaZip,seriesEntries} from "../script/member-marina.mjs";

const voices=[{id:"alice",name:"Alice"},{id:"bob",name:"Bob"}];
const draft=(patch={})=>makeSeriesDraft({title:"Series",defaultVoiceId:"alice",
 script:"[Chapter: Opening]\n[Host] First.\n[Guest] Second.\n[Episode: Ending]\nThird.",cast:"Host = Alice\nGuest = bob",...patch},voices);
const batch=()=>newBatch(draft(),{maxRequests:5,maxCharacters:100});
const provider=async()=>new Blob(["synth"],{type:"audio/mpeg"});
test("chapter markers, cast and known speaker tags become an ordered request plan",()=>{
 const d=draft();
 assert.deepEqual(d.chapters.map(c=>c.title),["Opening","Ending"]);
 assert.deepEqual(d.chapters.flatMap(c=>c.parts),[
  {voiceId:"alice",text:"First."},{voiceId:"bob",text:"Second."},{voiceId:"alice",text:"Third."}]);
 assert.equal(d.requests,3);assert.equal(d.characters,19);
 assert.throws(()=>draft({cast:"Bad=staff-only"}),/available voice/);
 assert.throws(()=>draft({script:"[Voice: staff-only] Why"}),/unknown/);
 assert.throws(()=>draft({script:"[Song: secret]\nHello"}),/dialogue only/);
});
test("Unicode splits by spoken characters, and a request or character cap is verified before starting",()=>{
 const d=draft({script:"[Alice] "+"😀".repeat(1101)});
 assert.equal(d.requests,2);
 assert.equal([...d.chapters[0].parts[0].text].length,1000);
 assert.equal([...d.chapters[0].parts[1].text].length,101);
 assert.throws(()=>newBatch(d,{maxRequests:1,maxCharacters:2000}),/exceeds/);
 assert.throws(()=>newBatch(d,{maxRequests:2,maxCharacters:1100}),/exceeds/);
});
test("pause checkpoints after the in-flight request; resume skips already completed items",async()=>{
 const b=batch(), saved=[], calls=[];let pause=false;
 const adapter={save:async x=>saved.push(structuredClone(x)),status:async()=>({attemptsRemaining:10}),paused:()=>pause,
  generate:async p=>{calls.push(p);if(calls.length===1)pause=true;return provider();}};
 assert.equal(await runBatch(b,adapter),"paused");
 assert.equal(saved[0].jobs[0].state,"sending");assert.equal(saved[1].jobs[0].state,"done");
 pause=false;
 assert.equal(await runBatch(b,adapter),"complete");
 assert.deepEqual(calls.map(x=>x.script),["First.","Second.","Third."]);
 assert.equal(new Set(calls.map(x=>x.requestId)).size,3);
 assert.deepEqual(b.spent,{requests:3,characters:19});
});
test("connector cap or failed checkpoint prevents any generation",async()=>{
 const b=batch();let sent=0;
 const generate=async()=>{sent++;return provider();};
 assert.equal(await runBatch(b,{save:async()=>{},status:async()=>({attemptsRemaining:0}),generate}),"connector-limit");
 assert.equal(sent,0);assert.equal(b.spent.requests,0);
 await assert.rejects(runBatch(b,{save:async()=>{throw Error("disk full");},status:async()=>({attemptsRemaining:1}),generate}),/disk full/);
 assert.equal(sent,0);
});
test("uncertain outcomes never retry automatically and explicit retries consume original budget",async()=>{
 const b=batch();let sent=0;
 const adapter={save:async()=>{},status:async()=>({attemptsRemaining:10}),generate:async()=>{sent++;throw Error("lost response");}};
 assert.equal(await runBatch(b,adapter),"uncertain");
 assert.equal(await runBatch(b,adapter),"uncertain");
 assert.equal(sent,1);
 b.budget.requests=1;
 assert.throws(()=>approveUncertainRetry(b),/original budget/);
 b.budget.requests=2;
 assert.equal(approveUncertainRetry(b),true);
 assert.equal(await runBatch(b,{...adapter,generate:provider}),"budget");
 assert.equal(b.jobs[0].state,"done");assert.equal(b.spent.requests,2);
 const crashed=batch();crashed.jobs[0].state="sending";
 assert.equal(recoverBatch(crashed),true);assert.equal(crashed.jobs[0].state,"uncertain");
});
test("portable project and private review sanitize imported data and do not carry credentials or checkpoint state",()=>{
 const p=projectRecord(draft(),"Music: my song");
 const restored=importProject({...p,key:"never export",checkpoint:{},constructor:"ignored"});
 assert.deepEqual(restored,p);
 assert.throws(()=>importProject({schema:1,type:"starlight-project",script:new Array(30000).fill("x").join("")}),/valid Starlight/);
 const r=reviewRecord("Series","0:12 turn music down","Reviewer","Opening");
 assert.deepEqual(importReview({...r,other:"ignored"}),r);
});
test("ZIP packages chapter audio, selected stems, credits, assets and private notes without path traversal",async()=>{
 const b=batch();
 b.jobs[0].audio=await provider();b.jobs[0].state="done";
 const entries=seriesEntries(projectRecord(draft(),"Music: my song"),{batch:b,
  assets:[{kind:"music",blob:new File(["s"],"../../original.mp3",{type:"audio/mpeg"})}],
  variants:[{language:"es",blob:new Blob(["d"],{type:"video/mp4"})}],
  reviews:[reviewRecord("Series","Test note")]});
 const zip=await makeMarinaZip(entries);
 const bytes=new Uint8Array(await zip.arrayBuffer()), view=new DataView(bytes.buffer);
 assert.equal(view.getUint32(0,true),0x04034b50);
 assert.equal(view.getUint32(bytes.length-22,true),0x06054b50);
 const offset=view.getUint32(bytes.length-6,true);assert.equal(view.getUint32(offset,true),0x02014b50);
 assert.equal(view.getUint16(bytes.length-12,true),entries.length);
 const raw=new TextDecoder().decode(bytes);
 assert.match(raw,/dialogue\/01-Opening\/01.mp3/);
 assert.match(raw,/music\/01-original.mp3/);
 assert.match(raw,/dubbed\/es-1.mp4/);
 assert.match(raw,/Music: my song/);
 assert.doesNotMatch(raw,/\.\.\//);
 assert.equal(JSON.parse(await entries.find(x=>x[0]==="manifest.json")[1].text()).chapters[1].ready,false);
 await assert.rejects(makeMarinaZip([["../unsafe",new Blob()]]),/Invalid ZIP entry/);
});

test("Marina panel wiring: gated mount, planning without charges, checkpoint resume, and explicit dubbing consent",async t=>{
 const {mountMarinaStudio}=await import("../script/member-marina-ui.mjs");
 class FakeNode{
  constructor(doc,tag){this.ownerDocument=doc;this.tagName=tag;this.children=[];this.textContent="";this._value="";this.files=[];this.handlers={};}
  setAttribute(k,v){this[k]=v;}
  append(...xs){this.children.push(...xs);}
  replaceChildren(...xs){this.children=xs;}
  addEventListener(name,f){this.handlers[name]=f;}
  get value(){return this._value||(this.tagName==="select"?this.children[0]?.value??"":"");}
  set value(v){this._value=v;}
  remove(){}
  click(){this.ownerDocument.downloads.push(this.download);}
 }
 const doc={createElement(tag){return new FakeNode(this,tag);},downloads:[],defaultView:{confirm:()=>true}};
 doc.body=new FakeNode(doc,"body");const node=()=>new FakeNode(doc,"div");
 const map=new Map(),calls=[];
 const opts={uid:"private-member",voices,storageFactory:async()=>({get:async k=>structuredClone(map.get(k)),put:async (k,v)=>map.set(k,structuredClone(v)),close(){}}),
  locks:{request:async(_,o,fun)=>fun({})},status:async()=>({attemptsRemaining:10}),
  generate:async x=>{calls.push(x);return provider();},
  dub:async x=>{calls.push(x);return provider();}};
 const nonMarina=node();mountMarinaStudio(nonMarina,{...opts,mountTier:"flowey"});assert.equal(nonMarina.children.length,0);
 const mount=node(),unmount=mountMarinaStudio(mount,opts);t.after(unmount);
 const flatten=n=>typeof n==="object"?[n,...n.children.flatMap(flatten)]:[];
 const button=label=>flatten(mount).find(x=>x.tagName==="button"&&x.textContent===label);
 const field=label=>flatten(mount).find(x=>x.tagName==="label"&&String(x.children[0]).startsWith(label)).children[1];
 await new Promise(resolve=>setImmediate(resolve));
 field("Series title").value="Fixture";
 field("Chapters or episodes").value="[Episode: One]\nOpening.\n[Episode: Two]\nClosing.";
 await button("Review batch").onclick();
 await button("Create batch checkpoint").onclick();
 assert.equal(calls.length,0);
 // Force the server quota to stop this pass between items, then verify a second pass resumes without regenerating completed audio.
 let allow=1;opts.status=async()=>({attemptsRemaining:1});
 // Existing mount has a fixed adapter; use a fresh mount sharing its account-keyed storage.
 unmount();
 const reopened=node();mount.replaceChildren(reopened);
 const reopenedDispose=mountMarinaStudio(reopened,{...opts,status:async()=>({attemptsRemaining:allow}),generate:async x=>{allow=0;calls.push(x);return provider();}});
 t.after(reopenedDispose);await new Promise(resolve=>setImmediate(resolve));
 await button("Start / resume batch").onclick();
 assert.deepEqual(calls.map(c=>c.script),["Opening."]);
 assert.deepEqual(map.get("batch").jobs.map(j=>j.state),["done","queued"]);
 allow=1;
 await button("Start / resume batch").onclick();
 assert.deepEqual(calls.map(c=>c.script),["Opening.","Closing."]);
 const dubbing=field("Recording to dub");
 dubbing.files=[new File(["fixture"],"dub.mp3",{type:"audio/mpeg"})];
 await button("Send selected file for dubbing").onclick();
 assert.equal(calls.length,2);
 field("I have permission").checked=true;
 await button("Send selected file for dubbing").onclick();
 assert.equal(calls.length,3);
 assert.equal(calls[2].blob,dubbing.files[0]);
 assert.match(doc.downloads.at(-1),/-es\.mp3$/);
});
