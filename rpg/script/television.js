import {worldTimestamp,syncCentralClock} from "./central-world-clock.js?v=central-1";
import {TV_SETS,TV_CHANNELS,tvBroadcastAt,tvDayGuide,tvWallTime,tvChannelStep} from "./tv-guide.js";
import {mountComedy} from "./tv-comedy.js";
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
// Fit the real glass to the player rectangle, not the other way around.
// This keeps every part of the embedded player visible and interactive.
export function tvScreenCamera(set,ground,canvas,stage){
 const spec=TV_SETS[set.kind],rot=((set.rotation??0)%4+4)%4,angle=-rot*Math.PI/2;
 if(!spec||!canvas.width||!canvas.height||!stage.width||!stage.height)return null;
 const cheap=set.kind==="bargain_tv",width=spec.w*(cheap?.60:.74),height=cheap?.38:.52;
 const cx=set.x+(rot%2?spec.h:spec.w)/2,cz=set.y+(rot%2?spec.w:spec.h)/2;
 const nx=Math.sin(angle),nz=Math.cos(angle),side=cheap?-.07:0;
 const x=cx+side*nz+.372*nx,z=cz-side*nx+.372*nz,y=ground(cx,cz)+spec.screenY+.01;
 const u=width/stage.width,v=height/stage.height,ox=stage.left+stage.width/2-canvas.left,oy=stage.top+stage.height/2-canvas.top;
 return {position:[x+.20*nx,y,z+.20*nz],target:[x,y,z],left:-ox*u,right:(canvas.width-ox)*u,top:oy*v,bottom:-(canvas.height-oy)*v};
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
 const stage=el("main"),bar=el("footer"),remote=el("section"),schedule=el("ol");
 const leave=button("Stop watching",leaveTV),remoteButton=button("Remote",toggleRemote);
 leave.autofocus=true;remoteButton.setAttribute("aria-expanded","false");
 bar.append(remoteButton,leave);
 stage.className="rpg-tv-stage";stage.setAttribute("aria-label","Channel 1: BE AMAZED");
 const cheap=tv.set.kind==="bargain_tv",spec=TV_SETS[tv.set.kind];
 stage.style.setProperty("--tv-ratio",String(spec.w*(cheap?.60:.74)/(cheap?.38:.52)));
 remote.className="rpg-tv-remote";remote.hidden=true;
 remote.append(el("h3","TV Guide · Central time"),button("Channel −",()=>tune(-1)),button("Channel +",()=>tune(1)),el("p","A / Cross: Remote · D-pad Up / Down: Channel · B / Circle: Exit"),schedule);
 dialog.append(stage,remote,bar);
 const view=renderer.view,screenCamera=(world,canvas)=>world===g.scene?
  tvScreenCamera(tv.set,(x,z)=>view.height(world,x,z),canvas,stage.getBoundingClientRect()):null;
 let channel=1,current=null,dispose=()=>{},seenDay=null,closed=false,animation=null;
 function paintGuide(state){
  schedule.replaceChildren();remote.querySelector("h3").textContent="CH "+channel+" · "+channelName()+" · Central time";
  let entries=state.guide.filter(s=>s.kind==="video"&&s.end>state.seconds).slice(0,6).map(s=>({...s,day:state.day,when:state.dayStart+s.start*1000}));
  if(entries.length<6){const tomorrow=tvDayGuide(state.nextMidnight,channel);entries.push(...tomorrow.guide.filter(s=>s.kind==="video").slice(0,6-entries.length).map(s=>({...s,day:tomorrow.day,when:tomorrow.dayStart+s.start*1000})));}
  for(const slot of entries)schedule.append(el("li",(slot.day>state.day?"Tomorrow ":"")+tvWallTime(slot.when)+" · "+slot.title+(slot.day===state.day&&slot.start<=state.seconds?" (on now)":"")));
 }
 function toggleRemote(){
  remote.hidden=!remote.hidden;remoteButton.setAttribute("aria-expanded",String(!remote.hidden));
  if(!remote.hidden)paintGuide(tvBroadcastAt(worldTimestamp(),channel));
 }
 function channelName(){return TV_CHANNELS.find(x=>x.number===channel).name.split(" · ")[0];}
 function tune(delta){channel=tvChannelStep(channel,delta);update();}
 function resetStage(){dispose();dispose=()=>{};stage.replaceChildren();}
 function render(state){
  resetStage();const {slot,elapsed,clip}=state;
  stage.setAttribute("aria-label","CH "+channel+" · "+channelName()+" · "+(slot.kind==="video"?slot.title:"Station break"));
  if(slot.local){dispose=mountComedy(stage,slot,elapsed);}
  else if(slot.kind==="video"){
   const frame=el("iframe");frame.title=slot.title+" on "+channelName()+" (YouTube)";frame.tabIndex=-1;frame.referrerPolicy="strict-origin-when-cross-origin";
   frame.setAttribute("sandbox","allow-scripts allow-same-origin allow-presentation");frame.setAttribute("allow","autoplay; encrypted-media; picture-in-picture; gamepad 'none'");
   frame.src="https://www.youtube-nocookie.com/embed/"+slot.id+"?autoplay=1&start="+Math.floor(elapsed)+"&playsinline=1";
   stage.append(frame);dispose=()=>frame.removeAttribute("src");
  }else{
   const card=el("section"),offset=Math.floor(elapsed)%22;
   card.className="rpg-tv-bumper";card.append(el("strong","WILLOWFIN TV · STATION BREAK"),el("h3",clip.title),el("p",clip.text));
   stage.append(card);const modelCleanup=clip.model?showTVPromoModel(card,clip.model):()=>{};
   let audio=null,ended=false;
   if(clip.audio&&offset<9){audio=new Audio(new URL("../assets/radio/"+clip.audio,import.meta.url));audio.volume=.65;
    audio.addEventListener("loadedmetadata",()=>{if(!ended&&offset<audio.duration){audio.currentTime=offset;void audio.play().catch(()=>{});}},{once:true});}
   dispose=()=>{ended=true;modelCleanup();if(audio){audio.pause();audio.removeAttribute("src");audio.load();}};
  }
  if(!remote.hidden)paintGuide(state);
 }
 function update(){
  if(closed||!dialog.open)return;
  if(document.hidden){if(current!==null)resetStage();current=null;return;}
  const state=tvBroadcastAt(worldTimestamp(),channel);
  if(seenDay!==state.day){seenDay=state.day;void syncCentralClock({force:true});}
  const key=state.key+":"+channel;
  if(current!==key){current=key;render(state);}
 }
 dialog.televisionInput={toggleRemote,tune,close:leaveTV,resumeSound:()=>dispose.resumeSound?.()};
 dialog.addEventListener("keydown",e=>{
  if(e.key==="ArrowUp"||e.key==="ArrowDown"){e.preventDefault();tune(e.key==="ArrowUp"?1:-1);}
  else if(e.key.toLowerCase()==="a"){e.preventDefault();toggleRemote();}
  else if(e.key.toLowerCase()==="x"&&dispose.resumeSound){e.preventDefault();dispose.resumeSound();}
 });
 const visible=()=>update();document.addEventListener("visibilitychange",visible);
 function leaveTV(){if(dialog.open)dialog.close();cleanupTV();}
 function cleanupTV(){
  if(closed)return;closed=true;clearInterval(animation);document.removeEventListener("visibilitychange",visible);resetStage();dialog.remove();
  if(view?.televisionView===screenCamera)view.televisionView=null;
  document.body.classList.remove("rpg-watching-tv");renderer.setMode(old.mode);renderer.yaw=old.yaw;renderer.pitch=old.pitch;g.clearKeys?.();g.canvas?.focus?.();
 }
 dialog.addEventListener("close",cleanupTV,{once:true});
 document.body.classList.add("rpg-watching-tv");document.body.append(dialog);dialog.showModal();if(view)view.televisionView=screenCamera;update();animation=setInterval(update,250);return true;
}
