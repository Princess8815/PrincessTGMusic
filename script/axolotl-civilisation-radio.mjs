import {createCanonicalRadioSlot} from "../rpg/script/radio-show-canonical.js";
import {radioShowSlot,showAudioUrl,beforeShowSlot} from "../rpg/script/radio-show-schedule.js?v=ad-builder-3";
import {bindSiteMusic} from "./site-music-tabs.mjs?v=explicit-radio-owner-1";
import {loadRadioStations,radioTrackUrl,currentRadioShows,currentUploadedStationAds} from "../rpg/script/radio-catalog.js?v=ad-builder-3";
import {broadcastTime,syncStarlightClock,episode2PromoActive,STARLIGHT_STATION} from "../rpg/script/radio-program.js?v=streaming-date-metadata-1";
import {radioMusicSlot,radioClipUrl,yearAlbumPromoPhase} from "../rpg/script/radio-music-clock.js?v=rotation-ads-3-cadence";
import {stationPresentation,withUploadedStationAds} from "../rpg/script/radio-station-ads.js?v=ad-builder-3";

export const cityRadioStations=stations=>stations.filter(station=>station.id!==STARLIGHT_STATION);
async function loadPresentation(){
  const [ads,dj]=await Promise.all([import("../rpg/script/radio-ads.js?v=radio-year-album-1-year-voice-1"),import("../rpg/script/radio-dj.js")]);
  return [false,true].map(featured=>ads.YEAR_ALBUM_PROMOS.map(releasePromo=>({
    ads:ads.RADIO_ADS,dj:dj.RADIO_DJ,ids:ads.RADIO_STATION_IDS,releasePromo,
    ...(featured?{featuredPromo:ads.STARLIGHT_EP2_PROMO}:{}),
  })));
}
const mountedRadios=new WeakMap();
export function mountCityRadio(root,{catalog=loadRadioStations,trackURL=radioTrackUrl,clock=broadcastTime,presentation=loadPresentation,sync=syncStarlightClock}={}){
  if(mountedRadios.has(root))return mountedRadios.get(root);
  const q=s=>root.querySelector(s), icon=q("[data-civ-radio]"), panel=q("#civ-radio-panel");
  const select=q("[data-radio-station]"), audio=q("[data-radio-audio]"), button=q("[data-radio-toggle]");
  const volume=q("[data-radio-volume]"), status=q("[data-radio-status]"), closeButton=q("[data-radio-close]");
  const events=new AbortController(), signal=events.signal;let disposed=false;
  const listen=(node,type,callback)=>node?.addEventListener(type,callback,{signal});
  let stations=[], schedule=[], loading=false, wanted=false, started=false, slotKey="", serial=0, loop=null;
  let selected="", activeAd=null, nextRefresh=Infinity;const canonicalShow=createCanonicalRadioSlot();
  try {selected=localStorage.getItem("civ-radio-station")||"";volume.value=localStorage.getItem("civ-radio-volume")??volume.value;}catch{}
  const note=value=>{status.textContent=value;};
  const show=()=>{button.textContent=wanted?"Pause":"Play";button.disabled=loading||!stations.some(s=>s.id===select.value&&s.tracks?.length);};
  const stop=(release=true)=>{wanted=false;serial++;audio.pause();slotKey="";activeAd=null;clearInterval(loop);loop=null;show();if(release)tabs.release();};
  const setVolume=()=>{audio.volume=Number(volume.value)/100;try{localStorage.setItem("civ-radio-volume",volume.value);}catch{}};
  listen(volume,"input",setVolume);setVolume();
  function playSlot(){
    if(!wanted)return;
    if(!tabs.owns()){stop(false);note("Radio paused.");return;}
    const wall=clock(), station=stations.find(s=>s.id===select.value);
    if(wall>=nextRefresh){nextRefresh=wall+60000;void catalog({refresh:true}).then(list=>{if(!disposed)stations=cityRadioStations(list);}).catch(()=>{});}
    const base=at=>radioMusicSlot(station,at,withUploadedStationAds(station?.id??"",stationPresentation(station?.id??"",schedule[Number(episode2PromoActive(at))]?.[yearAlbumPromoPhase(at)]),currentUploadedStationAds()));
    const old=base(wall),planned=radioShowSlot(station,wall,currentRadioShows(),base);
    const fallback=old?.key?.startsWith("holiday:year:")?old:planned.slot??beforeShowSlot(old,planned.next,planned.lastEnd);
    const slot=canonicalShow(station,wall,currentRadioShows(),fallback,planned.possibleStart);
    if(!slot){stop();note("Nothing is scheduled on this station.");return;}
    const key=slot.key+"|"+slot.track.path;
    if(key===slotKey)return;
    // A commercial already in progress owns the media until its natural ending.
    // A live listener who tunes in mid-ad still joins at the scheduled offset.
    if(!slot.track.show&&activeAd?.station===station.id&&!audio.ended&&!audio.error&&!activeAd.failed){
      if(audio.currentTime>activeAd.position){activeAd.position=audio.currentTime;activeAd.progressAt=performance.now();}
      if(performance.now()-activeAd.progressAt<30000)return;
    }
    const continuing=Boolean(slotKey);
    activeAd=null;
    slotKey=key;
    const url=slot.track.canonical?slot.track.audioUrl:showAudioUrl(slot.track)||radioClipUrl(slot.track)||trackURL(slot.track);
    if(!url){audio.pause();if(slot.track.silent){note(slot.track.title);return;}note("This part of the broadcast is unavailable. Waiting for the next track.");return;}
    const version=++serial;
    const adOffset=slot.track.ad?(continuing&&wall-slot.start<=350?0:Math.max(0,(wall-slot.start)/1000)):null;
    if(slot.track.ad)activeAd={station:station.id,position:0,progressAt:performance.now(),failed:false};
    audio.pause(); // Never leave the preceding segment playing while changing source.
    audio.removeAttribute("src");audio.load(); // Flush the retiring decoder before assigning the next slot.
    audio.src=url;
    audio.onloadedmetadata=()=>{
      if(version!==serial||!wanted||audio.currentSrc!==new URL(url,root.ownerDocument.baseURI).href)return;
      const offset=adOffset??Math.max(0,(clock()-slot.start)/1000);
      if(Number.isFinite(audio.duration)&&offset<audio.duration)audio.currentTime=offset;
    };
    currentTitle=slot.track.title||station.name||station.label||station.id;
    tabs.update(true);
    note("Now playing: "+currentTitle);
    Promise.resolve(audio.play()).catch(error=>{
      if(version!==serial||error?.name==="AbortError")return;
      if(error?.name==="NotAllowedError"){stop();note("Select Play to resume the radio.");}
      else {if(activeAd)activeAd.failed=true;note("This track couldn’t load. Waiting for the next track.");}
    });
  }
  let currentTitle="";
  function play(){
    if(wanted)return;
    wanted=true;tabs.claim();show();playSlot();
    if(wanted)loop=setInterval(playSlot,300);
  }
  const tabs=bindSiteMusic(audio,{
    autoClaim:false, // Radio has its own Play control; a stale media event may never claim playback.
    title:()=>currentTitle||"Civilisation Radio",
    pause:()=>{stop(false);note("Radio paused.");},
    resume:play,
    onYield:()=>{stop(false);note("Radio paused.");},
  });
  listen(button,"click",()=>{
    if(wanted){stop(false);note("Radio paused.");return;}
    play();
  });
  listen(select,"change",()=>{
    selected=select.value;activeAd=null;slotKey="";
    try{localStorage.setItem("civ-radio-station",selected);}catch{}
    note("Station selected.");show();playSlot();
  });
  listen(audio,"ended",()=>playSlot());
  listen(audio,"error",()=>{if(activeAd)activeAd.failed=true;if(wanted)note("This track couldn’t load. Waiting for the next track.");});
  function closePanel(){panel.hidden=true;icon.setAttribute("aria-expanded","false");icon.focus({preventScroll:true});}
  async function openPanel(){
    if(disposed)return;
    panel.hidden=false;icon.setAttribute("aria-expanded","true");select.focus({preventScroll:true});
    if(loading||started)return;
    loading=true;show();note("Tuning stations.");
    void Promise.resolve().then(sync).catch(()=>{});
    try {
      const [list,presentations]=await Promise.all([catalog({refresh:true}),Promise.resolve().then(presentation).catch(()=>[])]);
      if(disposed)return;
      stations=cityRadioStations(list);schedule=presentations;select.replaceChildren();
      for(const station of stations){
        const option=root.ownerDocument.createElement("option");
        option.value=station.id;option.textContent=station.name||station.label||station.id;
        option.disabled=!station.tracks?.length;select.append(option);
      }
      select.value=(stations.find(station=>station.id===selected&&station.tracks?.length)||stations.find(s=>s.tracks?.length))?.id||"";
      started=true;nextRefresh=clock()+60000;note(select.value?"Choose a station and press Play.":"No stations are available.");
    }catch{if(!disposed)note("Could not load stations. Close and reopen the radio to try again.");}
    finally{loading=false;if(!disposed)show();}
  }
  listen(icon,"click",()=>panel.hidden?void openPanel():closePanel());
  listen(closeButton,"click",closePanel);
  listen(panel,"keydown",event=>{if(event.key==="Escape"){event.preventDefault();closePanel();}});
  listen(globalThis,"pagehide",()=>{if(wanted){stop();note("Radio paused.");}});
  const mounted=Object.freeze({open:openPanel,close:closePanel,destroy(){if(disposed)return;disposed=true;events.abort();stop();panel.hidden=true;icon.setAttribute("aria-expanded","false");mountedRadios.delete(root);}});
  mountedRadios.set(root,mounted);return mounted;
}
