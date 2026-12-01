import {clamp,scoreFrames,nextRoll,rollSymbols} from "./bowling-core.mjs";
import {makeRack,release,step,WIDTH,LENGTH} from "./bowling-physics.mjs";
const $=id=>document.getElementById("bw-"+id),canvas=$("lane"),ctx=canvas.getContext("2d");
let frames,frame,pins,position=0,mode="position",phase="aim",ball=null,gesture=null,swipe=null,last=0,settle=0,initial=10;
let wheelLockUntil=0;let best=0;try{best=Number(localStorage.getItem("ptg-bowling-best"))||0;}catch{}
const device=()=>$("device").value;
const help={mouse:"Move left or right to position the ball. Space locks it. Click and flick upward to throw; your flick sets direction and speed.",trackpad:"Move the pointer to position the ball, lock with Space, then two-finger swipe up or diagonally to throw without clicking.",touch:"Position the ball, lock it, then swipe upward or diagonally to throw."};
function reset(){frames=Array.from({length:10},()=>[]);frame=0;pins=makeRack();position=0;mode="position";phase="aim";ball=null;gesture=null;swipe=null;settle=0;$("status").textContent="Aim your ball, then throw!";update();}
function update(){
 const score=scoreFrames(frames);$("total").textContent="Score: "+score.total;$("best").textContent="Personal best: "+best;
 $("turn").textContent=phase==="done"?"Game complete":"Frame "+(frame+1)+" · Ball "+(frames[frame].length+1);
 $("mode").textContent=mode==="position"?"Adjust position":"Position locked";$("switch").textContent=(mode==="position"?"Lock position":"Unlock position")+" (Space)";
 $("position").value=position;$("position-value").textContent=Math.round(position);$("position").disabled=phase!=="aim"||mode==="locked";
 $("switch").disabled=phase!=="aim";$("help").textContent=help[device()];
 const table=$("frames");table.replaceChildren();const head=table.insertRow(),rolls=table.insertRow(),totals=table.insertRow();
 frames.forEach((f,i)=>{const th=document.createElement("th");th.scope="col";th.textContent=i+1;head.append(th);const r=rolls.insertCell(),t=totals.insertCell();r.textContent=rollSymbols(f,i).join("  ");t.textContent=score.frames[i].total??"";if(i===frame&&phase!=="done"){th.className=r.className=t.className="active";}});
}
function aim(v){if(phase!=="aim"||mode==="locked")return;position=clamp(v,-100,100);update();}
function toggle(){if(phase!=="aim")return;mode=mode==="position"?"locked":"position";update();}
function launch(dx,dy,ms){if(phase!=="aim"||dy<18)return;mode="locked";phase="roll";initial=pins.filter(p=>p.standing).length;ball=release(position,dx,dy,ms);settle=0;gesture=null;swipe=null;$("status").textContent="Rolling…";update();}
function finish(){
 const hit=initial-pins.filter(p=>p.standing).length,old=frame,r=nextRoll(frames,frame,hit),f=frames[old];
 const label=hit===10?"Strike!":f.length===2&&f[0]!==10&&f[0]+f[1]===10?"Spare!":hit===0?"Gutter / no pins":" "+hit+" pin"+(hit===1?"":"s")+" knocked down";
 frame=r.frame;ball=null;if(r.done){phase="done";const score=scoreFrames(frames).total;if(score>best){best=score;try{localStorage.setItem("ptg-bowling-best",String(best));}catch{}}$("status").textContent="Game complete! Final score: "+score+" / 300";}else{if(r.reset)pins=makeRack();else pins=pins.filter(p=>p.standing);phase="aim";mode="locked";$("status").textContent=label.trim()+" · Ready for the next ball.";}update();
}
function simulate(dt){
 if(phase==="roll"){step(ball,pins,dt);if(ball.z>LENGTH+1.7||Math.hypot(ball.vx,ball.vz)<.15||ball.z<-.5){phase="settle";settle=0;ball=null;}}
 else if(phase==="settle"){step(null,pins,dt);if((settle+=dt)>2.1)finish();}
}
const W=960,H=640;
// Perspective projection of a camera behind the foul line, looking toward the pin deck.
function project(x,z,h=0){const depth=Math.max(.5,z+1.85),scale=640/depth;return {x:W/2+x*scale,y:166+(1.20-h)*scale,s:scale};}
function poly(points,fill){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
function strip(x1,x2,z1,z2,fill){poly([project(x1,z1),project(x2,z1),project(x2,z2),project(x1,z2)],fill);}
function circle(x,y,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
function draw(){
 const wall=ctx.createLinearGradient(0,0,0,H);wall.addColorStop(0,"#131c2b");wall.addColorStop(.55,"#424452");wall.addColorStop(1,"#222632");ctx.fillStyle=wall;ctx.fillRect(0,0,W,H);
 ctx.fillStyle="#151923";ctx.fillRect(0,102,W,72);ctx.fillStyle="#9eb4d0";ctx.font="bold 16px system-ui";ctx.textAlign="center";ctx.fillText("AXOLOTL BOWLING",W/2,130);
 for(let i=-4;i<=4;i++)if(i)strip(i*1.38-.527,i*1.38+.527,-.65,20,"#8f7759");
 strip(-.75,.75,-.65,20,"#353c48");
 for(let i=0;i<39;i++){const a=-WIDTH/2+i*WIDTH/39,b=a+WIDTH/39;strip(a,b,-.65,19.65,i%3===0?"#c39862":i%3===1?"#d5ae77":"#cca36d");}
 for(const x of [-.527,.527])strip(x-.012,x+.012,-.65,19.7,"#f1d4aa");
 strip(-.527,.527,-.03,.025,"#462e29");
 for(let i=-3;i<=3;i++){const x=i*.135,z=4.5+Math.abs(i)*.25;poly([project(x,z+.15),project(x-.019,z),project(x+.019,z)],"#5d4938");}
 strip(-.54,.54,19.65,20.1,"#161a23");
 function shadow(p,r){ctx.fillStyle="#161b2366";ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*.29,0,0,Math.PI*2);ctx.fill();}
 function pin(p){const q=project(p.x,p.z),scale=q.s,tilt=p.tilt??0;shadow(q,scale*.075);ctx.save();ctx.translate(q.x,q.y);ctx.rotate(tilt*Math.sin(p.angle)*1.3);ctx.scale(scale,scale);const ht=1-tilt*.8;ctx.scale(1,ht);const g=ctx.createLinearGradient(-.065,0,.065,0);g.addColorStop(0,"#9fa8ad");g.addColorStop(.5,"#fffdf1");g.addColorStop(1,"#d2d6d8");ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-.032,0);ctx.bezierCurveTo(-.105,-.12,-.04,-.22,-.026,-.26);ctx.bezierCurveTo(-.05,-.40,.05,-.40,.026,-.26);ctx.bezierCurveTo(.04,-.22,.105,-.12,.032,0);ctx.closePath();ctx.fill();ctx.fillStyle="#b82038";ctx.fillRect(-.027,-.278,.054,.022);ctx.fillRect(-.03,-.247,.06,.018);ctx.restore();}
 const b=ball??(phase==="aim"?{x:position*.00405,z:0,rotation:0}:null);
 const objects=pins.map(p=>({z:p.z,draw:()=>pin(p)}));if(b)objects.push({z:b.z,draw:()=>{const q=project(b.x,b.z,.108),floor=project(b.x,b.z),r=q.s*.108;shadow(floor,r);const g=ctx.createRadialGradient(q.x-r*.3,q.y-r*.35,r*.05,q.x,q.y,r);g.addColorStop(0,"#d5aaf0");g.addColorStop(.4,"#7547a5");g.addColorStop(1,"#23183e");circle(q.x,q.y,r,g);for(const [dx,dy] of [[-.22,-.25],[.18,-.25],[0,.16]]){const a=b.rotation*.7;circle(q.x+(dx*Math.cos(a)-dy*Math.sin(a))*r,q.y+(dx*Math.sin(a)+dy*Math.cos(a))*r,r*.09,"#251b37");}}});objects.sort((a,b)=>b.z-a.z).forEach(o=>o.draw());
}
function tick(now){let dt=Math.min(.05,(now-last)/1000||.016);last=now;while(dt>0){const step=Math.min(dt,1/480);simulate(step);dt-=step;}draw();requestAnimationFrame(tick);}
function point(e){const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*960/r.width,y:(e.clientY-r.top)*640/r.height};}
canvas.addEventListener("pointermove",e=>{if(phase!=="aim")return;if(gesture||e.buttons)return;if(device()==="mouse"||device()==="trackpad"){const p=point(e);aim((p.x-480)/1.40);}});
canvas.addEventListener("pointerdown",e=>{if(phase!=="aim"||!["mouse","touch"].includes(device())||e.button!==0)return;const p=point(e);if(p.y<300)return;canvas.focus();gesture={...p,time:performance.now(),id:e.pointerId};canvas.setPointerCapture(e.pointerId);e.preventDefault();});
canvas.addEventListener("pointerup",e=>{if(!gesture||gesture.id!==e.pointerId)return;const p=point(e),g=gesture;gesture=null;const dy=g.y-p.y,ms=Math.max(40,performance.now()-g.time);if(dy<18){$("status").textContent="Flick upward to throw.";return;}launch(p.x-g.x,dy,ms);});
canvas.addEventListener("pointercancel",()=>{gesture=null;});
canvas.addEventListener("wheel",e=>{if(device()!=="trackpad")return;e.preventDefault();const now=performance.now();if(phase!=="aim"||e.ctrlKey){wheelLockUntil=now+220;return;}if(now<wheelLockUntil){wheelLockUntil=now+220;return;}const scale=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1;
 if(!swipe||now-swipe.last>180)swipe={sum:0,dx:0,start:now,last:now};swipe.last=now;swipe.sum+=-e.deltaY*scale;swipe.dx+=e.deltaX*scale;
 if(swipe.sum>65){launch(swipe.dx,swipe.sum,Math.max(40,now-swipe.start));}
},{passive:false});
document.addEventListener("keydown",e=>{if(e.target.closest("input,select,button,textarea,a,[contenteditable],dialog"))return;if(!["ArrowLeft","ArrowRight","Space"].includes(e.code))return;e.preventDefault();if(phase!=="aim")return;if(e.code==="Space"){if(!e.repeat)toggle();}else aim(position+(e.code==="ArrowLeft"?-4:4));});
$("position").addEventListener("input",()=>aim(Number($("position").value)));
$("device").addEventListener("change",()=>{gesture=null;swipe=null;update();canvas.focus();});$("switch").onclick=()=>{toggle();canvas.focus();};$("reset").onclick=()=>{reset();canvas.focus();};
$("fullscreen").onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.querySelector(".bw-main").requestFullscreen();}catch{ $("status").textContent="Fullscreen unavailable in this browser."; }canvas.focus();};
document.addEventListener("fullscreenchange",()=>{$("fullscreen").textContent=document.fullscreenElement?"Exit fullscreen":"Fullscreen";fitLane();});
if(matchMedia("(pointer:coarse)").matches)$("device").value="touch";reset();
function fitLane(){
 const top=canvas.getBoundingClientRect().top;
 const available=Math.max(100,Math.floor((window.visualViewport?.height??window.innerHeight)-Math.max(0,top)-48));
 canvas.style.width=Math.min(960,available*960/640)+"px";
}
window.addEventListener("resize",fitLane);window.visualViewport?.addEventListener("resize",fitLane);
window.addEventListener("scroll",fitLane,{passive:true});new ResizeObserver(fitLane).observe(document.querySelector(".bw-score"));fitLane();requestAnimationFrame(tick);
