import {MOONLIGHT_PRIZES,MOONLIGHT_SETS,moonlightArtIcon,moonlightItemId} from "./moonlight-claw-catalog.js";
export const MOONLIGHT_CLAW="moonlight-claw";
export const MOONLIGHT_LABEL="Moonlight Claw Machine";
const limit=(n,a,b)=>Math.min(b,Math.max(a,n));
const lerp=(a,b,t)=>a+(b-a)*limit(t,0,1);
const INDEX=new Map(MOONLIGHT_PRIZES.map((p,i)=>[p.id,{...p,index:i}]));
const STANDS=Object.freeze(Array.from({length:10},(_,i)=>({x:(i%5-2)*.268,z:i<5?-.30:.01})));
const RACK=Object.freeze([...STANDS,{x:.34,z:.29},{x:.61,z:.28}]);
export const CLAW_CHUTE=Object.freeze({x:-.52,z:.37});
export const CLAW_DROP_SECONDS=2.95;
export function createClawRound(random=Math.random){
 const pick=[...MOONLIGHT_PRIZES.keys()],spots=[...RACK];
 const draw=bag=>bag.splice(Math.min(bag.length-1,Math.floor(limit(random(),0,1)*bag.length)),1)[0];
 const toys=Array.from({length:9},()=>{const index=draw(pick),spot=draw(spots);return {index,...spot,tilt:(random()-.5)*.30};});
 return {x:0,z:0,toys,flight:null,result:null};
}
export function aimClaw(state,x,z){
 if(!state||state.flight||state.result)return false;
 state.x=limit(x,-.67,.68);state.z=limit(z,-.36,.37);return true;
}
export const CLAW_GRIP_RADIUS=.135;
export function clawGripChance(distance,rarity="Common"){
 if(!Number.isFinite(distance)||distance>CLAW_GRIP_RADIUS)return 0;
 const center=rarity==="Rare"?.88:rarity==="Uncommon"?.92:.96;
 return lerp(center,.22,Math.max(0,distance)/CLAW_GRIP_RADIUS);
}
export function beginClawDrop(state,random=Math.random){
 if(!state||state.flight||state.result)return false;
 let pick=null,distance=CLAW_GRIP_RADIUS;
 for(const toy of state.toys){const d=Math.hypot(toy.x-state.x,toy.z-state.z);if(d<=distance){distance=d;pick=toy;}}
 state.flight={age:0,x:state.x,z:state.z,pick,slipped:!!pick&&random()>=clawGripChance(distance,MOONLIGHT_PRIZES[pick.index].rarity)};return true;
}
export function tickClawDrop(state,dt){
 if(!state.flight)return null;
 const f=state.flight;f.age+=Math.max(0,Number.isFinite(dt)?dt:0);
 if(f.age<CLAW_DROP_SECONDS)return null;
 const prize=f.pick&&!f.slipped?MOONLIGHT_PRIZES[f.pick.index]:null;
 if(prize)state.toys=state.toys.filter(t=>t!==f.pick);
 state.flight=null;state.result={prize,slipped:f.slipped};return state.result;
}
// Only an explicit drop can debit a coin. Opening, aiming and restocking
// have no access to the wallet.
export function sendClawDrop(play,inventory,random=Math.random){
 const state=play.state;
 if(!state||state.flight||state.result)return "busy";
 if(!inventory.exchange([{id:"coin",quantity:1}],[]))return "no-coin";
 beginClawDrop(state,random);
 return "sent";
}
export function advanceClawRound(play,dt,random=Math.random){
 const outcome=tickClawDrop(play.state,dt);
 if(outcome)play.state=createClawRound(random);
 return outcome;
}
export function clawPose(state){
 const f=state?.flight;
 if(!f)return {x:state?.x??0,z:state?.z??-.11,y:2.08,closed:false,held:null};
 const t=f.age,going=t<.82,hoisting=t>=1.03&&t<1.76,slipFall=f.slipped&&t>=1.29;
 const y=going?lerp(2.08,1.14,t/.82):t<1.03?1.14:hoisting?lerp(1.14,2.08,(t-1.03)/.73):2.08;
 return {x:lerp(f.x,CLAW_CHUTE.x,(t-1.76)/.74),z:lerp(f.z,CLAW_CHUTE.z,(t-1.76)/.74),y,closed:t>=.84&&t<(f.slipped?1.29:2.55),
  held:f.pick&&t>=.86&&(!f.slipped||t<1.56)?{toy:f.pick,offset:slipFall?-.18-(t-1.29)*1.29-(t-1.29)**2*7:t<2.55?-.18:-.18-Math.min(1.28,(t-2.55)**2*12)}:null};
}
export function moonlightCollection(g){
 const features=g.featureState??={},value=features.moonlightClaw;
 if(!value||typeof value!=="object"||Array.isArray(value))features.moonlightClaw={prizes:{}};
 const record=features.moonlightClaw;
 if(!record.prizes||typeof record.prizes!=="object"||Array.isArray(record.prizes))record.prizes={};
 return record.prizes;
}
const prizeCount=value=>Number.isSafeInteger(value)&&value>0?Math.min(9999,value):0;
function moonlightDelivery(g){
 const prizes=moonlightCollection(g),save=g.featureState.moonlightClaw;
 if(!save.delivered||typeof save.delivered!=="object"||Array.isArray(save.delivered))save.delivered={};
 return {prizes,delivered:save.delivered};
}
export function pendingMoonlightPrizes(g){
 const {prizes,delivered}=moonlightDelivery(g);
 return MOONLIGHT_PRIZES.reduce((n,p)=>n+Math.max(0,prizeCount(prizes[p.id])-prizeCount(delivered[p.id])),0);
}
// Count delivery separately from lifetime catches. Banking, placement and
// picking a plush back up must never make its original catch claimable again.
export function claimMoonlightPrizes(g,onlyId=null){
 const inv=g.inventory;
 if(!inv||inv.isBusy?.())return 0;
 const {prizes,delivered}=moonlightDelivery(g);
 let moved=0;
 const wanted=onlyId?[INDEX.get(onlyId)].filter(Boolean):MOONLIGHT_PRIZES;
 for(const p of wanted){
  const prior=prizeCount(delivered[p.id]),pending=prizeCount(prizes[p.id])-prior;
  if(pending<=0)continue;
  const id=moonlightItemId(p.id),take=Math.min(pending,inv.capacityFor(id));
  if(take>0&&inv.add(id,take,false)){delivered[p.id]=prior+take;moved+=take;}
 }
 if(moved)inv.render?.();
 return moved;
}
export function recordMoonlightPrize(g,prize){
 if(!prize||!INDEX.has(prize.id))return false;
 const collection=moonlightCollection(g),old=collection[prize.id];
 collection[prize.id]=Math.min(9999,prizeCount(old)+1);
 claimMoonlightPrizes(g,prize.id);
 return true;
}
const neutralPad=()=>({drop:true,back:true,collection:true});
export function readClawPad(pad,previous){
 if(!pad)return {held:neutralPad(),pressed:{},dx:0,dz:0};
 const on=i=>!!pad.buttons[i]?.pressed,axis=i=>Math.abs(pad.axes[i]||0)>.22?pad.axes[i]:0;
 const held={drop:on(0)||on(7),back:on(1),collection:on(2)};
 const pressed=Object.fromEntries(Object.entries(held).map(([key,down])=>[key,down&&!previous[key]]));
 // RT may drop, but only the face button can confirm a collection action.
 return {held,pressed,confirm:on(0)&&pressed.drop,dx:axis(0)+Number(on(15))-Number(on(14)),dz:axis(1)+Number(on(13))-Number(on(12))};
}
export const clawPadLabels=pad=>/dualshock|dualsense|playstation|sony|054c/i.test(pad?.id??"")
 ?{drop:"Cross",back:"Circle",collection:"Square"}:{drop:"A",back:"B",collection:"X"};
const node=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
export function openMoonlightAlbum(g,returnTo,labels=null){
 const box=node("dialog");box.style.cssText="width:min(660px,90vw);max-height:80vh;overflow:auto;color:#fff4f9;background:#261d3c;border:2px solid #ba86cf;border-radius:15px;padding:18px";
 const owned=moonlightCollection(g),isOwned=id=>Object.hasOwn(owned,id)&&Number.isSafeInteger(owned[id])&&owned[id]>0,known=MOONLIGHT_PRIZES.filter(p=>isOwned(p.id)).length;
 box.append(node("h2","Moonlight Plush Collection"),node("p",known+" / "+MOONLIGHT_PRIZES.length+" discovered · Original plush art and collections by Moonlight Media"));
 const delivery=node("p");delivery.setAttribute("aria-live","polite");
 const claim=node("button","Claim waiting plushies");claim.dataset.moonlightClaim="";
 const close=node("button",returnTo?"Back to cabinet":"Back to prize counter");close.type="button";close.onclick=()=>box.close();
 if(labels)box.append(node("p","D-pad / left stick: scroll · "+labels.back+" or "+labels.collection+": back · "+labels.drop+": claim waiting plushies"));
 claim.type="button";claim.style.marginBottom=".75rem";
 const refresh=()=>{const pending=pendingMoonlightPrizes(g);claim.hidden=!pending;delivery.textContent=pending?pending+" plushies waiting for inventory space.":"Won plushies go to inventory. Place them like furniture in your house or on owned farm ground.";};
 claim.onclick=()=>{const n=claimMoonlightPrizes(g);if(n)void g.saves?.save();refresh();if(!n)delivery.textContent+=" Free an inventory slot, then try again.";};
 box.append(delivery,claim,close);refresh();
 for(const group of MOONLIGHT_SETS){
  const prizes=MOONLIGHT_PRIZES.filter(p=>p.collection===group.name),wrap=node("details");wrap.open=true;
  wrap.append(node("summary",group.icon+" "+group.name+" · "+prizes.filter(p=>isOwned(p.id)).length+"/10"));
  const grid=node("div");grid.style.cssText="display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:.45rem;margin:.6rem 0 1rem";
  for(const p of prizes){
   const tile=node("div");tile.style.cssText="background:#39274d;padding:5px;text-align:center;border-radius:8px;font-size:.79rem";
   if(isOwned(p.id)){
    const art=moonlightArtIcon(p,"56px");art.style.margin="auto";
    tile.append(art,node("div",p.name+" ×"+owned[p.id]),node("small",p.rarity));
   }else{tile.append(node("div","✧"),node("small","Not yet caught"));}
   grid.append(tile);
  }
  wrap.append(grid);box.append(wrap);
 }
 document.body.append(box);
 box.addEventListener("close",()=>{box.remove();returnTo?.();},{once:true});box.showModal();return box;
}
export function openMoonlightClaw(g,station){
 if(g.arcadeRun||!station)return;
 if(!g.renderer.view?.shown){g.notify("Switch to a 3D camera to use the claw machine.");return;}
 const scene=g.scene,p=g.player,screen=g.screen??document.getElementById("game-screen"),state=createClawRound();
 const panel=node("aside");panel.setAttribute("aria-label",MOONLIGHT_LABEL);
 panel.style.cssText="position:fixed;top:2%;left:2%;width:min(315px,94vw);max-height:96vh;overflow:auto;border:1px solid #d29ddb;border-radius:12px;background:#211733f5;color:#fff3fa;padding:10px 13px;z-index:5500;box-sizing:border-box;font:14px system-ui";
 const heading=node("strong",MOONLIGHT_LABEL),info=node("p"),guide=node("small");
 info.setAttribute("aria-live","polite");info.textContent="Line up over a plush. A centered grab grips better but can still slip. One Village Coin per drop.";
 const moves=node("div");moves.style.cssText="display:flex;gap:5px;margin-top:8px;flex-wrap:wrap";
 const buttons=node("div");buttons.style.cssText=moves.style.cssText;
 const drop=node("button","Drop · 1 Village Coin"),album=node("button"),exit=node("button","Exit");
 const setLabels=pad=>{
  const labels=clawPadLabels(pad),label="Collection ("+labels.collection+")";
  if(album.textContent!==label)album.textContent=label;
  const help="Arrows / WASD / left stick: move · Space / "+labels.drop+": drop · "+labels.collection+": collection · "+labels.back+" / Esc: leave";
  if(guide.textContent!==help)guide.textContent=help;
  return labels;
 };
 let labels=setLabels(null);
 buttons.append(drop,album,exit);panel.append(heading,info,guide,moves,buttons);document.body.append(panel);
 const play={id:MOONLIGHT_CLAW,station,scene,state,hud:panel};
 let paused=null,raf=0,previous=0,previousPad=neutralPad(),padIndex=null,closed=false;
 const keys=new Set(),held=new Map(),style=node("style");
 style.textContent=".moonlight-claw-active .game-hud,.moonlight-claw-active .game-bottom,.moonlight-claw-active #interaction-prompt,.moonlight-claw-active .rpg-map-rail{visibility:hidden}";
 document.head.append(style);screen?.classList.add("moonlight-claw-active");
 const move=(dx,dz,dt)=>aimClaw(play.state,play.state.x+dx*dt*.67,play.state.z+dz*dt*.56);
 for(const [label,full,dx,dz] of [["←","Move left",-1,0],["→","Move right",1,0],["↑","Move back",0,-1],["↓","Move forward",0,1]]){
  const b=node("button",label);b.setAttribute("aria-label",full);b.style.minWidth="38px";
  b.onpointerdown=e=>{b.setPointerCapture?.(e.pointerId);held.set(e.pointerId,[dx,dz]);move(dx,dz,.105);};
  b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>held.delete(e.pointerId);
  b.onclick=e=>{if(e.detail===0)move(dx,dz,.12);};
  moves.append(b);
 }
 const start=()=>{
  if(paused||closed)return;
  const result=sendClawDrop(play,g.inventory);
  if(result==="no-coin"){info.textContent="You need one Village Coin to send the claw down.";return;}
  if(result!=="sent")return;
  drop.disabled=album.disabled=true;info.textContent="Claw in motion…";g.audio?.playEffect("arcade-start");void g.saves?.save();
 };
 const collection=()=>{if(play.state.flight||paused)return;keys.clear();held.clear();paused=openMoonlightAlbum(g,()=>{paused=null;if(!closed)album.focus();},labels);};
 const close=(force=false)=>{
  if(closed)return;
  if(play.state.flight&&!force){info.textContent="Wait for the claw to finish before leaving.";return;}
  closed=true;cancelAnimationFrame(raf);window.removeEventListener("keydown",key,true);window.removeEventListener("keyup",up,true);panel.remove();style.remove();screen?.classList.remove("moonlight-claw-active");
  if(paused?.open)paused.close();if(g.arcadeRun===run)g.arcadeRun=null;if(p.arcadePlay===play)p.arcadePlay=null;g.clearKeys();
 };
 const key=e=>{
  const k=e.key.toLowerCase(),back=["b","escape","backspace","browserback"].includes(k);
  if(paused){if(k==="x"||back){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat&&paused.open)paused.close();}return;}
  if(e.target instanceof HTMLElement&&e.target.closest("button,input,select,summary")&&e.key==="Enter")return;
  e.preventDefault();e.stopImmediatePropagation();
  if(!e.repeat){if(back){close();return;}if(k==="x"){collection();return;}if(k===" "||k==="enter"){start();return;}}
  keys.add(k);
 };
 const up=e=>{if(!paused){keys.delete(e.key.toLowerCase());e.stopImmediatePropagation();}};
 const run={scene,open:true,close:()=>close(true)};g.arcadeRun=run;p.arcadePlay=play;
 g.clearKeys();g.desktopMouse?.release();g.workQueue?.cancel("");g.combat?.stop();p.moving=false;
 drop.onclick=start;album.onclick=collection;exit.onclick=()=>close();
 window.addEventListener("keydown",key,true);window.addEventListener("keyup",up,true);
 const update=time=>{
  if(closed)return;
  if(g.scene!==scene||!g.active||g.dying||g.sleeping){close(true);return;}
  const dt=limit((time-(previous||time))/1000,0,.10);previous=time;
  let pad=null;try{pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected!==false&&p?.mapping==="standard");}catch{}
  if((pad?.index??null)!==padIndex){padIndex=pad?.index??null;previousPad=neutralPad();}
  if(pad)labels=setLabels(pad);
  const input=readClawPad(pad,previousPad);previousPad=input.held;
  const {pressed}=input;
  if(paused){
   if(pressed.back||pressed.collection){if(paused.open)paused.close();}
   else{
    if(input.confirm){const claim=paused.querySelector("[data-moonlight-claim]");if(claim&&!claim.hidden)claim.click();}
    if(input.dz)paused.scrollTop+=limit(input.dz,-1,1)*dt*560;
   }
  }else{
   if(pressed.back)close();
   else if(pressed.collection)collection();
   else if(pressed.drop)start();
   if(closed)return;
   const has=(...k)=>k.some(x=>keys.has(x));
   let dx=Number(has("arrowright","d"))-Number(has("arrowleft","a"))+input.dx,dz=Number(has("arrowdown","s"))-Number(has("arrowup","w"))+input.dz;
   for(const [x,z] of held.values()){dx+=x;dz+=z;}
   if(paused){raf=requestAnimationFrame(update);return;}
   move(limit(dx,-1,1),limit(dz,-1,1),dt);
   const outcome=advanceClawRound(play,dt);
   if(outcome){
    if(recordMoonlightPrize(g,outcome.prize)){const p=outcome.prize,{prizes,delivered}=moonlightDelivery(g),waiting=prizeCount(delivered[p.id])<prizeCount(prizes[p.id]);info.textContent="Caught: "+p.name+" · "+p.collection+(waiting?" · Inventory full? Claim it in Collection.":" · Added to inventory.");g.audio?.playEffect("arcade-score");void g.saves?.save();}
    else {info.textContent=outcome.slipped?"The plush slipped out. Aim closer to the center for a better grip.":"Empty claw. Try lining it up directly over a plush.";g.audio?.playEffect("arcade-end");}
    drop.disabled=album.disabled=false;
   }
  }
  if(!closed)raf=requestAnimationFrame(update);
 };
 raf=requestAnimationFrame(update);
}
