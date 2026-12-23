import test from "node:test";
import assert from "node:assert/strict";
import {makeVoiceHandoff,validVoiceHandoff,validateVoiceScript,renderedWavDuration} from "../script/radio-voice-handoff.mjs";
import {normalizeAdPcm,assembleAdWav} from "../script/radio-ad-assembly.js";
import {parseEpisode} from "../script/episode-studio.mjs";
test("Voice handoff preserves existing Episode Builder tags and scopes job to its owner/destination",()=>{
 const text="[Kirstin]\nWelcome.\n[Audio: Door]\n[Song: Example]";
 const at=Date.now(),job=makeVoiceHandoff({id:"fixture-voice123",uid:"owner-1",destination:"show",script:text,title:"Host intro",now:at});
 assert.equal(job.script,text);assert.ok(validVoiceHandoff(job,"owner-1",at));assert.equal(validVoiceHandoff(job,"other-user",at),false);assert.equal(validVoiceHandoff(job,"owner-1",job.expiresAt),false);
 const parts=parseEpisode(job.script,[{name:"Kirstin",voice_id:"voice-1"}],[{title:"Example",key:"example"}],"model",[{name:"Door",blob:new Blob(["fixture"])}]);assert.deepEqual(parts.map(p=>p.type),["speech","audio","song"]);
 assert.throws(()=>makeVoiceHandoff({id:"fixture-voice123",uid:"owner-1",destination:"elsewhere",script:text}),/Invalid/);
 assert.throws(()=>validateVoiceScript(" "),/script/);
});
test("approved browser-rendered WAV has exact length and malformed or unsupported audio is rejected",async()=>{
 const part=normalizeAdPcm({sampleRate:44100,channels:[new Float32Array(44100*2)]}),{blob}=assembleAdWav([part]);
 assert.equal(await renderedWavDuration(blob,"commercial"),2);assert.equal(await renderedWavDuration(blob,"show"),2);
 await assert.rejects(renderedWavDuration(new Blob(["not audio"]),"show"),/WAV/);
 const invalid=await blob.arrayBuffer();new DataView(invalid).setUint32(40,4,true);
 await assert.rejects(renderedWavDuration(new Blob([invalid],{type:"audio/wav"}),"commercial"),/commercial/);
});
