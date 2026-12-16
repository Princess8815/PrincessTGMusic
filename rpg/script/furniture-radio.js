import {musicPreroll} from "../../script/music-preroll.js";
import {loadRadioStations,radioTrackUrl} from "./radio-catalog.js";
import {FURNITURE,nearbyRadio} from "./construction.js";
import {addStarlightRadio,broadcastTime,starlightAiring,starlightProgramUrl,syncStarlightClock,STARLIGHT_SCHEDULE} from "./radio-program.js";

export const RADIO_RANGE=9;
export const RADIO_KINDS=new Set(["tabletop_radio","boombox_radio","console_radio"]);
const validId=id=>typeof id==="string"&&/^[a-z0-9][a-z0-9_-]{0,79}$/i.test(id);
export function audibleRadio(objects,player,tileSize,powers){
 if(!player||!tileSize||!powers.size)return null;
 let best=null,distance=RADIO_RANGE;
 for(const o of objects??[]){
  const f=o.furniture;
  if(!f||!RADIO_KINDS.has(f.kind)||!powers.has(f.id))continue;
  const d=Math.hypot(player.x/tileSize-o.x-(o.w??1)/2,player.y/tileSize-o.y-(o.h??1)/2);
  if(d<distance){best=f;distance=d;}
 }
 return best?{id:best.id,distance,volume:Math.max(0,1-(distance/RADIO_RANGE)**1.7)}:null;
}
export function shuffledRadioTracks(tracks,last,random=Math.random){
 const deck=tracks.slice();
 for(let i=deck.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
 if(deck.length>1&&deck[0].path===last)[deck[0],deck[1]]=[deck[1],deck[0]];
 return deck;
}
const element=(tag,text)=>{const el=document.createElement(tag);if(text)el.textContent=text;return el;};
export class FurnitureRadio{
 constructor(game,{catalog=loadRadioStations,trackUrl=radioTrackUrl,audioFactory=()=>new Audio(),prerollFactory=musicPreroll,wallTime=broadcastTime}={}){
  this.game=game;this.getCatalog=catalog;this.trackUrl=trackUrl;this.audioFactory=audioFactory;this.prerollFactory=prerollFactory;this.wallTime=wallTime;this.finishedAiring=0;
  this.powered=new Set();this.stations=[];this.media=null;this.nextTick=0;this.serial=0;this.reset();
  document.addEventListener("visibilitychange",()=>this.tick(performance.now(),true));
  window.addEventListener("pagehide",()=>this.suspend());
 }
 reset(){
  this.powered.clear();this.clearTrack();this.ui=null;this.audible=null;this.nextTick=0;this.notice="";this.finishedAiring=0;
 }
 ensureMedia(){
  if(this.media)return this.media;
  const m=this.media=this.audioFactory();m.preload="none";
  m.hidden=true;
  const promo=element("div");promo.className="rpg-radio-promo";promo.append(m);this.game.screen?.append(promo);
  this.preroll=this.prerollFactory(m,{message:text=>{this.adMessage=text;this.render();}});
  m.addEventListener("playing",()=>{if(!this.track||!this.audible||!this.canListen()){m.pause();return;}this.notice="";this.failures=0;this.alignBroadcast(true);this.game.audio.setRadioActive(true);this.render();});
  m.addEventListener("loadedmetadata",()=>this.alignBroadcast(true));
  m.addEventListener("pause",()=>this.game.audio.setRadioActive(false));
  m.addEventListener("ended",()=>{
   if(this.preroll.active||!this.track||!this.audible||!this.canListen())return;
   if(this.track.program)this.finishedAiring=this.airing()?.start??0;
   this.nextTrack();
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
  }
  return feature.radioStations;
 }
 stationFor(id){
  const p=this.prefs(),value=Object.hasOwn(p,id)?p[id]:null;
  return this.stations.find(s=>s.id===value)??this.stations.find(s=>s.id==="mix")??this.stations[0];
 }
 canListen(){
  const g=this.game;return g.active&&!g.entering&&!g.leaving&&!g.audio.hidden&&!document.hidden&&!g.sleeping&&!g.dying&&!g.audio.narrationActive&&g.audio.musicVolume>0&&!g.developer?.active;
 }
 clearTrack(){
  this.serial++;this.liveTarget=null;this.nextAlign=0;this.track=null;this.station=null;this.deck=[];this.failed=new Set();this.failures=0;this.blocked=false;this.started=false;this.starting=false;
  this.preroll?.cancel(false);
  if(this.media){this.media.pause();this.media.removeAttribute("src");this.media.load();}
  this.game.audio.setRadioActive?.(false);
 }
 suspend(){
  const m=this.media;if(!m)return;
  if(this.preroll?.active){this.serial++;this.preroll.cancel();this.started=false;this.starting=false;}
  if(!m.paused)m.pause();
  this.game.audio.setRadioActive?.(false);
 }
 nextTrack(){
  const s=this.station;if(!s||!this.audible||!this.canListen())return;
  const available=s.tracks.filter(t=>!this.failed.has(t.path));
  if(!available.length||this.failures>=3){
   this.powered.delete(this.audible.id);this.clearTrack();this.notice="This station couldn’t play. Try another station or retry.";this.render();return;
  }
  if(!this.deck.length)this.deck=shuffledRadioTracks(available,this.track?.path);
  const airing=this.airing(),show=s.program;
  const chosen=airing?.live&&this.finishedAiring!==airing.start&&!this.failed.has(show.path)?show:this.deck.shift();
  const url=chosen?.program?starlightProgramUrl(chosen):this.trackUrl(chosen);
  if(!url){this.failed.add(chosen.path);this.failures++;return this.nextTrack();}
  const m=this.ensureMedia();
  this.preroll.cancel(false);this.track=chosen;this.started=false;this.starting=false;this.blocked=false;
  this.liveTarget=chosen.program?url:null;m.src=url;this.adjustVolume();this.start();this.render();
 }
 airing(station=this.station){return station?.program?starlightAiring(this.wallTime(),station.program):null;}
 alignBroadcast(force=false){
  const m=this.media,a=this.airing(),now=performance.now();
  // The pre-roll uses the same element. Seek only the show, never the ad.
  if(!a?.live||!this.track?.program||!this.liveTarget||!m||m.src!==this.liveTarget||m.readyState<1||this.preroll?.active||(!force&&(m.seeking||now<(this.nextAlign??0))))return;
  this.nextAlign=now+6500;
  const position=Math.min(Number.isFinite(m.duration)?Math.max(0,m.duration-.15):Infinity,a.offsetSeconds);
  if(Math.abs(position-m.currentTime)>(force ? .45 : 1.8))try{m.currentTime=position;}catch{}
 }
 adjustVolume(){
  if(!this.media)return;
  const gain=this.game.audio.musicVolume*(this.audible?.volume??0);
  this.media.muted=gain<=0;this.media.volume=Math.min(1,Math.max(0,gain));
 }
 start(){
  if(!this.media?.paused||this.starting||this.blocked||!this.track||!this.canListen())return;
  const job=++this.serial,m=this.media,preroll=this.preroll;
  this.starting=true;
  this.alignBroadcast(true);
  const done=this.started?m.play():preroll.start();this.started=true;
  Promise.resolve(done).catch(e=>{
   if(job!==this.serial)return;
   if(e?.name==="NotAllowedError"){this.blocked=true;this.started=false;this.notice="Select Resume radio to allow playback.";this.render();}
   else if(e?.name!=="AbortError")this.trackFailed();
  }).finally(()=>{if(job===this.serial){this.starting=false;if(!this.canListen()||!this.audible)m.pause();}});
 }
 trackFailed(){
  if(!this.track||!this.audible||!this.canListen())return;
  this.serial++;this.starting=false;const path=this.track.path;
  this.failed.add(path);this.deck=this.deck.filter(t=>t.path!==path);this.failures++;
  // Both the element's error event and play() can fail for one file.
  this.nextTrack();
 }
 tick(now,force=false){
  if(!force&&now<this.nextTick)return;this.nextTick=now+180;
  const g=this.game;
  if(!this.canListen()||!g.world||!g.player||!this.powered.size){this.suspend();return;}
  const near=audibleRadio(g.scene.estateObjects,g.player,g.scene.tileSize,this.powered);
  const previous=this.audible?.id;
  this.audible=near;
  if(!near){this.suspend();if(previous)this.render();return;}
  const station=this.stationFor(near.id);if(!station)return;
  if(previous!==near.id||this.station?.id!==station.id){
   // Returning to range resumes the same song when the radio is still tuned.
   if(this.receiver!==near.id||this.station?.id!==station.id){this.clearTrack();this.receiver=near.id;this.station=station;this.nextTrack();}
  }
  const airing=this.airing(station);
  if(airing&&this.track){
   const shouldAir=airing.live&&this.finishedAiring!==airing.start&&!this.failed.has(station.program.path);
   if(shouldAir!==Boolean(this.track.program))this.nextTrack();else if(shouldAir)this.alignBroadcast();
  }
  this.adjustVolume();if(this.track&&this.media.paused&&!this.preroll.active)this.start();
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
  const power=element("button","Turn on radio"),resume=element("button","Resume radio"),retry=element("button","Retry stations");power.type=resume.type=retry.type="button";power.disabled=select.disabled=true;resume.hidden=retry.hidden=true;
  const status=element("p","Loading stations…");status.className="rpg-radio-status";status.setAttribute("aria-live","polite");
  select.addEventListener("change",()=>{if(!this.stations.some(s=>s.id===select.value))return;this.prefs()[furniture.id]=select.value;if(this.stationFor(furniture.id)?.program)void syncStarlightClock();void g.saves?.save?.();this.notice="";this.tick(performance.now(),true);this.render();});
  power.addEventListener("click",()=>{
   if(!this.stations.length)return;
   this.notice="";
   if(this.powered.has(furniture.id)){
    this.powered.delete(furniture.id);
    if(this.receiver===furniture.id){this.clearTrack();this.receiver=null;}
   }else {this.powered.add(furniture.id);this.blocked=false;}
   this.tick(performance.now(),true);this.render();
  });
  resume.addEventListener("click",()=>{this.blocked=false;this.notice="";this.start();this.render();});
  const schedule=element("p");schedule.className="rpg-radio-status";schedule.hidden=true;
  const ui=this.ui={id:furniture.id,select,power,resume,retry,status,schedule,error:false};
  retry.onclick=()=>void fill();controls.append(label,select,power,resume,retry,schedule,status);hud.content.replaceChildren(controls);hud.content.setAttribute("role","group");
  const fill=async()=>{
   ui.error=false;retry.hidden=true;status.textContent="Loading stations…";
   try{
    const stations=addStarlightRadio(await this.getCatalog());if(this.ui!==ui)return;
    this.stations=stations;ui.error=!stations.length;
    select.replaceChildren(...stations.map(s=>{const o=element("option",s.label+" ("+s.tracks.length+")");o.value=s.id;return o;}));
    select.disabled=power.disabled=!stations.length;
    this.render();if(this.stationFor(furniture.id)?.program)void syncStarlightClock();if(stations.length)power.focus({preventScroll:true});
   }catch{if(this.ui!==ui)return;ui.error=true;this.render();}
  };
  void fill();return true;
 }
 render(){
  const u=this.ui;if(!u)return;
  const powered=this.powered.has(u.id),current=this.audible?.id===u.id,station=this.stationFor(u.id);
  if(station&&u.select.value!==station.id)u.select.value=station.id;
  u.power.textContent=powered?"Turn off radio":"Turn on radio";u.power.setAttribute("aria-pressed",String(powered));
  u.resume.hidden=!current||!this.blocked;u.retry.hidden=!u.error;
  u.schedule.hidden=!station?.program;
  if(station?.program){const current=this.airing(station);const text=(current?.live?"On air now · ":"Episode 1 · ")+STARLIGHT_SCHEDULE;if(u.schedule.textContent!==text)u.schedule.textContent=text;}
  const status=u.error?"No stations are available right now.":!this.stations.length?"Loading stations…":this.notice||(!powered?"Radio is off. Choose a station, then turn it on.":this.game.audio.musicVolume<=0?"Radio is on. Music is muted in Options.":!current?"Radio is on. Move closer to hear it.":this.adMessage|| (this.track?(this.track.program?"Live broadcast: ":"Now playing: ")+this.track.title:"Tuning station…"));
  if(u.status.textContent!==status)u.status.textContent=status;
 }
}
