// Each ad file belongs to exactly one station. Use measured audio length in seconds.
export const STATION_AD_CATALOG=Object.freeze([
 {station:'custom-ptg-pop-7hj3ud',file:'ad-ptg-pop-01.mp3',title:'PTG Pop commercial',durationSeconds:57.68},
 {station:'custom-ptg-rock-1xyhkn3',file:'ad-ptg-rock-01.mp3',title:'PTG Rock commercial',durationSeconds:56.24},
 {station:'custom-ptg-metal-wcgyg5',file:'ad-ptg-metal-01.mp3',title:'PTG Metal commercial',durationSeconds:70.19},
]);
// These recordings belong to the car stations' automatic rotation only.
export const SANCTUARY_STATION_ADS=Object.freeze([
 {station:'harbor-drive',file:'ad-sanctuary-duck.mp3',title:'Duck',durationSeconds:31.23},
 {station:'summit-sessions',file:'ad-sanctuary-refridge.mp3',title:'Refridge',durationSeconds:28.18},
 {station:'grandtour-afterhours',file:'ad-sanctuary-starlight-show.mp3',title:'Starlight Show',durationSeconds:39.98},
]);
// Repeat the requested 1, 2, 1, 3, 2 pattern across the existing non-PTG stations.
export const OTHER_STATION_SPOTS=Object.freeze({
 'mix':0,
 'lobster-party':1,
 'metal':0,
 'rock':2,
 'pop':1,
 'faith':0,
 'electronic':1,
 'holiday':0,
 'genre-extreme-metelcore':2,
 'genre-foreign':1,
 'custom-christian-s4kbdk':0,
 'starlight-radio':1,
 'harbor-drive':0,
 'summit-sessions':2,
 'grandtour-afterhours':1,
});
const sharedIds=new Set(['custom-ptg-pop-7hj3ud','custom-ptg-metal-wcgyg5','custom-ptg-rock-1xyhkn3']);
const signatureIds=new Set(['harbor-drive','summit-sessions','grandtour-afterhours']);
export function buildAssignedStationAds(rows=STATION_AD_CATALOG){
 const named=new Set(),result=new Map();
 for(const row of rows){
  const {station,file,title,durationSeconds}=row??{};
  if(!(sharedIds.has(station)||signatureIds.has(station))||
     typeof file!=='string'||!/^ad-[a-z0-9-]{1,80}\.mp3$/.test(file)||named.has(file)||
     typeof title!=='string'||!title.trim()||title.length>120||
     !Number.isFinite(durationSeconds)||durationSeconds<.25||durationSeconds>90)throw Error('Invalid or duplicate station ad');
  named.add(file);
  const ad=Object.freeze({path:'/rpg/assets/radio/'+file,title:title.trim(),durationSeconds,ad:true});
  const existing=result.get(station)??[];existing.push(ad);result.set(station,existing);
 }
 for(const group of result.values())Object.freeze(group);
 return result;
}
export function assignedStationPresentation(catalogue=STATION_AD_CATALOG,fallback=()=>null){
 const ads=buildAssignedStationAds(catalogue),cache=new WeakMap();
 const empty=Object.freeze({ads:Object.freeze([])});
 return (station,base=empty)=>{
  const assigned=ads.get(station)??fallback(station);
  if(!assigned?.length)return base;
  let byStation=cache.get(base);
  if(!byStation){byStation=new Map();cache.set(base,byStation);}
  if(!byStation.has(station))byStation.set(station,Object.freeze({...base,rotationAds:assigned}));
  return byStation.get(station);
 };
}
const ptgSpots=buildAssignedStationAds(STATION_AD_CATALOG);
export function stationSpotIndex(station){
 const explicit=OTHER_STATION_SPOTS[station];
 if(Number.isInteger(explicit))return explicit;
 let seed=0;
 for(const char of station)seed=(Math.imul(seed,31)+char.codePointAt(0))>>>0;
 return seed%STATION_AD_CATALOG.length;
}
export const stationPresentation=assignedStationPresentation(STATION_AD_CATALOG,station=>
 ptgSpots.get(STATION_AD_CATALOG[stationSpotIndex(station)].station));


// Uploaded commercials are one immutable audio object with one or more
// station assignments. Keep existing signature spots and generic breaks.
export function readUploadedStationAds(raw){
 const seen=new Set(),paths=new Set(),out=[];
 for(const a of Array.isArray(raw)?raw.slice(0,200):[]){
  if(!a||typeof a.id!=="string"||!/^ad-[a-z0-9-]{8,64}$/.test(a.id)||seen.has(a.id)||
     typeof a.path!=="string"||!/^radio-shows\/[a-z0-9-]{8,64}\.mp3$/.test(a.path)||paths.has(a.path)||
     typeof a.title!=="string"||!a.title.trim()||a.title.length>120||
     !Number.isFinite(a.durationSeconds)||a.durationSeconds<1||a.durationSeconds>90||!Array.isArray(a.stations))continue;
  const stations=[...new Set(a.stations.filter(id=>typeof id==="string"&&/^[a-z0-9][a-z0-9-]{0,69}$/.test(id)))].sort();
  if(stations.length>100)continue;
  seen.add(a.id);paths.add(a.path);out.push({id:a.id,path:a.path,title:a.title.trim(),durationSeconds:Math.round(a.durationSeconds*1000)/1000,stations});
 }
 return out.sort((a,b)=>a.id.localeCompare(b.id,"en"));
}
const uploadedCache=new WeakMap();
export function withUploadedStationAds(station,base,ads){
 if(!Array.isArray(ads)||!ads.length)return base;
 let byBase=uploadedCache.get(ads);if(!byBase){byBase=new WeakMap();uploadedCache.set(ads,byBase);}
 let byStation=byBase.get(base);if(!byStation){byStation=new Map();byBase.set(base,byStation);}
 if(byStation.has(station))return byStation.get(station);
 const extra=ads.filter(a=>a.stations.includes(station)).map(a=>({path:a.path,title:a.title,durationSeconds:a.durationSeconds,ad:true,uploadedAd:true}));
 const value=extra.length?{...base,rotationAds:[...(base.rotationAds??[]),...extra]}:base;
 byStation.set(station,value);return value;
}
