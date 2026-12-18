import test from "node:test";
import assert from "node:assert/strict";
import server from "../rpg-exchange-functions/youtube-search.cjs";
const {youtubeSearchHandler,quotaDate,DAILY_LIMIT,ACCOUNT_LIMIT}=server;
const when=Date.parse("2026-12-18T08:30:00Z");
const member=(query="axolotl",uid="user")=>({auth:{uid,token:{email_verified:true}},data:{query}});
const fail=(code,message)=>{throw Object.assign(new Error(message),{code});};
function fixture({key="server-only-test-key",initial=[],fetcher}={}){
 const documents=new Map(initial),calls=[];
 const doc=path=>({path,collection:name=>({doc:id=>doc(path+"/"+name+"/"+id)})});
 const db={doc,runTransaction:work=>work({get:async ref=>({data:()=>documents.get(ref.path)}),set:(ref,data)=>documents.set(ref.path,data)})};
 const handler=youtubeSearchHandler({db,fail,apiKey:()=>key,clock:()=>when,fetcher:async(url,options)=>{
  calls.push({url,options});
  if(fetcher)return fetcher(url,options);
  return Response.json({items:[{id:{videoId:"M7lc1UVf-VE"},snippet:{title:"A field guide",channelTitle:"YouTube channel"}},{id:{videoId:"<script>"},snippet:{title:"bad id"}},{id:{videoId:"M7lc1UVf-VE"},snippet:{}}]});
 }});
 return {handler,calls,documents};
}
test("YouTube's quota clock uses Pacific midnight",()=>{
 assert.equal(quotaDate(Date.parse("2026-12-18T07:59:59Z")),"2026-12-17");
 assert.equal(quotaDate(Date.parse("2026-12-18T08:00:00Z")),"2026-12-18");
});
test("calls Google only for signed-in verified accounts with a valid query",async()=>{
 const {handler,calls}=fixture();
 await assert.rejects(handler({data:{query:"test"}}),{code:"unauthenticated"});
 await assert.rejects(handler({auth:{uid:"user",token:{}},data:{query:"test"}}),{code:"permission-denied"});
 for(const q of [" ","x","x\ny","x".repeat(121),{}])await assert.rejects(handler(member(q)),{code:"invalid-argument"});
 assert.equal(calls.length,0);
});
test("fetches safe embeddable videos and doesn't return credentials",async()=>{
 const {handler,calls,documents}=fixture();
 assert.deepEqual(await handler(member("  pet axolotl  ")),{videos:[{id:"M7lc1UVf-VE",title:"A field guide",channel:"YouTube channel"}]});
 assert.equal(calls.length,1);
 const {url,options}=calls[0];
 assert.equal(url.origin,"https://www.googleapis.com");assert.equal(url.pathname,"/youtube/v3/search");
 for(const [key,val] of Object.entries({q:"pet axolotl",type:"video",safeSearch:"strict",videoEmbeddable:"true",videoSyndicated:"true",maxResults:"8"}))assert.equal(url.searchParams.get(key),val);
 assert.ok(!url.href.includes("server-only-test-key"));assert.equal(options.headers["x-goog-api-key"],"server-only-test-key");
 const hit=await handler(member("PET AXOLOTL","someone-else"));assert.equal(hit.videos.length,1);
 assert.equal(calls.length,1);assert.equal(documents.get("rpgYouTubeQuota/2026-12-18").count,1);
});
test("reserves the global and per-account quota before calling YouTube",async()=>{
 const day="rpgYouTubeQuota/2026-12-18";
 const all=fixture({initial:[[day,{count:DAILY_LIMIT}]]});
 await assert.rejects(all.handler(member()),{code:"resource-exhausted"});assert.equal(all.calls.length,0);
 const one=fixture({initial:[[day+"/users/user",{count:ACCOUNT_LIMIT}]]});
 await assert.rejects(one.handler(member()),{code:"resource-exhausted"});assert.equal(one.calls.length,0);
 assert.equal(fixture({key:""}).calls.length,0);
 await assert.rejects(fixture({key:""}).handler(member()),{code:"failed-precondition"});
});
test("simultaneous identical searches share one upstream request",async()=>{
 const {handler,calls}=fixture();
 await Promise.all([handler(member()),handler(member("AXOLOTL","other"))]);assert.equal(calls.length,1);
});
