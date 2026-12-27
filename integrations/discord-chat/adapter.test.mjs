import assert from "node:assert/strict";
import {test} from "node:test";
import {createAdapter,safe,uuid} from "./adapter.mjs";
const channel="1586633438549516299",guild="1563932523799773295",author={id:"123456789012345678",username:"Example"};
const m=(n,content,extra={})=>({id:String(1586633440000000000n+BigInt(n)),channel_id:channel,type:0,author,content,...extra});
test("only opted-in messages from exactly one channel, no private codes, commands, bots, mentions, attachments or historical data",async()=>{
 const sent=[],discordMessages=[],prefs={};let first=true;
 const adapter=createAdapter({preferences:prefs,discord:async(method,path,body)=>{if(method==="POST"){sent.push({path,body});return {id:"1"};}if(path==="/channels/"+channel)return {id:channel,guild_id:guild,type:0};if(first){first=false;return [m(1,"old")];}return discordMessages.splice(0);},worker:async(method,path,body)=>{if(method==="POST"){sent.push({path,body});return {};}return {cursor:"0",messages:[]};}});
 await adapter.initialize();
 discordMessages.push(m(2,"before consent"),m(3,"!ptgchat on"),m(4,"public message"),m(5,"deadbeefdeadbeefdeadbeefdeadbeef"),m(6,"/ptglink secret"),m(7,"private",{channel_id:"111111111111111111"}),m(8,"bot",{author:{...author,bot:true}}),m(9,"attachment",{attachments:[{}]}),m(10,"@everyone"),m(11,"!ptgchat off"),m(12,"after consent"));
 await adapter.inbound();
 const posts=sent.filter(x=>x.path==="/publish");assert.equal(posts.length,1);assert.equal(posts[0].body.body,"public message");assert.equal(posts[0].body.id,uuid(m(4,"").id));assert.equal(Object.keys(prefs).length,0);
});
test("only source-labeled website/Minecraft output, no ping, Discord and RPG excluded",async()=>{
 const sent=[];let f=0;
 const adapter=createAdapter({discord:async(method,path,body)=>{if(method==="POST"){sent.push(body);return {};}if(path==="/channels/"+channel)return {id:channel,guild_id:guild,type:0};return [];},worker:async()=>++f===1?{cursor:"10",messages:[]}:{cursor:"12",messages:["website","minecraft","discord","rpg"].map(source=>({id:source,name:"Example",body:"**hello**",source}))}});
 await adapter.initialize();await adapter.outbound();assert.equal(sent.length,2);assert(sent[0].content.startsWith("[Website]"));assert(sent[1].content.startsWith("[Minecraft]"));assert.deepEqual(sent[0].allowed_mentions.parse,[]);assert(sent[0].enforce_nonce);
});
test("wrong channel or guild fails closed before polling",async()=>{
 const a=createAdapter({discord:async()=>({id:channel,guild_id:"wrong",type:0}),worker:async()=>{throw Error("must not call");}});
 await assert.rejects(a.initialize(),/channel verification/);
});
test("filters sensitive commands and codes",()=>{for(const x of ["/tell name hi","!ptgchat on","abc 0123456789abcdef0123456789abcdef","@everyone","<@123>","hello\nthere"])assert(!safe(x));assert(safe("Hello world"));});

