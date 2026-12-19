import {worldTimestamp,syncCentralClock} from "./central-world-clock.js?v=central-1";
import {TV_SETS,TV_CHANNELS,tvBroadcastAt,tvDayGuide,tvWallTime,tvChannelStep} from "./tv-guide.js";
import {tvTuningPose} from "./tv-interaction.js?v=power-1";
import {storeTVState,sessionTVState} from "./tv-sets.js?v=session-power-1";
import {mountComedy} from "./tv-comedy.js?v=acted-scenes-1";
import {tvEmbedUrl,watchYouTubeFrame,tvReplacementIds} from "./tv-youtube.js";
import {WorldTVScreen} from "./tv-world-screen.js?v=tv-handoff-1-acted-scenes";

const tvRejected=new Set(),ccKey="rpg-tv-sitcom-captions";
const promoImages={"Willowfin Axolotl Statue.glb":"willowfin_axolotl_statue.svg","Willowfin Pocket Radio.glb":"pocket_radio.svg"};

const el=(tag,value)=>{const e=document.createElement(tag);if(value)e.textContent=value;return e;};
const button=(text,action)=>{const b=el("button",text);b.type="button";b.onclick=action;return b;};
export {nearbyTV,tvTuningPose} from "./tv-interaction.js?v=power-1";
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
 const room=g.scene,returnPicture=renderer.view?.captureTVProjection?.(tv.set);
 const roomWidth=g.canvas?.parentElement?.clientWidth,roomHeight=g.canvas?.parentElement?.clientHeight;
 renderer.view?.worldTV?.clear();
 g.clearKeys?.();g.desktopMouse?.release?.();
 renderer.setMode("first");renderer.yaw=pose.yaw;renderer.pitch=pose.pitch;
 const dialog=el("dialog");dialog.id="rpg-tv-dialog";dialog.className="game-dialog rpg-tv-dialog";
 dialog.setAttribute("aria-label","Watch "+TV_SETS[tv.set.kind].name);
 const stage=el("main"),bar=el("footer"),remote=el("section"),schedule=el("ol");
 const leave=button("Close TV controls",leaveTV),remoteButton=button("Guide",toggleRemote),power=button("Turn on",togglePower);
 power.autofocus=true;power.title="TV power (A / Cross)";remoteButton.title="TV guide (Y / Triangle)";remoteButton.setAttribute("aria-expanded","false");
 let captions=false;try{captions=localStorage.getItem(ccKey)==="on";}catch{}
 const cc=button("Captions",toggleCaptions);cc.title="Toggle sitcom captions (C / R3)";cc.hidden=true;
 function toggleCaptions(){captions=!captions;cc.textContent="CC: "+(captions?"On":"Off");cc.setAttribute("aria-pressed",String(captions));try{localStorage.setItem(ccKey,captions?"on":"off");}catch{}dispose.setCaptions?.(captions);}
 bar.append(cc,remoteButton,power,leave);
 stage.className="rpg-tv-stage";stage.setAttribute("aria-label","TV screen");
 const cheap=tv.set.kind==="bargain_tv",spec=TV_SETS[tv.set.kind];
 stage.style.setProperty("--tv-ratio",String(spec.w*(cheap?.60:.74)/(cheap?.38:.52)));
 remote.className="rpg-tv-remote";remote.hidden=true;
 remote.append(el("h3","TV Guide · Central time"),button("Channel −",()=>tune(-1)),button("Channel +",()=>tune(1)),el("p","A / Cross: Power · D-pad Up / Down: Channel · B / Circle: Exit"),schedule);
 dialog.append(stage,remote,bar);
 const view=renderer.view,screenCamera=(world,canvas)=>world===g.scene?
  tvScreenCamera(tv.set,(x,z)=>view.height(world,x,z),canvas,stage.getBoundingClientRect()):null;
 const initial=sessionTVState(g,tv.set);
 let channel=initial.channel,on=initial.on,current=null,dispose=()=>{},seenDay=null,closed=false,animation=null,layoutDirty=true;
 const observer=typeof ResizeObserver==="function"?new ResizeObserver(()=>{layoutDirty=true;}):null;
 observer?.observe(stage);if(g.canvas)observer?.observe(g.canvas);
 const resize=()=>{layoutDirty=true;};window.addEventListener("resize",resize);
 g.televisionView={stop:leaveTV,shouldDraw(){if(!layoutDirty||document.hidden)return false;layoutDirty=false;return true;}};
 function paintGuide(state){
  schedule.replaceChildren();remote.querySelector("h3").textContent="CH "+channel+" · "+channelName()+" · Central time";
  let entries=state.guide.filter(s=>s.kind==="video"&&s.end>state.seconds).slice(0,6).map(s=>({...s,day:state.day,when:state.dayStart+s.start*1000}));
  if(entries.length<6){const tomorrow=tvDayGuide(state.nextMidnight,channel);entries.push(...tomorrow.guide.filter(s=>s.kind==="video").slice(0,6-entries.length).map(s=>({...s,day:tomorrow.day,when:tomorrow.dayStart+s.start*1000})));}
  for(const slot of entries)schedule.append(el("li",(slot.day>state.day?"Tomorrow ":"")+tvWallTime(slot.when)+" · "+slot.title+(slot.day===state.day&&slot.start<=state.seconds?" (on now)":"")));
 }
 function toggleRemote(){
  if(!on)return;
  remote.hidden=!remote.hidden;layoutDirty=true;remoteButton.setAttribute("aria-expanded",String(!remote.hidden));
  if(!remote.hidden)paintGuide(tvBroadcastAt(worldTimestamp(),channel));
 }
 function channelName(){return TV_CHANNELS.find(x=>x.number===channel).name.split(" · ")[0];}
 function tune(delta){if(!on)return;channel=tvChannelStep(channel,delta);storeTVState(g,tv.set,{on,channel});update();}
 function syncPowerUI(){power.textContent=on?"Turn off":"Turn on";power.setAttribute("aria-pressed",String(on));remoteButton.hidden=!on;stage.classList.toggle("rpg-tv-off",!on);}
 function togglePower(){
  on=!on;storeTVState(g,tv.set,{on,channel});current=null;layoutDirty=true;syncPowerUI();
  if(!on){remote.hidden=true;remoteButton.setAttribute("aria-expanded","false");}
  update();
 }
 function resetStage(){dispose();dispose=()=>{};stage.replaceChildren();}
 function render(state){
  resetStage();const {slot,elapsed,clip}=state;
  stage.setAttribute("aria-label","CH "+channel+" · "+channelName()+" · "+(slot.kind==="video"?slot.title:"Station break"));
  cc.hidden=!slot.local;cc.textContent="CC: "+(captions?"On":"Off");cc.setAttribute("aria-pressed",String(captions));
  if(slot.local){dispose=mountComedy(stage,slot,elapsed,{captions});}
  else if(slot.kind==="video"){
   const ch=channel,queue=ch===4?[...(tvRejected.has(slot.id)?[]:[slot.id]),...tvReplacementIds(state,tvRejected)]:[slot.id];
   const scheduled=slot.id;
   function unavailable(code){
    resetStage();const card=el("section");card.className="rpg-tv-bumper";
    card.append(el("strong",channelName()),el("h3",code===153?"This player needs a valid website address.":"This broadcast isn't available here."),el("p","The channel will try again at the next scheduled program."),button("Retry broadcast",()=>{current=null;update();}));stage.append(card);
   }
   function attempt(index){
    const id=queue[index];if(!id){unavailable();return;}
    const candidate=id===scheduled?slot:state.guide.find(q=>q.id===id);
    const frame=el("iframe");frame.title=candidate.title+" on "+channelName()+" (YouTube)";frame.tabIndex=-1;
    frame.referrerPolicy="strict-origin-when-cross-origin";
    frame.setAttribute("sandbox","allow-scripts allow-same-origin allow-presentation");
    frame.setAttribute("allow","autoplay; encrypted-media; picture-in-picture; gamepad 'none'");
    const offset=Math.max(0,(worldTimestamp()-state.dayStart)/1000-slot.start);
    frame.src=tvEmbedUrl(id,id===scheduled?offset:offset%candidate.seconds,location.origin);
    stage.setAttribute("aria-label",frame.title+(id===scheduled?"":" (substitute broadcast)"));
    stage.append(frame);
    dispose=watchYouTubeFrame(frame,code=>{
     if(closed||ch!==channel||!frame.isConnected)return;
     if(ch===4&&[5,100,101,150].includes(code)&&index+1<queue.length){
      if(code!==5){if(tvRejected.size>=128)tvRejected.delete(tvRejected.values().next().value);tvRejected.add(id);}
      resetStage();attempt(index+1);
     }else unavailable(code);
    });
   }
   attempt(0);
  }else{
   const card=el("section"),offset=Math.floor(elapsed)%22;
   card.className="rpg-tv-bumper";card.append(el("strong","WILLOWFIN TV · STATION BREAK"),el("h3",clip.title),el("p",clip.text));
   const art=promoImages[clip.model];if(art){const img=el("img");img.src=new URL("../assets/furniture-3d/"+art,import.meta.url).href;img.alt="";card.prepend(img);}stage.append(card);
   let audio=null,ended=false;
   if(clip.audio&&offset<9){audio=new Audio(new URL("../assets/radio/"+clip.audio,import.meta.url));audio.volume=.65;
    audio.addEventListener("loadedmetadata",()=>{if(!ended&&offset<audio.duration){audio.currentTime=offset;void audio.play().catch(()=>{});}},{once:true});}
   dispose=()=>{ended=true;if(audio){audio.pause();audio.removeAttribute("src");audio.load();}};
  }
  if(!remote.hidden)paintGuide(state);
 }
 function nextBoundary(state){return state.slot.kind==="break"?Math.min(state.slot.end,state.slot.start+(state.intermission+1)*22):state.slot.end;}
 function update(){
  clearTimeout(animation);if(closed||!dialog.open)return;
  if(!on){resetStage();current=null;cc.hidden=true;stage.setAttribute("aria-label","TV is off");return;}
  if(document.hidden){if(current!==null)resetStage();current=null;return;}
  const state=tvBroadcastAt(worldTimestamp(),channel);
  if(seenDay!==state.day){seenDay=state.day;void syncCentralClock({force:true}).then(update); }
  const key=state.key+":"+channel;
  if(current!==key){current=key;render(state);}
  const next=nextBoundary(state);
  animation=setTimeout(update,Math.max(40,Math.ceil((next-state.seconds)*1000)+15));
 }
 dialog.televisionInput={togglePower,toggleRemote,tune,close:leaveTV,resumeSound:()=>dispose.resumeSound?.(),toggleCaptions:()=>{if(!cc.hidden)toggleCaptions();}};
 dialog.addEventListener("keydown",e=>{
  if(e.key==="ArrowUp"||e.key==="ArrowDown"){e.preventDefault();tune(e.key==="ArrowUp"?1:-1);}
  else if(e.key.toLowerCase()==="a"){e.preventDefault();if(!e.repeat)togglePower();}
  else if(e.key.toLowerCase()==="g"){e.preventDefault();if(!e.repeat)toggleRemote();}
  else if(e.key.toLowerCase()==="c"&&!cc.hidden){e.preventDefault();if(!e.repeat)toggleCaptions();}
  else if(e.key.toLowerCase()==="x"&&dispose.resumeSound){e.preventDefault();dispose.resumeSound();}
 });
 const visible=()=>update();document.addEventListener("visibilitychange",visible);
 function leaveTV(){if(dialog.open)dialog.close();cleanupTV();}
 function cleanupTV(){
  if(closed)return;closed=true;clearTimeout(animation);observer?.disconnect();window.removeEventListener("resize",resize);delete g.televisionView;document.removeEventListener("visibilitychange",visible);
  if(view?.televisionView===screenCamera)view.televisionView=null;
  document.body.classList.remove("rpg-watching-tv");renderer.setMode(old.mode);renderer.yaw=old.yaw;renderer.pitch=old.pitch;
  let transferred=false;
  if(on&&g.active&&room===g.scene&&view&&returnPicture?.full&&stage.hasChildNodes()&&sessionTVState(g,tv.set).on&&
   g.canvas?.parentElement?.clientWidth===roomWidth&&g.canvas?.parentElement?.clientHeight===roomHeight&&!document.querySelector("dialog[open]")){
   const state=tvBroadcastAt(worldTimestamp(),channel),until=Math.ceil((nextBoundary(state)-state.seconds)*1000)+15;
   if(current===state.key+":"+channel){
    const screen=view.worldTV??=new WorldTVScreen(view.canvas.parentElement);
    transferred=screen.takeStage(room,g.player.tvSettings,returnPicture,stage,{stop:dispose,until,requiresVisible:state.slot.kind==="video"&&!state.slot.local});
   }
  }
  if(!transferred)resetStage();
  dialog.remove();g.clearKeys?.();g.canvas?.focus?.();
 }
 dialog.addEventListener("close",cleanupTV,{once:true});
 document.body.classList.add("rpg-watching-tv");document.body.append(dialog);dialog.showModal();if(view)view.televisionView=screenCamera;syncPowerUI();update();return true;
}
