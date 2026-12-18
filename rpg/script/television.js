import {worldTimestamp,syncCentralClock} from "./central-world-clock.js?v=central-1";
import {TV_SETS,TV_CHANNELS,tvBroadcastAt,tvDayGuide,tvWallTime,tvChannelStep} from "./tv-guide.js";
import {showTVPromoModel} from "./tv-promo-model.js";

const el=(tag,value)=>{const e=document.createElement(tag);if(value)e.textContent=value;return e;};
const button=(text,action)=>{const b=el("button",text);b.type="button";b.onclick=action;return b;};
export function tvTuningPose(player,set,tileSize,ground=()=>0){
 const large=TV_SETS[set.kind],rot=((set.rotation??0)%4+4)%4,angle=-rot*Math.PI/2;
 if(!large||!tileSize)return null;
 const width=rot%2?large.h:large.w,depth=rot%2?large.w:large.h,cx=set.x+width/2,cz=set.y+depth/2,px=player.x/tileSize,pz=player.y/tileSize;
 const dx=cx-px,dz=cz-pz,distance=Math.hypot(dx,dz),fromFront=-dx*Math.sin(angle)-dz*Math.cos(angle);
 const [fx,fz]=({up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]})[player.facing]??[0,1];
 if(distance>2.35||fromFront<.22||dx*fx+dz*fz<distance*.42)return null;
 const sx=cx+.27*Math.sin(angle),sz=cz+.27*Math.cos(angle);
 return {yaw:Math.atan2(sx-px,pz-sz),pitch:Math.atan2(ground(cx,cz)+large.screenY-ground(px,pz)-1.05,Math.hypot(sx-px,sz-pz)),distance};
}
export function nearbyTV(g){
 const p=g.player,t=g.world?.tileSize;
 if(!p||!t||p.mount)return null;
 const placed=(g.featureState?.construction?.furniture??[]).filter(f=>f.scene===p.mapId&&Object.hasOwn(TV_SETS,f.kind));
 for(const f of g.scene?.furniture??[])if(f.tvKind)placed.push({...f,kind:f.tvKind,scene:p.mapId});
 const matches=placed.flatMap(set=>{const pose=tvTuningPose(p,set,t);return pose?[{set,pose}]:[];});
 return matches.sort((a,b)=>a.pose.distance-b.pose.distance)[0]??null;
}
export function openTelevision(g,tv){
 if(!tv||document.querySelector("dialog[open]")||g.developer?.active||g.player?.mount||g.combat?.hostile?.())return false;
 const renderer=g.renderer,old={mode:renderer.mode,yaw:renderer.yaw,pitch:renderer.pitch};
 const ground=(x,z)=>renderer.view?.height?.(g.scene,x,z)??0;
 const pose=tvTuningPose(g.player,tv.set,g.world.tileSize,ground)??tv.pose;
 g.clearKeys?.();g.desktopMouse?.release?.();
 renderer.setMode("first");renderer.yaw=pose.yaw;renderer.pitch=pose.pitch;
 const dialog=el("dialog");dialog.id="rpg-tv-dialog";dialog.className="game-dialog rpg-tv-dialog";
 dialog.setAttribute("aria-label","Watch "+TV_SETS[tv.set.kind].name);
 const title=el("h2"),stage=el("main"),notice=el("p","A / Cross: Remote · D-pad Up / Down: Channel · X / Square: Play live · B / Circle: Stop watching");
 const header=el("header"),remote=el("section"),schedule=el("ol");
 const leave=button("Stop watching",leaveTV),remoteButton=button("Remote / TV guide",()=>toggleRemote());
 header.append(title,remoteButton,leave);stage.className="rpg-tv-stage";remote.className="rpg-tv-remote";remote.hidden=true;
 remote.append(el("h3","TV Guide · Central time"),button("Channel −",()=>tune(-1)),button("Channel +",()=>tune(1)),schedule);
 dialog.append(header,stage,notice,remote);
 let channel=1,playing=false,current=null,dispose=()=>{},seenDay=null,closed=false,animation=null;
 function paintGuide(state){
  schedule.replaceChildren();
  let entries=state.guide.filter(s=>s.kind==="video"&&s.end>state.seconds).slice(0,6).map(s=>({...s,day:state.day,when:state.dayStart+s.start*1000}));
  if(entries.length<6){const tomorrow=tvDayGuide(state.nextMidnight);entries.push(...tomorrow.guide.filter(s=>s.kind==="video").slice(0,6-entries.length).map(s=>({...s,day:tomorrow.day,when:tomorrow.dayStart+s.start*1000})));}
  for(const slot of entries)schedule.append(el("li",(slot.day>state.day?"Tomorrow ":"")+tvWallTime(slot.when)+" · "+slot.title+(slot.day===state.day&&slot.start<=state.seconds?" (on now)":"")));
 }
 function toggleRemote(){
  remote.hidden=!remote.hidden;remoteButton.setAttribute("aria-expanded",String(!remote.hidden));
  if(!remote.hidden)paintGuide(tvBroadcastAt(worldTimestamp()));
 }
 function tune(delta){channel=tvChannelStep(channel,delta);update();}
 function playLive(){playing=true;current=null;update();}
 function resetStage(){dispose();dispose=()=>{};stage.replaceChildren();}
 function render(state){
  resetStage();const {slot,elapsed,clip}=state;
  title.textContent="CH "+channel+" · "+TV_CHANNELS.find(x=>x.number===channel).name.split(" · ")[0];
  if(slot.kind==="video"){
   const link=el("a","Watch on YouTube");link.href="https://www.youtube.com/watch?v="+slot.id;link.target="_blank";link.rel="noopener noreferrer";
   stage.append(el("h3",tvWallTime(state.dayStart+slot.start*1000)+" · "+slot.title),link);
   if(!playing){
    stage.append(button("Play scheduled broadcast",playLive));return;
   }
   const frame=el("iframe");frame.title="BE AMAZED video on YouTube";frame.tabIndex=-1;frame.referrerPolicy="strict-origin-when-cross-origin";
   frame.setAttribute("sandbox","allow-scripts allow-same-origin allow-presentation");frame.setAttribute("allow","autoplay; encrypted-media; picture-in-picture; gamepad 'none'");
   frame.src="https://www.youtube-nocookie.com/embed/"+slot.id+"?autoplay=1&start="+Math.floor(elapsed)+"&playsinline=1";
   stage.append(frame);dispose=()=>frame.removeAttribute("src");
  }else{
   const card=el("section"),offset=Math.floor(elapsed)%22;
   card.className="rpg-tv-bumper";card.append(el("strong","WILLOWFIN TV · STATION BREAK"),el("h3",clip.title),el("p",clip.text));
   stage.append(card);const modelCleanup=clip.model?showTVPromoModel(card,clip.model):()=>{};
   let audio=null,ended=false;
   if(playing&&clip.audio&&offset<9){audio=new Audio(new URL("../assets/radio/"+clip.audio,import.meta.url));audio.volume=.65;
    audio.addEventListener("loadedmetadata",()=>{if(!ended&&offset<audio.duration){audio.currentTime=offset;void audio.play().catch(()=>{});}},{once:true});}
   if(!playing)stage.append(button("Tune in",playLive));
   dispose=()=>{ended=true;modelCleanup();if(audio){audio.pause();audio.removeAttribute("src");audio.load();}};
  }
  if(!remote.hidden)paintGuide(state);
 }
 function update(){
  if(closed||!dialog.open)return;
  if(document.hidden){if(current!==null)resetStage();current=null;return;}
  const state=tvBroadcastAt(worldTimestamp());
  if(seenDay!==state.day){seenDay=state.day;void syncCentralClock({force:true});}
  const key=state.key+":"+channel;
  if(current!==key){current=key;render(state);}
 }
 dialog.televisionInput={toggleRemote,tune,playLive,close:leaveTV};
 dialog.addEventListener("keydown",e=>{
  if(e.key==="ArrowUp"||e.key==="ArrowDown"){e.preventDefault();tune(e.key==="ArrowUp"?1:-1);}
  else if(e.key.toLowerCase()==="a"){e.preventDefault();toggleRemote();}
  else if(e.key.toLowerCase()==="x"){e.preventDefault();playLive();}
 });
 const visible=()=>update();document.addEventListener("visibilitychange",visible);
 function leaveTV(){if(dialog.open)dialog.close();cleanupTV();}
 function cleanupTV(){
  if(closed)return;closed=true;clearInterval(animation);document.removeEventListener("visibilitychange",visible);resetStage();dialog.remove();
  document.body.classList.remove("rpg-watching-tv");renderer.setMode(old.mode);renderer.yaw=old.yaw;renderer.pitch=old.pitch;g.clearKeys?.();g.canvas?.focus?.();
 }
 dialog.addEventListener("close",cleanupTV,{once:true});
 document.body.classList.add("rpg-watching-tv");document.body.append(dialog);dialog.showModal();update();animation=setInterval(update,250);return true;
}
