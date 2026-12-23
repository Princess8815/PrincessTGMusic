import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assemble,createRadioApi} from './worker.mjs';
import {buildFixedRadioStations,YEAR_ALBUM_PATHS} from '../../rpg/script/radio-catalog.js';
import {radioMusicSlot,yearAlbumPromoPhase,YEAR_ALBUM_PREMIERE} from '../../rpg/script/radio-music-clock.js';
import {episode2PromoActive} from '../../rpg/script/radio-program.js';
import {RADIO_ADS,RADIO_STATION_IDS,STARLIGHT_EP2_PROMO,YEAR_ALBUM_PROMOS} from '../../rpg/script/radio-ads.js';
import {RADIO_DJ} from '../../rpg/script/radio-dj.js';
import {assignedStationPresentation,STATION_AD_CATALOG,OTHER_STATION_SPOTS,stationPresentation} from '../../rpg/script/radio-station-ads.js';

const BASE='https://princesstg-creations.com/api/radio/v1/';
const STORAGE='https://firebasestorage.googleapis.com/v0/b/music-and-poetry.firebasestorage.app/o/';
const now=Date.UTC(2026,11,21,15,20,12);
const url=path=>STORAGE+encodeURIComponent(path)+'?alt=media';
const f=value=>typeof value==='boolean'?{booleanValue:value}:typeof value==='number'?{doubleValue:value}:typeof value==='string'?{stringValue:value}:Array.isArray(value)?{arrayValue:{values:value.map(f)}}:{mapValue:{fields:fields(value)}};
function fields(value){return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,f(v)]));}
const document=(id,row)=>({name:'projects/music-and-poetry/databases/(default)/documents/songs/'+id,fields:fields(row)});
function song(title,genres,extra={}){return {title,path:'audio/'+title+'.mp3',durationSeconds:60,genres,...extra};}
function fixture(){
  const mix=[
    song('Drive',['Pop Rock']),song('North Star',['Cinematic']),
    song('Hush',['Industrial Metal']),song('Réserve',['Jazz']),
    song('No stream',['Pop']),song('Unmatched stream',['Pop']),
    song('Upcoming',['Metal'],{radioAvailableFrom:'2026-12-22'}),
    song('Not dated',['Rock'],{releaseDate:'tbd'}),
    song('Fiction',['Pop'],{public:false}),song('Clipped',['Metal']),
    song('Members vault',['Jazz']),song('Private box',['Pop']),song('Radio off',['Pop']),
    song('Reassigned',['Rock'])
  ];
  const [drive,star,hush,reserve,noStream,bad,upcoming,tbd,fiction,clipped,paid,privateBox,off,reassigned]=mix;
  const index=[...mix].filter(x=>x!==noStream).map(x=>document(x.title,{path:x.path,url:url(x===bad?'audio/Other.mp3':x.path)}));
  index.push(document('Index-only',{path:'audio/Index-only.mp3',url:url('audio/Index-only.mp3')}));
  index.find(x=>x.fields.path.stringValue===clipped.path).fields.url.stringValue=url(clipped.path)+'&secret=abc';
  index.find(x=>x.fields.path.stringValue===privateBox.path).fields.restricted={booleanValue:true};
  const songs=[
    document('members-vault',{file:paid.path,memberOnly:true}),
    document('radio-off',{file:off.path}),
    document('reassigned',{file:reassigned.path,title:'Reassigned',genres:['Rock']}),
    document('same-track-is-restricted',{file:paid.path,public:true})
  ];
  const settings={'radio-off':{mode:'off'},reassigned:{mode:'station',id:'custom',name:'PTG Test Special',durationSeconds:73}};
  return {lineup:{version:1,tracks:mix},index,songs,settings};
}
function upstream(data=fixture()){
  const calls=[];let unavailable=false;
  return {calls,down(){unavailable=true;},async fetcher(raw,init){
    const u=new URL(raw);calls.push({u,init});
    assert.equal(init.method,'GET');
    assert.equal(init.credentials,'omit');
    assert.equal(init.redirect,'manual');
    if(unavailable)return new Response(null,{status:502});
    if(u.pathname==='/rpg/json/radio-lineup.json')return Response.json(data.lineup);
    if(u.pathname.endsWith('/audioIndex')){
      assert.deepEqual(u.searchParams.getAll('mask.fieldPaths').slice(0,2),['path','url']);
      return Response.json(u.searchParams.has('pageToken')?{documents:data.index.slice(6)}:{documents:data.index.slice(0,6),nextPageToken:'two'});
    }
    if(u.pathname.endsWith('/songs')){
      assert.equal(u.searchParams.getAll('mask.fieldPaths').includes('lyrics'),false);
      assert.equal(u.searchParams.getAll('mask.fieldPaths').includes('submittedBy'),false);
      return Response.json({documents:data.songs});
    }
    if(u.pathname.endsWith('/enums/rpgRadioStations')){
      assert.deepEqual(u.searchParams.getAll('mask.fieldPaths'),['songs','names','profiles','shows','stationAds']);
      return Response.json({fields:fields({songs:data.settings,profiles:data.profiles??{},shows:data.shows??[],stationAds:data.stationAds??[],unrelated:'do not return this'})});
    }
    assert.fail('Unexpected upstream URL: '+u);
  }};
}
const call=(api,route,method='GET')=>api(new Request(BASE+route,{method}));

test('intersects the curated releases and exact public audio paths and fails closed on restricted data',()=>{
 const data=assemble(fixture(),now);
 assert.deepEqual(data.tracks.map(t=>t.title),['Drive','Hush','North Star','Not dated','Reassigned','Réserve']);
 assert.ok(data.stations.has('harbor-drive'));
 assert.ok(data.stations.has('summit-sessions'));
 assert.ok(data.stations.has('grandtour-afterhours'));
 const custom=[...data.stations.values()].find(x=>x.name==='PTG Test Special');
 assert.deepEqual(custom.tracks.map(t=>[t.title,t.durationSeconds]),[['Reassigned',73]]);
 assert.equal(data.stations.get('rock').tracks.some(t=>t.id==='Reassigned'),false);
});
test('only v1 fixed reads and open CORS, with no caller-controlled upstream URLs',async()=>{
 const u=upstream(),api=createRadioApi({fetcher:u.fetcher,clock:()=>now});
 let r=await call(api,'stations','OPTIONS');assert.equal(r.status,204);assert.equal(r.headers.get('access-control-allow-origin'),'*');
 r=await call(api,'stations','POST');assert.equal(r.status,405);assert.equal(r.headers.get('allow'),'GET, HEAD, OPTIONS');
 r=await call(api,'proxy?url=https://evil.example');assert.equal(r.status,404);
 r=await call(api,'stations?station=https://evil.example');assert.equal(r.status,400);assert.equal(u.calls.length,0);
 r=await call(api,'stations','HEAD');assert.equal(r.status,200);assert.equal(await r.text(),'');
 assert.equal(u.calls.length,5,'four sources with one index continuation');
 r=await call(api,'stations');assert.equal(r.status,200);
 assert.equal(u.calls.length,5,'same snapshot reused');
 const json=await r.json();
 assert.equal(json.version,1);assert.equal(json.stations.find(s=>s.id==='mix').trackCount,6);
 assert.equal(json.stations.find(s=>s.id==='grandtour-afterhours').trackCount,2);
});
test('catalogue searches diacritic-insensitively, paginates, and only returns projected public metadata',async()=>{
 const u=upstream(),api=createRadioApi({fetcher:u.fetcher,clock:()=>now});
 let r=await call(api,'catalogue?q=reserve');assert.equal(r.status,200);const matched=await r.json();
 assert.deepEqual(matched.tracks,[{id:'Réserve',title:'Réserve',artist:'PrincessTG',genres:['Jazz'],durationSeconds:60,audioUrl:url('audio/Réserve.mp3')}]);
 r=await call(api,'catalogue?station=grandtour-afterhours&limit=1&offset=1');const page=await r.json();
 assert.deepEqual([page.total,page.limit,page.offset,page.tracks[0].title],[2,1,1,'Réserve']);
 assert.equal((await call(api,'catalogue?station=missing')).status,404);
});
test('independent radios share the same clock and advance exactly at a slot boundary',async()=>{
 const u=upstream();let time=now;
 const left=createRadioApi({fetcher:u.fetcher,clock:()=>time}),right=createRadioApi({fetcher:u.fetcher,clock:()=>time});
 const r=await call(left,'now-playing?station=grandtour-afterhours'),x=await r.json();
 assert.equal(r.headers.get('cache-control'),'no-store');
 assert.deepEqual(await (await call(right,'now-playing?station=grandtour-afterhours')).json(),x);
 assert.equal(x.serverTimeMs,time);assert.ok(x.slot.startMs<=time&&x.slot.endMs>time);
 assert.equal(x.slot.offsetSeconds,(time-x.slot.startMs)/1000);
 time=x.slot.endMs;
 const y=await (await call(right,'now-playing?station=grandtour-afterhours')).json();
 assert.equal(y.slot.startMs,time);assert.equal(y.slot.offsetSeconds,0);assert.notEqual(x.slot.id,y.slot.id);
});
test('Starlight plays Episode 2 only during its four Central airtimes and never lists it in the catalogue',async()=>{
 const u=upstream(),first=Date.UTC(2027,0,1,6);let time=first-1;
 const api=createRadioApi({fetcher:u.fetcher,clock:()=>time});
 const playing=async()=>{const r=await call(api,'now-playing?station=starlight-radio');assert.equal(r.status,200);return r.json();};
 assert.notEqual((await playing()).track?.id,'starlight-show-ep-2');
 assert.equal((await playing()).slot.endMs,first);
 for(const hours of [0,6,12,18]){
  const start=first+hours*3_600_000;
  time=start;const live=await playing();
  assert.equal(live.track.id,'starlight-show-ep-2');assert.equal(live.slot.startMs,start);assert.equal(live.slot.offsetSeconds,0);
  time=start+12_500;assert.equal((await playing()).slot.offsetSeconds,12.5);
  const catalogue=await (await call(api,'catalogue?station=starlight-radio&q=episode')).json();assert.equal(catalogue.total,0);
  time=live.slot.endMs;assert.notEqual((await playing()).track?.id,'starlight-show-ep-2');
 }
});
test('reuses RPG music, station IDs, DJ, ads, and premiere clock without publishing unavailable audio',async()=>{
 const data={lineup:{version:1,tracks:[
   song('100 Voices',['Rock']),song('377 New Problems',['Rock']),song('7 Languages',['Rock']),
   song('Fourth',['Rock']),song('Private',['Rock']),
   ...YEAR_ALBUM_PATHS.map(path=>({path,title:path.slice(6,-4),durationSeconds:60,genres:['Holiday'],radioAvailableFrom:'2027-01-01'}))
 ]},songs:[],settings:{},index:[]};
 data.index=data.lineup.tracks.map(t=>document(t.title,{path:t.path,url:url(t.path),...(t.title==='Private'?{private:true}:{})}));
 let time=now;
 const api=createRadioApi({fetcher:upstream(data).fetcher,clock:()=>time});
 const rock=buildFixedRadioStations(data.lineup,{today:'2026-12-21'}).find(s=>s.id==='rock');
 const kinds=new Set();
 for(let i=0;i<80;i++){
   const pr={ads:RADIO_ADS,ids:RADIO_STATION_IDS,dj:RADIO_DJ,releasePromo:YEAR_ALBUM_PROMOS[yearAlbumPromoPhase(time)],...(episode2PromoActive(time)?{featuredPromo:STARLIGHT_EP2_PROMO}:{})};
   const expected=radioMusicSlot(rock,time,stationPresentation(rock.id,pr));
   const actual=await (await call(api,'now-playing?station=rock')).json();
   assert.equal(actual.slot.id,expected.key);assert.equal(actual.slot.startMs,expected.start);assert.equal(actual.slot.endMs,expected.end);
   assert.equal(actual.slot.offsetSeconds,expected.offsetSeconds);
   if(expected.track.title==='Private'){assert.equal(actual.track,null);assert.equal(actual.unavailable,true);kinds.add('gap');}
   else {assert.equal(actual.track.title,expected.track.title);kinds.add(actual.track.kind??'song');}
   time=actual.slot.endMs;
 }
 assert.deepEqual([...kinds].sort(),['break','gap','intro','song','station-id']);
 time=YEAR_ALBUM_PREMIERE+14_000;
 const premiere=await (await call(api,'now-playing?station=holiday')).json();
 assert.equal(premiere.track.title,'January');assert.equal(premiere.slot.offsetSeconds,14);
 const catalog=await (await call(api,'catalogue?station=holiday&q=January')).json();assert.ok(!catalog.tracks?.length,'advance listens are not listed on demand');
});
test('an authored ad is limited to its single shared or exclusive station',()=>{
 const pop={station:'custom-ptg-pop-7hj3ud',file:'ad-pop-test.mp3',title:'Pop Test',durationSeconds:2};
 const drive={station:'harbor-drive',file:'ad-drive-test.mp3',title:'Drive Test',durationSeconds:3};
 const present=assignedStationPresentation([pop,drive]),base={ads:[]};
 assert.equal(present('custom-ptg-pop-7hj3ud',base).rotationAds[0].title,pop.title);
 assert.equal(present('harbor-drive').rotationAds[0].title,drive.title);
 for(const id of ['mix','custom-ptg-rock-1xyhkn3','custom-ptg-metal-wcgyg5','summit-sessions','grandtour-afterhours','starlight-radio'])assert.equal(present(id,base),base);
 assert.equal(present(pop.station,base),present(pop.station,base));
 assert.throws(()=>assignedStationPresentation([pop,{...pop,station:drive.station}]),/duplicate/);
});
test('drops an expired snapshot when upstream becomes unavailable',async()=>{
 const u=upstream();let time=now;
 const api=createRadioApi({fetcher:u.fetcher,clock:()=>time});
 assert.equal((await call(api,'stations')).status,200);
 u.down();time+=61_000;
 const response=await call(api,'catalogue');assert.equal(response.status,503);
 assert.deepEqual(await response.json(),{error:'Radio catalogue temporarily unavailable'});
});

test('each station airs only its assigned recording in an existing spaced commercial break',()=>{
 const tracks=Array.from({length:10},(_,i)=>({path:'audio/Track-'+i+'.mp3',durationSeconds:60+i}));
 const ptgFiles=new Set(STATION_AD_CATALOG.map(ad=>'/rpg/assets/radio/'+ad.file));
 assert.equal(ptgFiles.size,3);
 const legacy={path:'/rpg/assets/radio/ad-existing.mp3',durationSeconds:7,ad:true};
 const base={ads:[legacy]};
 assert.deepEqual(Object.values(OTHER_STATION_SPOTS).slice(0,5),[0,1,0,2,1]);
 for(const id of [...STATION_AD_CATALOG.map(ad=>ad.station),...Object.keys(OTHER_STATION_SPOTS)]){
  const station={id,tracks},reversed={id,tracks:[...tracks].reverse()};
  const assignment=STATION_AD_CATALOG.find(row=>row.station===id)??STATION_AD_CATALOG[OTHER_STATION_SPOTS[id]];
  const expected={path:'/rpg/assets/radio/'+assignment.file,durationSeconds:assignment.durationSeconds};
  let cursor=Date.UTC(2026,11,16),played=0,spots=0,ordinary=0,lastAssigned=null;
  for(let i=0;played<140;i++){
   assert.ok(i<250,'schedule must advance');
   const presentation=stationPresentation(id,base);
   const slot=radioMusicSlot(station,cursor,presentation);
   assert.deepEqual(slot,radioMusicSlot(reversed,cursor,stationPresentation(id,base)));
   assert.equal(slot.start,cursor);
   assert.ok(slot.end>cursor);
   if(ptgFiles.has(slot.track.path)){
    assert.equal(slot.track.path,expected.path);
    assert.equal(played%4,0,'assigned ad occupies an existing four-song break');
    assert.equal(slot.end-slot.start,Math.round(expected.durationSeconds*1000));
    if(lastAssigned!==null)assert.ok(slot.start-lastAssigned>=20*60000&&slot.start-lastAssigned<=40*60000,'short-duration songs stay near target, no per-pass ad spam');
    lastAssigned=slot.start;spots++;
   }else if(slot.track.path===legacy.path){ordinary++;assert.equal(played%4,0);}
   else played++;
   cursor=slot.end;
  }
  assert.ok(spots>=4&&ordinary>0);
  assert.equal(spots+ordinary,Math.floor((played-1)/4),'no additional commercial insertion over songs');
 }
});
test('the three Sanctuary recordings stay on their respective car stations',async()=>{
 const origin=Date.UTC(2026,11,16);
 const expected=new Map([["harbor-drive",["duck","Duck",31.23]],["summit-sessions",["refridge","Refridge",28.18]],["grandtour-afterhours",["starlight-show","Starlight Show",39.98]]]);
 let time=origin;
 const api=createRadioApi({fetcher:upstream().fetcher,clock:()=>time});
 const stations=(await (await call(api,'stations')).json()).stations;
 for(const station of stations){
   time=origin;
   let spots=0;
   const assignment=expected.get(station.id);
   for(let i=0;i<24;i++){
     const {slot,track}=await (await call(api,'now-playing?station='+station.id)).json();
     if(!slot?.endMs||slot.endMs<=time)break;
     time=slot.endMs;
     if(track?.kind==='break'&&assignment)assert.match(track.audioUrl,/\/ad-sanctuary-/);
     if(track?.audioUrl?.includes('/ad-sanctuary-')){
       assert.ok(assignment,station.id+' must not air a Sanctuary spot');
       assert.ok(track.audioUrl.endsWith('/ad-sanctuary-'+assignment[0]+'.mp3'));
       assert.equal(track.title,assignment[1]);assert.equal(track.durationSeconds,assignment[2]);
       spots++;
     }
   }
   if(assignment)assert.ok(spots>=1,station.id+' must air its assigned recording');
   const catalogue=await (await call(api,'catalogue?station='+station.id)).json();
   assert.ok(!catalogue.tracks?.some(t=>t.audioUrl.includes('/ad-sanctuary-')));
 }
});

test("published show joins exact ordered segments across independent worker listeners, no leakage in catalogue",async()=>{
 const f=fixture(),start=Date.UTC(2026,11,21,16,30),pool=f.lineup.tracks.slice(0,4);
 f.shows=[{id:"show-fixture",title:"Fixture radio show",segments:[{type:"audio",path:"radio-shows/abcdef12345.mp3",title:"Opening",durationSeconds:20},{type:"music"},{type:"song",path:"audio/Hush.mp3",title:"Hush",durationSeconds:60}],airings:[{station:"mix",zone:"America/Chicago",date:"2026-12-21",time:"10:30",repeat:"once"}],pools:{mix:pool}}];
 let time=start-1000;const one=createRadioApi({fetcher:upstream(f).fetcher,clock:()=>time}),two=createRadioApi({fetcher:upstream(f).fetcher,clock:()=>time});
 const play=async api=>{const r=await api(new Request(BASE+"now-playing?station=mix"));assert.equal(r.status,200);return r.json();};
 const before=await play(one);assert.ok(before.slot.endMs<=start);assert.notEqual(before.track?.title,"Opening");
 time=start+1000;const a=await play(one),b=await play(two);assert.equal(a.slot.id,b.slot.id);assert.equal(a.track.title,"Opening");assert.equal(a.slot.offsetSeconds,1);assert.match(a.track.audioUrl,/radio-shows%2Fabcdef12345[.]mp3[?]alt=media$/);assert.ok(!a.track.audioUrl.includes("token="));
 time=start+20000;const normal=await play(one);assert.equal(normal.track.showTitle,"Fixture radio show");assert.notEqual(normal.track.title,"Opening");assert.equal(normal.slot.startMs,start+20000);
 time=normal.slot.endMs;const selected=await play(two);assert.equal(selected.track.title,"Hush");assert.equal(selected.slot.startMs,time);
 time=selected.slot.endMs;const after=await play(one);assert.ok(!after.track?.show);assert.ok(after.slot.endMs>time);
 const catalogue=await (await one(new Request(BASE+"catalogue?station=mix"))).json();assert.ok(!catalogue.tracks.some(t=>t.title==="Opening"));
});
test("released explicitly assigned uploads work before the curated manifest refresh, while index-only uploads stay excluded",()=>{
 const f=fixture(),path="audio/New Release.mp3";f.index.push(document("new-release",{path,url:url(path)}));f.songs.push(document("new-release",{file:path,title:"New Release",genre:"Industrial Metal"}));f.settings["new-release"]={mode:"station",id:"metal",additionalStations:[{id:"custom",key:"custom-ptg-metal-wcgyg5",name:"PTG Metal"}],durationSeconds:180};
 const result=assemble(f,now);
 assert.ok(result.approved.has(path));assert.ok(result.stations.get("metal").tracks.some(t=>t.path===path));assert.ok(result.stations.get("custom-ptg-metal-wcgyg5").tracks.some(t=>t.path===path));
 assert.ok(!result.approved.has("audio/Index-only.mp3"));
});

test("staff-assigned TBD and future streaming dates can play on-demand and on-air, actual publication restrictions still win",()=>{
 const f=fixture(),path="audio/Undated Assigned.mp3";f.index.push(document("undated-assigned",{path,url:url(path),releaseDate:"tbd"}));f.songs.push(document("undated-assigned",{file:path,title:"Undated Assigned",genre:"Industrial Metal",releaseDate:"tbd"}));f.settings["undated-assigned"]={mode:"station",id:"metal",additionalStations:[{id:"custom",key:"custom-ptg-metal-wcgyg5",name:"PTG Metal"}],durationSeconds:120};
 const s=assemble(f,now);assert.ok(s.approved.has(path));assert.ok(s.onAir.has(path));for(const id of ["metal","custom-ptg-metal-wcgyg5"])assert.ok(s.stations.get(id).broadcast.tracks.some(t=>t.path===path));
 f.songs.at(-1).fields.private={booleanValue:true};const revoked=assemble(f,now);assert.ok(!revoked.onAir.has(path)); delete f.songs.at(-1).fields.private; f.songs.at(-1).fields.releaseDate={stringValue:"2027-01-05"}; const futureStream=assemble(f,now);assert.ok(futureStream.onAir.has(path));assert.ok(futureStream.approved.has(path)); f.songs.at(-1).fields.websiteAvailableFrom={stringValue:"2027-01-05"}; assert.ok(!assemble(f,now).onAir.has(path)); assert.ok(!assemble(f,now).approved.has(path)); delete f.songs.at(-1).fields.websiteAvailableFrom; f.songs.at(-1).fields.releaseDate={stringValue:"tbd"}; f.settings["undated-assigned"]={mode:"off"}; assert.ok(!assemble(f,now).onAir.has(path));
});


test("show may select a public catalogue song absent from normal rotation without leaking private/off songs",async()=>{
 const data=fixture(),title="Show only song",path="audio/"+title+".mp3";
 data.songs.push(document("show-only",{file:path,title,releaseDate:"tbd"}));data.index.push(document("show-only",{path,url:url(path)}));
 const part={type:"song",path,title,durationSeconds:72};
 data.shows=[{id:"show-choice-1234",title:"Chosen recording",segments:[part],airings:[{station:"metal",zone:"America/Chicago",date:"2026-12-21",time:"09:20",repeat:"once"}],pools:{metal:[]}}];
 const api=createRadioApi({fetcher:upstream(data).fetcher,clock:()=>now});
 const live=await (await call(api,"now-playing?station=metal")).json();
 assert.equal(live.track.title,title);assert.equal(live.track.audioUrl,url(path));assert.equal(live.track.kind,"show-song");
 assert.equal((await (await call(api,"catalogue?q=Show%20only")).json()).total,0);
 data.settings["show-only"]={mode:"off"};
 const restricted=createRadioApi({fetcher:upstream(data).fetcher,clock:()=>now});
 assert.equal((await (await call(restricted,"now-playing?station=metal")).json()).track,null);
});
test("uploaded commercial uses one gated recording for two station schedules and does not alter unassigned stations",async()=>{
 const data=fixture(),path="radio-shows/123456789abc.mp3",title="Shared commercial";
 data.stationAds=[{id:"ad-multiple123",path,title,durationSeconds:21.5,stations:["metal","pop"]}];
 let time=now;
 const api=createRadioApi({fetcher:upstream(data).fetcher,clock:()=>time});
 for(const station of ["metal","pop"]){
  time=now;let found=false;
  for(let i=0;i<160;i++){
   const live=await (await call(api,"now-playing?station="+station)).json();
   if(live.track?.title===title){found=true;assert.equal(live.track.kind,"break");assert.equal(live.track.audioUrl,url(path));assert.equal(live.slot.endMs-live.slot.startMs,21500);time=live.slot.endMs-1;assert.equal((await (await call(api,"now-playing?station="+station)).json()).track.title,title);break;}
   time=live.slot.endMs;
  }
  assert.ok(found,"No assigned ad played on "+station);
 }
 const plain=assemble({...data,stationAds:[]},now),changed=assemble(data,now);
 assert.deepEqual(changed.stations.get("rock").tracks,plain.stations.get("rock").tracks);
});


import {STATIC_RADIO_ADS,adSegment} from "../../rpg/script/radio-ad-library.js";
test("Worker serves premade and saved inactive commercials as sequential manual show segments",async()=>{
 const data=fixture(),start=Date.UTC(2026,11,21,15,20,0),staticAd=STATIC_RADIO_ADS.find(a=>a.archived),managed={id:"ad-library123",path:"radio-shows/library123.mp3",title:"Show library spot",durationSeconds:14.25,stations:[]};
 data.stationAds=[managed];data.shows=[{id:"show-manualad123",title:"Ad segments",segments:[adSegment(staticAd),adSegment(managed),{type:"song",path:"audio/Hush.mp3",title:"Hush",durationSeconds:60}],airings:[{station:"metal",zone:"America/Chicago",date:"2026-12-21",time:"09:20",repeat:"once"}],pools:{metal:[]}}];
 let time=start;const api=createRadioApi({fetcher:upstream(data).fetcher,clock:()=>time});
 const play=async()=>{const r=await call(api,"now-playing?station=metal");assert.equal(r.status,200);return r.json();};
 const first=await play();assert.equal(first.track.id,staticAd.id);assert.equal(first.track.kind,"break");assert.equal(first.track.audioUrl,"https://princesstg-creations.com"+staticAd.path);assert.equal(first.slot.endMs-first.slot.startMs,Math.round(staticAd.durationSeconds*1000));
 time=first.slot.endMs;const next=await play();assert.equal(next.track.id,managed.id);assert.equal(next.track.audioUrl,url(managed.path));assert.equal(next.slot.startMs,time);assert.equal(next.slot.endMs-time,14250);
 time=next.slot.endMs;const song=await play();assert.equal(song.track.title,"Hush");assert.equal(song.slot.startMs,time);assert.equal(song.track.kind,"show-song");
 time=song.slot.endMs;const regular=await play();assert.ok(!regular.track?.show);
 assert.equal((await (await call(api,"catalogue?q=Show%20library")).json()).total,0);
});
