import {SONG_PUBLICATION_FIELDS,PUBLICATION_ACCESS_FIELDS,PUBLICATION_FALSE_FLAGS,PUBLICATION_TRUE_FLAGS,PUBLICATION_DATE_FIELDS,songPublicationRestricted} from '../../script/song-publication.js';
const SOURCE='https://firestore.googleapis.com/v1/projects/music-and-poetry/databases/(default)/documents/songs';
const MASK=['title','pageId',...SONG_PUBLICATION_FIELDS];
const PREFIX='projects/music-and-poetry/databases/(default)/documents/songs/';
const dayFormat=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'});
const dayOf=ms=>{const p=Object.fromEntries(dayFormat.formatToParts(ms).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day;};
const validId=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9-]{0,159}$/.test(id);
const validTitle=s=>typeof s==='string'&&s.length>0&&s.length<=160&&s.trim()===s&&!/[\p{Cc}\p{Cf}]/u.test(s);
function primitive(v){
 if(Object.hasOwn(v??{},'stringValue')&&typeof v.stringValue==='string')return v.stringValue;
 if(Object.hasOwn(v??{},'booleanValue')&&typeof v.booleanValue==='boolean')return v.booleanValue;
 if(Object.hasOwn(v??{},'nullValue'))return null;
 return Symbol.for('invalid');
}
export function publicSongLinks(documents,today){
 const seen=new Set(),songs=[];
 for(const doc of documents){
  if(typeof doc?.name!=='string'||!doc.name.startsWith(PREFIX))continue;
  const id=doc.name.slice(PREFIX.length),fields=doc.fields;
  if(!validId(id)||!fields||typeof fields!=='object')continue;
  if(seen.has(id))throw Error('Duplicate source song ID');
  seen.add(id);
  const title=primitive(fields.title),declared=fields.pageId===undefined?id:primitive(fields.pageId);
  if(!validTitle(title)||declared!==id)continue;
  const row={};let invalid=false;
  for(const key of SONG_PUBLICATION_FIELDS){
   if(!Object.hasOwn(fields,key))continue;
   const value=primitive(fields[key]);
   if(value===Symbol.for('invalid')||((PUBLICATION_FALSE_FLAGS.includes(key)||PUBLICATION_TRUE_FLAGS.includes(key))&&typeof value!=='boolean')||((PUBLICATION_ACCESS_FIELDS.includes(key)||PUBLICATION_DATE_FIELDS.includes(key))&&value!==null&&typeof value!=='string')){invalid=true;break;}
   row[key]=value;
  }
  if(invalid||songPublicationRestricted(row,today))continue;
  songs.push({title,id});
 }
 return songs.sort((a,b)=>a.title.localeCompare(b.title,'en',{sensitivity:'base'})||a.id.localeCompare(b.id,'en'));
}
export function createSongLinks({fetcher,clock}){
 let cache=null,pending=null;
 async function load(){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),5500);
  try{
   const docs=[],tokens=new Set();let token='';
   for(let page=0;page<12;page++){
    const url=new URL(SOURCE);
    url.searchParams.set('pageSize','300');
    for(const f of MASK)url.searchParams.append('mask.fieldPaths',f);
    if(token)url.searchParams.set('pageToken',token);
    const response=await fetcher(url,{method:'GET',credentials:'omit',redirect:'manual',signal:controller.signal,headers:{Accept:'application/json'}});
    if(!response.ok)throw Error('Song metadata unavailable');
    const result=await response.json();
    if(!result||typeof result!=='object'||(result.documents!==undefined&&!Array.isArray(result.documents)))throw Error('Invalid metadata page');
    docs.push(...(result.documents??[]));
    if(docs.length>3600)throw Error('Metadata pagination cap');
    token=result.nextPageToken;
    if(!token){
     const now=clock(),day=dayOf(now);
     const data={version:1,songs:publicSongLinks(docs,day)};
     // Never treat an empty or malfunctioning catalog as a valid replacement.
     if(!data.songs.length)throw Error('Empty public song catalog');
     cache={day,expires:now+60_000,data};
     return data;
    }
    if(typeof token!=='string'||token.length>4096||tokens.has(token))throw Error('Invalid source cursor');
    tokens.add(token);
   }
   throw Error('Metadata pagination cap');
  }finally{clearTimeout(timeout);}
 }
 return async function get(){
  const now=clock();
  if(cache&&cache.day===dayOf(now)&&now<cache.expires)return cache.data;
  if(!pending)pending=load().finally(()=>{pending=null;});
  return pending;
 };
}
