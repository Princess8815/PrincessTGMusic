// Bat Matriarch: ranged sonic waves and a telegraphed, stationary magic blast.
export const SONIC_RANGE=12,BLAST_MAX_HIT=30,BLAST_CHARGE_MS=2800,BLAST_TURN_RATE=.52;
export const BLAST_LOCK_MS=540,BLAST_RECOVERY_MS=1050,BLAST_HALF_WIDTH=.65,WAVE_HALF_WIDTH=.48;
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const isSonicBat=e=>e.modelId==="bat_matriarch"&&e.boss;
export function turnSonicAngle(current,target,dt){const delta=wrap(target-current),limit=BLAST_TURN_RATE*dt;return wrap(current+Math.max(-limit,Math.min(limit,delta)));}
export function sonicBlastHit(origin,p,heading,tile,range=SONIC_RANGE*tile){const dx=p.x-origin.x,dy=p.y-origin.y,along=dx*Math.cos(heading)+dy*Math.sin(heading),side=Math.abs(-dx*Math.sin(heading)+dy*Math.cos(heading));return along>=0&&along<=range&&side<=tile*BLAST_HALF_WIDTH+(p.radius??10);}
function rayLength(scene,e,heading,canOccupy){
 const t=scene.tileSize,range=SONIC_RANGE*t,step=t*.15,dx=Math.cos(heading),dy=Math.sin(heading);let last=0;
 for(let i=1;i<=Math.ceil(range/step);i++){
  const d=Math.min(range,i*step);
  if(!canOccupy(scene,e.x+dx*d,e.y+dy*d,1,{allowWater:true}))break;
  last=d;
 }
 return last;
}
export function clearSonic(scene,e){delete e.sonicCast;delete e.sonicBlastAt;delete e.sonicWaveAt;delete e.sonicRecoverUntil;if(scene.sonicEffects)scene.sonicEffects=scene.sonicEffects.filter(h=>h.owner!==e.id);}
function add(scene,e,h){(scene.sonicEffects??=[]).push({owner:e.id,...h});}
export function tickSonicBat(g,e,time,dt,canOccupy,profile,damage,random=Math.random){
 const scene=g.scene,p=g.player,t=scene.tileSize,d=Math.hypot(p.x-e.x,p.y-e.y),range=SONIC_RANGE*t;
 if(e.sonicCast){
  const c=e.sonicCast;
  // Track slightly faster, then commit the lane before release so one decisive sidestep works.
  const trackingDt=Math.max(0,Math.min(dt,(c.lockAt-(time-dt*1000))/1000));
  if(trackingDt>0){const next=turnSonicAngle(c.angle,angle(e,p),trackingDt);if(next!==c.angle){c.angle=next;c.length=rayLength(scene,e,next,canOccupy);}}
  e.facingAngle=c.angle;
  if(time<c.until)return true;
  delete e.sonicCast;e.sonicBlastAt=time+9500;e.sonicWaveAt=time+2200;e.sonicRecoverUntil=time+BLAST_RECOVERY_MS;
  add(scene,e,{kind:"blast",x:e.x,y:e.y,angle:c.angle,length:c.length,start:time,until:time+340});
  g.audio.playEffect("sonic-blast");if(c.length>0&&sonicBlastHit(e,p,c.angle,t,c.length))damage(1+Math.floor(random()*BLAST_MAX_HIT),"magic");return true;
 }
 // Let players counterattack an overextended Matriarch before she starts repositioning.
 if(time<e.sonicRecoverUntil)return true;
 e.sonicBlastAt??=time+4200;e.sonicWaveAt??=time+1100;
 if(d<=range&&time>=e.sonicBlastAt){
  const heading=Number.isFinite(e.facingAngle)?e.facingAngle:angle(e,p),until=time+BLAST_CHARGE_MS;
  e.sonicCast={start:time,until,lockAt:until-BLAST_LOCK_MS,angle:heading,length:rayLength(scene,e,heading,canOccupy)};
  g.notify("Bat Matriarch charges Sonic Blast! Get out of the marked lane!");g.audio.playEffect("sonic-charge");return true;
 }
 if(d<=range&&time>=e.sonicWaveAt){const heading=angle(e,p),length=rayLength(scene,e,heading,canOccupy);e.sonicWaveAt=time+Math.max(1800,e.def.cooldown??2600);e.facingAngle=heading;add(scene,e,{kind:"wave",x:e.x,y:e.y,angle:heading,length,travel:0,start:time,until:time+2200,damage:Math.max(1,Math.min(12,e.def.maxHit+3))});g.audio.playEffect("sonic-wave");}
 return false;
}
export function tickSonicEffects(g,time,dt,canOccupy,damage,random=Math.random){
 const scene=g.scene,p=g.player,t=scene.tileSize;
 for(const h of [...scene.sonicEffects??[]]){const owner=scene.enemies?.find(e=>e.id===h.owner&&e.hp>0&&e.alert),remove=()=>{scene.sonicEffects=scene.sonicEffects.filter(v=>v!==h);};
  if(!owner||time>=h.until){remove();continue;}if(h.kind!=="wave")continue;
  const old=h.travel;h.travel=Math.min(h.length,h.travel+t*7*dt);const dx=p.x-h.x,dy=p.y-h.y,along=dx*Math.cos(h.angle)+dy*Math.sin(h.angle),side=Math.abs(-dx*Math.sin(h.angle)+dy*Math.cos(h.angle));
  if(along>=old-(p.radius??10)&&along<=h.travel+(p.radius??10)&&side<=t*WAVE_HALF_WIDTH+(p.radius??10)){remove();if(damage(1+Math.floor(random()*h.damage),"ranged"))return true;}else if(h.travel>=h.length)remove();
 }return false;
}
