import assert from "node:assert/strict";
import {bowlingAudio,ANNOUNCER_INDEX} from "../script/bowling-audio.mjs";
const originalFetch=globalThis.fetch,originalContext=globalThis.AudioContext,originalAudio=globalThis.Audio;
let resumes=0,starts=0,stopped=0,fetched=[],fallback=0;
const node=()=>({connect(next){return next;},disconnect(){}});
class Context{
 constructor(){this.state="suspended";this.sampleRate=44100;this.destination=node();this.currentTime=0;}
 resume(){resumes++;this.state="running";return Promise.resolve();}
 createBuffer(){return {};}
 createBufferSource(){return {...node(),start(){starts++;},stop(){stopped++;}};}
 createGain(){return {...node(),gain:{value:0}};}
 decodeAudioData(data,ok){const b={length:data.byteLength};ok(b);return Promise.resolve(b);}
}
globalThis.AudioContext=Context;globalThis.fetch=async url=>{fetched.push(url);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(8)};};globalThis.Audio=class{constructor(){fallback++;}play(){return Promise.resolve();}pause(){}};
const flush=()=>new Promise(resolve=>setImmediate(resolve));
try{
 const audio=bowlingAudio();audio.prepareVoice();audio.unlock();await flush();
 assert.equal(fetched.length,15);assert.ok(resumes>=1);
 const afterUnlock=starts;
 audio.announce("strike","strike");await flush();assert.equal(starts,afterUnlock+1);assert.equal(fallback,0);
 audio.announce("spare","spare");await flush();assert.equal(starts,afterUnlock+2);assert.ok(stopped>=1);
 audio.setEnabled(false);audio.announce("split","split");await flush();assert.equal(starts,afterUnlock+2);
 audio.setEnabled(true);audio.unlock();audio.announce("open frame","open");audio.stopVoice();await flush();assert.equal(starts,afterUnlock+2);
 assert.equal(ANNOUNCER_INDEX["open frame"],14);assert.equal(ANNOUNCER_INDEX.split,15);
 console.log("Bowling announcer tests passed");
}finally{globalThis.fetch=originalFetch;globalThis.AudioContext=originalContext;globalThis.Audio=originalAudio;}
