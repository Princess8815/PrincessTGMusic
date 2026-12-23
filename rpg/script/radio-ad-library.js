// Existing ads are exact, immutable recordings. Archived variants are manual-only.
import {RADIO_ADS,STARLIGHT_EP2_PROMO,YEAR_ALBUM_PROMOS} from "./radio-ads.js";
import {STATION_AD_CATALOG,SANCTUARY_STATION_ADS,readUploadedStationAds} from "./radio-station-ads.js?v=ad-builder-3";
import {radioProfile} from "./radio-branding.js";
const fileOf=value=>String(value??"").split("/").at(-1);
const make=(file,title,durationSeconds,scope,archived=false)=>Object.freeze({id:"clip:"+file,path:"/rpg/assets/radio/"+file,title,durationSeconds,scope,archived,static:true});
export const STATIC_RADIO_ADS=Object.freeze([
 ...RADIO_ADS.map(a=>make(fileOf(a.path),a.title,a.durationSeconds,"Shared radio spot")),
 make(fileOf(STARLIGHT_EP2_PROMO.path),STARLIGHT_EP2_PROMO.title,STARLIGHT_EP2_PROMO.durationSeconds,"Timed show promo"),
 ...YEAR_ALBUM_PROMOS.map((a,i)=>make(fileOf(a.path),a.title+" ("+["before preorders","preorder","released"][i]+")",a.durationSeconds,"Timed album promo")),
 ...STATION_AD_CATALOG.map(a=>make(a.file,a.title,a.durationSeconds,"Station spot: "+radioProfile(a.station,a.station).name)),
 ...SANCTUARY_STATION_ADS.map(a=>make(a.file,a.title,a.durationSeconds,"Car station spot: "+radioProfile(a.station,a.station).name+" (manual show use only outside car rotation)")),
 make("ad-music-from-the-year-coming.mp3","Music From the Year (legacy voice: before preorders)",12.826,"Archived / superseded",true),
 make("ad-music-from-the-year-order.mp3","Music From the Year (legacy voice: preorders)",12.121,"Archived / superseded",true),
 make("ad-music-from-the-year-out.mp3","Music From the Year (legacy voice: released)",11.520,"Archived / superseded",true),
]);
const staticByPath=new Map(STATIC_RADIO_ADS.map(a=>[a.path,a]));
export const staticRadioAd=path=>staticByPath.get(path)??null;
export const radioAdLibrary=raw=>[
 ...STATIC_RADIO_ADS,
 ...readUploadedStationAds(raw).map(a=>({...a,scope:a.stations.length?"Uploaded commercial · "+a.stations.length+" station(s)":"Saved commercial · not in regular rotation",archived:false,static:false}))
];
export function searchRadioAds(raw,query="",includeArchived=false){
 const terms=String(query).trim().toLowerCase().split(/\s+/).filter(Boolean);
 return radioAdLibrary(raw).filter(a=>(includeArchived||!a.archived)&&terms.every(t=>[a.title,a.scope,a.path].join(" ").toLowerCase().includes(t))).sort((a,b)=>a.title.localeCompare(b.title)||a.id.localeCompare(b.id));
}
export function adSegment(ad){return {type:"ad",adId:ad.id,path:ad.path,title:ad.title,durationSeconds:ad.durationSeconds};}
export function matchRadioAd(segment,raw){
 const a=staticRadioAd(segment?.path)??readUploadedStationAds(raw).find(a=>a.path===segment?.path);
 return a&&a.id===segment.adId&&Math.abs(a.durationSeconds-segment.durationSeconds)<.001?a:null;
}
