import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile,writeFile,stat} from "node:fs/promises";
import {makeCommunityLocal} from "../scripts/community-local-server.mjs";
const origin="http://127.0.0.1:5502",source=Buffer.from("ID3#################"),candidate=Buffer.from("ID3***************");
const sha=createHash("sha256").update(candidate).digest("hex");
test("admin watermark verifies output, keeps media temporary, and rejects other accounts and origins",async t=>{
 const paths=[];let allowSignal=true;
 const server=makeCommunityLocal({verifyAccount:async(token)=>({uid:"user",mode:token.startsWith("demo")?"emulator":"site",staff:!token.startsWith("free")}),adminWatermarkOptions:{
  narration:"fixture narration.wav",python:"fixture",origin,
  stamp:async(input,output)=>{
   paths.push(input,output);assert.deepEqual(await readFile(input),source);await writeFile(output,candidate);
   return {signalTestPassed:allowSignal,watermarkVersion:"princesstg-signal-v1",sha256:sha};
  }
 }});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));t.after(()=>new Promise(r=>server.close(r)));
 const url="http://127.0.0.1:"+server.address().port+"/admin-local-watermark";
 const call=(token,body=source,site=origin)=>fetch(url,{method:"POST",body,headers:{Origin:site,Authorization:"Bearer "+token,"Content-Type":"audio/mpeg"}});
 assert.equal((await call("free.sample.user")).status,403);
 assert.equal((await call("demo.sample.user")).status,403);
 assert.equal((await call("staff.sample.user",source,"http://localhost:5502")).status,403);
 assert.equal((await call("staff.sample.user",Buffer.alloc(20))).status,415);
 assert.equal(paths.length,0);
 const r=await call("staff.sample.user");
 assert.equal(r.status,200);
 assert.equal(r.headers.get("X-Watermark-Version"),"princesstg-signal-v1");
 assert.equal(r.headers.get("X-Watermark-SHA256"),sha);
 assert.deepEqual(Buffer.from(await r.arrayBuffer()),candidate);
 allowSignal=false;
 const denied=await call("staff.sample.user");
 assert.equal(denied.status,422);assert.match((await denied.json()).error,/Nothing was uploaded/);
 for(const p of paths)await assert.rejects(()=>stat(p),{code:"ENOENT"});
});
