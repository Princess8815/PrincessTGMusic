import {readUploadedStationAds} from "./radio-station-ads.js?v=ad-builder-3";
import {songPublicationRestricted,SONG_PUBLICATION_FIELDS} from "../../script/song-publication.js";
import {readShow} from "./radio-show-schedule.js?v=ad-builder-3";
import {brandStation,radioProfile} from "./radio-branding.js";
import {readStoreStations} from "./radio-store-stations.js";
import {isCustomRadioKey,readRadioSetting,christianGenre,isRadioDuration,radioStationRefs,radioStationKey} from "../../script/radio-song-settings.js?v=radio-manager-1";
// Furniture receives only the public website's track keys, never member/private music.
const lineupUrl=new URL("../json/radio-lineup.json",import.meta.url);
export const validRadioPath=p=>typeof p==="string"&&/^audio\/[^/\\\p{Cc}]+\.mp3$/iu.test(p)&&!p.includes("..");
const clean=v=>typeof v==="string"?v.trim():"";
const tagged=(r,...keys)=>keys.flatMap(k=>Array.isArray(r[k])?r[k]:[r[k]]).flatMap(v=>clean(v).split(/\s*[,;|]\s*/)).filter(Boolean);
const slug=s=>s.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
export const radioTrackRestricted=(s,today=radioReleaseDay())=>songPublicationRestricted(s,today);
export const YEAR_ALBUM_PATHS=Object.freeze(["January","Febuary","March","April","May","June","July","August","September","October","November","December"].map(month=>"audio/"+month+".mp3"));
// Compatibility while cached v1 manifests still contain the old explicit Holiday radio calendar.
// These twelve hand-authored manifest records intentionally embargo radio until January 1.
export function manifestRadioTrack(row){return row&&YEAR_ALBUM_PATHS.includes(row.path)&&row.releaseDate==="2027-01-01"&&!row.radioAvailableFrom?{...row,radioAvailableFrom:"2027-01-01"}:row;}
const LOBSTER_STATION={id:"lobster-party",label:"Lobster Party"};
const LOBSTER_STARTER_TRACKS=new Set(["audio/Lobster Party.mp3","audio/Detour Dreamin.mp3"]);
const HOLIDAY_STARTER_TRACKS=new Set(["audio/Home Before Christmas.mp3","audio/One Christmas Day.mp3","audio/Snowy Nights.mp3"]);
const GROUPS=[
 ["metal","Metal",/\bmetal(?:core)?\b/i],
 ["rock","Rock & Punk",/\b(?:rock|punk|grunge|emo)\b/i],
 ["pop","Pop & Dance",/\b(?:pop|dance|electropop|synthpop|disco|k-pop|j-pop)\b/i],
 ["faith","PTG Christian Radio",/\bchristian\b/i],
 ["folk","Country, Folk & Acoustic",/\b(?:country|folk|acoustic|bluegrass|americana|singer.songwriter)\b/i],
 ["electronic","Electronic & Industrial",/\b(?:electronic|edm|industrial|techno|house|trance|ambient|dubstep|drum and bass)\b/i],
 ["rhythm","Hip Hop, R&B & Soul",/\b(?:hip[ -]?hop|rap|trap|r[& ]?b|soul|funk)\b/i],
 ["cinematic","Classical & Cinematic",/\b(?:classical|cinematic|orchestral|soundtrack|symphonic|instrumental)\b/i],
 ["jazz","Jazz & Blues",/\b(?:jazz|blues|swing)\b/i],
 ["holiday","Holiday",/\b(?:christmas|holiday)\b/i]
];
export function buildRadioStations(paths,details,{today=new Date().toISOString().slice(0,10)}={}){
 const byPath=new Map(),byTitle=new Map();
 for(const row of Array.isArray(details)?details:[]){
  if(!row||typeof row!=="object")continue;
  const key=clean(row.file??row.path).replace(/^\.\.\//,""),title=clean(row.title).toLowerCase();
  if(validRadioPath(key))byPath.set(key,row);
  // A title-only legacy record can describe a file; a record naming a
  // different file must not leak its metadata or access level into this one.
  if(title&&!key)byTitle.set(title,row);
 }
 const tracks=[];
 for(const path of new Set(Array.isArray(paths)?paths:[])){
  if(!validRadioPath(path))continue;
  const filename=path.slice(6,-4),s=byPath.get(path)??byTitle.get(filename.toLowerCase());
  if(s&&radioTrackRestricted(s,today))continue;
  const genres=[...new Set(s?tagged(s,"genre","genres","primaryGenre","secondaryGenre","thirdGenre"):[])];
  tracks.push({path,title:clean(s?.title)||filename,genres,...(Number.isFinite(s?.durationSeconds)?{durationSeconds:s.durationSeconds}:{})});
 }
 const stations=[{id:"mix",label:"PrincessTG Mix",tracks}];
 const lobsterTracks=tracks.filter(track=>LOBSTER_STARTER_TRACKS.has(track.path));
 if(lobsterTracks.length)stations.push({...LOBSTER_STATION,tracks:lobsterTracks});
 const other=new Map();
 for(const t of tracks)for(const genre of t.genres){
  if(GROUPS.some(([, ,pattern])=>pattern.test(genre)))continue;
  const id=slug(genre);if(!id)continue;
  const g=other.get(id)??{id:"genre-"+id,label:genre,tracks:[]};
  if(!g.tracks.includes(t))g.tracks.push(t);other.set(id,g);
 }
 for(const [id,label,pattern] of GROUPS){
  const matching=tracks.filter(t=>t.genres.some(g=>pattern.test(g))||(id==="holiday"&&HOLIDAY_STARTER_TRACKS.has(t.path)));
  if(matching.length)stations.push({id,label,tracks:matching});
 }
 return tracks.length?[...stations,...[...other.values()].sort((a,b)=>a.label.localeCompare(b.label))].map(s=>brandStation(s)):[];
}
const centralDate=new Intl.DateTimeFormat("en-US",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"});
export function radioReleaseDay(time=Date.now()){
 const parts=Object.fromEntries(centralDate.formatToParts(time).map(p=>[p.type,p.value]));
 return parts.year+"-"+parts.month+"-"+parts.day;
}
export function buildFixedRadioStations(snapshot,{today=radioReleaseDay()}={}){
 if(snapshot?.version!==1||!Array.isArray(snapshot.tracks)||!snapshot.tracks.length)throw Error("Radio lineup unavailable.");
 const paths=new Set();
 for(const t of snapshot.tracks){
  if(!validRadioPath(t?.path)||paths.has(t.path)||!clean(t.title)||!Array.isArray(t.genres)||t.genres.some(g=>!clean(g))||
     !Number.isFinite(t.durationSeconds)||t.durationSeconds<2||t.durationSeconds>3600)throw Error("Radio lineup unavailable.");
  paths.add(t.path);
 }
 // Only the release-owned manifest controls station membership/order; the live
 // index merely resolves playable URLs and never affects anyone’s schedule.
 return buildRadioStations([...paths],snapshot.tracks.map(t=>({...manifestRadioTrack(t),file:t.path})),{today});
}
export function radioStationChoices(baseline, songs, profiles={}) {
 const choices=new Map([[LOBSTER_STATION.id,LOBSTER_STATION.label],...GROUPS.map(([id,name])=>[id,name]),...baseline.map(s=>[s.id,s.label])]);
 for(const song of songs){
  const radio=readRadioSetting(song.radio);
  for(const ref of radioStationRefs(radio))if(ref.id==="custom")choices.set(radioStationKey(ref),ref.name);
 }
 return [...choices].filter(([id])=>id!=="starlight-radio").map(([id,label])=>[id,radioProfile(id,label,profiles).name]).sort((a,b)=>a[1].localeCompare(b[1]));
}
export function applyRadioSongSettings(baseline, songs, streams, today=radioReleaseDay(),scheduled=null,albumSource=baseline,profiles={}){
 const fixed=new Map(baseline.find(s=>s.id==="mix")?.tracks.map(t=>[t.path,t])??[]);
 const stations=new Map(baseline.map(s=>[s.id,{...s,tracks:s.tracks.slice()}]));
 const choices=new Map(radioStationChoices(albumSource,songs,profiles));
 const remove=path=>{for(const s of stations.values())s.tracks=s.tracks.filter(t=>t.path!==path);};
 const insert=(id,track)=>{if(!choices.has(id))return;const s=stations.get(id)??{id,label:choices.get(id),tracks:[]};s.tracks.push(track);stations.set(id,s);};
 const blocked=new Set(songs.filter(s=>validRadioPath(s.file)&&radioTrackRestricted(s,today)).map(s=>s.file));
 for(const path of blocked)remove(path);
 const processed=new Set();
 for(const song of songs){
  const path=song.file,setting=readRadioSetting(song.radio);
  if(!validRadioPath(path)||blocked.has(path)||!setting||setting.mode==="auto"||processed.has(path))continue;
  processed.add(path);
  if(setting.mode==="off"){remove(path);continue;}
  const ids=radioStationRefs(setting).map(radioStationKey).filter(id=>choices.has(id)&&
   (id!=="faith"||christianGenre(tagged(song,"genre","genres").join(" "))));
  if(!ids.length)continue;
  // Explicit station edits cannot bypass the schedule embedded in the lineup.
  if(scheduled?.has(path)||(!fixed.has(path)&&!streams.has(path)))continue;
  if(!isRadioDuration(setting.durationSeconds)||!clean(song.title))continue;
  const track={path,title:clean(song.title),genres:tagged(song,"genre","genres"),durationSeconds:setting.durationSeconds};
  remove(path);insert("mix",track);for(const id of ids)if(id!=="mix")insert(id,track);
 }
 // Only Holiday gets an advance airing. The explicit radio calendar still
 // applies to the Mix and every other station. Private and Off always win.
 const albumBlocked=new Set(songs.filter(s=>validRadioPath(s.file)&&(radioTrackRestricted(s,today)||
  readRadioSetting(s.radio)?.mode==="off")).map(s=>s.file));
 const albumTracks=new Map(albumSource.find(s=>s.id==="mix")?.tracks.map(track=>[track.path,track]));
 const yearAlbum=YEAR_ALBUM_PATHS.map(path=>albumBlocked.has(path)?null:albumTracks.get(path));
 if(yearAlbum.every(Boolean)){
  const holiday=stations.get("holiday")??{id:"holiday",label:choices.get("holiday"),tracks:[]};
  const albumPaths=new Set(YEAR_ALBUM_PATHS);
  stations.set("holiday",{...holiday,tracks:holiday.tracks.filter(track=>!albumPaths.has(track.path)),yearAlbum});
 }
 return [...stations.values()].filter(s=>s.tracks.length||s.yearAlbum?.length).map(s=>brandStation(s,profiles));
}
const publicIndex="https://firestore.googleapis.com/v1/projects/music-and-poetry/databases/(default)/documents/audioIndex";
const bucket="https://firebasestorage.googleapis.com/v0/b/music-and-poetry.firebasestorage.app/o/";
const LINKS_TTL=5*60*1000;
let links=new Map(),linksChecked=0,linksPending,lineupPending;
let stationRows=[],stationRowsChecked=0,stationRowsPending,storeStations=new Map(),radioProfiles={},radioShows=[],uploadedAds=[];
export const currentRadioProfiles=()=>radioProfiles;
export const currentRadioShows=()=>radioShows;
export const currentUploadedStationAds=()=>uploadedAds;
export const currentStoreStations=()=>storeStations;
const songIndex=publicIndex.replace(/audioIndex$/,"songs");
const decode=v=>v?.stringValue??v?.booleanValue??v?.doubleValue??(v?.integerValue!=null?Number(v.integerValue):undefined)
 ??(v?.arrayValue?(v.arrayValue.values??[]).map(decode):v?.mapValue?decodeFields(v.mapValue.fields):undefined);
const decodeFields=fields=>Object.fromEntries(Object.entries(fields??{}).map(([k,v])=>[k,decode(v)]));
const SONG_FIELDS=["file","title","genre","genres",...SONG_PUBLICATION_FIELDS];
export function refreshRadioSongRows({refresh=false,fetcher=fetch}={}){
 if(stationRowsPending)return stationRowsPending;
 if(!refresh&&stationRowsChecked&&Date.now()-stationRowsChecked<LINKS_TTL)return Promise.resolve(stationRows);
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6500);
 stationRowsPending=(async()=>{
  const configUrl=new URL("../enums/rpgRadioStations",songIndex+"/");
  const config=await fetcher(configUrl,{cache:"no-store",credentials:"omit",signal:controller.signal});
  if(!config.ok&&config.status!==404)throw Error("Radio station settings unavailable.");
  const data=config.ok?decodeFields((await config.json()).fields):{};
  storeStations=readStoreStations(data.storeStations);radioProfiles=data.profiles??{};radioShows=Array.isArray(data.shows)?data.shows:[];uploadedAds=readUploadedStationAds(data.stationAds);
  const settings=data.songs??{};
  // Name-only records keep empty stations selectable by staff but not on air.
  const names=Object.entries(data.names??{}).filter(([id,name])=>typeof name==="string"&&isCustomRadioKey(id)).map(([id,name])=>({id,radio:{mode:"station",id:"custom",key:id,name,durationSeconds:2}}));
  const rows=[];
  const projectPath=new URL(songIndex).pathname.slice("/v1/".length);
  const ids=Object.keys(settings).filter(id=>/^[a-z0-9-]{1,220}$/.test(id)&&["off","station"].includes(readRadioSetting(settings[id])?.mode)).sort();
  for(let offset=0;offset<ids.length;offset+=100){
   const batch=ids.slice(offset,offset+100);
   const expected=new Set(batch.map(id=>projectPath+"/"+id));
   const result=await fetcher(publicIndex.slice(0,-"/audioIndex".length)+":batchGet",{
    method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",credentials:"omit",signal:controller.signal,
    body:JSON.stringify({documents:[...expected],mask:{fieldPaths:SONG_FIELDS}})
   });
   if(!result.ok)throw Error("Radio station settings unavailable.");
   for(const item of await result.json()){
    const document=item.found;
    if(!expected.delete(document?.name))continue;
    const id=document.name.split("/").at(-1);
    rows.push({...decodeFields(document.fields),id,radio:settings[id]});
   }
  }
  rows.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  stationRows=[...names,...rows];stationRowsChecked=Date.now();return stationRows;
 })().finally(()=>{clearTimeout(timer);stationRowsPending=null;});
 return stationRowsPending;
}
export function radioPublicLinks(docs,today=radioReleaseDay()){
 const out=new Map();
 for(const d of Array.isArray(docs)?docs:[]){
  const key=d?.fields?.path?.stringValue,url=d?.fields?.url?.stringValue;
  if(!validRadioPath(key)||typeof url!=="string"||!url.startsWith(bucket)||radioTrackRestricted(decodeFields(d?.fields),today))continue;
  try{const parsed=new URL(url);if(parsed.searchParams.get("alt")==="media")out.set(key,parsed.href);}catch{}
 }
 return out;
}
export function refreshRadioLinks({refresh=false,fetcher=fetch}={}){
 if(linksPending)return linksPending;
 if(!refresh&&linksChecked&&Date.now()-linksChecked<LINKS_TTL)return Promise.resolve(links);
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6500);
 linksPending=(async()=>{
  let token="",pages=0;const collected=new Map();
  do{
   const endpoint=new URL(publicIndex);endpoint.searchParams.set("pageSize","300");
   if(token)endpoint.searchParams.set("pageToken",token);
   const result=await fetcher(endpoint,{cache:"no-store",credentials:"omit",signal:controller.signal});
   if(!result.ok)throw Error("Radio streams unavailable.");
   const body=await result.json();for(const [path,url] of radioPublicLinks(body.documents))collected.set(path,url);
   token=body.nextPageToken??"";
   if(++pages>15&&token)throw Error("Incomplete stream list.");
  }while(token);
  links=collected;linksChecked=Date.now();return links;
 })().catch(()=>links).finally(()=>{clearTimeout(timer);linksPending=null;});
 return linksPending;
}
export async function loadFixedRadioStations({today=radioReleaseDay()}={}){
 if(!lineupPending){
  lineupPending=fetch(lineupUrl).then(r=>{if(!r.ok)throw Error("Radio lineup unavailable.");return r.json()});
  lineupPending.catch(()=>{lineupPending=null;});
 }
 return buildFixedRadioStations(await lineupPending,{today});
}
export async function loadRadioStations({refresh=false,today=radioReleaseDay()}={}){
 const [stations,all,streams,rows]=await Promise.all([loadFixedRadioStations({today}),loadFixedRadioStations({today:"9999-12-31"}),refreshRadioLinks({refresh}),refreshRadioSongRows({refresh}).catch(()=>stationRows)]);
 const active=new Set(stations.find(s=>s.id==="mix")?.tracks.map(t=>t.path));
 const scheduled=new Set((all.find(s=>s.id==="mix")?.tracks??[]).map(t=>t.path).filter(path=>!active.has(path)));
 const applied=applyRadioSongSettings(stations,rows,streams,today,scheduled,all,radioProfiles);
 return structuredClone(addShowOnlyStations(applied,radioShows,new Map(radioStationChoices(all,rows,radioProfiles)),radioProfiles));
}
export function addShowOnlyStations(stations,shows,choices,profiles={}){
 const result=stations.slice(),existing=new Set(result.map(s=>s.id)),mix=result.find(s=>s.id==="mix")?.tracks??[];
 for(const raw of Array.isArray(shows)?shows:[]){const show=readShow(raw);if(!show)continue;for(const {station:id} of show.airings){if(existing.has(id)||!choices.has(id)||["starlight-radio","harbor-drive","summit-sessions","grandtour-afterhours"].includes(id))continue;
   result.push(brandStation({id,label:choices.get(id),tracks:mix,showOnly:true},profiles));existing.add(id);
 }}return result;
}
export function radioTrackUrl(track){return links.get(track?.path)??null;}
