// Physical shots: position, launch angle and power. No destination selection.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),G=9.8;
export const isBallCabinet=id=>id==="skee"||id==="hoops";
export const SKEE_RINGS=[{x:0,z:-1.40,r:.105,score:50},{x:0,z:-1.337,r:.23,score:40},{x:0,z:-1.272,r:.36,score:30},{x:0,z:-1.207,r:.49,score:20},{x:-.55,z:-1.54,r:.10,score:100},{x:.55,z:-1.54,r:.10,score:100}];
export const SKEE_CUPS=[{x:0,z:-1.40,r:.082,score:50},{x:0,z:-1.257,r:.078,score:40},{x:0,z:-1.125,r:.078,score:30},{x:0,z:-.993,r:.078,score:20},{x:0,z:-.861,r:.078,score:10},{x:-.55,z:-1.54,r:.085,score:100},{x:.55,z:-1.54,r:.085,score:100}];
export const HOOP={x:0,y:1.50,z:-1.18,r:.18};
export const SKEE_TILT=Math.atan2(1.04,1.22),SKEE_SCALE=.67;
// Flat carpet lane feeds into a smooth quadratic launch ramp. Target plate is a separate incline.
export const SKEE_LIP=-.48,SKEE_R=.051,SKEE_BACK=-1.69,SKEE_ROOF=2.09;
export const skeeHeight=z=>z>=SKEE_LIP?.43+.15*clamp((-.28-z)/.20,0,1)**2:.58+1.04*clamp((SKEE_LIP-z)/1.22,0,1);
const laneSlope=z=>-1.5*clamp((-.28-z)/.20,0,1);
export const SKEE_RAIL=.665-SKEE_R/SKEE_SCALE;
export function skeePoints(x,z){for(const cup of SKEE_CUPS)if(Math.hypot(x-cup.x,(z-cup.z)/(Math.cos(SKEE_TILT)*SKEE_SCALE))<=cup.r)return cup.score;for(const ring of [...SKEE_RINGS.slice(4),...SKEE_RINGS.slice(0,4)])if(Math.hypot(x-ring.x,(z-ring.z)/(Math.cos(SKEE_TILT)*SKEE_SCALE))<=ring.r)return ring.score;return Math.abs(x)<.69&&z<-.48&&z>-1.71?10:0;}
const origin=(id,x=0)=>({x,y:id==="skee"?skeeHeight(1.18)+SKEE_R:.80,z:1.18});
export function initBallCabinet(s,id,aim,W,H){s.arcadeBall=origin(id);s.flight=null;s.lastShot=null;s.cool=0;s.shotStage=0;s.shotPosition=0;s.shotAngle=0;s.shotPower=.55;aim.x=W/2;aim.y=H/2;}
export function adjustCabinetShot(s,id,value,dt,absolute=false){
 if(!s||s.flight||s.cool>0)return;value=clamp(value,-1,1);
 const fields=["shotPosition","shotAngle","shotPower"],limits=[[-.55,.55],[-24,24],[.08,1]],rates=[.65,32,.65],i=s.shotStage??0,[lo,hi]=limits[i],k=fields[i];
 s[k]=absolute?lo+(value+1)/2*(hi-lo):clamp(s[k]+value*dt*rates[i],lo,hi);
 s.arcadeBall=origin(id,s.shotPosition);
}
export function cabinetShotStatus(s){if(s.flight)return "Ball in play";return ["POSITION "+Math.round(s.shotPosition*100)+" cm","ANGLE "+s.shotAngle.toFixed(1)+"°","POWER "+Math.round(s.shotPower*100)+"%"][s.shotStage];}
export function launchCabinetBall(s,id){
 if(s.flight||s.cool>0||s.shots>=(id==="skee"?9:10))return false;
 if(s.shotStage<2){s.shotStage++;s.cool=.20;return false;}
 const a=s.shotAngle*Math.PI/180,p=s.shotPower,speed=id==="skee"?.85+5.2*p:3.4+5.3*p,angle=id==="skee"?0:55*Math.PI/180,v=speed*Math.cos(angle);
 s.arcadeBall=origin(id,s.shotPosition);s.shots++;s.flight={t:0,mode:id==="skee"?"roll":"air",vx:Math.sin(a)*v,vz:-Math.cos(a)*v,vy:speed*Math.sin(angle),scored:false,settle:0};return true;
}
function scoreShot(s,f,points){if(f.scored)return;f.scored=true;f.mode="return";f.settle=0;s.score+=points;s.lastShot=points;}
function skeeWall(b,f){if(Math.abs(b.x)>SKEE_RAIL){b.x=Math.sign(b.x)*SKEE_RAIL;f.vx=-Math.sign(b.x)*Math.abs(f.vx)*.48;}}
function skeeDrain(s,f,points){const cup=SKEE_CUPS.find(p=>p.score===points&& (points!==100||Math.sign(p.x)===Math.sign(s.arcadeBall.x)));if(!cup){scoreShot(s,f,0);return;}f.mode="drain";f.cup=cup;f.drainTime=0;f.vx*=.25;f.vz*=.25;f.vy=0;}
function advanceSkee(s,dt){
 const f=s.flight,b=s.arcadeBall;f.t+=dt;
 if(f.mode==="return"){f.settle+=dt;b.y=Math.max(.18,b.y-dt*1.15);return;}
 if(f.mode==="drain"){
  // The molded scoring channel guides the ball downhill into its own recessed cup.
  // Damped surface motion, not a scripted airborne arc.
  const p=f.cup,dx=p.x-b.x,dz=p.z-b.z,dist=Math.hypot(dx*SKEE_SCALE,dz/Math.cos(SKEE_TILT));
  f.drainTime+=dt;const speed=Math.min(1.25,.26+dist*2.1);
  if(dist<.035||f.drainTime>2.8){b.x=p.x;b.z=p.z;b.y=skeeHeight(p.z)+SKEE_R;scoreShot(s,f,p.score);return;}
  const k=Math.min(1,speed*dt/Math.max(.001,dist));b.x+=dx*k;b.z+=dz*k;b.y=skeeHeight(b.z)+SKEE_R;return;
 }
 if(f.mode==="roll"){
  const slope=laneSlope(b.z),along=-G*slope/(1+slope*slope);f.vz+=along*dt;const drag=Math.exp(-.40*dt);f.vz*=drag;f.vx*=drag;
  b.x+=f.vx*dt/SKEE_SCALE;b.z+=f.vz*dt;b.y=skeeHeight(b.z)+SKEE_R;skeeWall(b,f);
  if(b.z<=SKEE_LIP&&f.vz<0){b.z=SKEE_LIP;b.y=skeeHeight(b.z)+SKEE_R;const tangent=laneSlope(b.z);f.vz/=Math.hypot(1,tangent);f.vy=f.vz*tangent;f.mode="air";}
  else if(b.z>1.45||f.t>6||Math.hypot(f.vx,f.vz)<.08){b.z=Math.min(b.z,1.45);scoreShot(s,f,0);}return;
 }
 const old={...b};f.vy-=G*dt;b.x+=f.vx*dt/SKEE_SCALE;b.y+=f.vy*dt;b.z+=f.vz*dt;skeeWall(b,f);
 // Backstop and protective cover keep even a full-power shot in the machine.
 if(b.z<SKEE_BACK+SKEE_R){b.z=SKEE_BACK+SKEE_R;f.vz=Math.abs(f.vz)*.30;f.vx*=.75;}
 if(b.y>SKEE_ROOF-SKEE_R){b.y=SKEE_ROOF-SKEE_R;f.vy=-Math.abs(f.vy)*.30;}
 const floor=skeeHeight(b.z)+SKEE_R;
 if(b.y<=floor){
  b.y=floor;
  if(b.z<=SKEE_LIP-.035){
   const slope=-Math.tan(SKEE_TILT),ny=1/Math.hypot(1,slope),nz=-slope*ny,vn=f.vy*ny+f.vz*nz;
   if(vn<-.85&&(f.bounces??0)<2){f.vy-=1.22*vn*ny;f.vz-=1.22*vn*nz;f.vx*=.72;f.bounces=(f.bounces??0)+1;}
   else{skeeDrain(s,f,skeePoints(b.x,b.z));}
  }else{f.mode="roll";f.vy=0;f.vz=Math.abs(f.vz)*.65;f.vx*=.65;}
 }
 if(b.z>1.45||f.t>8){b.z=Math.min(b.z,1.45);scoreShot(s,f,0);}
}
function advance(s,id,dt){if(id==="skee"){advanceSkee(s,dt);return;}const f=s.flight,b=s.arcadeBall;f.t+=dt;
 if(f.mode==="return"){f.settle+=dt;b.y-=dt*1.5;b.z+=dt*.4;return;}
 const old={...b};
 f.vy-=G*dt;b.x+=f.vx*dt;b.y+=f.vy*dt;b.z+=f.vz*dt;
 if(Math.abs(b.x)>.66){b.x=Math.sign(b.x)*.66;f.vx*=-.45;}
 {
  // A basket scores only when the falling ball crosses the hoop plane inside the rim.
  if(old.y>=HOOP.y&&b.y<HOOP.y&&f.vy<0){const t=(old.y-HOOP.y)/(old.y-b.y),x=old.x+(b.x-old.x)*t,z=old.z+(b.z-old.z)*t;if(Math.hypot(x-HOOP.x,z-HOOP.z)<=HOOP.r-.075){scoreShot(s,f,20);return;}}
  if(b.z<-.30&&b.y>2.15+(-.30-b.z)/1.32*.12+.13*(1-(b.x/.775)**2)-.075&&f.vy>0){b.y=2.15+(-.30-b.z)/1.32*.12+.13*(1-(b.x/.775)**2)-.075;f.vy=-f.vy*.35;}
  if(b.z< -1.43&&b.y>1.05){b.z=-1.43;f.vz=Math.abs(f.vz)*.48;f.vx*=.82;}
  if(b.y<=.58||b.z>1.65||f.t>5)scoreShot(s,f,0);
 }
}
export function tickCabinetBall(s,id,dt){if(!s.flight)return false;let remaining=Math.min(.12,Math.max(0,dt));while(remaining>1e-7){const h=Math.min(1/120,remaining);advance(s,id,h);remaining-=h;}
 if(s.flight.mode!=="return"||s.flight.settle<.65)return false;
 s.flight=null;s.arcadeBall=origin(id,s.shotPosition);s.shotStage=0;s.cool=.12;return s.shots>=(id==="skee"?9:10);
}
