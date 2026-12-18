"use strict";
const {createHash}=require("node:crypto");
const LOOKUP_LIMIT=8, DAILY_LIMIT=90, ACCOUNT_LIMIT=5, WINDOW_MS=15*60*1000;
const VIDEO=/^[A-Za-z0-9_-]{11}$/;
const calendar=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Los_Angeles",year:"numeric",month:"2-digit",day:"2-digit"});
function quotaDate(now){
 const p=Object.fromEntries(calendar.formatToParts(new Date(now)).map(({type,value})=>[type,value]));
 return p.year+"-"+p.month+"-"+p.day;
}
function publicVideo(row){
 const id=row?.id?.videoId,s=row?.snippet;
 if(!VIDEO.test(id??"")||typeof s?.title!=="string")return null;
 return {id,title:s.title.slice(0,180),channel:typeof s.channelTitle==="string"?s.channelTitle.slice(0,100):""};
}
function youtubeSearchHandler({db,apiKey,fail,fetcher=fetch,clock=Date.now}){
 const cached=new Map(),inFlight=new Map();
 async function reserve(uid,now){
  const day=db.doc("rpgYouTubeQuota/"+quotaDate(now)),person=day.collection("users").doc(uid);
  await db.runTransaction(async tx=>{
   const [both,user]=await Promise.all([tx.get(day),tx.get(person)]);
   const count=both.data()?.count??0,own=user.data()?.count??0;
   if(count>=DAILY_LIMIT||own>=ACCOUNT_LIMIT)fail("resource-exhausted","YouTube search limit reached for today. Pasted video links still work.");
   tx.set(day,{count:count+1});tx.set(person,{count:own+1});
  });
 }
 return async req=>{
  const uid=req.auth?.uid;
  if(!uid)fail("unauthenticated","Sign in to the RPG to search. Pasted video links still work.");
  if(req.auth.token?.email_verified!==true)fail("permission-denied","Verify your PrincessTG email to search. Pasted video links still work.");
  const raw=req.data?.query;
  if(typeof raw!=="string"||raw.length>120||/[\x00-\x1f\x7f]/.test(raw))fail("invalid-argument","Enter a YouTube search up to 120 characters.");
  const query=raw.trim().replace(/\s+/g," ");
  if(query.length<2)fail("invalid-argument","Enter at least two characters to search.");
  const now=clock(),hash=createHash("sha256").update(query.toLowerCase()).digest("hex");
  for(const [key,entry] of cached)if(entry.until<=now)cached.delete(key);
  const hit=cached.get(hash);if(hit)return hit.data;
  if(inFlight.has(hash))return inFlight.get(hash);
  const key=apiKey()?.trim();
  if(!key)fail("failed-precondition","YouTube search is not configured. Pasted video links still work.");
  const pending=(async()=>{
   await reserve(uid,now);
   const endpoint=new URL("https://www.googleapis.com/youtube/v3/search");
   endpoint.search=new URLSearchParams({q:query,part:"snippet",type:"video",videoEmbeddable:"true",videoSyndicated:"true",safeSearch:"strict",maxResults:String(LOOKUP_LIMIT),fields:"items(id/videoId,snippet/title,snippet/channelTitle)"}).toString();
   let response;
   try{response=await fetcher(endpoint,{headers:{"x-goog-api-key":key,"accept":"application/json"},redirect:"error",signal:AbortSignal.timeout(8500)});}
   catch{fail("unavailable","YouTube search is temporarily unavailable.");}
   let payload;
   try{payload=await response.json();}catch{fail("unavailable","YouTube returned an unreadable response.");}
   if(!response.ok){
    if(response.status===429||payload?.error?.errors?.some(e=>["quotaExceeded","dailyLimitExceeded","rateLimitExceeded"].includes(e.reason)))fail("resource-exhausted","YouTube search has reached its limit. Pasted video links still work.");
    fail("unavailable","YouTube search is temporarily unavailable.");
   }
   const items=Array.isArray(payload?.items)?payload.items:[];
   const data={videos:items.slice(0,LOOKUP_LIMIT).map(publicVideo).filter(Boolean)};
   if(cached.size>=180)cached.delete(cached.keys().next().value);
   cached.set(hash,{data,until:clock()+WINDOW_MS});return data;
  })();
  inFlight.set(hash,pending);
  try{return await pending;}finally{inFlight.delete(hash);}
 };
}
module.exports={youtubeSearchHandler,quotaDate,DAILY_LIMIT,ACCOUNT_LIMIT};
