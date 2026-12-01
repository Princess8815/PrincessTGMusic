import {clamp,scoreFrames,nextRoll,rollSymbols} from "./bowling-core.mjs";
import {createBowling3D} from "./bowling-3d.mjs";
import {saveBowlingGame} from "./bowling-leaderboard.js";
import {bowlingAudio} from "./bowling-audio.mjs";
const audio=bowlingAudio();
const $=id=>document.getElementById("bw-"+id),canvas=$("lane");
let gameId=null;
let engine=null,frames=Array.from({length:10},()=>[]),frame=0,position=0,locked=false,phase="loading",gesture=null,swipe=null,initial=10,elapsed=0,last=0,accumulator=0;
let best=0;try{best=Number(localStorage.getItem("ptg-bowling-best"))||0;}catch{}
const settingsKey="ptg-bowling-settings-v1";
const settings={device:matchMedia("(pointer:coarse)").matches?"touch":"mouse",startLocked:false,sound:true};
try{const saved=JSON.parse(localStorage.getItem(settingsKey)||"{}");if(["mouse","trackpad","touch"].includes(saved.device))settings.device=saved.device;if(typeof saved.startLocked==="boolean")settings.startLocked=saved.startLocked;if(typeof saved.sound==="boolean")settings.sound=saved.sound;}catch{}
function saveSettings(){try{localStorage.setItem(settingsKey,JSON.stringify(settings));}catch{}}
const device=()=>$("device").value, status=s=>$("status").textContent=s;
const help={mouse:"Position the ball, lock with Space, then click and flick toward the pins. Release to throw.",trackpad:"Position slowly, then flick one finger upward quickly over the lane or two-finger swipe. No ready button or click needed.",touch:"Position the ball, then touch and swipe upward to throw."};
function update(){
 const score=scoreFrames(frames);$("total").textContent="Score: "+score.total;$("best").textContent="Personal best: "+best;$("turn").textContent=phase==="done"?"Game complete":"Frame "+(frame+1)+" · Ball "+(frames[frame].length+1);
 $("mode").textContent=locked?"Position locked":"Adjust position";$("switch").textContent=(locked?"Unlock":"Lock")+" position (Space)";
 $("position").value=position;$("position-value").textContent=Math.round(position);$("position").disabled=phase!=="aim"||locked;
 $("switch").disabled=phase!=="aim";$("reset").disabled=!engine;$("help").textContent=help[device()];
 const table=$("frames");table.replaceChildren();const head=table.insertRow(),rolls=table.insertRow(),totals=table.insertRow();frames.forEach((f,i)=>{const th=document.createElement("th");th.scope="col";th.textContent=i+1;head.append(th);const r=rolls.insertCell(),t=totals.insertCell();r.textContent=rollSymbols(f,i).join("  ");t.textContent=score.frames[i].total??"";if(i===frame&&phase!=="done")th.className=r.className=t.className="active";});
}
function disarm(){swipe=null;}
function reset(){if(!engine)return;gameId=crypto.randomUUID();engine.clearBall();engine.rack();frames=Array.from({length:10},()=>[]);frame=0;position=0;locked=settings.startLocked;phase="aim";gesture=null;disarm();engine.aim(-position);status("Position your ball.");update();}
function aim(v){if(phase!=="aim"||locked)return;position=clamp(v,-100,100);engine.aim(-position);update();}
function toggle(){if(phase!=="aim")return;disarm();locked=!locked;update();}
function launch(dx,dy,ms){if(phase!=="aim"||dy<10)return;locked=true;phase="roll";initial=engine.count();gesture=null;disarm();elapsed=0;engine.launch(-position,-dx,dy,ms);audio.launch();status("Rolling…");update();}
function finish(){
 const hit=clamp(initial-engine.count(),0,initial),old=frame,r=nextRoll(frames,frame,hit),f=frames[old];engine.clearBall();
 const label=hit===10?"Strike!":f.length===2&&f[0]!==10&&f[0]+f[1]===10?"Spare!":hit+" pins knocked down";
 audio.result(hit===10?"strike":f.length===2&&f[0]!==10&&f[0]+f[1]===10?"spare":"");frame=r.frame;if(r.done){phase="done";const score=scoreFrames(frames).total;if(score>best){best=score;try{localStorage.setItem("ptg-bowling-best",String(best));}catch{}}status("Game complete! Final score: "+score+" / 300");void saveBowlingGame(gameId,frames,score);}else{if(r.reset)engine.rack();else engine.sweep();phase="aim";locked=settings.startLocked;engine.aim(-position);status(label+" · Ready for the next ball.");}update();
}
function tick(now){const dt=Math.min(.05,(now-last)/1000||.016);last=now;accumulator+=dt;while(accumulator>=1/240){engine.step();accumulator-=1/240;if(phase==="roll"){elapsed+=1/240;if(elapsed>.4&&(engine.ballFinished()||elapsed>12)){engine.clearBall();phase="settle";elapsed=0;}}else if(phase==="settle"){elapsed+=1/240;if(elapsed>3)finish();}}engine.render();requestAnimationFrame(tick);}
function point(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*960/r.width,y:(e.clientY-r.top)*640/r.height};}
// Trackpad wheel events can have opposite signs depending on natural-scrolling settings.
// Armed gestures accept either vertical wheel direction; pointer gestures require upward motion.
function track(dx,dy,source){if(phase!=="aim"||device()!=="trackpad")return;const now=performance.now();if(!swipe||swipe.source!==source||now-swipe.last>90||now-swipe.start>180)swipe={dx:0,dy:0,start:now,last:now,source};swipe.dx+=dx;swipe.dy+=dy;swipe.last=now;const up=source==="wheel"?Math.abs(swipe.dy):-swipe.dy,ms=Math.max(16,now-swipe.start);if(up>=42&&up/ms>=.45&&up>Math.abs(swipe.dx)*.65)launch(swipe.dx,up,Math.max(50,ms));}
window.addEventListener("pointermove",e=>{if(device()==="trackpad"&&e.pointerType!=="touch"&&canvas.contains(e.target)&&!e.buttons){track(e.movementX,e.movementY,"pointer");}},true);
canvas.addEventListener("pointermove",e=>{if(phase!=="aim"||gesture||e.buttons)return;if(device()==="mouse"||device()==="trackpad")aim(-engine.positionAtPointer(e.clientX));});
canvas.addEventListener("pointerdown",e=>{if(phase!=="aim"||!["mouse","touch"].includes(device())||e.button!==0)return;if(!locked)aim(-engine.positionAtPointer(e.clientX));const p=point(e);canvas.focus({preventScroll:true});gesture={...p,time:performance.now(),id:e.pointerId};canvas.setPointerCapture(e.pointerId);e.preventDefault();});
canvas.addEventListener("pointerup",e=>{if(!gesture||gesture.id!==e.pointerId)return;const p=point(e),g=gesture;gesture=null;const dy=g.y-p.y;if(dy<10){status("Flick upward to throw.");return;}launch(p.x-g.x,dy,performance.now()-g.time);});
canvas.addEventListener("pointercancel",()=>gesture=null);
window.addEventListener("wheel",e=>{if(device()!=="trackpad"||e.ctrlKey||!canvas.contains(e.target))return;e.preventDefault();const scale=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1;track(e.deltaX*scale,e.deltaY*scale,"wheel");},{passive:false,capture:true});
document.addEventListener("keydown",e=>{if(e.target.closest("input,select,button,textarea,a,[contenteditable],dialog"))return;if(!["ArrowLeft","ArrowRight","Space","Escape"].includes(e.code))return;if(phase!=="aim")return;e.preventDefault();if(e.code==="Escape"){disarm();update();}else if(e.code==="Space"){if(!e.repeat)toggle();}else aim(position+(e.code==="ArrowLeft"?-4:4));});
$("position").addEventListener("input",()=>aim(Number($("position").value)));$("device").addEventListener("change",()=>{gesture=null;disarm();settings.device=device();saveSettings();if(phase==="aim")locked=settings.startLocked;update();canvas.focus({preventScroll:true});});$("switch").onclick=()=>{toggle();canvas.focus({preventScroll:true});};$("reset").onclick=reset;$("show-rankings").onclick=async()=>{if(document.fullscreenElement)await document.exitFullscreen();$("leaderboard").open=true;$("leaderboard").scrollIntoView({block:"start",behavior:"smooth"});};
$("fullscreen").onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.querySelector(".bw-main").requestFullscreen();}catch{status("Fullscreen unavailable in this browser.");}canvas.focus({preventScroll:true});};
document.addEventListener("fullscreenchange",()=>{document.documentElement.classList.toggle("bw-fullscreen-active",!!document.fullscreenElement);$("fullscreen").textContent=document.fullscreenElement?"Exit fullscreen":"Fullscreen";requestAnimationFrame(fitLane);});
function fitLane(){if(document.fullscreenElement===document.querySelector(".bw-main")){canvas.style.removeProperty("width");return;}const top=canvas.getBoundingClientRect().top,available=Math.max(100,Math.floor((window.visualViewport?.height??innerHeight)-Math.max(0,top)-45));canvas.style.width=Math.min(960,available*1.5)+"px";}
window.addEventListener("resize",fitLane);window.visualViewport?.addEventListener("resize",fitLane);window.addEventListener("scroll",fitLane,{passive:true});new ResizeObserver(fitLane).observe(document.querySelector(".bw-score"));
$("device").value=settings.device;$("start-locked").checked=settings.startLocked;$("sound").checked=settings.sound;audio.setEnabled(settings.sound);$("start-locked").addEventListener("change",()=>{settings.startLocked=$("start-locked").checked;saveSettings();if(phase==="aim"){locked=settings.startLocked;disarm();update();}});update();status("Loading 3D bowling physics…");fitLane();
document.addEventListener("pointerdown",audio.unlock,{passive:true});document.addEventListener("keydown",audio.unlock);$("sound").addEventListener("change",()=>{audio.unlock();settings.sound=$("sound").checked;saveSettings();audio.setEnabled(settings.sound);});
try{engine=await createBowling3D(canvas,audio);reset();requestAnimationFrame(tick);}catch(error){console.error("Bowling startup failed",error);status("Unable to start 3D bowling. Check WebGL support and internet connection, then reload.");}
