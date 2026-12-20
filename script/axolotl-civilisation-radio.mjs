import {bindSiteMusic} from "./site-music-tabs.mjs";
import {loadRadioStations,radioTrackUrl} from "../rpg/script/radio-catalog.js?v=station-editorial-1";
import {broadcastTime,syncStarlightClock,episode2PromoActive,STARLIGHT_STATION} from "../rpg/script/radio-program.js?v=store-radio-1";
import {radioMusicSlot,radioClipUrl,yearAlbumPromoPhase} from "../rpg/script/radio-music-clock.js?v=radio-year-album-1";

export const cityRadioStations=stations=>stations.filter(station=>station.id!==STARLIGHT_STATION);
async function loadPresentation(){
  const [ads,dj]=await Promise.all([import("../rpg/script/radio-ads.js?v=radio-year-album-1-year-voice-1"),import("../rpg/script/radio-dj.js")]);
  return [false,true].map(featured=>ads.YEAR_ALBUM_PROMOS.map(releasePromo=>({
    ads:ads.RADIO_ADS,dj:dj.RADIO_DJ,ids:ads.RADIO_STATION_IDS,releasePromo,
    ...(featured?{featuredPromo:ads.STARLIGHT_EP2_PROMO}:{}),
  })));
}
export function mountCityRadio(root,{catalog=loadRadioStations,trackURL=radioTrackUrl,clock=broadcastTime,presentation=loadPresentation,sync=syncStarlightClock}={}){
  const q=s=>root.querySelector(s), icon=q("[data-civ-radio]"), panel=q("#civ-radio-panel");
  const select=q("[data-radio-station]"), audio=q("[data-radio-audio]"), button=q("[data-radio-toggle]");
  const volume=q("[data-radio-volume]"), status=q("[data-radio-status]");
  let stations=[], schedule=[], loading=false, wanted=false, started=false, slotKey="", serial=0, loop=null;
  let selected="";
  try {selected=localStorage.getItem("civ-radio-station")||"";volume.value=localStorage.getItem("civ-radio-volume")??volume.value;}catch{}
  const note=value=>{status.textContent=value;};
  const show=()=>{button.textContent=wanted?"Pause":"Play";button.disabled=loading||!stations.some(s=>s.id===select.value&&s.tracks?.length);};
  const stop=(release=true)=>{wanted=false;serial++;audio.pause();slotKey="";clearInterval(loop);loop=null;show();if(release)tabs.release();};
  const setVolume=()=>{audio.volume=Number(volume.value)/100;try{localStorage.setItem("civ-radio-volume",volume.value);}catch{}};
  volume.addEventListener("input",setVolume);setVolume();
  function playSlot(){
    if(!wanted)return;
    const wall=clock(), station=stations.find(s=>s.id===select.value);
    const slot=radioMusicSlot(station,wall,schedule[Number(episode2PromoActive(wall))]?.[yearAlbumPromoPhase(wall)]);
    if(!slot){stop();note("Nothing is scheduled on this station.");return;}
    const key=slot.key+"|"+slot.track.path;
    if(key===slotKey)return;
    slotKey=key;
    const url=radioClipUrl(slot.track)||trackURL(slot.track);
    if(!url){audio.pause();note("This part of the broadcast is unavailable. Waiting for the next track.");return;}
    const version=++serial;
    audio.src=url;
    audio.onloadedmetadata=()=>{
      if(version!==serial||!wanted)return;
      const offset=Math.max(0,(clock()-slot.start)/1000);
      if(Number.isFinite(audio.duration)&&offset<audio.duration)audio.currentTime=offset;
    };
    currentTitle=slot.track.title||station.name||station.label||station.id;
    tabs.update(true);
    note("Now playing: "+currentTitle);
    Promise.resolve(audio.play()).catch(error=>{
      if(version!==serial||error?.name==="AbortError")return;
      if(error?.name==="NotAllowedError"){stop();note("Select Play to resume the radio.");}
      else note("This track couldn’t load. Waiting for the next track.");
    });
  }
  let currentTitle="";
  function play(){
    if(wanted)return;
    wanted=true;tabs.claim();show();playSlot();
    if(wanted)loop=setInterval(playSlot,300);
  }
  const tabs=bindSiteMusic(audio,{
    title:()=>currentTitle||"Civilisation Radio",
    pause:()=>{stop(false);note("Radio paused.");},
    resume:play,
    onYield:()=>{stop(false);note("Radio paused.");},
  });
  button.addEventListener("click",()=>{
    if(wanted){stop(false);note("Radio paused.");return;}
    play();
  });
  select.addEventListener("change",()=>{
    selected=select.value;
    try{localStorage.setItem("civ-radio-station",selected);}catch{}
    note("Station selected.");show();playSlot();
  });
  audio.addEventListener("error",()=>{if(wanted)note("This track couldn’t load. Waiting for the next track.");});
  icon.addEventListener("click",async()=>{
    panel.hidden=!panel.hidden;icon.setAttribute("aria-expanded",String(!panel.hidden));
    if(panel.hidden||loading||started)return;
    loading=true;show();note("Tuning stations…");
    void sync();
    try {
      const [list,presentations]=await Promise.all([catalog({refresh:true}),presentation().catch(()=>[])]);
      stations=cityRadioStations(list);schedule=presentations;
      for(const station of stations){
        const option=root.ownerDocument.createElement("option");
        option.value=station.id;option.textContent=station.name||station.label||station.id;
        option.disabled=!station.tracks?.length;select.append(option);
      }
      select.value=(stations.find(station=>station.id===selected&&station.tracks?.length)||stations.find(s=>s.tracks?.length))?.id||"";
      started=true;note(select.value?"Choose a station and press Play.":"No stations are available.");
    }catch{note("Couldn’t load stations. Close and reopen the radio to try again.");}
    finally{loading=false;show();}
  });
  globalThis.addEventListener("pagehide",()=>{if(wanted){stop();note("Radio paused.");}});
}
