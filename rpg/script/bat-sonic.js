// Bat Matriarch: ranged sonic waves and a telegraphed, stationary magic blast.
export const SONIC_RANGE=12,BLAST_MAX_HIT=30,BLAST_CHARGE_MS=2800,BLAST_TURN_RATE=.42;
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const isSonicBat=e=>e.modelId==="bat_matriarch"&&e.boss;
export function turnSonicAngle(current,target,dt){const delta=wrap(target-current),limit=BLAST_TURN_RATE*dt;return wrap(current+Math.max(-limit,Math.min(limit,delta)));}
export function sonicBlastHit(origin,p,heading,tile,range=SONIC_RANGE*tile){const dx=p.x-origin.x,dy=p.y-origin.y,along=dx*Math.cos(heading)+dy*Math.sin(heading),side=Math.abs(-dx*Math.sin(heading)+dy*Math.cos(heading));return along>=0&&along<=range&&side<=tile*.65+(p.radius??10);}
function rayLength(scene,e,heading,canOccupy){const t=scene.tileSize;let length=0;for(let d=t*.15;d<=SONIC_RANGE*t;d+=t*.15){if(!canOccupy(scene,e.x+Math.cos(heading)*d,e.y+Math.sin(heading)*d,1,{allowWater:true}))break;length=d;}return Math.min(SONIC_RANGE*t,length+t*.15);}
export function clearSonic(scene,e){delete e.sonicCast;delete e.sonicBlastAt;delete e.sonicWaveAt;if(scene.sonicEffects)scene.sonicEffects=scene.sonicEffects.filter(h=>h.owner!==e.id);}
function add(scene,e,h){(scene.sonicEffects??=[]).push({owner:e.id,...h});}
export function tickSonicBat(g,e,time,dt,canOccupy,profile,damage,random=Math.random){
 const scene=g.scene,p=g.player,t=scene.tileSize,d=Math.hypot(p.x-e.x,p.y-e.y),range=SONIC_RANGE*t;
 if(e.sonicCast){const c=e.sonicCast;e.facingAngle=turnSonicAngle(c.angle,angle(e,p),dt);c.angle=e.facingAngle;
  if(time<c.until)return true;
  delete e.sonicCast;e.sonicBlastAt=time+9500;e.sonicWaveAt=time+2200;
  const length=rayLength(scene,e,c.angle,canOccupy);add(scene,e,{kind:"blast",x:e.x,y:e.y,angle:c.angle,length,start:time,until:time+550});
  g.audio.playEffect("sonic-blast");if(sonicBlastHit(e,p,c.angle,t,length))damage(1+Math.floor(random()*BLAST_MAX_HIT),"magic");return true;
 }
 e.sonicBlastAt??=time+4200;e.sonicWaveAt??=time+1100;
 if(d<=range&&time>=e.sonicBlastAt){e.sonicCast={start:time,until:time+BLAST_CHARGE_MS,angle:Number.isFinite(e.facingAngle)?e.facingAngle:angle(e,p)};g.notify("Bat Matriarch charges Sonic Blast! Circle around her!");g.audio.playEffect("sonic-charge");return true;}
 if(d<=range&&time>=e.sonicWaveAt){const heading=angle(e,p),length=rayLength(scene,e,heading,canOccupy);e.sonicWaveAt=time+Math.max(1800,e.def.cooldown??2600);e.facingAngle=heading;add(scene,e,{kind:"wave",x:e.x,y:e.y,angle:heading,length,travel:0,start:time,until:time+2200,damage:Math.max(1,Math.min(12,e.def.maxHit+3))});g.audio.playEffect("sonic-wave");}
 return false;
}
export function tickSonicEffects(g,time,dt,canOccupy,damage,random=Math.random){
 const scene=g.scene,p=g.player,t=scene.tileSize;
 for(const h of [...scene.sonicEffects??[]]){const owner=scene.enemies?.find(e=>e.id===h.owner&&e.hp>0&&e.alert),remove=()=>{scene.sonicEffects=scene.sonicEffects.filter(v=>v!==h);};
  if(!owner||time>=h.until){remove();continue;}if(h.kind!=="wave")continue;
  const old=h.travel;h.travel=Math.min(h.length,h.travel+t*7*dt);const dx=p.x-h.x,dy=p.y-h.y,along=dx*Math.cos(h.angle)+dy*Math.sin(h.angle),side=Math.abs(-dx*Math.sin(h.angle)+dy*Math.cos(h.angle));
  if(along>=old-(p.radius??10)&&along<=h.travel+(p.radius??10)&&side<=t*.48+(p.radius??10)){remove();if(damage(1+Math.floor(random()*h.damage),"ranged"))return true;}else if(h.travel>=h.length)remove();
 }return false;
}
