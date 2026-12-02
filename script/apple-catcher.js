
import {auth,usingLocalFirebaseEmulators} from "./firebase.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import {TICK_MS,CHECKPOINT_TICKS,step,newGame,difficulty,LANES,BASKET_MIN,BASKET_MAX,hungerLimit} from "./apple-catcher-core.mjs";
import {showToast} from "./toast-sound.js";
const $=id=>document.getElementById(id),canvas=$("ac-board"),ctx=canvas.getContext("2d"),endpoint="https://princesstg-cd-store-live.transgirl1991.workers.dev/games/apple-catcher";
let game=newGame(1),runId=null,best=0,saved=0,baseTick=0,moves=[],target=300,playing=false,busy=false,failed=null,epoch=0,frame=0,last=0,acc=0,seen=new Set(),loaded=false;
const playArea=$("ac-play-area"),fullscreenButton=$("ac-fullscreen"),boardWrap=canvas.parentElement;
const held=new Set();let keyRepeatTick=0,expanded=false,oldOverflow="";
const eligible=()=>!!auth.currentUser?.emailVerified&&!usingLocalFirebaseEmulators;
function status(s){$("ac-status").textContent=s;}
function controls(){
 $("ac-start").disabled=!eligible()||busy||playing||!!failed||!loaded;
 $("ac-finish").hidden=!playing||busy;$("ac-retry").hidden=!failed||busy;
 $("ac-login").hidden=!!auth.currentUser||usingLocalFirebaseEmulators;
}
function draw(){
 const w=600,h=420,ground=350;
 const width=Math.max(1,Math.floor(Math.min(boardWrap.clientWidth,boardWrap.clientHeight*10/7))),height=Math.max(1,Math.floor(width*7/10));
 const cw=width+"px",ch=height+"px";if(canvas.style.width!==cw)canvas.style.width=cw;if(canvas.style.height!==ch)canvas.style.height=ch;
 const ratio=Math.min(3,window.devicePixelRatio||1),pw=Math.max(1,Math.round(width*ratio)),ph=Math.max(1,Math.round(height*ratio));
 if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
 ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
 ctx.clearRect(0,0,w,h);ctx.fillStyle="#d7f1cd";ctx.fillRect(0,0,w,h);
 ctx.fillStyle="#7dad64";ctx.fillRect(0,0,w,48);ctx.fillStyle="#527d42";for(let i=0;i<8;i++){ctx.beginPath();ctx.arc(i*88,16,52,0,Math.PI*2);ctx.fill();}
 ctx.fillStyle="#8ac66b";ctx.fillRect(0,ground,w,h-ground);

 for(const a of game.apples){
  const x=game.version>=2?a.x:(a.lane+.5)*w/LANES,y=game.version>=2?a.y:44+(ground-70)*Math.max(0,Math.min(1,(game.tick-a.born)/(a.due-a.born)));
  if(["double","life","frenzy","half","taxes","tax","life-loss"].includes(a.kind)){
   const color={double:"#ffd14a",life:"#ef6bba",frenzy:"#67d8ff",half:"#b69ae9",taxes:"#e28d61",tax:"#e55a52","life-loss":"#922735"}[a.kind];
   ctx.save();ctx.shadowColor=color;ctx.shadowBlur=12;ctx.fillStyle=color;ctx.strokeStyle="#314523";ctx.lineWidth=2;
   ctx.beginPath();ctx.arc(x,y,17,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.shadowBlur=0;
   ctx.fillStyle=a.kind==="life-loss"?"#fff":"#172537";ctx.font=a.kind==="tax"?"bold 12px system-ui":"bold 15px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText({double:"2×",life:"+1",frenzy:"⚡",half:"½",taxes:"TAX",tax:"−"+(game.multiplier||1),"life-loss":"−♥"}[a.kind],x,y);ctx.restore();continue;
  }
  if(a.kind==="axolotl"){
   ctx.save();ctx.translate(x,y);
   ctx.strokeStyle="#a34d77";ctx.lineWidth=3;ctx.fillStyle="#ef90b7";
   for(const side of [-1,1])for(const dy of [-12,-4,4]){ctx.beginPath();ctx.moveTo(side*10,dy+5);ctx.lineTo(side*25,dy-4);ctx.stroke();}
   ctx.beginPath();ctx.ellipse(0,8,12,14,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle="#ffc0d6";ctx.beginPath();ctx.ellipse(0,-5,17,12,0,0,Math.PI*2);ctx.fill();ctx.stroke();
   ctx.fillStyle="#44213d";for(const dx of [-7,7]){ctx.beginPath();ctx.arc(dx,-6,2.4,0,Math.PI*2);ctx.fill();}
   ctx.beginPath();ctx.arc(0,-3,4,0,Math.PI);ctx.stroke();
   ctx.font="bold 11px system-ui";ctx.textAlign="center";ctx.fillText("+10",0,30);ctx.restore();continue;
  }
  const rotten=a.kind==="rotten"||a.rotten;
  ctx.fillStyle=rotten?"#71683c":a.kind==="golden"?"#ffcf38":"#dd3d48";ctx.strokeStyle=rotten?"#443e2a":a.kind==="golden"?"#a56b05":"#9c2431";ctx.lineWidth=2;
  ctx.beginPath();ctx.ellipse(x-11,y,19,21,-.25,0,Math.PI*2);ctx.ellipse(x+11,y,19,21,.25,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.strokeStyle="#65412b";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x,y-12);ctx.lineTo(x+3,y-27);ctx.stroke();
  ctx.fillStyle="#3d813b";ctx.beginPath();ctx.ellipse(x+10,y-23,10,5,-.45,0,Math.PI*2);ctx.fill();
  if(rotten){ctx.fillStyle="#302a22";for(const [dx,dy] of [[-9,-2],[8,5],[0,10]]){ctx.beginPath();ctx.arc(x+dx,y+dy,4,0,Math.PI*2);ctx.fill();}ctx.strokeStyle="#fff1bb";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x-12,y-12);ctx.lineTo(x+12,y+12);ctx.moveTo(x+12,y-12);ctx.lineTo(x-12,y+12);ctx.stroke();}
  else{ctx.fillStyle=a.kind==="golden"?"#fff9b0":"#ffb3a6";ctx.beginPath();ctx.ellipse(x-11,y-8,4,7,.5,0,Math.PI*2);ctx.fill();}
 }
 const bx=game.version>=2?game.x:(game.lane+.5)*w/LANES;
 ctx.save();ctx.translate(bx,ground-8);ctx.rotate(Math.max(-.12,Math.min(.12,(game.vx||0)*.003)));ctx.translate(-bx,-(ground-8));
 ctx.fillStyle="#c28a48";ctx.strokeStyle="#76512e";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(bx-47,ground-28);ctx.lineTo(bx+47,ground-28);ctx.lineTo(bx+32,ground+21);ctx.lineTo(bx-32,ground+21);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.strokeStyle="#855a33";for(let i=-25;i<=25;i+=10){ctx.beginPath();ctx.moveTo(bx+i,ground-22);ctx.lineTo(bx+i*.7,ground+17);ctx.stroke();}
 ctx.fillStyle="#e8ba77";ctx.fillRect(bx-49,ground-32,98,8);ctx.restore();
 const frenzy=Math.max(0,(game.frenzyUntil||0)-game.tick),recovery=Math.max(0,(game.recoveryUntil||0)-game.tick);
 $("ac-multiplier").textContent=(game.multiplier||1)+"×";
 $("ac-power-status").textContent=frenzy?"Apple Frenzy! "+(frenzy*TICK_MS/1000).toFixed(1)+"s · no lives lost":recovery?"Recovery · "+(recovery*TICK_MS/1000).toFixed(1)+"s":game.taxUntil>game.tick?"Taxes active · "+((game.taxUntil-game.tick)*TICK_MS/1000).toFixed(1)+"s · dodge red tokens":"Catch bonuses · avoid ½, −♥ and TAX!";
 if(frenzy){ctx.strokeStyle="#fbd34d";ctx.lineWidth=6;ctx.strokeRect(3,3,w-6,h-6);}
 const hunger=$("ac-hunger"),meter=$("ac-hunger-meter");
 $("ac-hunger-wrap").hidden=game.version!==5;
 if(game.version===5){const seconds=Math.max(0,game.hunger*TICK_MS/1000);hunger.textContent=seconds.toFixed(1)+"s";meter.max=hungerLimit(game.tick);meter.value=Math.min(meter.max,game.hunger);meter.classList.toggle("ac-hunger-danger",seconds<=2);if(game.lastDamage&&game.tick-game.lastDamage.tick<30){ctx.save();ctx.strokeStyle="#cf263c";ctx.lineWidth=7;ctx.strokeRect(3,3,w-6,h-6);ctx.font="bold 18px system-ui";ctx.textAlign="center";ctx.fillStyle="#8a1125";ctx.fillText(game.lastDamage.reason+" · −1 life",300,80);ctx.restore();}}
 $("ac-score").textContent=game.score;$("ac-lives").textContent=game.lives;$("ac-level").textContent=difficulty(game.tick)+1;$("ac-best").textContent=Math.max(best,game.score);$("ac-saved").textContent=saved;
 
}
async function request(action,payload={}){
 const user=auth.currentUser;if(!eligible())throw Error("Sign in with a verified Live Firebase account.");
 const idToken=await user.getIdToken();if(auth.currentUser?.uid!==user.uid)throw Error("Account changed.");
 const res=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({idToken,action,...payload})});const data=await res.json();if(!res.ok)throw Error(data.error||"Game service unavailable.");return data;
}
function accept(data,notify=true){
 if(!data)return;runId=data.runId;game=data.state;target=game.target;best=data.best;saved=data.credited;baseTick=game.tick;moves=[];
 if(notify)for(const id of data.rewards||[]){const key=runId+":"+id;if(seen.has(key))continue;seen.add(key);
  showToast(id==="appey"?"You caught Appey in a tree!":id==="fruiter"?"You found Fruiter!":"Trophy earned: Orchard Master!");
 }
 draw();
}
function pause(){playing=false;cancelAnimationFrame(frame);controls();}
function resume(){playing=true;last=0;acc=0;status("Catch the fresh apples!");controls();frame=requestAnimationFrame(loop);}
function loop(now){
 if(!playing)return;if(!last)last=now;acc+=Math.min(250,now-last);last=now;
 while(acc>=TICK_MS&&playing){acc-=TICK_MS;const tick=game.tick+1;
  if(held.size&&tick>=keyRepeatTick){const dir=heldDirection();if(dir)aim(target+dir*(game.version>=2?28:1));keyRepeatTick=tick+(game.version>=2?1:3);}
  if(target!==game.target)moves.push([tick,target]);game=step(game,target).state;
  if(game.done||game.tick-baseTick>=CHECKPOINT_TICKS){void save(game.done?"finish":"checkpoint");break;}
 }
 draw();if(playing)frame=requestAnimationFrame(loop);
}
async function save(action){
 if(busy||!runId)return;pause();const data=failed?.payload||{runId,to:game.tick,moves:moves.slice()},kind=failed?.action||action,current=epoch;
 busy=true;status("Saving your harvest…");controls();
 try{const result=await request(kind,data);if(current!==epoch)return;accept(result);failed=null;busy=false;
  if(result.closed||result.state.done||kind==="finish"){status("Run ended. "+saved+" Star Coins saved.");controls();}
  else if(document.hidden){status("Saved. Return to the page to continue.");controls();}else resume();
 }catch(e){if(current===epoch){failed={action:kind,payload:data};busy=false;status(e.message+" Retry save to keep your coins.");controls();}}
}
$("ac-start").onclick=async()=>{
 if(busy||playing||!eligible())return;const current=epoch,id=crypto.randomUUID();busy=true;controls();status("Starting your orchard…");
 try{const data=await request("start",{runId:id,version:5});if(current!==epoch)return;accept(data);busy=false;resume();canvas.focus({preventScroll:true});}
 catch(e){if(current===epoch){busy=false;status(e.message);controls();}}
};
$("ac-retry").onclick=()=>save(failed?.action||"checkpoint");
$("ac-finish").onclick=()=>save("finish");
$("ac-login").onclick=()=>$("auth-open")?.click();
function aim(position){if(playing)target=game.version>=2?Math.max(BASKET_MIN,Math.min(BASKET_MAX,Math.round(position))):Math.max(0,Math.min(LANES-1,Math.round(position)));}

function pointer(e){held.clear();const r=canvas.getBoundingClientRect();const fraction=Math.max(0,Math.min(.999999,(e.clientX-r.left)/r.width));aim(game.version>=2?fraction*600:Math.floor(fraction*LANES));}
canvas.addEventListener("pointerdown",e=>{canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);pointer(e);});
canvas.addEventListener("pointermove",e=>{if(e.pointerType==="mouse"||canvas.hasPointerCapture(e.pointerId)||e.buttons)pointer(e);});
function heldDirection(){const left=held.has("arrowleft")||held.has("a"),right=held.has("arrowright")||held.has("d");return Number(right)-Number(left);}
function keyboardAvailable(e){return !e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target?.closest?.("input,textarea,select,[contenteditable]:not([contenteditable=false]),dialog[open]")&&!document.querySelector("dialog[open]");}
document.addEventListener("keydown",e=>{
 if(e.key==="Escape"&&expanded){e.preventDefault();exitExpanded();return;}
 if(!keyboardAvailable(e)||(!playing&&!busy))return;
 const k=e.key.toLowerCase();
 if(["arrowleft","a","arrowright","d"].includes(k)){
  e.preventDefault();
  if(!held.has(k)){held.add(k);const dir=heldDirection();if(dir)aim(target+dir*(game.version>=2?28:1));keyRepeatTick=game.tick+(game.version>=2?1:4);}
 }else if(/^[1-5]$/.test(k)){e.preventDefault();held.clear();aim(game.version>=2?(Number(k)-.5)*120:Number(k)-1);}
}, {capture:true});
document.addEventListener("keyup",e=>held.delete(e.key.toLowerCase()),{capture:true});
window.addEventListener("blur",()=>held.clear());
function refreshFullscreen(){
 const active=document.fullscreenElement===playArea||expanded;
 fullscreenButton.textContent=active?"⛶ Exit fullscreen":"⛶ Fullscreen";
 fullscreenButton.setAttribute("aria-pressed",String(active));
 fullscreenButton.setAttribute("aria-label",active?"Exit fullscreen":"Enter fullscreen");
 const stack=document.getElementById("ptg-toast-stack");
 if(stack)(active?playArea:document.body).append(stack);
 requestAnimationFrame(fitGame);
}
function exitExpanded(){if(!expanded)return;expanded=false;playArea.classList.remove("ac-expanded");document.body.style.overflow=oldOverflow;refreshFullscreen();fullscreenButton.focus({preventScroll:true});}
fullscreenButton.addEventListener("click",async()=>{
 if(expanded){exitExpanded();return;}
 if(document.fullscreenElement===playArea){await document.exitFullscreen().catch(()=>{});return;}
 try{if(!playArea.requestFullscreen)throw Error("Fullscreen unavailable");await playArea.requestFullscreen();}
 catch{oldOverflow=document.body.style.overflow;document.body.style.overflow="hidden";expanded=true;playArea.classList.add("ac-expanded");refreshFullscreen();}
 canvas.focus({preventScroll:true});
});
document.addEventListener("fullscreenchange",()=>{refreshFullscreen();if(document.fullscreenElement===playArea)canvas.focus({preventScroll:true});});
function fitGame(){
 if(document.fullscreenElement!==playArea&&!expanded){
  // Reserve only the remaining height below the site's actual header, including
  // the mobile bar. Document position keeps sizing stable when the user scrolls.
  const top=playArea.getBoundingClientRect().top+window.scrollY;
  const viewport=window.visualViewport?.height||window.innerHeight;
  const room=Math.max(0,Math.floor(viewport-top-8));
  // Exception for very short windows: preserve a usable board and controls
  // instead of hiding them. Fullscreen gives these devices more room.
  const height=Math.max(230,room)+"px";
  if(playArea.style.getPropertyValue("--ac-fit-height")!==height)playArea.style.setProperty("--ac-fit-height",height);
 }
 draw();
}
let fitFrame=0;
function queueFit(){if(!fitFrame)fitFrame=requestAnimationFrame(()=>{fitFrame=0;fitGame();});}
if(typeof ResizeObserver!=="undefined"){
 const observer=new ResizeObserver(queueFit);
 for(const el of [boardWrap,document.querySelector(".ac-game-heading"),document.getElementById("auth-container"),document.querySelector(".ptg-mobile-topbar")])if(el)observer.observe(el);
}
window.addEventListener("resize",queueFit);window.visualViewport?.addEventListener("resize",queueFit);
window.addEventListener("load",queueFit);document.fonts?.ready.then(queueFit);
queueFit();

document.addEventListener("visibilitychange",()=>{if(document.hidden)held.clear();if(document.hidden&&playing)void save("checkpoint");else if(!document.hidden&&runId&&!game.done&&!busy&&!failed&&!playing&&$("ac-status").textContent.startsWith("Saved. Return"))resume();});
window.addEventListener("beforeunload",e=>{if(playing||busy||failed){e.preventDefault();e.returnValue="";}});
onAuthStateChanged(auth,async user=>{
 const current=++epoch;held.clear();pause();busy=false;failed=null;loaded=false;runId=null;game=newGame(1);target=game.target;saved=0;best=0;seen=new Set();draw();controls();
 if(!eligible()){status(usingLocalFirebaseEmulators?"Choose Live Firebase in Settings to play.":!user?"Sign in to play.":"Verify your email to play.");return;}
 busy=true;controls();try{const data=await request("state");if(current!==epoch)return;accept(data,false);busy=false;loaded=true;controls();if(data&&!data.closed&&!data.state.done){status("Resuming your saved run.");resume();}else status("Ready to play.");}
 catch(e){if(current===epoch){busy=false;loaded=true;status(e.message);controls();}}
});draw();
