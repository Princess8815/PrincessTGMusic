import assert from "node:assert/strict";
import test from "node:test";
import {screenChatMessage} from "./openai-moderation.mjs";

test("OpenAI adapter sends only text and uses a server-side key",async t=>{
 const fetch=t.mock.method(globalThis,"fetch",async(url,options)=>{
  assert.equal(url,"https://api.openai.com/v1/moderations");
  assert.equal(options.headers.Authorization,"Bearer fixture-key");
  assert.equal(options.redirect,"manual");
  assert.deepEqual(JSON.parse(options.body),{model:"omni-moderation-latest",input:"hello"});
  return Response.json({results:[{flagged:false}]});
 });
 assert.deepEqual(await screenChatMessage("hello","fixture-key"),{flagged:false,severe:false});
 await assert.rejects(()=>screenChatMessage("hello",""),/not configured/);
 assert.equal(fetch.mock.callCount(),1);
});
test("malformed moderation responses fail closed",async t=>{
 t.mock.method(globalThis,"fetch",async()=>Response.json({results:[{}]}));
 await assert.rejects(()=>screenChatMessage("hello","fixture-key"),/no decision/);
});

test("generic flags and ordinary profanity do not become harassment strikes",async t=>{
 const fetch=t.mock.method(globalThis,"fetch",async()=>Response.json({results:[{flagged:true,categories:{harassment:true},category_scores:{harassment:.8}}]}));
 assert.deepEqual(await screenChatMessage("fixture","fixture-key"),{flagged:true,severe:false});
 fetch.mock.mockImplementation(async()=>Response.json({results:[{flagged:true,categories:{harassment:true},category_scores:{harassment:.98}}]}));
 assert.deepEqual(await screenChatMessage("fixture","fixture-key"),{flagged:true,severe:true});
});

test("redirects are refused and their location and body are not exposed",async t=>{
 const fetch=t.mock.method(globalThis,"fetch",async()=>new Response("upstream private diagnostics",{status:307,headers:{Location:"https://example.com/"}}));
 await assert.rejects(()=>screenChatMessage("hello","fixture-key"),error=>error.moderationStatus===307&&error.message==="Chat moderation is unavailable.");
 assert.equal(fetch.mock.callCount(),1);
});
