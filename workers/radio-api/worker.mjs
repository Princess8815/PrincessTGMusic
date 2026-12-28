import {createSongLinks} from './song-links.mjs';
import {matchRadioAd} from "../../rpg/script/radio-ad-library.js";
import {SONG_PUBLICATION_FIELDS,songPublicationRestricted} from "../../script/song-publication.js";
import {radioShowSlot,showAudioUrl,beforeShowSlot,readShow} from "../../rpg/script/radio-show-schedule.js";
import {brandStation} from "../../rpg/script/radio-branding.js";
import {radioMusicSlot,radioClipUrl,yearAlbumPromoPhase} from '../../rpg/script/radio-music-clock.js';
import {buildFixedRadioStations,applyRadioSongSettings,radioPublicLinks,radioReleaseDay,radioStationChoices,addShowOnlyStations,manifestRadioTrack,YEAR_ALBUM_PATHS} from '../../rpg/script/radio-catalog.js';
import {RADIO_ADS,RADIO_STATION_IDS,STARLIGHT_EP2_PROMO,YEAR_ALBUM_PROMOS} from '../../rpg/script/radio-ads.js';
import {RADIO_DJ} from '../../rpg/script/radio-dj.js';
import {assignedStationPresentation,stationPresentation,readUploadedStationAds,withUploadedStationAds,SANCTUARY_STATION_ADS} from '../../rpg/script/radio-station-ads.js';
import {STARLIGHT_STATION,EPISODE_2_AIRINGS,currentStarlightAiring,starlightProgramUrl,addStarlightRadio,episode2PromoActive} from '../../rpg/script/radio-program.js';
import {readRadioSetting,isCustomRadioKey} from '../../script/radio-song-settings.js';

const API='/api/radio/v1/';
const SITE='https://princesstg-creations.com';
const LINEUP=SITE+'/rpg/json/radio-lineup.json';
const DB='https://firestore.googleapis.com/v1/projects/music-and-poetry/databases/(default)/documents';
const INDEX=DB+'/audioIndex';
const SONGS=DB+'/songs';
const CONFIG=DB+'/enums/rpgRadioStations';
const STORAGE='https://firebasestorage.googleapis.com';
const OBJECT_PATH='/v0/b/music-and-poetry.firebasestorage.app/o/';
const TTL=60_000,MAX_PAGES=12;
const headers={
  'Content-Type':'application/json; charset=utf-8',
  'Access-Control-Allow-Origin':'*',
  'Access-Control-Allow-Methods':'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers':'Accept',
  'Access-Control-Max-Age':'600',
  'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer',
};
const clean=(s,limit=160)=>typeof s==='string'&&s.length<=limit&&!/[\p{Cc}\p{Cf}]/u.test(s)?s.trim():'';
const validPath=s=>typeof s==='string'&&s.length<=350&&/^audio\/[^/\\\p{Cc}\p{Cf}]+\.mp3$/iu.test(s)&&!s.includes('..');
const SONG_FIELDS=["file","path","title","genre","genres",...SONG_PUBLICATION_FIELDS];
const INDEX_FIELDS=["path","url",...SONG_PUBLICATION_FIELDS];
const centralDate=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'});
function centralDay(now){
  const dates=Object.fromEntries(centralDate.formatToParts(now).map(p=>[p.type,p.value]));
  return dates.year+'-'+dates.month+'-'+dates.day;
}
const restricted=songPublicationRestricted;
function entries(fields){return Object.fromEntries(Object.entries(fields??{}).map(([k,v])=>[k,decode(v)]));}
function decode(v){
  return v?.stringValue??v?.booleanValue??v?.doubleValue??
    (v?.integerValue!==undefined?Number(v.integerValue):undefined)??
    (v?.mapValue?entries(v.mapValue.fields):v?.arrayValue?(v.arrayValue.values??[]).map(decode):undefined);
}
function approvedUrl(path,input){
  if(!validPath(path)||typeof input!=='string'||input.length>1000)return null;
  try{
    const u=new URL(input);
    if(u.origin!==STORAGE||u.username||u.password||u.hash||!u.pathname.startsWith(OBJECT_PATH))return null;
    if(decodeURIComponent(u.pathname.slice(OBJECT_PATH.length))!==path)return null;
    if(u.searchParams.getAll('alt').length!==1||u.searchParams.get('alt')!=='media')return null;
    if([...u.searchParams.keys()].some(k=>k!=='alt'&&k!=='token')||u.searchParams.getAll('token').length>1)return null;
    // This is only a token already published anonymously in audioIndex and
    // bound to this exact released audio object, not a storage credential.
    if(u.searchParams.has('token')&&!/^[0-9a-f-]{36}$/i.test(u.searchParams.get('token')??''))return null;
    return u.href;
  }catch{return null;}
}
const YEAR_PATHS=new Set(YEAR_ALBUM_PATHS);
const groups=[
 ['lobster-party','Lobster Party',null,['audio/Lobster Party.mp3','audio/Detour Dreamin.mp3']],
 ['rock','Rock & Punk',/\b(?:rock|punk|grunge|emo)\b/i],
 ['metal','Metal',/\bmetal(?:core)?\b/i],
 ['pop','Pop & Dance',/\b(?:pop|dance|electropop|synthpop|disco|k-pop|j-pop)\b/i],
 ['faith','PTG Christian Radio',/\bchristian\b/i],
 ['folk','Country, Folk & Acoustic',/\b(?:country|folk|acoustic|bluegrass|americana|singer.songwriter)\b/i],
 ['electronic','Electronic & Industrial',/\b(?:electronic|edm|industrial|techno|house|trance|ambient|dubstep|drum and bass)\b/i],
 ['rhythm','Hip Hop, R&B & Soul',/\b(?:hip[ -]?hop|rap|trap|r[& ]?b|soul|funk)\b/i],
 ['cinematic','Classical & Cinematic',/\b(?:classical|cinematic|orchestral|soundtrack|symphonic|instrumental)\b/i],
 ['jazz','Jazz & Blues',/\b(?:jazz|blues|swing)\b/i],
 ['holiday','Holiday',/\b(?:christmas|holiday)\b/i,['audio/Home Before Christmas.mp3','audio/One Christmas Day.mp3','audio/Snowy Nights.mp3']],
];
const cars=[
 ['harbor-drive','Harbor Drive',/\b(?:pop|dance|disco|soul|funk|folk|acoustic)\b/i],
 ['summit-sessions','Summit Sessions',/\b(?:metal(?:core)?|punk|grunge|rock)\b/i],
 ['grandtour-afterhours','Grandtour Afterhours',/\b(?:cinematic|electronic|ambient|jazz|blues|orchestral|classical|instrumental)\b/i],
];
const afterhoursSelection=new Set(['Afterlife','Amen','Back In Time','Barely Hanging On','Behind Every Line','Begin Again','Eternal Rest']);
const compare=(a,b)=>a===b?0:a<b?-1:1;
const titleKey=t=>t.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
// The released radio manifest, the public index, and access flags must all
// agree. Live song settings may remove or reassign an approved track only.
export function assemble({lineup,index,songs,settings={},names={},profiles={},shows=[],stationAds=[]},now){
  if(lineup?.version!==1||!Array.isArray(lineup.tracks)||lineup.tracks.length>2000||
    !Array.isArray(index)||!Array.isArray(songs))throw Error('Invalid source feed');
  lineup={...lineup,tracks:lineup.tracks.map(manifestRadioTrack)};
  const today=centralDay(now),songsByPath=new Map(),showRowsByPath=new Map(),indexByPath=new Map(),blocked=new Set(),airBlocked=new Set(),earlyBlocked=new Set(),earlyLinks=new Map(),editRows=[];
  const sourceNames=Object.entries(names).filter(([id,name])=>typeof name==='string'&&isCustomRadioKey(id))
    .map(([id,name])=>({id,radio:{mode:'station',id:'custom',key:id,name,durationSeconds:2}}));
  for(const raw of songs){
    const row=entries(raw.fields),path=row.file??row.path;
    if(!validPath(path))continue;
    const id=typeof raw.name==='string'?raw.name.split('/').at(-1):'';
    if(restricted(row,today))blocked.add(path);
    if(restricted(row,today))airBlocked.add(path);
    if(restricted(row,today))earlyBlocked.add(path);
    const edit=/^[a-z0-9-]{1,220}$/.test(id)&&Object.hasOwn(settings,id)?readRadioSetting(settings[id]):null;
    if(edit?.mode==='off'){blocked.add(path);airBlocked.add(path);earlyBlocked.add(path);}
    if(edit&&['off','station'].includes(edit.mode))editRows.push({...row,id,radio:settings[id]});
    if(edit?.mode==='station'&&!songsByPath.has(path))songsByPath.set(path,edit);
    if(!showRowsByPath.has(path)&&clean(row.title))showRowsByPath.set(path,row);
  }
  for(const raw of index){
    const row=entries(raw.fields);
    if(!validPath(row.path))continue;
    if(restricted(row,today))earlyBlocked.add(row.path);
    const audioUrl=approvedUrl(row.path,row.url);
    if(audioUrl)earlyLinks.set(row.path,audioUrl);
    if(restricted(row,today)){blocked.add(row.path);if(restricted(row,today))airBlocked.add(row.path);continue;}
    if(audioUrl&&!indexByPath.has(row.path))indexByPath.set(row.path,audioUrl);
  }
  const tracks=[],seen=new Set();
  for(const row of lineup.tracks){
    if(!validPath(row?.path)||seen.has(row.path)||restricted(row,today)||blocked.has(row.path))continue;
    const audioUrl=indexByPath.get(row.path),title=clean(row.title),artist=clean(row.artist)||'PrincessTG';
    if(!audioUrl||!title||!Number.isFinite(row.durationSeconds)||row.durationSeconds<2||row.durationSeconds>3600)continue;
    const genres=[...new Set((Array.isArray(row.genres)?row.genres:[]).map(v=>clean(v,60)).filter(Boolean))].slice(0,12);
    const edit=songsByPath.get(row.path);
    const durationSeconds=edit?.durationSeconds??row.durationSeconds;
    tracks.push({id:row.path.slice(6,-4),path:row.path,title,artist,genres,durationSeconds,audioUrl});
    seen.add(row.path);
  }
  tracks.sort((a,b)=>compare(a.path,b.path));
  const approved=new Map(tracks.map(t=>[t.path,t]));
  const onAir=new Map(lineup.tracks.flatMap(t=>{
    const audioUrl=!restricted(t,today)&&!airBlocked.has(t.path)&&earlyLinks.get(t.path);
    return audioUrl?[[t.path,audioUrl]]:[];
  }));
  const stations=new Map();
  const baseline=buildFixedRadioStations(lineup,{today}),all=buildFixedRadioStations(lineup,{today:'9999-12-31'});
  const active=new Set(baseline.find(s=>s.id==='mix')?.tracks.map(t=>t.path));
  const scheduled=new Set((all.find(s=>s.id==='mix')?.tracks??[]).map(t=>t.path).filter(path=>!active.has(path)));
  const music=applyRadioSongSettings(baseline,[...sourceNames,...editRows.sort((a,b)=>compare(a.id,b.id))],radioPublicLinks(index,today),today,scheduled,all,profiles);
  // New website-published songs explicitly assigned by staff are approved through the exact public index, verified song row and registry. Never expose arbitrary index-only records or embargoed manifest tracks.
  const manifestPaths=new Set(lineup.tracks.map(t=>t.path));
  for(const t of music.find(s=>s.id==="mix")?.tracks??[]){if(!manifestPaths.has(t.path)&&songsByPath.has(t.path)&&!airBlocked.has(t.path)&&earlyLinks.has(t.path))onAir.set(t.path,earlyLinks.get(t.path));if(manifestPaths.has(t.path)||!songsByPath.has(t.path)||blocked.has(t.path)||!indexByPath.has(t.path))continue;const row={...t,id:t.path.slice(6,-4),artist:"PrincessTG",audioUrl:indexByPath.get(t.path)};approved.set(t.path,row);tracks.push(row);}
  // A deliberately selected, publicly available song need not already be a
  // rotating station member. Approve only the exact published show reference
  // and do not add it to the normal rotation or public station catalogue.
  for(const raw of Array.isArray(shows)?shows:[])for(const part of readShow(raw)?.segments??[]){
    if(part.type!=="song"||approved.has(part.path)||scheduled.has(part.path)||blocked.has(part.path)||airBlocked.has(part.path)||!indexByPath.has(part.path))continue;
    const row=showRowsByPath.get(part.path);
    if(!row||!Number.isFinite(part.durationSeconds)||part.durationSeconds<1||part.durationSeconds>3600)continue;
    const title=clean(row.title);if(!title)continue;
    approved.set(part.path,{id:part.path.slice(6,-4),path:part.path,title,artist:"PrincessTG",genres:[],durationSeconds:part.durationSeconds,audioUrl:indexByPath.get(part.path)});
  }
  const choices=new Map(radioStationChoices(all,[...sourceNames,...editRows],profiles));
  for(const rawBroadcast of addStarlightRadio(addShowOnlyStations(music,shows,choices,profiles))){
    const broadcast=brandStation(rawBroadcast,profiles);
    const name=clean(broadcast.label,100);
    if(!name||!/^[a-z0-9][a-z0-9-]{0,69}$/.test(broadcast.id)||cars.some(([id])=>id===broadcast.id))continue;
    const station={id:broadcast.id,name,genreHint:broadcast.genreHint,broadcast,tracks:broadcast.tracks.map(t=>approved.get(t.path)).filter(Boolean),onAirTrackCount:broadcast.tracks.filter(t=>approved.has(t.path)||onAir.has(t.path)).length};
    if(broadcast.id===STARLIGHT_STATION)station.description='Music and The Starlight Show. Episode 2 airs Jan 1 at midnight, 6 AM, noon, and 6 PM Central.';
    stations.set(station.id,station);
  }
  for(const row of lineup.tracks){const early=YEAR_PATHS.has(row.path)?{...row,radioAvailableFrom:undefined}:row;if(restricted(early,today))earlyBlocked.add(row.path);}
  const advanceHoliday=new Map((stations.get('holiday')?.broadcast.yearAlbum??[]).flatMap(t=>{
    const audioUrl=!earlyBlocked.has(t.path)&&earlyLinks.get(t.path);
    return audioUrl?[[t.path,audioUrl]]:[];
  }));
  for(const [id,name] of cars)stations.set(id,brandStation({id,name,tracks:[]},profiles));
  for(const t of tracks){
    const genre=t.genres.join(' ');
    for(const [id,,pattern] of cars){
      const tList=stations.get(id).tracks;
      if((pattern.test(genre)||(id==='grandtour-afterhours'&&afterhoursSelection.has(t.title)))&&!tList.includes(t))tList.push(t);
    }
  }
  return {tracks,approved,onAir,advanceHoliday,shows,stationAds:readUploadedStationAds(stationAds),stations:new Map([...stations].filter(([,s])=>s.tracks.length>0||s.broadcast?.tracks.length||s.broadcast?.yearAlbum?.length))};
}
async function read(fetcher,url,signal,allowMissing=false){
  const source=new URL(url).pathname.split('/').pop();
  let response;
  try{response=await fetcher(url,{method:'GET',credentials:'omit',redirect:'manual',signal,headers:{Accept:'application/json'}});}
  catch(error){console.warn('radio source fetch failed', source, error?.name, String(error?.message??'').slice(0,160));throw error;}
  if(allowMissing&&response.status===404)return {};
  if(!response.ok){console.warn('radio source HTTP error', source, response.status);throw Error('Public radio source unavailable');}
  return response.json();
}
async function documents(fetcher,address,fields,signal){
  const out=[];let token='';
  for(let i=0;i<MAX_PAGES;i++){
    const url=new URL(address);
    url.searchParams.set('pageSize','300');
    for(const f of fields)url.searchParams.append('mask.fieldPaths',f);
    if(token)url.searchParams.set('pageToken',token);
    const page=await read(fetcher,url,signal);
    if(page.documents!==undefined&&!Array.isArray(page.documents))throw Error('Invalid source data');
    out.push(...(page.documents??[]));
    token=page.nextPageToken;
    if(!token)return out;
    if(typeof token!=='string'||token.length>4096)throw Error('Invalid source cursor');
  }
  throw Error('Public radio source exceeded pagination cap');
}
async function load(fetcher,now){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5500);
  try{
    const [lineup,index,songs,config]=await Promise.all([
      read(fetcher,LINEUP,controller.signal),
      documents(fetcher,INDEX,INDEX_FIELDS,controller.signal),
      documents(fetcher,SONGS,SONG_FIELDS,controller.signal),
      read(fetcher,CONFIG+'?mask.fieldPaths=songs&mask.fieldPaths=names&mask.fieldPaths=profiles&mask.fieldPaths=shows&mask.fieldPaths=stationAds',controller.signal,true)
    ]);
    return assemble({lineup,index,songs,settings:decode(config?.fields?.songs)??{},names:decode(config?.fields?.names)??{},profiles:decode(config?.fields?.profiles)??{},shows:decode(config?.fields?.shows)??[],stationAds:decode(config?.fields?.stationAds)??[]},now);
  }finally{clearTimeout(timer);}
}
function track(t){const {path,...publicTrack}=t;return publicTrack;}
const station=s=>({id:s.id,name:s.name,genreHint:s.genreHint,trackCount:s.tracks.length,onAirTrackCount:s.onAirTrackCount??s.tracks.length,...(s.broadcast?{scheduledTrackCount:s.broadcast.tracks.length}:{}),...(s.description?{description:s.description}:{})});
const radioBase=SITE+'/rpg/script/radio-ads.js';
const normalizeClip=t=>{
  const original=new URL(t.path,radioBase);
  // The existing ad module uses a module-relative URL; Node tests import it from disk.
  if(original.protocol==='file:'){
    const p=original.pathname.lastIndexOf('/rpg/assets/radio/');
    if(p<0)return '';
    return radioClipUrl({...t,path:original.pathname.slice(p)},radioBase);
  }
  return radioClipUrl(t,radioBase);
};
const djPaths=new Map(Object.entries(RADIO_DJ).map(([song,clip])=>[clip.path,song]));
const presentations=[false,true].map(featured=>YEAR_ALBUM_PROMOS.map(releasePromo=>({
  ads:RADIO_ADS,dj:RADIO_DJ,ids:RADIO_STATION_IDS,releasePromo,
  ...(featured?{featuredPromo:STARLIGHT_EP2_PROMO}:{}),
})));
// The car stations exist only in Sanctuary. Never feed these ads into the RPG broadcast.
const sanctuaryStationPresentation=assignedStationPresentation(SANCTUARY_STATION_ADS);
const SANCTUARY_ID_PRESENTATION=Object.freeze({ads:Object.freeze([]),ids:RADIO_STATION_IDS});
function legacySlot(selected,now,ads=[]){
  if(!selected.broadcast)return radioMusicSlot(selected,now,withUploadedStationAds(selected.id,sanctuaryStationPresentation(selected.id,SANCTUARY_ID_PRESENTATION),ads));
  const airing=selected.broadcast.program?currentStarlightAiring(now,selected.broadcast.program):null;
  if(airing?.live){
    const audioUrl=starlightProgramUrl(airing.program);
    if(!audioUrl)return null;
    const {path,title,durationSeconds}=airing.program;
    return {key:STARLIGHT_STATION+':show:'+airing.start,start:airing.start,end:Math.ceil(airing.end),offsetSeconds:airing.offsetSeconds,track:{id:path,path,title,artist:'PrincessTG',durationSeconds,audioUrl,program:true}};
  }
  const base=presentations[Number(episode2PromoActive(now))][yearAlbumPromoPhase(now)];
  const slot=radioMusicSlot(selected.broadcast,now,withUploadedStationAds(selected.id,stationPresentation(selected.id,base),ads));
  if(selected.id!==STARLIGHT_STATION)return slot;
  if(!slot)return null;
  const nextSpecial=EPISODE_2_AIRINGS.find(at=>at>now)??Infinity;
  return {...slot,end:Math.min(slot.end,airing?.next??Infinity,nextSpecial)};
}
function scheduledSlot(selected,now,snapshot){
 const result=radioShowSlot(selected.broadcast??selected,now,snapshot.shows,at=>legacySlot(selected,at,snapshot.stationAds));
 const old=legacySlot(selected,now,snapshot.stationAds);
 // Existing fixed Starlight events/holiday album blocks retain priority.
 if(old?.track?.program||old?.key?.startsWith("holiday:year:"))return old;
 if(result.slot)return result.slot;
 return beforeShowSlot(old,result.next,result.lastEnd);
}
function publicSlotTrack(selected,slot,snapshot){
  const t=slot.track;
  if(t.silent)return null;
  if(t.show&&t.ad){
    const ad=matchRadioAd(t,snapshot.stationAds);
    if(!ad)return null;
    const audioUrl=ad.static?normalizeClip({...ad,ad:true}):showAudioUrl(ad);
    return audioUrl?{id:ad.id,path:ad.path,title:ad.title,artist:"PrincessTG",durationSeconds:ad.durationSeconds,audioUrl,kind:"break",show:true,showTitle:t.showTitle}:null;
  }
  if(t.show){if(t.program){const audioUrl=showAudioUrl(t);return audioUrl?{...t,audioUrl,id:"show:"+t.path}:null;}const released=snapshot.approved.get(t.path);return released?{...released,show:true,showTitle:t.showTitle,kind:t.kind,durationSeconds:t.durationSeconds}:null;}
  if(t.program)return t;
  if(t.ad||t.announcement||t.stationId){
    if(t.announcement&&!snapshot.onAir.has(djPaths.get(t.path)))return null;
    const audioUrl=t.uploadedAd?showAudioUrl(t):normalizeClip(t);
    if(!audioUrl)return null;
    return {id:'clip:'+new URL(audioUrl).pathname.split('/').at(-1),path:t.path,title:t.title,artist:'PrincessTG',durationSeconds:t.durationSeconds,audioUrl,kind:t.ad?'break':t.announcement?'intro':'station-id'};
  }
  if(!selected.broadcast)return t;
  const released=snapshot.approved.get(t.path);
  if(released)return {...released,title:t.title,durationSeconds:t.durationSeconds};
  const live=snapshot.onAir.get(t.path);
  if(live)return {id:t.path.slice(6,-4),path:t.path,title:t.title,durationSeconds:t.durationSeconds,artist:'PrincessTG',audioUrl:live};
  const early=selected.id==='holiday'&&slot.key.startsWith('holiday:year:')&&snapshot.advanceHoliday.get(t.path);
  return early?{id:t.path.slice(6,-4),path:t.path,title:t.title,durationSeconds:t.durationSeconds,artist:'PrincessTG',audioUrl:early}:null;
}
const boundedInt=(value,def,max)=>value!==null&&/^\d{1,8}$/.test(value)?Math.min(max,Number(value)):def;
function json(method,data,status=200,cache='no-store'){
  return new Response(method==='HEAD'?null:JSON.stringify(data),{status,headers:{...headers,'Cache-Control':cache}});
}
export function createRadioApi({fetcher=(...args)=>globalThis.fetch(...args),clock=Date.now}={}){
  let snapshot=null,expires=0,snapshotDay='';
  const songLinks=createSongLinks({fetcher,clock});
  async function catalogue(now){
    const day=radioReleaseDay(now);
    if(snapshot&&now<expires&&day===snapshotDay)return snapshot;
    const next=await load(fetcher,now);
    snapshot=next;snapshotDay=day;expires=clock()+TTL;
    return next;
  }
  return async function handle(request){
    const {method}=request,url=new URL(request.url);
    const route=url.pathname.startsWith(API)?url.pathname.slice(API.length):'';
    if(!['stations','now-playing','catalogue','song-links'].includes(route))return json(method,{error:'Not found'},404);
    if(method==='OPTIONS')return new Response(null,{status:204,headers});
    if(method!=='GET'&&method!=='HEAD'){
      return new Response(JSON.stringify({error:'Read-only API'}),{status:405,headers:{...headers,Allow:'GET, HEAD, OPTIONS','Cache-Control':'no-store'}});
    }
    if(route==='song-links'){
      if(url.search)return json(method,{error:'Song links do not accept query parameters'},400);
      try{return json(method,await songLinks(),200,'public, max-age=60');}
      catch{return json(method,{error:'Song links temporarily unavailable'},503);}
    }
    if(url.search.length>768)return json(method,{error:'Query is too long'},400);
    const id=url.searchParams.get('station')??(route==='now-playing'?'mix':'');
    const q=url.searchParams.get('q')??'';
    if((id&&!/^[a-z0-9][a-z0-9-]{0,69}$/.test(id))||q.length>120)return json(method,{error:'Invalid query'},400);
    try{
      const snap=await catalogue(clock()),{stations,tracks}=snap;
      if(!stations.size)return json(method,{error:'Radio catalogue temporarily unavailable'},503);
      if(route==='stations')return json(method,{version:1,stations:[...stations.values()].map(station)},200,'public, max-age=30');
      const selected=id?stations.get(id):null;
      if(id&&!selected)return json(method,{error:'Station not found'},404);
      if(route==='now-playing'){
        const serverTimeMs=Math.floor(clock()),slot=scheduledSlot(selected,serverTimeMs,snap);
        if(!slot)return json(method,{error:'Station is off air'},503);
        const playable=publicSlotTrack(selected,slot,snap);
        return json(method,{version:1,station:station(selected),serverTimeMs,slot:{id:slot.key,startMs:slot.start,endMs:slot.end,offsetSeconds:slot.offsetSeconds},track:playable?track(playable):null,...(playable?{}:{unavailable:true})});
      }
      const words=titleKey(q.trim()).split(/\s+/).filter(Boolean);
      const matching=(selected?.tracks??tracks).filter(t=>words.every(w=>titleKey([t.title,t.artist,...t.genres].join(' ')).includes(w)));
      const offset=boundedInt(url.searchParams.get('offset'),0,10000);
      const limit=Math.max(1,boundedInt(url.searchParams.get('limit'),25,50));
      return json(method,{version:1,total:matching.length,offset,limit,tracks:matching.slice(offset,offset+limit).map(track)},200,'public, max-age=30');
    }catch(error){console.warn('radio catalogue load failed',error?.name,String(error?.message??'').slice(0,160));return json(method,{error:'Radio catalogue temporarily unavailable'},503);}
  };
}
export default {fetch:createRadioApi()};
