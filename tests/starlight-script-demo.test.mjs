import test from "node:test";
import assert from "node:assert/strict";
import {sample,cue,tag,plan,studioScript} from "../script/starlight-script-demo.mjs";
import {parseMemberScript} from "../script/member-script.mjs";

test("sample auto-tags two speakers and plans the same order before and after tagging",()=>{
 assert.deepEqual(plan(sample).map(p=>p.voiceId),["demo-june","demo-fin","demo-june","demo-fin"]);
 assert.match(tag(sample),/\[June\]/);
 assert.doesNotMatch(tag(sample),/demo-/);
 assert.deepEqual(plan(tag(sample)),plan(sample));
});

test("sample music cue stays in order and contributes no spoken text",()=>{
 const parts=plan(sample.replace("\n","\n"+cue+"\n"));
 assert.equal(parts.length,5);
 assert.equal(parts[1].type,"song");
});

test("copy remaps demo voices to the connected workspace and discards demo audio",()=>{
 const voices=[{id:"first",name:"One"},{id:"second",name:"Two"}];
 const out=studioScript(sample+"\n"+cue,voices);
 assert.equal(out.hadCue,true);
 assert.doesNotMatch(out.text,/demo-/);
 assert.deepEqual(parseMemberScript(out.text,{voices,songs:[],defaultId:"first"}).map(p=>p.voiceId),["first","second","first","second"]);
 assert.doesNotMatch(studioScript(sample,voices.slice(0,1)).text,/second/);
 assert.throws(()=>studioScript(sample,[]),/Connect/);
});
