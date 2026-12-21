// Each ad file belongs to exactly one station. Use measured audio length in seconds.
export const STATION_AD_CATALOG=Object.freeze([
 {station:'custom-ptg-pop-7hj3ud',file:'ad-ptg-pop-01.mp3',title:'PTG Pop commercial',durationSeconds:57.68},
 {station:'custom-ptg-rock-1xyhkn3',file:'ad-ptg-rock-01.mp3',title:'PTG Rock commercial',durationSeconds:56.24},
 {station:'custom-ptg-metal-wcgyg5',file:'ad-ptg-metal-01.mp3',title:'PTG Metal commercial',durationSeconds:70.19},
]);
export const SHARED_ROTATION_SPOT=Object.freeze({
 path:'/rpg/assets/radio/ad-axkea.mp3',title:'Axkea Assembly',durationSeconds:5.68,ad:true,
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
export function assignedStationPresentation(catalogue=STATION_AD_CATALOG,sharedSpot=null){
 const ads=buildAssignedStationAds(catalogue),cache=new WeakMap();
 const empty=Object.freeze({ads:Object.freeze([])});
 const common=sharedSpot?Object.freeze([sharedSpot]):null;
 return (station,base=empty)=>{
  const assigned=ads.get(station)??common;
  if(!assigned?.length)return base;
  let byStation=cache.get(base);
  if(!byStation){byStation=new Map();cache.set(base,byStation);}
  if(!byStation.has(station)){
   // The shared spot leaves the regular break pool so it cannot double-air.
   const ordinary=sharedSpot?(base.ads??[]).filter(ad=>!/\/ad-axkea\.mp3$/.test(ad.path)):base.ads;
   byStation.set(station,Object.freeze({...base,ads:ordinary,rotationAds:assigned}));
  }
  return byStation.get(station);
 };
}
export const stationPresentation=assignedStationPresentation(STATION_AD_CATALOG,SHARED_ROTATION_SPOT);
