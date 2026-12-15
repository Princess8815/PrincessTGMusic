
import test from "node:test";
import assert from "node:assert/strict";
import {settings,readPronunciations,spokenText,takeKey,splitEdits,moveRow,buildClipPlan,mixClips,editedWav} from "../script/member-flowey-core.mjs";
const audio=(values)=>({length:values.length,numberOfChannels:1,getChannelData:()=>new Float32Array(values)});
test("cache identity includes transformed script and all delivery options",()=>{
 const speech={voiceId:"x",text:"Welcome Aqualily."};
 const a=takeKey(speech),b=takeKey(speech,{pace:1.1}),c=takeKey(speech,{},readPronunciations("Aqualily = AH-qua-lily"));
 assert.equal(new Set([a,b,c]).size,3);
 assert.equal(settings({modelId:"invalid"}).modelId,"eleven_flash_v2_5");
});
test("pronunciations match complete terms with no cascade; longest phrases win",()=>{
 const rules=readPronunciations("Ada = AY-da\nAda Rose = AY-da rohz\nrohz = no");
 assert.equal(spokenText("ADA ROSE met Ada; Adams remembers.",rules),"AY-da rohz met AY-da; Adams remembers.");
 assert.equal(spokenText("A+B rises.",readPronunciations("A+B = A plus B")),"A plus B rises.");
 assert.throws(()=>readPronunciations("Ada = dah\nada = ay"),/only once/);
});
test("split preserves original take boundaries and only the right clip retains the trailing gap",()=>{
 const [a,b]=splitEdits({start:1,end:5,fadeIn:.3,fadeOut:.2,gap:1},2.5,6);
 assert.deepEqual([a.start,a.end,a.gap,b.start,b.end,b.gap],[1,2.5,0,2.5,5,1]);
 assert.throws(()=>splitEdits({start:1,end:5},5,6),/inside/);
 assert.deepEqual(moveRow(["one","two","three"],1,-1),["two","one","three"]);
});
test("clip export respects trims, fade, added silence and sequential order",async()=>{
 const entries=[
  {type:"speech",buffer:audio([1,.8,.6,.4]),edits:{start:.1,end:.4,fadeIn:.1,gap:.1}},
  {type:"song",buffer:audio([.1,.3]),edits:{}}
 ];
 const plan=buildClipPlan(entries,{rate:10});
 assert.deepEqual([plan.clips[0].at,plan.clips[0].len,plan.clips[1].offset],[1,3,4]);
 const mix=mixClips(entries,{rate:10});
 assert.deepEqual([...mix.getChannelData(0)].map(x=>Math.round(x*10)),[0,6,4,0,1,3]);
 const out=new DataView(await editedWav(entries,{rate:10}).arrayBuffer());
 assert.equal(out.getUint32(24,true),10);
 assert.equal(out.getUint32(40,true),24);
});
test("the bed ducks only during speech and RMS normalization is bounded",()=>{
 const entries=[{type:"speech",buffer:audio([.05,.05]),edits:{gap:1}},{type:"song",buffer:audio([.01]),edits:{}}];
 const bed=audio(Array(15).fill(.4)),a=mixClips(entries,{rate:10,bed,bedGain:1,duck:true,normalize:true}).getChannelData(0);
 assert(a[0]<.35&&a[0]>.12);assert(Math.abs(a[10]-.4)<.001);assert(Math.abs(a[12]-.41)<.001);
 assert.throws(()=>mixClips(entries,{rate:10,maxFrames:4}),/ten minutes/);
});

