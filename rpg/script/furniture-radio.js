import {createCanonicalRadioSlot} from "./radio-show-canonical.js";
import {radioShowSlot,showAudioUrl,beforeShowSlot} from "./radio-show-schedule.js?v=ad-builder-3";
import {musicPreroll} from "../../script/music-preroll.js";
import {loadRadioStations,radioTrackUrl,refreshRadioLinks,radioReleaseDay,currentStoreStations,currentRadioProfiles,currentRadioShows,currentUploadedStationAds} from "./radio-catalog.js?v=ad-builder-3";
import {storeRadioKey} from "./radio-store-stations.js";
import {FURNITURE,nearbyRadio} from "./construction.js";
import {isStarlightBusiness} from "./starlight-poster.js?v=starlight-ep2-1";
import {radioMusicSlot,radioClipUrl,yearAlbumPromoPhase} from "./radio-music-clock.js?v=rotation-ads-3-cadence";
import {stationPresentation,withUploadedStationAds} from "./radio-station-ads.js?v=ad-builder-3";
const emptyPresentation=Object.freeze({ads:Object.freeze([]),dj:Object.freeze({}),ids:Object.freeze({})});
let presentationPromise;
const loadPresentation=()=>presentationPromise??=Promise.all([import("./radio-ads.js?v=radio-year-album-1-year-voice-1"),import("./radio-dj.js")]).then(([ads,dj])=>Object.freeze({ads:ads.RADIO_ADS,dj:dj.RADIO_DJ,ids:ads.RADIO_STATION_IDS,episodePromo:ads.STARLIGHT_EP2_PROMO,yearAlbumPromos:ads.YEAR_ALBUM_PROMOS})).catch(error=>{presentationPromise=null;throw error;});
import {addStarlightRadio,broadcastTime,currentStarlightAiring,starlightProgramUrl,syncStarlightClock,STARLIGHT_SCHEDULE,STARLIGHT_EPISODE_2,STARLIGHT_STATION,businessRadioStation,episode2LocalSchedule,episode2PromoActive} from "./radio-program.js?v=streaming-date-metadata-1";

import {audibleRadio,farmhouseRadio,outdoorStoreRadio,RADIO_KINDS} from "./radio-acoustics.js?v=asset-preview-1";
export {audibleRadio,RADIO_RANGE,RADIO_KINDS} from "./radio-acoustics.js?v=asset-preview-1";
// Firebase authorizes Web Audio access only from the production origin.
export const radioMediaCors=origin=>origin==="https://princesstg-creations.com"?"anonymous":null;
const validId=id=>typeof id==="string"&&/^[a-z0-9][a-z0-9_-]{0,79}$/i.test(id);
const element=(tag,text)=>{const el=document.createElement(tag);if(text)el.textContent=text;return el;};
export class FurnitureRadio{
 constructor(game,{catalog=loadRadioStations,trackUrl=radioTrackUrl,audioFactory=()=>new Audio(),prerollFactory=musicPreroll,wallTime=broadcastTime,presentation=loadPresentation,storeStations=currentStoreStations}={}){
  this.canonicalShow=createCanonicalRadioSlot();this.game=game;this.getCatalog=catalog;this.trackUrl=trackUrl;this.audioFactory=audioFactory;this.prerollFactory=prerollFactory;this.wallTime=wallTime;this.getPresentation=presentation;this.presentation=emptyPresentation;this.promoPresentation=null;this.nextClock=0;this.nextCatalog=0;this.nextReleaseCheck=0;this.nextMusicRefresh=0;this.getStoreStations=storeStations;
  this.stations=[];this.media=null;this.nextTick=0;this.serial=0;this.reset();
  document.addEventListener("visibilitychange",()=>this.tick(performance.now(),true));
  window.addEventListener("pagehide",()=>this.suspend());
 }
 ensureCatalog({refresh=false}={}){
  const releaseDay=radioReleaseDay(this.wallTime());
  if(!refresh&&this.stations.length&&this.catalogReleaseDay===releaseDay)return Promise.resolve(this.stations);
  if(this.catalogPending)return this.catalogPending;
  this.catalogPending=Promise.all([this.getCatalog({today:releaseDay,refresh}),this.getPresentation()]).then(([music,presentation])=>{
   const stations=addStarlightRadio(music,undefined,currentRadioProfiles());if(stations.length||!this.stations.length)this.stations=stations;
   this.nextMusicRefresh=performance.now()+60000;this.catalogReleaseDay=releaseDay;this.presentation=presentation;
   this.promoPresentation=presentation.episodePromo?{...presentation,featuredPromo:presentation.episodePromo}:null;
   const spots=presentation.yearAlbumPromos??[];
   this.albumPresentations=spots.map(releasePromo=>({...presentation,releasePromo}));
   this.combinedPresentations=spots.map(releasePromo=>({...this.promoPresentation,releasePromo}));
   return stations;
  }).finally(()=>{this.catalogPending=null;});
  return this.catalogPending;
 }
 reset(){
  this.receiver=null;this.clearTrack();this.ui=null;this.audible=null;this.nextTick=0;this.notice="";this.endedSlot=null;
 }
 ensureMedia(){
  if(this.media)return this.media;
  const m=this.media=this.audioFactory();m.preload="none";const cors=radioMediaCors(window.location.origin);if(cors)m.crossOrigin=cors;
  m.hidden=true;
  const promo=element("div");promo.className="rpg-radio-promo";
  const caption=this.promoCaption=element("p");caption.className="rpg-radio-episode-promo";caption.hidden=true;caption.setAttribute("role","status");
  promo.append(m,caption);this.game.screen?.append(promo);
  this.preroll=this.prerollFactory(m,{message:text=>{this.adMessage=text;this.render();}});
  m.addEventListener("playing",()=>{if(!this.track||!this.audible||!this.canListen()){m.pause();return;}this.notice="";this.alignBroadcast();this.game.audio.setRadioActive(true);this.render();});
  m.addEventListener("loadedmetadata",()=>this.alignBroadcast(true));
  m.addEventListener("pause",()=>this.game.audio.setRadioActive(false));
  m.addEventListener("ended",()=>{
   if(this.preroll.active||!this.slot||!this.track)return;
   this.endedSlot=this.slot.key;this.game.audio.setRadioActive(false);
   this.tick(performance.now(),true);
  });
  m.addEventListener("error",()=>{if(!this.preroll.active&&this.track&&m.getAttribute("src"))this.trackFailed();});
  return m;
 }
 prefs(){
  const g=this.game,feature=g.featureState;if(!feature)return {};
  if(this.feature!==feature){
   this.feature=feature;
   const allowed=new Set((g.featureState.construction?.furniture??[]).filter(f=>RADIO_KINDS.has(f.kind)&&validId(f.id)).map(f=>f.id));
   feature.radioStations=Object.fromEntries(Object.entries(feature.radioStations??{}).filter(([id,s])=>allowed.has(id)&&typeof s==="string"&&validId(s)).slice(0,300));
   feature.radioPower=Object.fromEntries(Object.entries(feature.radioPower??{}).filter(([id,on])=>allowed.has(id)&&on===false).slice(0,300));
  }
  return feature.radioStations;
 }
 isOn(id){
  this.prefs();
  return this.game.featureState?.radioPower?.[id]!==false;
 }
 togglePower(id){
  const feature=this.game.featureState;
  if(!feature||!validId(id))return;
  if(this.isOn(id)){
   feature.radioPower[id]=false;
   if(this.receiver===id){this.clearTrack();this.receiver=null;}
  }else{delete feature.radioPower[id];this.blocked=false;}
  void this.game.saves?.save?.();
 }
 stationFor(id){
  const p=this.prefs(),value=Object.hasOwn(p,id)?p[id]:null;
  return this.stations.find(s=>s.id===value)??this.stations.find(s=>s.id==="mix")??this.stations[0];
 }
 canListen(){
  const g=this.game;return g.active&&!g.entering&&!g.leaving&&!g.audio.hidden&&!document.hidden&&!g.sleeping&&!g.dying&&!g.audio.narrationActive&&g.audio.radioVolume>0&&!g.developer?.active;
 }
 clearTrack(){
  this.updatePromo(false);
  this.serial++;this.liveTarget=null;this.nextAlign=0;this.track=null;this.slot=null;this.station=null;this.endedSlot=null;this.failedSlot=null;this.blocked=false;this.started=false;this.starting=false;
  this.preroll?.cancel(false);
  if(this.media){this.media.pause();this.media.removeAttribute("src");this.media.load();}
  this.game.audio.setRadioActive?.(false);
 }
 suspend(){
  const m=this.media;if(!m)return;
  if(this.preroll?.active){this.serial++;this.preroll.cancel();this.started=false;this.starting=false;}
  if(!m.paused)m.pause();
  this.updatePromo(false);
  this.game.audio.setRadioActive?.(false);
 }
 updatePromo(visible){
  const caption=this.promoCaption;if(!caption)return;
  if(caption.hidden===!visible)return;
  caption.hidden=!visible;
  if(visible)caption.textContent="The Starlight Show: Episode 2 on Starlight Radio. Your local airings: "+episode2LocalSchedule();
 }
 airing(station=this.station,now=this.wallTime()){return station?.program?currentStarlightAiring(now,station.program):null;}
 legacySlot(station,now=this.wallTime()){
  const a=this.airing(station,now);
  if(a?.live)return {key:station.id+":show:"+a.start,track:a.program,start:a.start,end:a.end,offsetSeconds:a.offsetSeconds};
  const phase=yearAlbumPromoPhase(now),spotlight=this.promoPresentation&&episode2PromoActive(now);
  const presentation=spotlight?this.combinedPresentations?.[phase]??this.promoPresentation:this.albumPresentations?.[phase]??this.presentation;
  return radioMusicSlot(station,now,withUploadedStationAds(station.id,stationPresentation(station.id,presentation),currentUploadedStationAds()));
 }
 desiredSlot(station,now=this.wallTime()){
  const old=this.legacySlot(station,now),show=radioShowSlot(station,now,currentRadioShows(),at=>this.legacySlot(station,at));
  if(old?.track?.program||old?.key?.startsWith("holiday:year:"))return old;
  const fallback=show.slot??beforeShowSlot(old,show.next,show.lastEnd);return this.canonicalShow(station,now,currentRadioShows(),fallback,show.possibleStart);
 }
 loadSlot(slot){
  if(!slot||!this.audible||!this.canListen())return;
  const chosen=slot.track,addr=chosen.canonical?chosen.audioUrl:chosen.uploadedAd?showAudioUrl(chosen):chosen.show&&chosen.program?showAudioUrl(chosen):chosen.program?starlightProgramUrl(chosen):chosen.ad||chosen.announcement||chosen.stationId?radioClipUrl(chosen):this.trackUrl(chosen);
  this.serial++;this.slot=slot;this.track=chosen;this.endedSlot=null;this.failedSlot=null;this.notice="";this.nextAlign=0;
  this.started=false;this.starting=false;this.blocked=false;this.liveTarget=null;
  if(!addr){if(chosen.silent){this.failedSlot=slot.key;this.preroll?.cancel(false);if(this.media){this.media.pause();this.media.removeAttribute("src");this.media.load();}this.notice=chosen.title;this.game.audio.setRadioActive?.(false);return;}this.trackFailed();return;}
  const m=this.ensureMedia();
  this.preroll.cancel(false);
  this.liveTarget=new URL(addr,document.baseURI).href;
  m.src=this.liveTarget;this.adjustVolume();this.start();this.render();
 }
 alignBroadcast(force=false){
  const m=this.media,slot=this.slot,now=performance.now(),wall=this.wallTime();
  // Never seek the first-party pre-roll ad to a music or programme offset.
  if(!this.audible||!slot||wall>=slot.end||!this.started||!this.liveTarget||!m||m.src!==this.liveTarget||m.readyState<1||this.preroll?.active||(!force&&(m.seeking||now<(this.nextAlign??0))))return;
  this.nextAlign=now+5800;
  const position=Math.min(Number.isFinite(m.duration)?Math.max(0,m.duration-.10):Infinity,Math.max(0,(wall-slot.start)/1000));
  if(Math.abs(position-m.currentTime)>(force ? .32 : 1.25))try{m.currentTime=position;}catch{}
 }
 refreshVolume(){
  this.adjustVolume();
  if(this.game.audio.radioVolume===0)this.suspend();
  this.render();
 }
 adjustVolume(){
  if(!this.media)return;
  const gain=this.game.audio.radioVolume*(this.audible?.volume??0);
  this.media.muted=gain<=0;this.media.volume=Math.min(1,Math.max(0,gain));
  if(typeof this.filterSound==="function")this.filterSound();
 }
 filterSound(){
  const ctx=this.game.audio.context;
  if(this.media?.crossOrigin!=="anonymous"||!ctx||ctx.state!=="running"||this.filterUnavailable)return;
  if(!this.radioFilter){
   let filter;
   try{
    filter=ctx.createBiquadFilter();filter.type="lowpass";filter.Q.value=.65;
    filter.frequency.value=this.audible?.muffled?850:Math.min(20000,ctx.sampleRate/2);
    filter.connect(ctx.destination);
    this.mediaSource=ctx.createMediaElementSource(this.media);
    this.mediaSource.connect(filter);this.radioFilter=filter;
   }catch{filter?.disconnect();this.filterUnavailable=true;return;}
  }
  const muffled=!!this.audible?.muffled;
  if(muffled===this.wasMuffled)return;
  this.wasMuffled=muffled;
  this.radioFilter.frequency.setTargetAtTime(muffled?850:Math.min(20000,ctx.sampleRate/2),ctx.currentTime,.08);
 }
 start(){
  if(!this.media?.paused||this.starting||this.blocked||!this.slot||this.endedSlot===this.slot.key||this.failedSlot===this.slot.key||!this.track||!this.canListen())return;
  const job=++this.serial,m=this.media,preroll=this.preroll;
  this.starting=true;
  this.alignBroadcast(true);
  const done=this.started||this.track.program||this.track.show||this.track.canonical||this.track.ad||this.track.announcement||this.track.stationId?m.play():preroll.start();this.started=true;
  Promise.resolve(done).catch(e=>{
   if(job!==this.serial)return;
   if(e?.name==="NotAllowedError"){this.blocked=true;this.started=false;this.notice="Select Resume radio to allow playback.";this.render();}
   else if(e?.name!=="AbortError")this.trackFailed();
  }).finally(()=>{if(job===this.serial){this.starting=false;if(!this.canListen()||!this.audible)m.pause();}});
 }
 trackFailed(){
  if(!this.slot||this.failedSlot===this.slot.key)return;
  this.serial++;this.starting=false;this.failedSlot=this.slot.key;this.suspend();
  this.notice="This broadcast segment is unavailable. Waiting for the next one.";this.render();
 }
 tick(now,force=false){
  if(!force&&now<this.nextTick)return;this.nextTick=now+180;
  const g=this.game;
  if(!this.canListen()||!g.world||!g.player){this.suspend();return;}
  const scene=g.scene,business=isStarlightBusiness(scene),isOn=id=>this.isOn(id);
  const local=audibleRadio(scene.estateObjects,g.player,scene.tileSize,isOn);
  const across=farmhouseRadio(g.world,scene,g.player,isOn),store=outdoorStoreRadio(g.world,scene,g.player);
  if(!local&&!across&&!store&&!business){this.audible=null;this.suspend();this.render();return;}
  if(!this.stations.length&&now>=this.nextCatalog){this.nextCatalog=now+10000;void this.ensureCatalog().catch(()=>{});}
  if(now>=this.nextClock){this.nextClock=now+60000;void syncStarlightClock();void refreshRadioLinks();}
  if(now>=this.nextReleaseCheck){
   this.nextReleaseCheck=now+1000;
   if(this.stations.length&&this.catalogReleaseDay!==radioReleaseDay(this.wallTime()))void this.ensureCatalog().then(()=>this.render()).catch(()=>{});
  }
  if(this.stations.length&&now>=this.nextMusicRefresh){
   this.nextMusicRefresh=now+60000;void this.ensureCatalog({refresh:true}).catch(()=>{});
  }
  const saved=this.getStoreStations(),wall=this.wallTime(),shopStation=business?businessRadioStation(this.stations,scene.id,wall,saved.get(storeRadioKey(scene))):null;
  let near=local;
  if(across&&across.volume>(near?.volume??0))near=across;
  if(store&&store.volume>(near?.volume??0)){
   const station=businessRadioStation(this.stations,store.businessId,wall,saved.get(storeRadioKey(g.world.interiors?.[store.businessId])));
   if(station)near={...store,station};
  }
  if(shopStation&&(!near||shopStation.id===STARLIGHT_STATION))near={id:"business:"+scene.id,volume:.5,station:shopStation};
  const previous=this.audible?.id;
  this.audible=near;
  if(!near){this.suspend();if(previous)this.render();return;}
  const station=near.station??this.stationFor(near.id);if(!station){this.suspend();return;}
  if(this.receiver!==near.id||this.station?.id!==station.id){this.clearTrack();this.receiver=near.id;}
  this.station=station;
  const slot=this.desiredSlot(station,wall);
  if(!slot){this.suspend();return;}
  if(slot.key!==this.slot?.key||slot.track.path!==this.slot?.track?.path)this.loadSlot(slot);
  else if(this.failedSlot!==slot.key&&this.endedSlot!==slot.key){
   this.adjustVolume();
   if(this.media?.paused&&!this.preroll.active)this.start();else this.alignBroadcast(previous!==near.id);
  }
  this.updatePromo(episode2PromoActive(wall)&&(slot.track.episodePromo===true||(!this.promoPresentation&&slot.track.ad===true)));
  if(previous!==near.id)this.render();
 }
 open(furniture=nearbyRadio(this.game)){
  const g=this.game;
  if(!furniture||!validId(furniture.id)||!RADIO_KINDS.has(furniture.kind)||g.combat.hostile()||g.player.mount)return false;
  const hud=g.servicesHUD,name=FURNITURE[furniture.kind].name;
  if(!hud.open({name,heading:"PrincessTG Radio · Listen while you’re nearby",empty:"Loading stations…"},"furniture-radio",()=>{this.ui=null;}))return false;
  g.clearKeys();g.desktopMouse?.release();
  const controls=element("div");controls.className="rpg-radio-controls";
  const label=element("label","Station");label.htmlFor="rpg-radio-station";
  const select=element("select");select.id="rpg-radio-station";
  const power=element("button","Turn on radio"),resume=element("button","Resume radio"),retry=element("button","Retry stations");power.type=resume.type=retry.type="button";select.disabled=true;resume.hidden=retry.hidden=true;
  const status=element("p","Loading stations…");status.className="rpg-radio-status";status.setAttribute("aria-live","polite");
  select.addEventListener("change",()=>{if(!this.stations.some(s=>s.id===select.value))return;this.prefs()[furniture.id]=select.value;if(this.stationFor(furniture.id)?.program)void syncStarlightClock();void g.saves?.save?.();this.notice="";this.tick(performance.now(),true);this.render();});
  power.addEventListener("click",()=>{
   this.notice="";
   this.togglePower(furniture.id);this.blocked=false;
   this.tick(performance.now(),true);this.render();
  });
  resume.addEventListener("click",()=>{this.blocked=false;this.notice="";this.start();this.render();});
  const schedule=element("p");schedule.className="rpg-radio-status";schedule.hidden=true;
  const ui=this.ui={id:furniture.id,select,power,resume,retry,status,schedule,error:false};
  retry.onclick=()=>void fill();controls.append(label,select,power,resume,retry,schedule,status);hud.content.replaceChildren(controls);hud.content.setAttribute("role","group");
  const fill=async()=>{
   ui.error=false;retry.hidden=true;status.textContent="Loading stations…";
   try{
    const [stations]=await Promise.all([this.ensureCatalog(),syncStarlightClock()]);if(this.ui!==ui)return;
    const presentation=this.presentation;ui.error=!stations.length;
    select.replaceChildren(...stations.map(s=>{const brand=presentation.ids?.[s.id]?.title, label=brand&&!s.label.startsWith(brand)?brand+" · "+s.label:s.label;const o=element("option",label+" ("+s.tracks.length+")");o.value=s.id;return o;}));
    select.disabled=!stations.length;
    this.render();if(this.stationFor(furniture.id)?.program)void syncStarlightClock();if(stations.length)power.focus({preventScroll:true});
   }catch{if(this.ui!==ui)return;ui.error=true;this.render();}
  };
  void fill();return true;
 }
 render(){
  const u=this.ui;if(!u)return;
  const powered=this.isOn(u.id),current=this.audible?.id===u.id,station=this.stationFor(u.id);
  if(station&&u.select.value!==station.id)u.select.value=station.id;
  u.power.textContent=powered?"Turn off radio":"Turn on radio";u.power.setAttribute("aria-pressed",String(powered));
  u.resume.hidden=!current||!this.blocked;u.retry.hidden=!u.error;
  const advertise=episode2PromoActive(this.wallTime());
  u.schedule.hidden=!advertise&&!station?.program;
  if(advertise){const text="Episode 2 on Starlight Radio · Your local airings: "+episode2LocalSchedule();if(u.schedule.textContent!==text)u.schedule.textContent=text;}
  else if(station?.program){const current=this.airing(station);const text=(current?.live?"On air now · ":"Episode 1 · ")+(current?.program===STARLIGHT_EPISODE_2?"Episode 2":STARLIGHT_SCHEDULE);if(u.schedule.textContent!==text)u.schedule.textContent=text;}
  const status=u.error?"No stations are available right now.":!this.stations.length?"Loading stations…":this.notice||(!powered?"Radio is off. Choose a station, then turn it on.":this.game.audio.radioVolume<=0?"Radio is on. Radio volume is muted in Options.":!current?"Radio is on. Move closer to hear it.":this.adMessage|| (this.track?(this.track.program?"Live broadcast: ":this.track.ad?"Station break: ":this.track.announcement?"":this.track.stationId?"Station ID: ":"Now playing: ")+this.track.title:"Tuning station…"));
  if(u.status.textContent!==status)u.status.textContent=status;
 }
}
