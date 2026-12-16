// Furniture receives only the public website's track keys, never member/private music.
const lineupUrl=new URL("../json/radio-lineup.json",import.meta.url);
const validPath=p=>typeof p==="string"&&/^audio\/[^/\\\p{Cc}]+\.mp3$/iu.test(p)&&!p.includes("..");
const clean=v=>typeof v==="string"?v.trim():"";
const tagged=(r,...keys)=>keys.flatMap(k=>Array.isArray(r[k])?r[k]:[r[k]]).flatMap(v=>clean(v).split(/\s*[,;|]\s*/)).filter(Boolean);
const slug=s=>s.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
const restricted=(s,today)=>["private","restricted","hidden","draft","unlisted","member","members","members-only","paid","local"].includes(String(s.visibility??s.access??"").toLowerCase())
 || s.public===false||s.published===false||s.approved===false||s.hidden===true||s.private===true||s.memberOnly===true||s.membersOnly===true||s.localOnly===true||s.restricted===true
 || (typeof s.releaseDate==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s.releaseDate)&&s.releaseDate>today);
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
  if(validPath(key))byPath.set(key,row);
  // A title-only legacy record can describe a file; a record naming a
  // different file must not leak its metadata or access level into this one.
  if(title&&!key)byTitle.set(title,row);
 }
 const tracks=[];
 for(const path of new Set(Array.isArray(paths)?paths:[])){
  if(!validPath(path))continue;
  const filename=path.slice(6,-4),s=byPath.get(path)??byTitle.get(filename.toLowerCase());
  if(s&&restricted(s,today))continue;
  const genres=[...new Set(s?tagged(s,"genre","genres","primaryGenre","secondaryGenre","thirdGenre"):[])];
  tracks.push({path,title:clean(s?.title)||filename,genres,...(Number.isFinite(s?.durationSeconds)?{durationSeconds:s.durationSeconds}:{})});
 }
 const stations=[{id:"mix",label:"PrincessTG Mix",tracks}];
 const other=new Map();
 for(const t of tracks)for(const genre of t.genres){
  if(GROUPS.some(([, ,pattern])=>pattern.test(genre)))continue;
  const id=slug(genre);if(!id)continue;
  const g=other.get(id)??{id:"genre-"+id,label:genre,tracks:[]};
  if(!g.tracks.includes(t))g.tracks.push(t);other.set(id,g);
 }
 for(const [id,label,pattern] of GROUPS){
  const matching=tracks.filter(t=>t.genres.some(g=>pattern.test(g)));
  if(matching.length)stations.push({id,label,tracks:matching});
 }
 return tracks.length?[...stations,...[...other.values()].sort((a,b)=>a.label.localeCompare(b.label))]:[];
}
export function buildFixedRadioStations(snapshot){
 if(snapshot?.version!==1||!Array.isArray(snapshot.tracks)||!snapshot.tracks.length)throw Error("Radio lineup unavailable.");
 const paths=new Set();
 for(const t of snapshot.tracks){
  if(!validPath(t?.path)||paths.has(t.path)||!clean(t.title)||!Array.isArray(t.genres)||t.genres.some(g=>!clean(g))||
     !Number.isFinite(t.durationSeconds)||t.durationSeconds<2||t.durationSeconds>3600)throw Error("Radio lineup unavailable.");
  paths.add(t.path);
 }
 // Only the release-owned manifest controls station membership/order; the live
 // index merely resolves playable URLs and never affects anyone’s schedule.
 return buildRadioStations([...paths],snapshot.tracks.map(t=>({...t,file:t.path})),{today:"9999-12-31"});
}
const publicIndex="https://firestore.googleapis.com/v1/projects/music-and-poetry/databases/(default)/documents/audioIndex";
const bucket="https://firebasestorage.googleapis.com/v0/b/music-and-poetry.firebasestorage.app/o/";
const LINKS_TTL=5*60*1000;
let links=new Map(),linksChecked=0,linksPending,lineupPending;
export function radioPublicLinks(docs){
 const out=new Map();
 for(const d of Array.isArray(docs)?docs:[]){
  const key=d?.fields?.path?.stringValue,url=d?.fields?.url?.stringValue;
  if(!validPath(key)||typeof url!=="string"||!url.startsWith(bucket))continue;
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
export async function loadRadioStations({refresh=false}={}){
 if(!lineupPending){
  lineupPending=fetch(lineupUrl).then(r=>{if(!r.ok)throw Error("Radio lineup unavailable.");return r.json()}).then(buildFixedRadioStations);
  lineupPending.catch(()=>{lineupPending=null;});
 }
 const [stations]=await Promise.all([lineupPending,refreshRadioLinks({refresh})]);return structuredClone(stations);
}
export function radioTrackUrl(track){return links.get(track?.path)??null;}
