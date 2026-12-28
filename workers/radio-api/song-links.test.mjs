import test from 'node:test';
import assert from 'node:assert/strict';
import {createRadioApi} from './worker.mjs';
import {publicSongLinks} from './song-links.mjs';
const origin='https://princesstg-creations.com/api/radio/v1/song-links';
const prefix='projects/music-and-poetry/databases/(default)/documents/songs/';
const field=v=>typeof v==='boolean'?{booleanValue:v}:typeof v==='string'?{stringValue:v}:v;
const item=(id,title,extra={})=>({name:prefix+id,fields:Object.fromEntries(Object.entries({title,pageId:id,...extra}).map(([k,v])=>[k,field(v)]))});
const date=Date.parse('2026-12-28T18:00:00Z');
test('only canonical public title/id; embargo, private, malformed and invalid IDs excluded',()=>{
 const rows=[item('never-too-late','Never Too Late',{releaseDate:'2027-05-01',lyrics:'must not return',file:'private.mp3'}),item('a','Alpha'),item('private','Private',{visibility:'private'}),item('hidden','Hidden',{hidden:true}),item('draft','Draft',{published:false}),item('future','Future',{websiteAvailableFrom:'2026-12-29'}),item('bad-date','Invalid',{availableFrom:'2026-02-30'}),item('bad-flag','Invalid',{public:'false'}),item('not-free','Not free',{free:false}),item('bad-id/segment','Bad'),item('wrong-id','Mismatch',{pageId:'mismatch'}),item('bad-title',"Control\x01"),item('empty',''),item('bad-field','Bad',{restricted:{arrayValue:{values:[]}}})];
 assert.deepEqual(publicSongLinks(rows,'2026-12-28'),[{title:'Alpha',id:'a'},{title:'Never Too Late',id:'never-too-late'}]);
 assert.throws(()=>publicSongLinks([rows[0],rows[0]],'2026-12-28'),/Duplicate/);
});
test('GET/HEAD, paging, cache refresh, reject queries and writes; no audio/lyrics or account access',async()=>{
 let now=date,calls=0;let fresh=false;
 const api=createRadioApi({clock:()=>now,fetcher:async(input,init)=>{
  const u=new URL(input);calls++;
  assert.equal(u.origin,'https://firestore.googleapis.com');
  assert(u.pathname.endsWith('/documents/songs'));assert.equal(init.method,'GET');assert.equal(init.credentials,'omit');assert.equal(init.redirect,'manual');
  const mask=u.searchParams.getAll('mask.fieldPaths');assert(mask.includes('title'));assert(mask.includes('pageId'));assert(mask.includes('published'));assert(!mask.includes('lyrics')&&!mask.includes('file')&&!mask.includes('url'));
  const page=u.searchParams.get('pageToken');
  return Response.json(page?{documents:[item('never-too-late','Never Too Late'),...(fresh?[item('new-song','New Song')]:[])]}:{documents:[item('a','Alpha')],nextPageToken:'next'});
 }});
 let r=await api(new Request(origin));assert.equal(r.status,200);assert.equal(r.headers.get('Cache-Control'),'public, max-age=60');assert.deepEqual(await r.json(),{version:1,songs:[{title:'Alpha',id:'a'},{title:'Never Too Late',id:'never-too-late'}]});assert.equal(calls,2);
 r=await api(new Request(origin,{method:'HEAD'}));assert.equal(r.status,200);assert.equal(await r.text(),'');assert.equal(calls,2);
 r=await api(new Request(origin+'?q=typed'));assert.equal(r.status,400);assert.equal(calls,2);
 r=await api(new Request(origin,{method:'POST',body:'draft'}));assert.equal(r.status,405);assert.equal(calls,2);
 r=await api(new Request(origin,{method:'OPTIONS'}));assert.equal(r.status,204);
 fresh=true;now+=61_000;r=await api(new Request(origin));assert.equal((await r.json()).songs.length,3);assert.equal(calls,4);
});
test('upstream unavailable, empty, duplicate cursor and invalid pages fail closed without stale replacement',async()=>{
 for(const fetcher of [async()=>new Response('',{status:403}),async()=>Response.json({documents:[]}),async()=>Response.json({nextPageToken:'loop'}),async()=>Response.json({documents:{}})]){
  const api=createRadioApi({clock:()=>date,fetcher});const r=await api(new Request(origin));assert.equal(r.status,503);assert.deepEqual(await r.json(),{error:'Song links temporarily unavailable'});
 }
});
test('concurrent independent clients share one fresh fetch; failure after TTL never returns cached old list',async()=>{
 let calls=0,now=date,fail=false;
 const api=createRadioApi({clock:()=>now,fetcher:async()=>{calls++;await new Promise(r=>setTimeout(r,10));return fail?new Response('',{status:503}):Response.json({documents:[item('a','Alpha')]})}});
 const rows=await Promise.all([api(new Request(origin)),api(new Request(origin))]);assert(rows.every(r=>r.status===200));assert.equal(calls,1);
 now+=61_000;fail=true;assert.equal((await api(new Request(origin))).status,503);
});
