import test from "node:test";
import assert from "node:assert/strict";
import {autoTagMemberScript,parseMemberScript,memberVoiceTag,memberSongTag} from "../script/member-script.mjs";
const voices=[{id:"v1",name:"Roger"},{id:"v2",name:"Sam"},{id:"v3",name:"Same"},{id:"v4",name:"Same"}];
const songs=[{id:"device:1",title:"Theme Song"},{id:"device:2",title:"Theme Song"}];
const args={voices,songs,defaultId:"v1"};
test("auto tags matching speakers and keeps local song cues in order without adding them to dialogue",()=>{
 const script="Opening line.\nSam: Your turn.\n"+memberSongTag(songs[1])+"\nStill Sam.\nRoger: Back again.";
 const tagged=autoTagMemberScript(script,voices,"v1");
 assert.equal(autoTagMemberScript(tagged,voices,"v1"),tagged);
 assert.deepEqual(parseMemberScript(tagged,args),[
  {type:"speech",voiceId:"v1",text:"Opening line."},
  {type:"speech",voiceId:"v2",text:"Your turn."},
  {type:"song",id:"device:2"},
  {type:"speech",voiceId:"v2",text:"Still Sam."},
  {type:"speech",voiceId:"v1",text:"Back again."}
 ]);
});
test("voice picker IDs disambiguate matching names, and typed tags work for unique voices",()=>{
 assert.deepEqual(parseMemberScript("[Sam] Good morning.\n"+memberVoiceTag(voices[3])+" Hello.",args),[
  {type:"speech",voiceId:"v2",text:"Good morning."},{type:"speech",voiceId:"v4",text:"Hello."}
 ]);
 assert.throws(()=>parseMemberScript("[Same] Hello.",args),/ambiguous voice/);
});
test("missing, shared-catalog and ambiguous songs fail before speech is sent",()=>{
 for(const tag of ["[Song: Missing]","[Song: Theme Song]","[Song: princess:secret]"])
  assert.throws(()=>parseMemberScript("Hello.\n"+tag,args),/local song/);
 assert.throws(()=>parseMemberScript(memberSongTag(songs[0])+" Must be separate.",args),/own line/);
});
test("basic untagged scripts stay a single narration and budgets count speech only",()=>{
 assert.deepEqual(parseMemberScript("Hello.",args),[{type:"speech",voiceId:"v1",text:"Hello."}]);
 assert.equal(parseMemberScript("[Sam] 😀\n"+memberSongTag(songs[0]),{...args,maxCharacters:1}).length,2);
 assert.throws(()=>parseMemberScript("ab",{...args,maxCharacters:1}),/spoken characters/);
 assert.throws(()=>parseMemberScript(Array(6).fill("[Roger] Again.").join("\n"),args),/5 spoken sections/);
});
