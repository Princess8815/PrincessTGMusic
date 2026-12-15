
import test from "node:test";
import assert from "node:assert/strict";
import {mountMemberFlowey} from "../script/member-flowey.mjs";
class FakeElement{
 constructor(doc,tag){this.ownerDocument=doc;this.tagName=tag.toUpperCase();this.children=[];this.classList={add(){}};this.handlers={};this.hidden=false;}
 append(...items){this.children.push(...items);}
 replaceChildren(...items){this.children=items;}
 setAttribute(name,v){this[name]=v;}
 addEventListener(name,fn){this.handlers[name]=fn;}
 removeAttribute(name){delete this[name];}
 pause(){}
 play(){return Promise.resolve();}
 querySelectorAll(tag){
  return this.children.flatMap(c=>typeof c==="string"?[]:[...(c.tagName===tag.toUpperCase()?[c]:[]),...c.querySelectorAll(tag)]);
 }
}
const doc={createElement:tag=>new FakeElement(doc,tag)};
const audio=(values)=>({length:values.length,numberOfChannels:1,getChannelData:()=>new Float32Array(values)});
test("editor gates the free tier, reuses exact takes, integrates local song and clears on sign-out",async()=>{
 const previousAudio=globalThis.OfflineAudioContext;
 globalThis.OfflineAudioContext=class{async decodeAudioData(buf){return audio([new Uint8Array(buf)[0]/10]);}};
 try{
  const container=doc.createElement("section");
  const ctx={uid:"member",tier:"bubbles",voices:[{id:"personal",name:"Personal"}]},calls=[];
  const editor=mountMemberFlowey(container,{
   getContext:()=>ctx,generate:async r=>{calls.push(r);return new Blob([Uint8Array.of(2)]);},
   loadSong:async id=>({blob:new Blob([Uint8Array.of(id==="local-track"?4:0)])})
  });
  assert.equal(editor.refresh(),false);
  assert.equal(editor.load([{type:"speech",voiceId:"personal",text:"Hi"}]),false);
  ctx.tier="flowey";assert.equal(editor.refresh(),true);
  editor.load([{type:"speech",voiceId:"personal",text:"Hi"},{type:"song",id:"local-track",title:"Local track"},{type:"speech",voiceId:"personal",text:"Hi"}]);
  assert.deepEqual(await editor.generateAll({maxAttempts:1}),{reused:1,created:1});
  assert.equal(calls.length,1);assert.equal(calls[0].voiceId,"personal");
  assert.deepEqual(await editor.generateAll({maxAttempts:0}),{reused:2,created:0});
  const view=new DataView(await (await editor.exportWav()).blob.arrayBuffer());
  assert.deepEqual([44,48,52].map(offset=>Math.round(view.getInt16(offset,true)/32767*10)),[2,4,2]);
  ctx.uid=null;assert.equal(editor.refresh(),false);assert.equal(editor.getState().rows.length,0);
  ctx.uid="second";assert.equal(editor.refresh(),true);
  assert.equal(editor.getCached({type:"speech",voiceId:"personal",text:"Hi"}),null);
 }finally{globalThis.OfflineAudioContext=previousAudio;}
});
test("editing a single line preserves unchanged recordings and prechecks its generation budget",async()=>{
 const container=doc.createElement("section"),calls=[],ctx={uid:"member",tier:"flowey",voices:[{id:"own",name:"Own voice"}]};
 const editor=mountMemberFlowey(container,{getContext:()=>ctx,generate:async r=>{calls.push(r.text);return new Blob([Uint8Array.of(1)]);}});
 editor.load([{type:"speech",voiceId:"own",text:"Keep me."},{type:"speech",voiceId:"own",text:"First draft."}]);
 await editor.generateAll({maxAttempts:2});
 editor.load([{type:"speech",voiceId:"own",text:"Keep me."},{type:"speech",voiceId:"own",text:"Second draft."}]);
 await assert.rejects(editor.generateAll({maxAttempts:0}),/Not enough/);
 assert.deepEqual(calls,["Keep me.","First draft."]);
 assert.deepEqual(await editor.generateAll({maxAttempts:1}),{reused:1,created:1});
 assert.deepEqual(calls,["Keep me.","First draft.","Second draft."]);
});

