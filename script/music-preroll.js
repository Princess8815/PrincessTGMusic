import {bindSiteMusic} from "./site-music-tabs.mjs";
import {showMusicUpgrade} from "./music-upgrade-promo.js";
const ASSET="/assets/ads/axolotl-rpg-princess.mp3";
const HEARD="ptg-music-ad-heard-v1",LOCK="ptg-music-ad-playing-v1";
export const AD_GRACE_MS=30*60*1000;
export function adEligible(s){return !!s&&!s.error&&(!s.uid||s.ready&&s.active===true&&s.status==="free"&&!s.staff);}
export function musicPreroll(audio,{message=()=>{},enabled=()=>true,watchMembership=null,title}={}){
 let entitlement=null,run=null;
 const tabMusic=bindSiteMusic(audio,{title,onYield:()=>cancel()});
 // No ad while membership is unknown; playback doesn't wait for auth.
 function membership(s){entitlement=s;if(run&&!adEligible(entitlement))finish(true);}
 if(watchMembership)watchMembership(membership);
 else if(typeof window!=="undefined"&&window.top===window)void import("./staff-membership.js").then(({watchSelfMembership,selfMembership})=>{
  watchSelfMembership(s=>membership({...s,status:s.ready?selfMembership(s).status:null}));
 }).catch(()=>{});
 if(typeof window!=="undefined")window.addEventListener("pagehide",()=>cancel(),{capture:true});
 function release(ad){
  try{if(JSON.parse(localStorage.getItem(LOCK)||"null")?.id===ad.id)localStorage.removeItem(LOCK)}catch{}
 }
 function remove(ad){clearTimeout(ad.timer);ad.upgradeCard?.remove();release(ad);}
 function cancel(restore=true){
  if(!run)return;
  const ad=run;run=null;remove(ad);
  if(restore&&audio.getAttribute("src")===ASSET){audio.pause();audio.src=ad.src;}
  message("");ad.resolve();
 }
 function finish(fallback=false){
  if(!run)return;
  const ad=run;run=null;remove(ad);message("");
  if(audio.getAttribute("src")!==ASSET){ad.resolve();return;}
  const wasPaused=audio.paused&&!audio.ended&&ad.started;
  audio.src=ad.src;
  if(wasPaused&&fallback){ad.resolve();return;}
  audio.play().then(ad.resolve,ad.reject);
 }
 audio.addEventListener("playing",()=>{if(!run||audio.getAttribute("src")!==ASSET)return;run.started=true;clearTimeout(run.timer);});
 audio.addEventListener("timeupdate",()=>{
  if(!run||!run.started||run.heard||audio.paused||audio.seeking||audio.muted||audio.volume<=0)return;
  const pos=audio.currentTime;if(pos-(run.previous??0)>.9)run.audible=0;
  else run.audible+=(Math.max(0,pos-(run.previous??0)));run.previous=pos;
  if(run.audible>=2){run.heard=true;try{localStorage.setItem(HEARD,String(Date.now()));}catch{}run.upgradeCard=showMusicUpgrade(audio);}
 });
 for(const event of ["ended","error","stalled"]){
  audio.addEventListener(event,e=>{
   if(!run||audio.getAttribute("src")!==ASSET)return;
   e.stopImmediatePropagation();
   if(event==="stalled"){
    const ad=run;clearTimeout(ad.timer);ad.timer=setTimeout(()=>{if(run===ad)finish(true);},900);
   }else{
    if(event==="ended"&&run.heard){try{localStorage.setItem(HEARD,String(Date.now()));}catch{}}
    finish(event==="error");
   }
  },true);
 }
 function start(){
  tabMusic.claim();
  if(run||audio.currentTime>.15||audio.muted||audio.volume<=0||navigator.onLine===false||!adEligible(entitlement)||!enabled())return audio.play();
  const src=audio.getAttribute("src");
  if(!src||src===ASSET||src.startsWith("blob:"))return audio.play();
  const now=Date.now(),id=Math.random().toString(36).slice(2);
  try{
   const heard=Number(localStorage.getItem(HEARD)),lock=JSON.parse(localStorage.getItem(LOCK)||"null");
   if((heard>0&&now-heard<AD_GRACE_MS)||(lock&&now-lock.at<60000))return audio.play();
   localStorage.setItem(LOCK,JSON.stringify({id,at:now}));
  }catch{return audio.play();}
  return new Promise((resolve,reject)=>{
   const ad=run={id,src,resolve,reject,started:false,heard:false,audible:0,timer:null};
   audio.src=ASSET;message("Short message · Your song is next");
   ad.timer=setTimeout(()=>{if(run===ad)finish(true);},1200);
   audio.play().catch(()=>{if(run===ad)finish(true);});
  });
 }
 return {start,cancel,releaseTab:tabMusic.release,get active(){return !!run;}};
}
