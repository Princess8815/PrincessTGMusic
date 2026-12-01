import {clamp,scoreFrames,nextRoll,rack,trajectory,rollSymbols} from "./bowling-core.mjs";
const $=id=>document.getElementById("bw-"+id),canvas=$("lane"),ctx=canvas.getContext("2d");
let frames,frame,pins,position=0,curve=0,power=70,mode="position",phase="aim",ball=null,gesture=null,swipe=null,last=0,settle=0,initial=10;
let wheelLockUntil=0;let best=0;try{best=Number(localStorage.getItem("ptg-bowling-best"))||0;}catch{}
const device=()=>$("device").value;
const help={mouse:"Move the pointer to aim. Click and hold on the lower lane, flick upward, then release to throw. Your flick controls speed.",trackpad:"Move the pointer to aim, then two-finger swipe upward over the lane to throw. No clicking or dragging required.",keyboard:"Use arrow keys to aim and set power, Space to lock position, then lock curve, and Enter to throw.",touch:"Use the sliders to aim, then swipe upward on the lane to throw."};
function reset(){frames=Array.from({length:10},()=>[]);frame=0;pins=rack();position=0;curve=0;power=70;mode="position";phase="aim";ball=null;gesture=null;swipe=null;settle=0;$("status").textContent="Aim your ball, then throw!";update();}
function update(){
 const score=scoreFrames(frames);$("total").textContent="Score: "+score.total;$("best").textContent="Personal best: "+best;
 $("turn").textContent=phase==="done"?"Game complete":"Frame "+(frame+1)+" · Ball "+(frames[frame].length+1);
 $("mode").textContent=mode==="position"?"Adjust position":mode==="curve"?"Position locked · Adjust curve":"Position & curve locked";$("switch").textContent=(mode==="position"?"Lock position":mode==="curve"?"Lock curve":"Unlock aim")+" (Space)";
 for(const [id,v] of [["position",position],["curve",curve],["power",power]]){$(id).value=v;$(id+"-value").textContent=Math.round(v)+(id==="power"?"%":"");$(id).disabled=phase!=="aim"||(id==="position"&&mode!=="position")||(id==="curve"&&mode!=="curve");}
 $("roll").disabled=$("switch").disabled=phase!=="aim";$("help").textContent=help[device()];
 const table=$("frames");table.replaceChildren();const head=table.insertRow(),rolls=table.insertRow(),totals=table.insertRow();
 frames.forEach((f,i)=>{const th=document.createElement("th");th.scope="col";th.textContent=i+1;head.append(th);const r=rolls.insertCell(),t=totals.insertCell();r.textContent=rollSymbols(f,i).join("  ");t.textContent=score.frames[i].total??"";if(i===frame&&phase!=="done"){th.className=r.className=t.className="active";}});
}
function aim(v){if(phase!=="aim"||mode==="locked")return;if(mode==="position")position=clamp(v,-100,100);else curve=clamp(v,-100,100);update();}
function toggle(){if(phase!=="aim")return;mode=mode==="position"?"curve":mode==="curve"?"locked":"position";update();}
function launch(strength=power){if(phase!=="aim")return;mode="locked";phase="roll";initial=pins.filter(p=>p.standing).length;ball={x:trajectory(position,curve,0),y:630,t:0,speed:420+clamp(strength,25,100)*8,vx:0,vy:0,gutter:false};settle=0;gesture=null;swipe=null;$("status").textContent="Rolling…";update();}
function finish(){
 const hit=initial-pins.filter(p=>p.standing).length,old=frame,r=nextRoll(frames,frame,hit),f=frames[old];
 const label=hit===10?"Strike!":f.length===2&&f[0]!==10&&f[0]+f[1]===10?"Spare!":hit===0?"Gutter / no pins":" "+hit+" pin"+(hit===1?"":"s")+" knocked down";
 frame=r.frame;ball=null;if(r.done){phase="done";const score=scoreFrames(frames).total;if(score>best){best=score;try{localStorage.setItem("ptg-bowling-best",String(best));}catch{}}$("status").textContent="Game complete! Final score: "+score+" / 300";}else{if(r.reset)pins=rack();else pins=pins.filter(p=>p.standing);phase="aim";mode="locked";$("status").textContent=label.trim()+" · Ready for the next ball.";}update();
}
function knock(p,vx,vy){if(!p.standing)return;p.standing=false;p.vx=vx;p.vy=vy;p.angle=Math.atan2(vy,vx);}
function simulate(dt){
 if(phase==="roll"&&ball){const b=ball;b.t+=b.speed*dt/550;const prev=b.x;b.y-=b.speed*dt;if(!b.gutter){b.x=trajectory(position,curve,b.t);if(b.x<92||b.x>388){b.gutter=true;b.x=b.x<92?77:403;}}b.vx=(b.x-prev)/dt;b.vy=-b.speed;
 if(!b.gutter)for(const p of pins){if(p.standing&&Math.hypot(p.x-b.x,p.y-b.y)<27){const dx=p.x-b.x;knock(p,dx*12+b.vx*.12,b.vy*.48);b.speed*=.89;}}
 if(b.y< -30){phase="settle";settle=0;}}
 if(phase==="roll"||phase==="settle"){
  for(const p of pins){if(p.standing)continue;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.exp(-3*dt);p.vy*=Math.exp(-3*dt);
   if(Math.hypot(p.vx,p.vy)<25)continue;
   for(const q of pins){if(q===p||!q.standing)continue;const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);if(d<28){const angle=Math.atan2(dy,dx),speed=Math.hypot(p.vx,p.vy)*.78;knock(q,Math.cos(angle)*speed,Math.sin(angle)*speed);p.vx*=.72;p.vy*=.72;}}
  }
  if(phase==="settle"&&(settle+=dt)>1.05)finish();
 }
}
function circle(x,y,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
function draw(){
 ctx.fillStyle="#141923";ctx.fillRect(0,0,480,700);
 ctx.fillStyle="#292f42";ctx.fillRect(58,0,364,700);
 const wood=ctx.createLinearGradient(90,0,390,0);wood.addColorStop(0,"#be8a54");wood.addColorStop(.5,"#e5bc83");wood.addColorStop(1,"#bb8650");ctx.fillStyle=wood;ctx.fillRect(90,0,300,700);
 for(let x=90;x<=390;x+=15){ctx.strokeStyle="#7b4d302c";ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,700);ctx.stroke();}
 ctx.fillStyle="#34394a";ctx.fillRect(64,0,26,700);ctx.fillRect(390,0,26,700);
 ctx.fillStyle="#252333";ctx.fillRect(90,0,300,20);ctx.fillStyle="#ad4260";ctx.fillRect(90,560,300,4);
 for(let i=-3;i<=3;i++){const x=240+i*33;ctx.fillStyle="#76533c";ctx.beginPath();ctx.moveTo(x,430+Math.abs(i)*10);ctx.lineTo(x-5,441+Math.abs(i)*10);ctx.lineTo(x+5,441+Math.abs(i)*10);ctx.fill();}
 if(phase==="aim"){ctx.save();ctx.setLineDash([7,10]);ctx.strokeStyle="#fff8";ctx.lineWidth=2;ctx.beginPath();for(let i=0;i<=50;i++){const t=i/50,x=trajectory(position,curve,t),y=630-550*t;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.stroke();ctx.restore();}
 for(const p of pins){if(!p.standing){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);ctx.fillStyle="#e6e0d8";ctx.fillRect(-15,-7,30,14);ctx.fillStyle="#b64053";ctx.fillRect(7,-7,4,14);ctx.restore();continue;}circle(p.x+2,p.y+3,13,"#6c513e55");circle(p.x,p.y,12,"#fff6df");circle(p.x,p.y,8,"#d6495c");circle(p.x,p.y,6,"#fffdf4");}
 const b=ball??(phase==="aim"?{x:trajectory(position,curve,0),y:630}:null);if(b){circle(b.x+3,b.y+5,16,"#31263d55");const grad=ctx.createRadialGradient(b.x-5,b.y-7,2,b.x,b.y,17);grad.addColorStop(0,"#dba4f1");grad.addColorStop(.5,"#8e5ec0");grad.addColorStop(1,"#49336c");circle(b.x,b.y,16,grad);for(const [dx,dy] of [[-4,-4],[4,-4],[0,4]])circle(b.x+dx,b.y+dy,2.7,"#35234b");}
 ctx.fillStyle="#fff";ctx.font="bold 13px system-ui";ctx.textAlign="center";ctx.fillText("FOUL LINE",240,580);
}
function tick(now){let dt=Math.min(.05,(now-last)/1000||.016);last=now;while(dt>0){const step=Math.min(dt,1/120);simulate(step);dt-=step;}draw();requestAnimationFrame(tick);}
function point(e){const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*480/r.width,y:(e.clientY-r.top)*700/r.height};}
canvas.addEventListener("pointermove",e=>{if(phase!=="aim")return;if(gesture||e.buttons)return;if(device()==="mouse"||device()==="trackpad"){const p=point(e);aim((p.x-240)/1.12);}});
canvas.addEventListener("pointerdown",e=>{if(phase!=="aim"||!["mouse","touch"].includes(device())||e.button!==0)return;const p=point(e);if(p.y<500)return;canvas.focus();gesture={...p,time:performance.now(),id:e.pointerId};canvas.setPointerCapture(e.pointerId);e.preventDefault();});
canvas.addEventListener("pointerup",e=>{if(!gesture||gesture.id!==e.pointerId)return;const p=point(e),g=gesture;gesture=null;const dy=g.y-p.y,ms=Math.max(40,performance.now()-g.time);if(dy<18){$("status").textContent="Flick upward to throw.";return;}launch(clamp(25+dy/ms*80,25,100));});
canvas.addEventListener("pointercancel",()=>{gesture=null;});
canvas.addEventListener("wheel",e=>{if(device()!=="trackpad")return;e.preventDefault();const now=performance.now();if(phase!=="aim"||e.ctrlKey){wheelLockUntil=now+220;return;}if(now<wheelLockUntil){wheelLockUntil=now+220;return;}const scale=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1;
 if(!swipe||now-swipe.last>180)swipe={sum:0,start:now,last:now};swipe.last=now;swipe.sum+=-e.deltaY*scale;
 if(swipe.sum>65){const strength=clamp(30+swipe.sum/Math.max(35,now-swipe.start)*50,25,100);launch(strength);}
},{passive:false});
document.addEventListener("keydown",e=>{if(e.target.closest("input,select,button,textarea,a,[contenteditable],dialog"))return;if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Space","Enter"].includes(e.code))return;e.preventDefault();if(phase!=="aim")return;if(e.code==="Space"){if(!e.repeat)toggle();}else if(e.code==="Enter"){if(!e.repeat)launch();}else if(e.code==="ArrowLeft"||e.code==="ArrowRight")aim((mode==="position"?position:curve)+(e.code==="ArrowLeft"?-4:4));else{power=clamp(power+(e.code==="ArrowUp"?5:-5),25,100);update();}});
for(const id of ["position","curve","power"])$(id).addEventListener("input",()=>{if(phase!=="aim"||(id==="position"&&mode!=="position")||(id==="curve"&&mode!=="curve"))return;const v=Number($(id).value);if(id==="position")position=v;else if(id==="curve")curve=v;else power=v;update();});
$("device").addEventListener("change",()=>{gesture=null;swipe=null;update();canvas.focus();});$("switch").onclick=()=>{toggle();canvas.focus();};$("roll").onclick=()=>{launch();canvas.focus();};$("reset").onclick=()=>{reset();canvas.focus();};
if(matchMedia("(pointer:coarse)").matches)$("device").value="touch";reset();
function fitLane(){
 const top=canvas.getBoundingClientRect().top;
 const available=Math.max(100,Math.floor((window.visualViewport?.height??window.innerHeight)-Math.max(0,top)-48));
 canvas.style.width=Math.min(480,available*480/700)+"px";
}
window.addEventListener("resize",fitLane);window.visualViewport?.addEventListener("resize",fitLane);
window.addEventListener("scroll",fitLane,{passive:true});new ResizeObserver(fitLane).observe(document.querySelector(".bw-score"));fitLane();requestAnimationFrame(tick);
