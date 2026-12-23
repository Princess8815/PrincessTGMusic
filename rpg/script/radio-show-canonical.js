// For stations hosting custom shows, the Worker resolves the canonical
// broadcast slot. A stale browser catalogue cannot choose a different normal
// music segment. The local clock only determines whether to wait for the feed.
const BASE="https://princesstg-creations.com/api/radio/v1/now-playing";
const isShowStation=(id,shows)=>Array.isArray(shows)&&shows.some(s=>s?.airings?.some(a=>a.station===id));
const acceptedUrl=value=>{
 try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password&&!u.hash&&(
  (u.origin==="https://firebasestorage.googleapis.com"&&u.pathname.startsWith("/v0/b/music-and-poetry.firebasestorage.app/o/")&&u.searchParams.get("alt")==="media")||
  (u.origin==="https://princesstg-creations.com"&&/^\/rpg\/assets\/radio\/(?:dj\/)?[a-z0-9-]+\.mp3$/i.test(u.pathname)))?u.href:null;}catch{return null;}
};
export function createCanonicalRadioSlot(fetcher=(...a)=>fetch(...a)){
 const cache=new Map();
 function fetchSlot(id,record){
  if(record.pending)return;
  record.pending=true;
  record.attempt=Date.now();
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),4500);
  Promise.resolve(fetcher(BASE+"?station="+encodeURIComponent(id),{cache:"no-store",credentials:"omit",signal:abort.signal}))
   .then(r=>{if(!r.ok)throw Error("Broadcast unavailable");return r.json();})
   .then(data=>{
    const s=data.slot,t=data.track,url=acceptedUrl(t?.audioUrl);
    if(data.version!==1||data.station?.id!==id||typeof s?.id!=="string"||!Number.isFinite(s.startMs)||!Number.isFinite(s.endMs)||s.endMs<=s.startMs)throw Error("Invalid slot");
    record.serverTime=Number(data.serverTimeMs)||0;record.slot={key:s.id,start:s.startMs,end:s.endMs,track:t&&url?{...t,path:"canonical:"+t.id,canonical:true,audioUrl:url,ad:t.kind==="break",announcement:t.kind==="intro",stationId:t.kind==="station-id"}:{path:"canonical:silence:"+s.id,canonical:true,silent:true,title:"Stand by for scheduled radio",durationSeconds:(s.endMs-s.startMs)/1000}};
   }).catch(()=>{}).finally(()=>{clearTimeout(timer);record.pending=false;});
 }
 return function resolve(station,now,shows,local,waitForShow){
  if(!isShowStation(station?.id,shows)){return local;}
  let record=cache.get(station.id);if(!record){record={attempt:0,pending:false,slot:null};cache.set(station.id,record);}
  const slot=record.slot;
  if(slot&&now>=slot.start&&now<slot.end&&(!waitForShow||record.serverTime>=waitForShow||slot.track.show||slot.track.silent||slot.track.program))return {...slot,offsetSeconds:(now-slot.start)/1000};
  if(!record.pending&&Date.now()-record.attempt>1200)fetchSlot(station.id,record);
  if(!waitForShow)return local;
  return {key:station.id+":canonical-pending",start:now,end:now+1500,offsetSeconds:0,track:{path:"canonical-pending",title:"Tuning scheduled show…",silent:true,canonical:true,durationSeconds:1.5}};
 };
}
