import assert from "node:assert/strict";
import test from "node:test";
import {screenChatMessage} from "./openai-moderation.mjs";

test("OpenAI adapter sends only text and uses a server-side key",async t=>{
 const fetch=t.mock.method(globalThis,"fetch",async(url,options)=>{
  assert.equal(url,"https://api.openai.com/v1/moderations");
  assert.equal(options.headers.Authorization,"Bearer fixture-key");
  assert.equal(options.redirect,"error");
  assert.deepEqual(JSON.parse(options.body),{model:"omni-moderation-latest",input:"hello"});
  return Response.json({results:[{flagged:false}]});
 });
 assert.equal(await screenChatMessage("hello","fixture-key"),false);
 await assert.rejects(()=>screenChatMessage("hello",""),/not configured/);
 assert.equal(fetch.mock.callCount(),1);
});
test("malformed moderation responses fail closed",async t=>{
 t.mock.method(globalThis,"fetch",async()=>Response.json({results:[{}]}));
 await assert.rejects(()=>screenChatMessage("hello","fixture-key"),/no decision/);
});
