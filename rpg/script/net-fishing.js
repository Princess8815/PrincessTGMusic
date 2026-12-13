import {fishTexture} from "./fish-visuals.js";
// Net fishing: deterministic, frame-rate independent 2D simulation and renderer.
export const NET_WIDTH=640,NET_HEIGHT=360;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function netProfile(level,gear,difficulty){
 const skill=clamp(Number(level)||1,1,99),d=clamp(Number(difficulty)||1,1,10);
 const fine=(gear?.fishingLevel??5)>=25;
 return {health:gear?.netHealth??(fine?6:3),radius:fine?35:28,
 speed:155+skill*1.55,response:4.5+skill*.16,fishSpeed:48+d*13,
 obstacles:1+Math.floor(d),limit:1+Math.min(8,Math.floor(skill/10)),duration:30+d*.5};
}
export function createNetRound(target,pool,level,gear,rng=Math.random){
 const profile=netProfile(level,gear,target.difficulty),net={x:58,y:NET_HEIGHT/2,vx:0,vy:0},obstacles=[],fish=[];
 // A spaced grid with open corridors, clear spawn and no overlapping hazards.
 const cells=[];for(let y=65;y<=295;y+=76)for(let x=155;x<=550;x+=95)cells.push({x,y});
 for(let i=0;i<profile.obstacles&&cells.length;i++){
  const c=cells.splice(Math.floor(rng()*cells.length),1)[0];
  obstacles.push({x:c.x+(rng()-.5)*14,y:c.y+(rng()-.5)*14,r:17+rng()*7,kind:i%3});
 }
 const small=pool.filter(f=>f.small);
 const species=[target];while(species.length<profile.limit&&small.length)species.push(small[Math.floor(rng()*small.length)]);
 for(const [i,d] of species.entries()){
  let p=null;for(let tries=0;tries<100;tries++){
   const q={x:150+rng()*450,y:26+rng()*(NET_HEIGHT-52)};
   if(obstacles.every(o=>dist(q,o)>o.r+22)&&fish.every(o=>dist(q,o)>28)){p=q;break;}
  }
  if(!p){for(let y=25;y<NET_HEIGHT-20&&!p;y+=20)for(let x=130;x<NET_WIDTH-20;x+=20){const q={x,y};if(obstacles.every(o=>dist(q,o)>o.r+22)&&fish.every(o=>dist(q,o)>28)){p=q;break;}}}
  if(!p)break;
  const angle=rng()*Math.PI*2,difficulty=clamp(d.difficulty??1,1,10);
  fish.push({...p,species:d,angle,turn:.5+rng(),speed:48+difficulty*13,r:i===0?13:10,primary:i===0,caught:false,dwell:0});
 }
 return {profile,net,obstacles,fish,caught:[],hp:profile.health,time:profile.duration,hit:0,contacts:new Set(),elapsed:0,done:null,rng};
}
export function stepNetRound(s,dt,input={}){
 if(s.done)return s.done;
 dt=clamp(dt||0,0,.05);s.elapsed+=dt;s.time=Math.max(0,s.time-dt);s.hit=Math.max(0,s.hit-dt);
 const n=s.net,p=s.profile;let x=input.x||0,y=input.y||0;
 if(input.target){const dx=input.target.x-n.x,dy=input.target.y-n.y,d=Math.hypot(dx,dy);x=dx/Math.max(25,d);y=dy/Math.max(25,d);}
 const length=Math.max(1,Math.hypot(x,y)),a=1-Math.exp(-p.response*dt);
 n.vx+=(x/length*p.speed-n.vx)*a;n.vy+=(y/length*p.speed-n.vy)*a;
 n.x=clamp(n.x+n.vx*dt,p.radius,NET_WIDTH-p.radius);n.y=clamp(n.y+n.vy*dt,p.radius,NET_HEIGHT-p.radius);
 const contacts=new Set();
 for(const [i,o] of s.obstacles.entries()){
  const d=dist(n,o),r=o.r+p.radius-5;if(d>=r)continue;
  contacts.add(i);
  if(!s.contacts.has(i)&&s.hit<=0){s.hp=Math.max(0,s.hp-1);s.hit=.7;}
  // Push against solid obstacles rather than allowing the net through them.
  const dx=d>.001?(n.x-o.x)/d:1,dy=d>.001?(n.y-o.y)/d:0;
  n.x=clamp(o.x+dx*r,p.radius,NET_WIDTH-p.radius);n.y=clamp(o.y+dy*r,p.radius,NET_HEIGHT-p.radius);
  const inward=n.vx*dx+n.vy*dy;if(inward<0){n.vx-=inward*dx;n.vy-=inward*dy;}
 }
 s.contacts=contacts;
 if(s.hp<=0)return s.done="broken";
 for(const f of s.fish){
  if(f.caught)continue;
  f.turn-=dt;if(f.turn<=0){f.angle+=(s.rng()-.5)*2.3;f.turn=.45+s.rng()*1.15;}
  const vx=Math.cos(f.angle)*f.speed,vy=Math.sin(f.angle)*f.speed;
  f.x+=vx*dt;f.y+=vy*dt;
  if(f.x<f.r||f.x>NET_WIDTH-f.r){f.x=clamp(f.x,f.r,NET_WIDTH-f.r);f.angle=Math.PI-f.angle;}
  if(f.y<f.r||f.y>NET_HEIGHT-f.r){f.y=clamp(f.y,f.r,NET_HEIGHT-f.r);f.angle=-f.angle;}
  for(const o of s.obstacles){
   const d=dist(f,o),r=f.r+o.r;if(d>=r)continue;
   const dx=d>.001?(f.x-o.x)/d:1,dy=d>.001?(f.y-o.y)/d:0;
   f.x=clamp(o.x+dx*r,f.r,NET_WIDTH-f.r);f.y=clamp(o.y+dy*r,f.r,NET_HEIGHT-f.r);
   if(Math.cos(f.angle)*dx+Math.sin(f.angle)*dy<0)f.angle=Math.atan2(dy,dx)+(s.rng()-.5)*1.3;
  }
  // A fish needs to be inside the mesh, not just graze the rim.
  f.dwell=dist(n,f)<=p.radius-f.r*.55?f.dwell+dt:0;
  if(f.dwell>=.09){f.caught=true;s.caught.push(f.species);}
 }
 if(s.fish.every(f=>f.caught))return s.done="caught";
 if(s.time<=0)return s.done="timeout";
 return null;
}
export function drawNetRound(ctx,s){
 const W=NET_WIDTH,H=NET_HEIGHT,{net:n,profile:p}=s;
 ctx.clearRect(0,0,W,H);
 const water=ctx.createLinearGradient(0,0,0,H);water.addColorStop(0,"#17677b");water.addColorStop(1,"#103b50");ctx.fillStyle=water;ctx.fillRect(0,0,W,H);
 ctx.lineWidth=1.5;for(let i=0;i<12;i++){ctx.beginPath();ctx.strokeStyle="#c1f8ff18";const y=18+i*31;for(let x=0;x<=W;x+=8){const z=y+Math.sin(x*.033+s.elapsed*.9+i)*5;x?ctx.lineTo(x,z):ctx.moveTo(x,z);}ctx.stroke();}
 for(const o of s.obstacles){
  ctx.save();ctx.translate(o.x,o.y);ctx.fillStyle="#081f3488";ctx.beginPath();ctx.ellipse(3,5,o.r+3,o.r*.76,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=["#647e87","#866746","#5d8b70"][o.kind];ctx.strokeStyle=["#b2c7ca","#b39169","#9dcf85"][o.kind];ctx.lineWidth=2;ctx.beginPath();
  for(let j=0;j<8;j++){const a=j*Math.PI/4,r=o.r*(j%2?.76:1);j?ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r):ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);}ctx.closePath();ctx.fill();ctx.stroke();
  ctx.strokeStyle="#fff2c655";ctx.beginPath();ctx.moveTo(-o.r*.5,-o.r*.2);ctx.lineTo(o.r*.25,-o.r*.55);ctx.stroke();ctx.restore();
 }
 for(const f of s.fish){
  if(f.caught)continue;
  const texture=fishTexture(f.species.raw),r=f.r;
  // An external gold ring identifies the main catch without repainting its skin.
  if(f.primary){ctx.beginPath();ctx.arc(f.x,f.y,r+5,0,Math.PI*2);ctx.strokeStyle="#ffd67c";ctx.lineWidth=1.5;ctx.stroke();}
  ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.angle);
  if(texture)ctx.drawImage(texture,-r*1.65,-r,r*3.3,r*2);
  else{ctx.fillStyle="#a5c8c9";ctx.beginPath();ctx.ellipse(0,0,r,r*.55,0,0,Math.PI*2);ctx.fill();}
  ctx.restore();
 }
 ctx.save();ctx.translate(n.x,n.y);
 ctx.strokeStyle="#d3aa73";ctx.lineWidth=8;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(0,p.radius-2);ctx.lineTo(0,p.radius+35);ctx.stroke();
 ctx.beginPath();ctx.arc(0,0,p.radius,0,Math.PI*2);ctx.fillStyle="#b3f7f522";ctx.fill();ctx.save();ctx.clip();ctx.strokeStyle="#c3efe97a";ctx.lineWidth=1;
 for(let i=-p.radius;i<=p.radius;i+=9){ctx.beginPath();ctx.moveTo(i,-p.radius);ctx.lineTo(i,p.radius);ctx.stroke();ctx.beginPath();ctx.moveTo(-p.radius,i);ctx.lineTo(p.radius,i);ctx.stroke();}ctx.restore();
 ctx.beginPath();ctx.arc(0,0,p.radius,0,Math.PI*2);ctx.strokeStyle=s.hit>0?"#ff7770":"#f6e6b0";ctx.lineWidth=4;ctx.stroke();ctx.restore();
}
