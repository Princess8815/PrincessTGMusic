import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
import {assembleAdWav,normalizeAdPcm,AD_SAMPLE_RATE} from "../script/radio-ad-assembly.js";
// Use the same pinned encoder dependency as the existing browser conversion
// worker. No audio playback, upload, paid generation, or dependency install.
test("actual existing LAME browser worker converts a rendered commercial into MP3",async()=>{
 const libraryURL="https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js";
 const library=process.env.LAME_JS_PATH?await readFile(process.env.LAME_JS_PATH,"utf8"):await fetch(libraryURL,{signal:AbortSignal.timeout(30000)}).then(async r=>{assert.ok(r.ok,"LAME CDN status "+r.status);return r.text();});
 const worker=await readFile(new URL("../script/audio-encode-worker.js",import.meta.url),"utf8");
 const mono=Float32Array.from({length:AD_SAMPLE_RATE},(_,i)=>Math.sin(i*2*Math.PI*440/AD_SAMPLE_RATE)*.1);
 const part=normalizeAdPcm({sampleRate:AD_SAMPLE_RATE,channels:[mono]});const rendered=assembleAdWav([part]);assert.equal(rendered.durationSeconds,1);
 const wave=new DataView(await rendered.blob.arrayBuffer());
 const channels=[0,1].map(ch=>Float32Array.from({length:AD_SAMPLE_RATE},(_,i)=>wave.getInt16(44+(i*2+ch)*2,true)/32768));
 const results=[],ctx=vm.createContext({Blob,Uint8Array,Int16Array,Float32Array,console,self:{postMessage:m=>results.push(m)}});
 ctx.importScripts=url=>{assert.equal(url,libraryURL);vm.runInContext(library,ctx);};
 vm.runInContext(worker,ctx);ctx.self.onmessage({data:{channels,sampleRate:AD_SAMPLE_RATE,bitrate:320}});
 assert.ok(!results.some(x=>x.error),JSON.stringify(results.filter(x=>x.error)));
 const mp3=results.find(x=>x.blob)?.blob;assert.ok(mp3 instanceof Blob);assert.equal(mp3.type,"audio/mpeg");
 const bytes=new Uint8Array(await mp3.arrayBuffer());assert.ok(bytes.length>10000);assert.equal(bytes[0],0xff);assert.equal(bytes[1]&0xe0,0xe0);
});
