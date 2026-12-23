// Staff writes use one public/private gate for each immutable uploaded recording.
// A station assignment releases the ad immediately. A show-only ad releases
// at its first scheduled airing; stopping rotation cannot revoke a still-published show.
import {readShow,stationOccurrences,wallTime} from "../rpg/script/radio-show-schedule.js?v=ad-builder-3";
import {readUploadedStationAds} from "../rpg/script/radio-station-ads.js?v=ad-builder-3";
export const isBroadcastAssetPath=p=>typeof p==="string"&&/^radio-shows\/[a-z0-9-]{8,64}\.mp3$/.test(p);
export function firstShowAiring(show){
 const from=show.effectiveFrom??Date.now(),end=Math.max(from,...show.airings.map(a=>wallTime(a.date,a.time,a.zone)))+400*86400000;
 return Math.min(...[...new Set(show.airings.map(a=>a.station))].flatMap(id=>stationOccurrences([show],id,from,end).map(o=>o.start)));
}
export function showAssetPaths(show){return [...new Set((show?.segments??[]).filter(s=>s.type==="audio"||s.type==="ad").map(s=>s.path).filter(isBroadcastAssetPath))];}
export function broadcastAssetGates(shows,ads,now=Date.now()){
 const map=new Map(),put=(path,start,showId)=>{if(!Number.isFinite(start))return;const old=map.get(path);if(!old||start<old.start)map.set(path,{start,showId});};
 for(const ad of readUploadedStationAds(ads))if(ad.stations.length)put(ad.path,now-60000,ad.id);
 for(const raw of Array.isArray(shows)?shows:[]){const show=readShow(raw);if(!show)continue;const start=firstShowAiring(show);for(const path of showAssetPaths(show))put(path,start,show.id);}
 return map;
}


// Private reusable commercials live beside private show drafts, using the same
// staff-only document and upload permissions, not a new public catalogue.
// Only active rotation or a published show reference enters the public registry.
export function adLibraryDraftId(id){
 return typeof id==="string"&&/^ad-[a-z0-9-]{8,56}$/.test(id)?"show-adlib-"+id.slice(3):"";
}
export function makeAdLibraryDraft(raw){
 const ad=readUploadedStationAds([raw])[0],id=adLibraryDraftId(ad?.id);
 if(!ad||!id)throw Error("Invalid commercial library record.");
 return {id,title:ad.title,segments:[{type:"commercial-library",...ad}],airings:[],pools:{adLibrary:true}};
}
export function readAdLibraryDraft(draft){
 if(draft?.pools?.adLibrary!==true||draft?.airings?.length!==0||draft?.segments?.length!==1||draft.segments[0]?.type!=="commercial-library")return null;
 const ad=readUploadedStationAds(draft.segments)[0];
 return ad&&draft.id===adLibraryDraftId(ad.id)&&draft.title===ad.title?ad:null;
}
export function mergeCommercialLibrary(privateRows,publicRows){
 const rows=new Map(readUploadedStationAds(privateRows).map(a=>[a.id,a]));
 for(const a of readUploadedStationAds(publicRows))rows.set(a.id,a);
 return readUploadedStationAds([...rows.values()]);
}
export function publicCommercialLibrary(rows,shows){
 const refs=new Set();
 for(const raw of Array.isArray(shows)?shows:[]){const show=readShow(raw);if(!show)continue;
  for(const part of show.segments)if(part.type==="ad"&&isBroadcastAssetPath(part.path))refs.add(part.adId+"|"+part.path);
 }
 return readUploadedStationAds(rows).filter(a=>a.stations.length||refs.has(a.id+"|"+a.path));
}
