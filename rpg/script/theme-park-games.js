import {walkHeight} from "./landscape-3d.js?v=boardwalk-access-1-boardwalk-guards-1";
export const THEME_PARK_GAMES=Object.freeze({
 "ring-toss":Object.freeze({id:"ring-toss",name:"Bottle Ring Toss",tag:"Precision booth",icon:"◎",seconds:26,maximum:60,goal:34,rules:"Six rings. Stop the moving markers inside the gold zones: first line up the ring, then set its throw. Stay close to score."}),
 "water-race":Object.freeze({id:"water-race",name:"Water Jet Derby",tag:"Tracking booth",icon:"≈",seconds:18,maximum:100,goal:100,rules:"Steer your water jet to follow the drifting gold target. A direct hit speeds up your float. Reach the finish before the rival or time runs out."}),
 lanterns:Object.freeze({id:"lanterns",name:"Lantern Reflex",tag:"Reaction booth",icon:"✦",seconds:16,maximum:16,goal:11,rules:"Eight signals. Pick the numbered lantern that lights up. Score 2 for a quick hit, 1 for a slower hit, and 0 for the wrong lantern or a miss."}),
});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const ringCount=6,lanternCount=8,lanternSlots=5;
const pulse=(t,cycle)=>{const n=(t%cycle)/cycle;return n<.5?n*2:2-n*2;};
const getDef=id=>Object.hasOwn(THEME_PARK_GAMES,id)?THEME_PARK_GAMES[id]:null;
export function createThemeParkRound(id,{now=0,random=Math.random}={}){
 const def=getDef(id);if(!def)return null;
 const s={id,def,random,now,started:now,end:now+def.seconds*1000,attempt:0,score:0,done:false,result:null,
   note:id==="ring-toss"?"Line up your first ring.":id==="water-race"?"Find the gold target.":"Wait for the first signal.",
   phase:0,phaseAt:now,locked:null,selected:2,target:-1,targetShow:now+500,steer:0,aim:0.5,progress:0,rival:0};
 return s;
}
function finish(s, won=s.score>=s.def.goal){
 if(!s.done){s.done=true;s.result=Object.freeze({id:s.id,score:s.score,maxScore:s.def.maximum,won});}
}
export function ringTossTrack(s){
 const elapsed=s.now-s.phaseAt;
 return {
  aim:pulse(elapsed+s.attempt*129,1800-s.attempt*95),
  power:pulse(elapsed+s.attempt*157,1490-s.attempt*80),
  aimTarget:[.45,.30,.68,.56,.23,.75][s.attempt]??.5,
  powerTarget:[.48,.64,.35,.71,.56,.43][s.attempt]??.5,
 };
}
export function waterJetTarget(s,at=s.now){
 const t=(at-s.started)/1000;
 return clamp(.5+.29*Math.sin(t*1.8)+.15*Math.sin(t*3.7+.5),.06,.94);
}
function lanternAnswer(s,index){
 s.lastHit={at:s.now,index,target:s.target};
 if(index===s.target){
  const earned=s.now-s.targetShow<620?2:1;
  s.score+=earned;s.note=earned===2?"Quick hit! +2":"Hit! +1";
 }else s.note=index<0?"Missed the signal.":"Wrong lantern.";
 s.attempt++;s.target=-1;s.targetShow=s.now+350;
 if(s.attempt>=lanternCount)finish(s);
}
export function advanceThemeParkRound(s,now){
 if(!s||s.done||!Number.isFinite(now)||now<s.now)return s?.result??null;
 const before=s.now;s.now=Math.min(now,s.end);
 if(s.id==="water-race"){
  // Integrate in small steps so frame-rate changes don't distort the pursuit.
  for(let at=Math.max(before,s.now-100);at<s.now&&!s.done;){
   const next=Math.min(s.now,at+20),dt=(next-at)/1000;
   s.aim=clamp(s.aim+s.steer*dt*.96,0,1);
   const error=Math.abs(s.aim-waterJetTarget(s,next));
   s.progress=clamp(s.progress+dt*(1.8+Math.max(0,1-error/.23)*10.5),0,100);
   s.rival=clamp(s.rival+dt*(5.76+Math.sin((next-s.started)/1250)*.35),0,100);
   s.score=Math.floor(s.progress);
   s.note=error<.095?"On target!":error<.23?"Keep tracking the gold target.":"Your jet is off target.";
   if(s.progress>=100||s.rival>=100)finish(s,s.progress>=100);
   at=next;
  }
 }else if(s.id==="lanterns"&&s.now>=s.targetShow){
  if(s.target<0){
   s.target=clamp(Math.floor(s.random()*lanternSlots),0,lanternSlots-1);
   s.targetShow=s.now;
   s.note="Lantern "+(s.target+1)+" is lit!";
  }else if(s.now>=s.targetShow+1220)lanternAnswer(s,-1);
 }
 if(s.now>=s.end&&!s.done){s.note="Time’s up.";finish(s);}
 return s.result;
}
export function themeParkAction(s,action){
 if(!s||s.done)return s?.result??null;
 if(s.id==="ring-toss"&&action.type==="select"){
  const t=ringTossTrack(s);
  if(s.phase===0){s.locked=t.aim;s.phase=1;s.phaseAt=s.now;s.note="Now set the throw strength.";}
  else{
   const error=Math.hypot(s.locked-t.aimTarget,t.power-t.powerTarget);
   const n=error<=.075?10:error<=.15?7:error<=.24?4:error<=.34?2:0;
   s.lastThrow={at:s.now,aim:s.locked,power:t.power,points:n};
   s.note=n===10?"Ringer! +10":n?"On the board! +"+n:"Ring bounced off.";
   s.attempt++;s.score+=n;s.phase=0;s.phaseAt=s.now;s.locked=null;
   if(s.attempt>=ringCount)finish(s);
  }
 }
 if(s.id==="water-race"){
  if(action.type==="steer"&&Number.isFinite(action.value))s.steer=clamp(action.value,-1,1);
  if(action.type==="aim"&&Number.isFinite(action.value)){s.aim=clamp(action.value,0,1);s.steer=0;}
 }
 if(s.id==="lanterns"){
  if(action.type==="move"&&Number.isInteger(action.value))s.selected=clamp(s.selected+action.value,0,lanternSlots-1);
  if(action.type==="select"&&s.target>=0)lanternAnswer(s,s.selected);
  if(action.type==="lantern"&&Number.isInteger(action.value)&&action.value>=0&&action.value<lanternSlots){
   s.selected=action.value;if(s.target>=0)lanternAnswer(s,s.selected);
  }
 }
 return s.result;
}
const add=(parent,tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;parent.append(n);return n;};
function addCss(){
 if(document.getElementById("theme-park-games-css"))return;
 const l=document.createElement("link");l.id="theme-park-games-css";l.rel="stylesheet";l.href=new URL("../styles/theme-park-games.css",import.meta.url).href;document.head.append(l);
}
const setText=(e,t)=>{if(e.textContent!==t)e.textContent=t;};
const LEFT=new Set(["arrowleft","a"]),RIGHT=new Set(["arrowright","d"]);
export function midwayScreenPoint(g,x,y,z){
 const view=g.renderer?.view,T=view?.T,cam=view?.perspective,rect=g.canvas?.getBoundingClientRect?.();
 if(!rect?.width||!rect.height)return null;
 if(!T||!cam||!view.shown){
  const p=g.player,t=g.scene?.tileSize;if(!p||!t)return null;
  return {x:rect.left+rect.width/2+x*t-p.x,y:rect.top+rect.height/2+z*t-p.y};
 }
 const q=new T.Vector3(x,y,z).project(cam);
 if(!Number.isFinite(q.x)||!Number.isFinite(q.y)||Math.abs(q.z)>1)return null;
 return {x:rect.left+(q.x+1)*rect.width/2,y:rect.top+(1-q.y)*rect.height/2};
}
export function midwayPointerAction(g,booth,id,e){
 const {x,z,y}=booth,rect=g.canvas?.getBoundingClientRect?.();
 if(id==="ring-toss")return {type:"select"};
 if(id==="lanterns"){
  const points=Array.from({length:lanternSlots},(_,i)=>midwayScreenPoint(g,x+(i-2)*.42,y+1.05,z-.16));
  const spacing=points[0]&&points[1]?Math.abs(points[0].x-points[1].x):0;
  let hit=-1,nearest=Infinity;
  points.forEach((p,i)=>{if(p){const d=Math.hypot(e.clientX-p.x,e.clientY-p.y);if(d<nearest){nearest=d;hit=i;}}});
  return hit>=0&&nearest<Math.max(17,spacing*.51)?{type:"lantern",value:hit}:null;
 }
 if(id==="water-race"){
  const a=midwayScreenPoint(g,x-.93,y+1.05,z-.455),b=midwayScreenPoint(g,x+.93,y+1.05,z-.455);
  if(a&&b&&b.x>a.x)return {type:"aim",value:clamp((e.clientX-a.x)/(b.x-a.x),0,1)};
  if(rect?.width)return {type:"aim",value:clamp((e.clientX-rect.left)/rect.width,0,1)};
 }
 return null;
}
export function openThemeParkGame(game,id,{booth,stand,onFinish,now=()=>performance.now(),random=Math.random}={}){
 const def=getDef(id),p=game?.player,scene=game?.scene,r=game?.renderer;
 if(!def||!game?.active||!p||!scene||!booth||!stand||!scene.tileSize||!game.screen||
    game.themeParkGame||p.mount||p.jumpActive||p.climb||p.chairSeat||game.doorTravel||
    game.parkRideAnchor||game.saves?.blocked||game.saves?.deathPending||game.combat?.hostile?.()||document.querySelector("dialog[open]"))return false;
 addCss();game.clearKeys?.();game.workQueue?.cancel?.("");game.combat?.stop?.();game.desktopMouse?.release();
 const camera=r?{mode:r.mode,yaw:r.yaw,pitch:r.pitch}:null,canvas=game.canvas;
 const location={x:booth.x+.5,z:booth.y+.5};
 location.y=walkHeight(scene,location.x,location.z);
 const d=add(game.screen,"section","park-midway-hud");
 d.id="park-midway-hud";d.setAttribute("aria-label",def.name+" booth");
 const status=add(d,"div","park-midway-readout");
 add(status,"strong",null,def.name);
 const tally=add(status,"span","park-midway-tally");
 const note=add(status,"p","park-midway-hint");note.setAttribute("role","status");
 const controls=add(d,"div","park-midway-controls");
 const common=add(controls,"button","park-midway-main","Start round");
 const leftBtn=add(controls,"button","park-midway-steer","Aim left");
 const rightBtn=add(controls,"button","park-midway-steer","Aim right");
 const leave=add(controls,"button","park-midway-leave","Leave booth");
 for(const b of [common,leftBtn,rightBtn,leave])b.type="button";
 leftBtn.hidden=rightBtn.hidden=id!=="water-race";
 let round=null,reported=false,closed=false,padDir=0,padAt=-Infinity,held=0,drag=null;
 const keys=new Map(),mapId=p.mapId,tx=stand.x*scene.tileSize,tz=stand.z*scene.tileSize;
 Object.assign(p,{x:tx,y:tz,facing:"up",moving:false,sprinting:false,motionX:tx,motionY:tz,jumpHeight:0,attackAnim:null});
 if(r){r.mode="first";r.yaw=0;r.pitch=-.092;r.syncCameraUI?.();if(!r.view)void r.load?.();}
 game.screen.classList.add("park-midway-active");
 const view={boothId:booth.id,gameId:id,...location,round:null,track:null,jetTarget:.5};
 p.parkMidwayView=view;
 function announce(){
  view.round=round;view.track=round&&id==="ring-toss"?ringTossTrack(round):null;
  view.jetTarget=round&&id==="water-race"?waterJetTarget(round):.5;
  if(round?.done&&!reported){
   reported=true;try{onFinish?.(round.result);}catch(error){console.error("Boardwalk game result callback failed",error);}
  }
  const live=round&&!round.done,s=round;
  setText(tally,live?(s.score+" pts · "+Math.max(0,Math.ceil((s.end-s.now)/1000))+"s"):s?(s.score+" / "+def.maximum+" pts"):"");
  setText(note,!s?def.rules:s.done?(s.result.won?"Booth challenge won! ":"Round complete. ")+s.note:s.note);
  setText(common,!s?"Start round":s.done?"Play again":id==="ring-toss"?(s.phase?"Throw ring":"Lock alignment"):id==="lanterns"?"Hit selected lantern":"Track the gold target");
  common.disabled=!!(live&&id==="water-race");leftBtn.disabled=rightBtn.disabled=!live;
 }
 function begin(){
  round=createThemeParkRound(id,{now:now(),random});reported=false;keys.clear();held=0;padDir=0;padAt=-Infinity;announce();
 }
 function send(type,value){
  if(!round||round.done)return;
  advanceThemeParkRound(round,now());
  themeParkAction(round,{type,value});announce();
 }
 function press(){
  if(!round||round.done)begin();else if(id!=="water-race")send("select");
 }
 function close(){
  if(closed)return;closed=true;
  canvas?.removeEventListener("pointerdown",pointer,true);
  canvas?.removeEventListener("pointermove",pointer,true);
  for(const e of ["pointerup","pointercancel","lostpointercapture"])canvas?.removeEventListener(e,releasePointer,true);
  globalThis.removeEventListener?.("blur",clearInput);
  if(game.themeParkGame===session)game.themeParkGame=null;
  if(p.parkMidwayView===view)delete p.parkMidwayView;
  if(camera&&game.player===p&&game.renderer===r){Object.assign(r,camera);r.syncCameraUI?.();}
  d.remove();game.screen.classList.remove("park-midway-active");game.clearKeys?.();canvas?.focus?.({preventScroll:true});game.desktopMouse?.syncCursor?.();
 }
 function clearInput(){keys.clear();held=0;padDir=0;drag=null;if(round&&id==="water-race")round.steer=0;}
 function pointer(e){
  if(!round||round.done||closed||e.button!==0&&e.type==="pointerdown")return;
  if(e.type==="pointermove"&&drag!==e.pointerId)return;
  const action=midwayPointerAction(game,location,id,e);
  if(!action)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(id==="water-race"&&e.type==="pointerdown"){drag=e.pointerId;canvas?.setPointerCapture?.(e.pointerId);}
  send(action.type,action.value);
 }
 function releasePointer(e){if(e.pointerId===drag)drag=null;}
 const keyboardSteer=()=>Number([...keys.values()].includes(1))-Number([...keys.values()].includes(-1));
 const session={
  booth,view,hud:d,close,press,
  tick(at){
   if(closed)return false;
   if(!game.active||game.scene!==scene||game.player!==p||p.mapId!==mapId||game.dying||game.leaving||game.sleeping||document.hidden||
      game.saves?.blocked||document.querySelector("dialog[open]")||Math.hypot(p.x-tx,p.y-tz)>.18*scene.tileSize){close();return false;}
   if(round&&!round.done){
    if(id==="water-race")round.steer=drag===null?(held||keyboardSteer()||padDir):0;
    advanceThemeParkRound(round,at);announce();
   }
   return true;
  },
  keyDown(e,action){
   const raw=e.key,k=raw.toLowerCase();if(e.ctrlKey||e.metaKey||e.altKey||k==="printscreen"||k==="f7")return false;
   if(["escape","b","tab"].includes(k)){if(!e.repeat)close();return true;}
   if(k===" "||k==="enter"||action==="interact"||action==="jump"){
    if(!e.repeat)press();return true;
   }
   if(round&&!round.done&&(LEFT.has(k)||RIGHT.has(k)||action==="left"||action==="right")){
    const dir=LEFT.has(k)||action==="left"?-1:1;
    if(id==="water-race")keys.set(k,dir);
    else if(id==="lanterns"&&!e.repeat)send("move",dir);
   }else if(round&&!round.done&&id==="lanterns"&&/^[1-5]$/.test(k)&&!e.repeat)send("lantern",Number(k)-1);
   return true;
  },
  keyUp(e){keys.delete(e.key.toLowerCase());},
  controller({x=0,edge=()=>false}={}){
   if(edge(1)||edge(9)){close();return;}
   const dir=Math.abs(x)>.24?Math.sign(x):0;
   if(id==="lanterns"&&round&&!round.done&&dir&&(dir!==padDir||now()-padAt>240)){send("move",dir);padAt=now();}
   padDir=id==="water-race"&&dir?clamp(x,-1,1):dir;
   if(edge(0)||edge(7))press();
  }
 };
 // Click or tap the actual booth, rather than a miniature UI playfield.
 canvas?.addEventListener("pointerdown",pointer,true);
 canvas?.addEventListener("pointermove",pointer,true);
 for(const e of ["pointerup","pointercancel","lostpointercapture"])canvas?.addEventListener(e,releasePointer,true);
 globalThis.addEventListener?.("blur",clearInput);
 common.onclick=press;leave.onclick=close;
 for(const [el,direction] of [[leftBtn,-1],[rightBtn,1]]){
  el.onpointerdown=e=>{held=direction;el.setPointerCapture?.(e.pointerId);};
  for(const name of ["pointerup","pointercancel","lostpointercapture"])el.addEventListener(name,()=>{held=0;});
  el.onclick=e=>{if(e.detail===0&&round&&!round.done)send("aim",round.aim+direction*.09);};
 }
 game.themeParkGame=session;announce();canvas?.focus?.({preventScroll:true});
 return true;
}
