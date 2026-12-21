// A station is its own continuous broadcast. Everyone shares the clock,
// while the station and cycle number seed a fresh, reproducible shuffle.
export const RADIO_MUSIC_EPOCH=Date.UTC(2026,11,16);
export const TRACKS_PER_BREAK=4;
// Advance Holiday airplay repeats every three elapsed hours on a shared clock.
export const YEAR_ALBUM_PREMIERE=Date.UTC(2026,11,17,6);
export const YEAR_ALBUM_STREAMING_DAY=Date.UTC(2027,0,1,6);
export const YEAR_ALBUM_INTERVAL=3*60*60*1000;
const YEAR_ALBUM_PREORDER=Date.UTC(2026,11,25,6);
export function yearAlbumPromoPhase(now){
 return now>=YEAR_ALBUM_STREAMING_DAY?2:now>=YEAR_ALBUM_PREORDER?1:0;
}
const yearAlbums=new WeakMap();
function yearAlbumSchedule(station){
 if(yearAlbums.has(station))return yearAlbums.get(station);
 const tracks=station.yearAlbum??[],durations=new Map(rows(tracks).map(row=>[row.track.path,row.duration]));
 let length=0;
 const slots=tracks.map(track=>{
  const from=length;length+=durations.get(track.path)??0;
  return {track,from,to:length};
 });
 const result=slots.length===12&&durations.size===12&&length<YEAR_ALBUM_INTERVAL?slots:[];
 yearAlbums.set(station,result);
 return result;
}
const cache=new WeakMap();
function hash(text){
 let h=2166136261;
 for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
 return h>>>0;
}
function compare(a,b){return a===b?0:a<b?-1:1;}
function rows(tracks){
 const seen=new Set(),out=[];
 for(const track of tracks??[]){
  const duration=Math.round(Number(track.durationSeconds)*1000);
  if(typeof track.path!=="string"||seen.has(track.path)||!Number.isSafeInteger(duration)||duration<(track.announcement||track.stationId ? 250 : 1000)||duration>14400000)continue;
  seen.add(track.path);out.push({track,duration});
 }
 return out.sort((a,b)=>compare(a.track.path,b.track.path));
}
function shuffle(items,seed){
 let h=hash(seed)||1;
 const order=items.slice();
 for(let i=order.length-1;i>0;i--){h^=h<<13;h^=h>>>17;h^=h<<5;const j=(h>>>0)%(i+1);[order[i],order[j]]=[order[j],order[i]];}
 return order;
}
function gcd(a,b){return b?gcd(b,a%b):a;}
function lineup(station,presentation){
 const known=cache.get(station);if(known?.presentation===presentation)return known;
 const tracks=rows(station.tracks).filter(x=>!x.track.ad&&!x.track.program);
 const idClip=presentation.ids?.[station.id]??((station.id.startsWith("custom-")||station.id==="lobster-party")?null:presentation.ids?.mix);
 const stationId=idClip?.stationId?rows([idClip])[0]:null;
 const intros=new Map();
 for(const song of tracks){const dj=presentation.dj?.[song.track.path];const row=dj?.announcement?rows([dj])[0]:null;if(row)intros.set(song.track.path,row);}
 const promos=shuffle(rows(presentation.ads).filter(x=>x.track.ad),station.id+":ads");
 // Station-exclusive commercials run once per pass through the full song lineup.
 const rotationAds=rows(presentation.rotationAds).filter(x=>x.track.ad);
 const feature=presentation.featuredPromo?.ad?rows([presentation.featuredPromo])[0]:null;
 const releasePromo=presentation.releasePromo?.ad?rows([presentation.releasePromo])[0]:null;
 const breaksEnabled=promos.length>0||!!feature||!!releasePromo;
 const repeats=tracks.length&&breaksEnabled?TRACKS_PER_BREAK/gcd(TRACKS_PER_BREAK,tracks.length):1;
 const breaks=Array.from({length:breaksEnabled?tracks.length*repeats/TRACKS_PER_BREAK:0},(_,i)=>promos[i%promos.length]);
 const total=tracks.reduce((n,t)=>n+t.duration+(stationId?.duration??0)+(intros.get(t.track.path)?.duration??0),0)*repeats+breaks.reduce((n,t)=>n+(t?.duration??0)+(feature?.duration??0)+(releasePromo?.duration??0),0)+rotationAds.reduce((n,t)=>n+t.duration,0)*repeats;
 const result={presentation,tracks,stationId,intros,breaks,feature,releasePromo,rotationAds,repeats,total,cycle:null,slots:[]};cache.set(station,result);return result;
}
function cycleRows(schedule,stationId,cycle){
 if(schedule.cycle===cycle)return schedule.slots;
 const {tracks,repeats,stationId:ident,intros,breaks,feature,releasePromo,rotationAds}=schedule,out=[],spots=shuffle(breaks,stationId+":break:"+cycle);
 let cursor=0,count=0;
 const add=row=>{if(row){out.push({...row,from:cursor,until:cursor+row.duration});cursor+=row.duration;}};
 for(let pass=0;pass<repeats;pass++){
  const order=shuffle(tracks,stationId+":song:"+cycle+":"+pass);
  const adAfter=Math.max(1,Math.ceil(order.length/2));
  for(const [index,t] of order.entries()){
   add(ident);add(intros.get(t.track.path));add(t);
   if(++count%TRACKS_PER_BREAK===0){add(feature);add(releasePromo);add(spots[count/TRACKS_PER_BREAK-1]);}
   if(index+1===adAfter)for(const ad of rotationAds)add(ad);
  }
 }
 schedule.cycle=cycle;schedule.slots=out;return out;
}
const emptyPresentation=Object.freeze({ads:Object.freeze([]),dj:Object.freeze({})});
export function radioMusicSlot(station,ts,presentation=emptyPresentation){
 if(!station||!Number.isFinite(ts))return null;const now=Math.floor(ts);
 const album=station.id==="holiday"?yearAlbumSchedule(station):[];
 let nextAlbum=Infinity;
 if(album.length){
  if(now<YEAR_ALBUM_PREMIERE)nextAlbum=YEAR_ALBUM_PREMIERE;
  else{
   const elapsed=(now-YEAR_ALBUM_PREMIERE)%YEAR_ALBUM_INTERVAL,base=now-elapsed;
   const song=album.find(row=>elapsed<row.to);
   if(song){
    const start=base+song.from;
    return {key:station.id+":year:"+start,track:song.track,start,end:base+song.to,offsetSeconds:(now-start)/1000};
   }
   nextAlbum=base+YEAR_ALBUM_INTERVAL;
  }
 }
 const schedule=lineup(station,presentation),total=schedule.total;if(!total)return null;
 const cycle=Math.floor((now-RADIO_MUSIC_EPOCH)/total),base=RADIO_MUSIC_EPOCH+cycle*total,position=now-base;
 const slots=cycleRows(schedule,station.id,cycle);
 let lo=0,hi=slots.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(position>=slots[mid].until)lo=mid+1;else hi=mid;}
 const row=slots[lo],start=base+row.from;
 return {key:station.id+":"+start,track:row.track,start,end:Math.min(base+row.until,nextAlbum),offsetSeconds:(now-start)/1000};
}
export function radioClipUrl(track,base=import.meta.url){
 if(!(track?.ad||track?.announcement||track?.stationId)||typeof track.path!=="string")return null;
 try{const url=new URL(track.path,base);return url.origin===new URL(base).origin&&!url.search&&!url.hash&&/^\/rpg\/assets\/radio\/(?:dj\/)?[a-z0-9-]+\.mp3$/i.test(url.pathname)?url.href:null;}catch{return null;}
}
