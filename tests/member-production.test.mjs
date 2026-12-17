import assert from "node:assert/strict";
import test from "node:test";
import {cleanProductionCues,parseProductionCues,productionSubtitle,productionPlan,productionVideoClips,validateProductionHandoff,productionCuesFromWords,validateProductionTemplate,editProductionClipByCue} from "../script/member-production-core.mjs";
import {deriveProductionCues} from "../script/member-production.mjs";
const rows=parseProductionCues("4.1 --> 5.250  Later\n0.05 --> 2.5  First <cue> & text");
test("caption export sorts cues and writes correct SRT and VTT timebases",()=>{
 assert.match(productionSubtitle(rows,"srt"),/^1\n00:00:00,050 --> 00:00:02,500\nFirst ‹cue› & text\n\n2\n00:00:04,100 --> 00:00:05,250\nLater\n$/);
 assert.match(productionSubtitle(rows,"vtt"),/^WEBVTT\n\n00:00:00\.050 --> 00:00:02\.500\nFirst &lt;cue&gt; &amp; text/);
 assert.throws(()=>parseProductionCues("10 - 13 Cue",{length:12}),/fit/);
 assert.throws(()=>parseProductionCues("1 - 1 Cue"),/fit/);
 assert.throws(()=>parseProductionCues("invalid"),/line 1/);
});
const clip=(obj={})=>({id:"clip",lane:"voice",at:1,length:2,offset:0,sourceLength:3,gain:1,...obj});
test("timeline supports overlapping lanes and stems keep the full duration",()=>{
 const rows=[clip(),clip({lane:"music",at:1.5}),clip({lane:"sfx",at:5,muted:true})];
 assert.equal(productionPlan(rows).clips.length,2);
 const p=productionPlan(rows,["voice"]);
 assert.equal(p.clips.length,1);
 assert.equal(p.duration,7);
 assert.throws(()=>productionPlan([clip({offset:2})]),/source/);
 assert.throws(()=>productionPlan([clip({at:599})]),/ten minutes/);
 assert.throws(()=>productionPlan([clip({fadeIn:1.5,fadeOut:1})]),/fades/);
});
test("trimmed recordings keep captions aligned and omit cues outside the slice",()=>{
 const c=clip({at:4,offset:1,length:2,cues:[{start:.2,end:.5,text:"gone"},{start:.5,end:1.6,text:"first"},{start:2.5,end:3,text:"last"}]});
 assert.deepEqual(deriveProductionCues([c],"5.000 --> 5.2 note"),[
  {start:4,end:4.6,text:"first"},{start:5,end:5.2,text:"note"},{start:5.5,end:6,text:"last"}
 ]);
 assert.deepEqual(deriveProductionCues([{...c,muted:true}]),[]);
});
test("group real transcript timestamps without inventing estimated cue times",()=>{
 assert.deepEqual(productionCuesFromWords([
  {text:"Hello",start:.1,end:.4},{text:"friend",start:.45,end:.6},
  {text:"again",start:1.4,end:1.6},{text:"!",start:1.61,end:1.62},
  {text:"noise",start:2,end:2}
 ],{length:2}),[{start:.1,end:.6,text:"Hello friend"},{start:1.4,end:1.62,text:"again!"}]);
 assert.throws(()=>productionCuesFromWords([{text:"no timing"}]),/timings/);
});
test("video handoff places its music and text clips at the same offset",()=>{
 const d={blob:new Blob([new Uint8Array(44)],{type:"audio/wav"}),title:"Episode 3",cues:rows,duration:10};
 const clean=validateProductionHandoff(d);
 let i=0;const out=productionVideoClips({audioId:"audio",title:clean.title,at:12,duration:10,cues:clean.cues,id:()=>"id"+(++i)});
 assert.equal(out[0].start,12);
 assert.equal(out[0].track,"Music");
 assert.equal(out[1].start,12.05);
 assert.equal(out[1].track,"Text");
 assert.equal(out[2].start,16.1);
 assert.throws(()=>validateProductionHandoff({...d,blob:new Blob([],{type:"text/html"})}),/not a supported/);
});

test("show templates keep their local audio sources without storing live buffers",()=>{
 const blob=new Blob([new Uint8Array(100)],{type:"audio/wav"});
 const t=validateProductionTemplate({name:" Weekly show ",title:"Episode",caption:"1 --> 2 Thanks",clips:[clip({blob,buffer:{secret:"remove"},title:"Theme"})]});
 assert.equal(t.name,"Weekly show");
 assert.equal(t.clips[0].title,"Theme");
 assert.equal(t.clips[0].blob,blob);
 assert.equal(t.clips[0].buffer,undefined);
 assert.throws(()=>validateProductionTemplate({name:"   ",clips:[clip({blob})]}),/name/);
 assert.throws(()=>validateProductionTemplate({name:"x",clips:[clip()]}),/source audio/);
});

test("editing by transcript trims without moving other material",()=>{
 const c=clip({at:4,offset:.5,length:2,cues:[{start:.5,end:.75,text:"before"},{start:1,end:1.5,text:"word to remove"},{start:2,end:2.3,text:"after"}]});
 const parts=editProductionClipByCue(c,1,"remove",()=>"new");
 assert.deepEqual(parts.map(({id,at,offset,length})=>[id,at,offset,length]),[["clip",4,.5,.5],["new",5,1.5,1]]);
 assert.deepEqual(editProductionClipByCue(c,1,"keep",()=>"new").map(({at,offset,length})=>[at,offset,length]),[[4.5,1,.5]]);
 assert.deepEqual(deriveProductionCues(parts).map(({start,end,text})=>[start,end,text]),[[4,4.25,"before"],[5.5,5.8,"after"]]);
 assert.throws(()=>editProductionClipByCue(c,3,"keep",()=>"new"),/passage/);
});
