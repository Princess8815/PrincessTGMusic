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
const percent=n=>(n*100).toFixed(1)+"%";
const setText=(e,t)=>{if(e.textContent!==t)e.textContent=t;};
export function openThemeParkGame(game,id,{onFinish}={}){
 const def=getDef(id);
 if(!def||!game?.active||game.themeParkGame||game.player?.mount||game.saves?.blocked||game.saves?.deathPending||document.querySelector("dialog[open]"))return false;
 addCss();game.clearKeys?.();
 const d=add(document.body,"dialog","game-dialog theme-park-game");d.id="theme-park-game-dialog";d.setAttribute("aria-labelledby","theme-park-game-title");d.dataset.booth=id;
 const head=add(d,"header","park-booth-heading");add(head,"p","park-booth-tag","Starlight Boardwalk · "+def.tag);
 const title=add(head,"h2",null,def.icon+" "+def.name);title.id="theme-park-game-title";add(head,"p","park-brief",def.rules);
 const meterRow=add(d,"div","park-meter-row");const score=add(meterRow,"strong","park-score"),timer=add(meterRow,"span","park-timer");
 const countdown=add(d,"progress","park-countdown");countdown.max=def.seconds;countdown.setAttribute("aria-label","Time remaining");
 const board=add(d,"section","park-booth-board");board.setAttribute("aria-label",def.name+" play area");
 const stateLine=add(d,"p","park-booth-status","Ready to play.");stateLine.setAttribute("role","status");
 const controls=add(d,"p","park-booth-controls");
 const buttons=add(d,"footer","park-booth-buttons");
 const main=add(buttons,"button","park-booth-primary","Start round"),leave=add(buttons,"button",null,"Leave booth");main.type=leave.type="button";
 let s=null,raf=0,reported=null,cleaned=false,padAt=-Infinity,padDir=0,left=false,right=false,watchedInput=null;
 const send=(type,value)=>{if(s&&!s.done){advanceThemeParkRound(s,performance.now());themeParkAction(s,{type,value});render();}};
 const track=(label,positiveStyle)=>{
  const labelNode=add(board,"div","park-track-label",label),bar=add(board,"div","park-track "+positiveStyle);
  const zone=add(bar,"i","park-target-zone"),marker=add(bar,"b","park-moving-marker");
  return {bar,zone,marker,label:labelNode};
 };
 const position=(e,n)=>e.style.left=percent(n);
 const show=(t,n,target,band)=>{position(t.marker,n);position(t.zone,target);t.zone.style.width=percent(band);};
 let aim,power,jet,userLane,rivalLane,lamps;
 if(id==="ring-toss"){aim=track("1 · Alignment","park-ring-aim");power=track("2 · Throw strength","park-ring-power");}
 if(id==="water-race"){
  jet=track("Aim the jet at the gold target","park-jet");
  userLane=add(board,"progress","park-float-you");userLane.max=100;userLane.setAttribute("aria-label","Your float");
  rivalLane=add(board,"progress","park-float-rival");rivalLane.max=100;rivalLane.setAttribute("aria-label","Rival float");
  const floatLabels=add(board,"div","park-float-labels");add(floatLabels,"span",null,"Your float");add(floatLabels,"span",null,"Rival");
  const touchAim=e=>{const rect=jet.bar.getBoundingClientRect();if(rect.width)send("aim",(e.clientX-rect.left)/rect.width);};
  jet.bar.addEventListener("pointerdown",e=>{if(!s||s.done)return;watchedInput=e.pointerId;jet.bar.setPointerCapture?.(e.pointerId);touchAim(e);});
  jet.bar.addEventListener("pointermove",e=>{if(e.pointerId===watchedInput)touchAim(e);});
  for(const type of ["pointerup","pointercancel","lostpointercapture"])jet.bar.addEventListener(type,e=>{if(e.pointerId===watchedInput)watchedInput=null;});
 }
 if(id==="lanterns"){
  const rack=add(board,"div","park-lantern-rack");
  lamps=Array.from({length:lanternSlots},(_,i)=>{
   const lamp=add(rack,"button","park-lantern",String(i+1));lamp.type="button";lamp.disabled=true;lamp.setAttribute("aria-label","Lantern "+(i+1));
   lamp.onclick=()=>send("lantern",i);return lamp;
  });
 }
 function begin(){
  s=createThemeParkRound(id,{now:performance.now()});left=right=false;padDir=0;padAt=-Infinity;reported=null;render();if(id!=="ring-toss")d.focus({preventScroll:true});
 }
 function render(){
  const active=s&&!s.done;
  if(s?.done&&s.result!==reported){reported=s.result;try{onFinish?.(reported);}catch(error){console.error("Boardwalk round result callback failed",error);}}
  setText(score,(s?.score??0)+" / "+def.maximum+" points");
  const secs=s?Math.max(0,(s.end-s.now)/1000):def.seconds;
  setText(timer,active?Math.ceil(secs)+"s":s?.done?"Finished":"Ready");countdown.value=s?.done?0:secs;
  setText(stateLine,s?.done?(s.result.won?"Booth challenge won! ":"Round complete. ")+s.score+" / "+def.maximum+" points. "+s.note:s?.note??"Ready to play.");
  setText(main,s?.done?"Play again":!active?"Start round":id==="ring-toss"?(s.phase?"Throw ring":"Lock alignment"):"Playing…");
  const disableMain=Boolean(active&&id!=="ring-toss");if(main.disabled!==disableMain){main.disabled=disableMain;if(!disableMain&&s?.done)main.focus({preventScroll:true});}
  setText(controls,id==="ring-toss"?"Space / A: lock or throw · Tap the main button":id==="water-race"?"Left / Right or stick: aim · Tap or drag on the aim track":"1–5: hit a lantern · Left / Right + A: choose and hit · Tap any lantern");
  if(id==="ring-toss"){
   const r=s?ringTossTrack(s):{aim:0,power:0,aimTarget:.45,powerTarget:.48};
   show(aim,s?.locked??r.aim,r.aimTarget,.15);show(power,r.power,r.powerTarget,.15);
   aim.bar.classList.toggle("park-track-active",Boolean(active&&!s.phase));power.bar.classList.toggle("park-track-active",Boolean(active&&s.phase));
   board.dataset.progress=(s?.attempt??0)+" / "+ringCount+" rings thrown";
  }
  if(id==="water-race"){
   show(jet,s?.aim??.5,s?waterJetTarget(s):.57,.19);
   userLane.value=s?.progress??0;rivalLane.value=s?.rival??0;
   board.dataset.progress="Your float "+Math.floor(s?.progress??0)+"% · Rival "+Math.floor(s?.rival??0)+"%";
  }
  if(id==="lanterns"){
   lamps.forEach((b,i)=>{
    const lit=Boolean(active&&s.target===i),selected=Boolean(active&&s.selected===i);
    b.disabled=!active;b.classList.toggle("park-lit",lit);b.classList.toggle("park-selected",selected);
    if(b.getAttribute("aria-pressed")!==String(selected))b.setAttribute("aria-pressed",String(selected));
    const label="Lantern "+(i+1)+(lit?" · lit":"");if(b.getAttribute("aria-label")!==label)b.setAttribute("aria-label",label);
   });
   board.dataset.progress=(s?.attempt??0)+" / "+lanternCount+" signals";
  }
 }
 function press(){if(!s||s.done)begin();else if(id!=="water-race")send("select");}
 const clearInput=()=>{left=right=false;padDir=0;watchedInput=null;send("steer",0);};
 function cleanup(){
  if(cleaned)return;cleaned=true;if(raf)cancelAnimationFrame(raf);
  globalThis.removeEventListener("blur",clearInput);
  if(game.themeParkGame===session)game.themeParkGame=null;
  d.remove();game.clearKeys?.();game.canvas?.focus();
 }
 function close(){if(d.open)d.close();cleanup();}
 const session={dialog:d,close,controller({x=0,edge=()=>false}={}){
  if(!d.open)return;
  if(edge(1)){close();return;}
  const dir=Math.abs(x)>.24?Math.sign(x):0;
  if(id==="water-race"){const applied=Math.abs(x)>.24?clamp(x,-1,1):0;if(applied||padDir)send("steer",applied);padDir=applied;}
  if(id==="lanterns"){
   const now=performance.now();if(dir&&(dir!==padDir||now-padAt>240)){send("move",dir);padAt=now;}padDir=dir;
  }
  if(edge(0))press();
 }};
 const steerKeys=()=>send("steer",Number(right)-Number(left));
 d.addEventListener("keydown",e=>{
  const dir=["ArrowLeft","a","A"].includes(e.key)?-1:["ArrowRight","d","D"].includes(e.key)?1:0;
  if(dir&&(id==="water-race"||id==="lanterns")&&s&&!s.done){
   e.preventDefault();e.stopPropagation();
   if(id==="water-race"){if(dir<0)left=true;else right=true;steerKeys();}else if(!e.repeat)send("move",dir);
  }else if(id==="lanterns"&&/^[1-5]$/.test(e.key)&&s&&!s.done){e.preventDefault();e.stopPropagation();if(!e.repeat)send("lantern",Number(e.key)-1);}
  else if(e.code==="Space"&&(!e.target.matches("button")||e.target===main||id==="lanterns"&&lamps.includes(e.target))){
   e.preventDefault();e.stopPropagation();if(!e.repeat)press();
  }
 });
 d.addEventListener("keyup",e=>{
  if(id!=="water-race")return;
  if(["ArrowLeft","a","A"].includes(e.key)){left=false;steerKeys();}
  if(["ArrowRight","d","D"].includes(e.key)){right=false;steerKeys();}
 });
 d.addEventListener("close",cleanup,{once:true});
 globalThis.addEventListener("blur",clearInput);
 main.onclick=press;leave.onclick=close;
 d.tabIndex=-1;d.showModal();game.themeParkGame=session;render();main.focus();
 function tick(now){if(cleaned||!d.open)return;if(s&&!s.done){advanceThemeParkRound(s,now);render();}raf=requestAnimationFrame(tick);}
 raf=requestAnimationFrame(tick);return true;
}
