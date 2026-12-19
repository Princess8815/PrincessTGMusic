// Shared schedule and on-air presentation for the RPG and PrincessTG Radio.
import {addStarlightRadio,broadcastTime,currentStarlightAiring,episode2PromoActive,starlightProgramUrl,syncStarlightClock} from "./radio-program.js?v=starlight-ep2-1";
import {loadRadioStations,radioTrackUrl,refreshRadioLinks,radioReleaseDay} from "./radio-catalog.js?v=radio-year-album-1";
import {radioMusicSlot,radioClipUrl,yearAlbumPromoPhase} from "./radio-music-clock.js?v=radio-year-album-1";
export {addStarlightRadio,broadcastTime,loadRadioStations,refreshRadioLinks,radioReleaseDay,syncStarlightClock};
export const emptyPresentation=Object.freeze({ads:Object.freeze([]),dj:Object.freeze({}),ids:Object.freeze({})});
let presentationPromise;
export const loadPresentation=()=>presentationPromise??=Promise.all([import("./radio-ads.js?v=radio-year-album-1-year-voice-1"),import("./radio-dj.js")]).then(([ads,dj])=>Object.freeze({ads:ads.RADIO_ADS,dj:dj.RADIO_DJ,ids:ads.RADIO_STATION_IDS,episodePromo:ads.STARLIGHT_EP2_PROMO,yearAlbumPromos:ads.YEAR_ALBUM_PROMOS})).catch(error=>{presentationPromise=null;throw error;});
export function broadcastPresentations(presentation){
 const promoPresentation=presentation.episodePromo?{...presentation,featuredPromo:presentation.episodePromo}:null,spots=presentation.yearAlbumPromos??[];
 return {presentation,promoPresentation,albumPresentations:spots.map(releasePromo=>({...presentation,releasePromo})),combinedPresentations:spots.map(releasePromo=>({...promoPresentation,releasePromo}))};
}
export function broadcastSlot(station,now,{presentation,promoPresentation,albumPresentations,combinedPresentations},airing=station?.program?currentStarlightAiring(now,station.program):null){
 if(airing?.live)return {key:station.id+":show:"+airing.start,track:airing.program,start:airing.start,end:airing.end,offsetSeconds:airing.offsetSeconds};
 const phase=yearAlbumPromoPhase(now),spotlight=promoPresentation&&episode2PromoActive(now);
 return radioMusicSlot(station,now,spotlight?combinedPresentations?.[phase]??promoPresentation:albumPresentations?.[phase]??presentation);
}
export function broadcastTrackUrl(track,trackUrl=radioTrackUrl){
 return track.program?starlightProgramUrl(track):track.ad||track.announcement||track.stationId?radioClipUrl(track):trackUrl(track);
}
export function radioStationLabel(station,presentation){
 const name=presentation?.ids?.[station.id]?.title;
 return name&&!station.label.startsWith(name)?name+" · "+station.label:station.label;
}
