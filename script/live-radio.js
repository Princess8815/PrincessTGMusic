import {addStarlightRadio,broadcastTime,loadRadioStations,refreshRadioLinks,radioReleaseDay,syncStarlightClock,loadPresentation,broadcastPresentations,broadcastSlot,broadcastTrackUrl,radioStationLabel} from "../rpg/script/radio-broadcast.js?v=1";
import {episode2LocalSchedule,episode2PromoActive,STARLIGHT_SCHEDULE} from "../rpg/script/radio-program.js?v=starlight-ep2-1";
import {musicPreroll} from "./music-preroll.js";

const prefs="ptg-live-radio-v1";
function readPrefs(){try{return JSON.parse(localStorage.getItem(prefs))??{}}catch{return {}}}
function savePrefs(station,volume){try{localStorage.setItem(prefs,JSON.stringify({station,volume}))}catch{}}

export function mountLiveRadio(root,{beforePlay=()=>{},onChange=()=>{},mediaControls=true}={}){
 root.innerHTML='<label>Station<select disabled aria-label="Station"><option>Loading stations…</option></select></label><p class="ptg-radio-now">Choose a station</p><p class="ptg-radio-caption" hidden></p><div class="ptg-radio-controls"><button data-toggle type="button" disabled>Listen live</button><button data-reload type="button" hidden>Retry stations</button><label>Volume <input type="range" min="0" max="100" value="75" aria-label="Radio volume"></label></div><p class="ptg-radio-status" role="status"></p><audio preload="none" hidden></audio>';
 const q=s=>root.querySelector(s),audio=q("audio"),select=q("select"),volume=q("input"),toggle=q("[data-toggle]"),retry=q("[data-reload]"),nowPlaying=q(".ptg-radio-now"),status=q(".ptg-radio-status"),caption=q(".ptg-radio-caption");
 const saved=readPrefs();volume.value=Number.isFinite(saved.volume)?String(saved.volume):"75";audio.volume=Number(volume.value)/100;
 let stations=[],stationId=saved.station,presentation,shows,slot,day,failed,request,job=0,running=false,owns=false,trying=false,lastTick=0,nextLinkRefresh=0,resync=true,notice="",adMessage="";
 const preroll=musicPreroll(audio,{message:text=>{adMessage=text;render();}});
 const station=()=>stations.find(s=>s.id===stationId);
 const title=()=>slot?.track?.title??station()?.label??"Live Radio";
 function metadata(){
  if(!owns||!("mediaSession" in navigator)||typeof MediaMetadata==="undefined")return;
  navigator.mediaSession.metadata=new MediaMetadata({title:title(),artist:station()?radioStationLabel(station(),presentation):"PrincessTG Radio",album:"Live Radio"});
 }
 function render(){
  const s=station(),airing=s?.program;
  nowPlaying.textContent=slot?title():s?radioStationLabel(s,presentation):"Choose a station";
  toggle.disabled=!s;toggle.textContent=running?"Stop radio":"Listen live";
  status.textContent=adMessage||notice||(running?(audio.paused?"Tuning in…":"Live now"):"Live radio uses an internet connection.");
  caption.hidden=!airing;
  if(airing)caption.textContent=episode2PromoActive(broadcastTime())?"Episode 2 airings: "+episode2LocalSchedule():STARLIGHT_SCHEDULE;
  onChange();
 }
 async function load({refresh=false}={}){
  if(request)return request;
  const today=radioReleaseDay(broadcastTime());
  request=(async()=>{
   try{
    if(!stations.length){retry.hidden=true;notice="Loading the live stations…";render();}
    const [music,art]=await Promise.all([loadRadioStations({refresh,today}),loadPresentation()]);
    const next=addStarlightRadio(music).filter(s=>s.tracks?.length||s.yearAlbum?.length);
    if(!next.length)throw Error("Empty lineup");
    stations=next;presentation=art;shows=broadcastPresentations(art);day=today;
    stationId=(stations.find(s=>s.id===stationId)??stations[0]).id;
    select.replaceChildren(...stations.map(s=>{const o=document.createElement("option");o.value=s.id;o.textContent=radioStationLabel(s,art);return o;}));
    select.value=stationId;select.disabled=false;
    if(!running)notice="";
    retry.hidden=true;render();
   }catch{
    if(!stations.length){notice="Stations couldn’t load. Check your internet connection and try again.";retry.hidden=false;}
    render();
   }
  })().finally(()=>{request=null;});
  return request;
 }
 function align(){
  if(!slot||!running||preroll.active||audio.readyState<1||audio.seeking)return;
  const offset=(broadcastTime()-slot.start)/1000;
  if(offset<0||broadcastTime()>=slot.end)return;
  const pos=Math.min(Number.isFinite(audio.duration)?Math.max(0,audio.duration-.08):Infinity,offset);
  if(resync||Math.abs(audio.currentTime-pos)>2){try{audio.currentTime=pos;resync=false;}catch{}}
 }
 function unavailable(){
  if(!running||!slot)return;
  failed=slot.key;notice="This segment is unavailable. Waiting for the next one.";audio.pause();render();
 }
 function stop(clearOwnership=false){
  job++;running=false;trying=false;failed=null;slot=null;notice="";
  preroll.cancel(false);audio.pause();audio.removeAttribute("src");audio.load();
  if(clearOwnership){owns=false;if(mediaControls&&"mediaSession" in navigator)navigator.mediaSession.metadata=null;}
  render();
 }
 function tune(){
  if(!running||!shows)return;
  const now=broadcastTime(),tuned=station();
  if(now>=nextLinkRefresh){nextLinkRefresh=now+60000;void refreshRadioLinks().catch(()=>{});void syncStarlightClock();}
  if(radioReleaseDay(now)!==day&&now>=(tune.nextReload??0)){tune.nextReload=now+60000;void load();}
  const next=broadcastSlot(tuned,now,shows);
  if(!next){notice="Nothing is scheduled on this station right now.";render();return;}
  if(next.key===slot?.key&&next.track.path===slot.track.path){
   if(!trying&&failed!==next.key)align();
   return;
  }
  const cookie=++job;slot=next;failed=null;notice="";resync=true;trying=true;
  preroll.cancel(false);
  const url=broadcastTrackUrl(next.track);
  if(!url){trying=false;unavailable();return;}
  audio.src=url;metadata();render();
  const t=next.track;
  const attempt=t.program||t.ad||t.announcement||t.stationId?audio.play():preroll.start();
  Promise.resolve(attempt).catch(error=>{
   if(cookie!==job)return;
   if(error?.name==="NotAllowedError"){running=false;notice="Tap Listen live to resume the broadcast.";render();}
   else if(error?.name!=="AbortError")unavailable();
  }).finally(()=>{if(cookie===job)trying=false;});
 }
 function play(){
  if(!station()||running)return;
  beforePlay();owns=true;running=true;slot=null;failed=null;notice="";tune();
 }
 toggle.onclick=()=>running?stop():play();
 select.onchange=()=>{
  stationId=select.value;savePrefs(stationId,Number(volume.value));
  if(running){slot=null;tune();}else render();
 };
 volume.oninput=()=>{audio.volume=Number(volume.value)/100;savePrefs(stationId,Number(volume.value));};
 retry.onclick=()=>void load({refresh:true});
 for(const type of ["loadedmetadata","playing"])audio.addEventListener(type,()=>{align();render();});
 audio.addEventListener("pause",render);
 audio.addEventListener("error",unavailable);
 audio.addEventListener("ended",()=>{tune();if(audio.ended&&running)unavailable();});
 function check(){if(running&&performance.now()-lastTick>850){lastTick=performance.now();tune();}}
 audio.addEventListener("timeupdate",check);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)tune();});
 window.addEventListener("pageshow",tune);
 window.addEventListener("pagehide",()=>stop(true));
 window.addEventListener("online",()=>{if(!stations.length)void load({refresh:true});if(running){slot=null;tune();}});
 setInterval(check,1000);
 if(mediaControls&&"mediaSession" in navigator)for(const [name,handler] of Object.entries({play,pause:()=>stop(),stop:()=>stop(true)}))try{navigator.mediaSession.setActionHandler(name,handler);}catch{}
 return {load,play,stop,metadata,get running(){return running},get owns(){return owns},get title(){return title()},focus(){(select.disabled?retry:select).focus()}};
}
const standalone=document.querySelector("[data-ptg-live-radio]");
if(standalone){
 let app=false;
 try{app=parent!==window&&parent.location.origin===location.origin&&/^\/app(?:\.html)?\/?$/.test(parent.location.pathname);}catch{}
 if(app){
  const b=document.createElement("button");b.type="button";b.textContent="Open the app’s radio player";b.onclick=()=>parent.postMessage({type:"ptg-open-live-radio"},location.origin);
  standalone.append(b);
 }else{
  const radio=mountLiveRadio(standalone);
  void radio.load();void syncStarlightClock();
 }
}
