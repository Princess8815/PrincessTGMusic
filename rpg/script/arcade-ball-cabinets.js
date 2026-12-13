// Physical shots: position, launch angle and power. No destination selection.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),G=9.8;
export const isBallCabinet=id=>id==="skee"||id==="hoops";
export const SKEE_RINGS=[{x:0,z:-1.40,r:.105,score:50},{x:0,z:-1.337,r:.23,score:40},{x:0,z:-1.272,r:.36,score:30},{x:0,z:-1.207,r:.49,score:20},{x:-.55,z:-1.54,r:.10,score:100},{x:.55,z:-1.54,r:.10,score:100}];
export const SKEE_CUPS=[{x:0,z:-1.40,r:.082,score:50},{x:0,z:-1.257,r:.078,score:40},{x:0,z:-1.125,r:.078,score:30},{x:0,z:-.993,r:.078,score:20},{x:0,z:-.861,r:.078,score:10},{x:-.55,z:-1.54,r:.085,score:100},{x:.55,z:-1.54,r:.085,score:100}];
export const HOOP={x:0,y:1.50,z:-1.18,r:.18};
export const HOOP_SECONDS=60,HOOP_BALL_R=.075,HOOP_RIM_R=.019,HOOP_SHOT_INTERVAL=.34;
export const hoopSeconds=s=>Math.max(0,Math.ceil(s.hoopRemaining??HOOP_SECONDS));
export function hoopSpread(attack){const level=Number(attack??1);return 1-.77*Math.min(1,Math.max(0,Math.log1p(Math.max(0,level-1))/Math.log(99)));}
export const SKEE_TILT=Math.atan2(1.04,1.22),SKEE_SCALE=.67;
// Flat carpet lane feeds into a smooth quadratic launch ramp. Target plate is a separate incline.
export const SKEE_LIP=-.48,SKEE_R=.051,SKEE_BACK=-1.69,SKEE_ROOF=2.09;
export const skeeHeight=z=>z>=SKEE_LIP?.43+.15*clamp((-.28-z)/.20,0,1)**2:.58+1.04*clamp((SKEE_LIP-z)/1.22,0,1);
const laneSlope=z=>-1.5*clamp((-.28-z)/.20,0,1);
export const SKEE_RAIL=.665-SKEE_R/SKEE_SCALE;
export function skeePoints(x,z){for(const cup of SKEE_CUPS)if(Math.hypot(x-cup.x,(z-cup.z)/(Math.cos(SKEE_TILT)*SKEE_SCALE))<=cup.r)return cup.score;for(const ring of [...SKEE_RINGS.slice(4),...SKEE_RINGS.slice(0,4)])if(Math.hypot(x-ring.x,(z-ring.z)/(Math.cos(SKEE_TILT)*SKEE_SCALE))<=ring.r)return ring.score;return Math.abs(x)<.69&&z<-.48&&z>-1.71?10:0;}
const origin=(id,x=0)=>({x,y:id==="skee"?skeeHeight(1.18)+SKEE_R:.80,z:1.18});
export function initBallCabinet(s,id,aim,W,H){s.arcadeBall=origin(id);s.flight=null;s.lastShot=null;s.cool=0;s.shotStage=0;s.shotPosition=0;s.shotAngle=0;s.shotPower=.55;aim.x=W/2;aim.y=H/2;if(id==="hoops"){s.hoopRemaining=HOOP_SECONDS;s.hoopBalls=[];s.hoopSerial=0;s.hoopAttack=1;}}
export function adjustCabinetShot(s,id,value,dt,absolute=false){
 if(!s)return;value=clamp(value,-1,1);
 if(id==="hoops"){if(s.hoopRemaining<=0)return;s.shotPosition=absolute?value*.55:clamp(s.shotPosition+value*dt*.95,-.55,.55);s.arcadeBall=origin(id,s.shotPosition);return;}
 if(s.flight||s.cool>0)return;
 const fields=["shotPosition","shotAngle","shotPower"],limits=[[-.55,.55],[-24,24],[.08,1]],rates=[.65,32,.65],i=s.shotStage??0,[lo,hi]=limits[i],k=fields[i];
 s[k]=absolute?lo+(value+1)/2*(hi-lo):clamp(s[k]+value*dt*rates[i],lo,hi);
 s.arcadeBall=origin(id,s.shotPosition);
}
export function cabinetShotStatus(s){if(s.flight)return "Ball in play";return ["Set position","Set angle","Set power"][s.shotStage];}
export function launchCabinetBall(s,id,random=Math.random){
 if(id==="hoops")return shootHoop(s,random);
 if(s.flight||s.cool>0||s.shots>=(id==="skee"?9:10))return false;
 if(s.shotStage<2){s.shotStage++;s.cool=.20;return false;}
 // Skee-ball is a skill game: the chosen release is the actual release.
 const a=s.shotAngle*Math.PI/180,p=clamp(s.shotPower,.08,1),v=.85+5.2*p,angle=0,speed=v;
 s.arcadeBall=origin(id,s.shotPosition);s.shots++;s.flight={t:0,stepCarry:0,mode:id==="skee"?"roll":"air",vx:Math.sin(a)*v,vz:-Math.cos(a)*v,vy:speed*Math.sin(angle),scored:false,settle:0};return true;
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
// Basketball uses independent flying balls. Accuracy affects release velocity, never a success roll.
function shootHoop(s,random){
 if(s.hoopRemaining<=0||s.cool>0||s.hoopBalls.length>=18)return false;
 const p=origin("hoops",s.shotPosition),spread=hoopSpread(s.hoopAttack);
 // Aim generally at the hoop; a small, persistent release bias and random scatter make misses physical.
 const jitter=()=>random()+random()+random()-1.5;
 const flightTime=.91,tx=HOOP.x+(s.shotPosition*.17)+jitter()*.32*spread,tz=HOOP.z+jitter()*.35*spread;
 const vx=(tx-p.x)/flightTime,vz=(tz-p.z)/flightTime,vy=(HOOP.y-p.y+.5*G*flightTime**2)/flightTime+jitter()*.31*spread;
 s.hoopBalls.push({...p,id:++s.hoopSerial,vx,vy,vz,age:0,scored:false,passed:false,rimHits:0,spin:0});s.shots++;s.cool=HOOP_SHOT_INTERVAL;return true;
}
// Sphere against the actual circular metal rim: closest point on the torus centerline.
export function collideHoopRim(b){
 const dx=b.x-HOOP.x,dz=b.z-HOOP.z,rad=Math.hypot(dx,dz);if(rad<1e-8)return false;
 const cx=HOOP.x+dx/rad*HOOP.r,cz=HOOP.z+dz/rad*HOOP.r;
 const x=b.x-cx,y=b.y-HOOP.y,z=b.z-cz,dist=Math.hypot(x,y,z),r=HOOP_BALL_R+HOOP_RIM_R;
 if(dist>=r||dist<1e-8)return false;
 const nx=x/dist,ny=y/dist,nz=z/dist,over=r-dist+.0001,vn=b.vx*nx+b.vy*ny+b.vz*nz;
 b.x+=nx*over;b.y+=ny*over;b.z+=nz*over;
 if(vn<0){b.vx=(b.vx-1.62*vn*nx)*.96;b.vy=(b.vy-1.62*vn*ny)*.96;b.vz=(b.vz-1.62*vn*nz)*.96;b.rimHits=(b.rimHits??0)+1;return true;}return false;
}
function advanceHoop(s,b,dt){
 const old={x:b.x,y:b.y,z:b.z};b.age+=dt;b.vy-=G*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.spin+=Math.hypot(b.vx,b.vz)*dt/HOOP_BALL_R;
 const side=.72-HOOP_BALL_R;if(Math.abs(b.x)>side){b.x=Math.sign(b.x)*side;b.vx=-Math.sign(b.x)*Math.abs(b.vx)*.63;}
 // Backboard front face is at z=-1.47 in the cabinet model.
 const board=-1.47+HOOP_BALL_R;if(b.z<board&&b.y>1.03&&b.y<2.10){b.z=board;b.vz=Math.abs(b.vz)*.66;b.vy*=.96;b.vx*=.94;}
 const back=-1.61+HOOP_BALL_R;if(b.z<back){b.z=back;b.vz=Math.abs(b.vz)*.48;}
 const roof=2.15+Math.max(0,-.30-b.z)/1.32*.12+.13*(1-(b.x/.775)**2)-HOOP_BALL_R;
 if(b.z<-.30&&b.y>roof){b.y=roof;b.vy=-Math.abs(b.vy)*.45;}
 collideHoopRim(b);
 if(!b.scored&&old.y>=HOOP.y&&b.y<HOOP.y&&b.vy<0){const t=(old.y-HOOP.y)/(old.y-b.y),x=old.x+(b.x-old.x)*t,z=old.z+(b.z-old.z)*t;if(Math.hypot(x-HOOP.x,z-HOOP.z)<HOOP.r-HOOP_BALL_R-HOOP_RIM_R){b.scored=true;s.score+=20;s.lastShot=20;b.vx*=.55;b.vz*=.55;}}
 // The return slope rolls balls back toward the front trough, even after a miss.
 const floor=.43+.24*clamp((1.48-b.z)/2.98,0,1)+HOOP_BALL_R;
 if(b.y<floor){b.y=floor;if(b.vy<-.55){b.vy=-b.vy*.37;b.vx*=.78;b.vz*=.78;}else{b.vy=0;b.vx*=Math.exp(-2*dt);b.vz+=G*.0805*dt;b.vz*=Math.exp(-.45*dt);}}
 if(b.z>=1.47||b.age>6){if(!b.scored)s.lastShot=0;return false;}return true;
}
function collideHoopBalls(balls){
 const min=2*HOOP_BALL_R;
 for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){const a=balls[i],b=balls[j],x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,d=Math.hypot(x,y,z);if(d>=min||d<1e-7)continue;const nx=x/d,ny=y/d,nz=z/d,q=(min-d)/2;a.x-=nx*q;a.y-=ny*q;a.z-=nz*q;b.x+=nx*q;b.y+=ny*q;b.z+=nz*q;const v=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny+(a.vz-b.vz)*nz;if(v>0){const impulse=v*.78;a.vx-=impulse*nx;a.vy-=impulse*ny;a.vz-=impulse*nz;b.vx+=impulse*nx;b.vy+=impulse*ny;b.vz+=impulse*nz;}}
}
function tickHoops(s,dt,elapsed){s.hoopRemaining=Math.max(0,s.hoopRemaining-elapsed);let remain=Math.min(.25,Math.max(0,dt));while(remain>1e-7){const h=Math.min(1/180,remain);s.hoopBalls=s.hoopBalls.filter(b=>advanceHoop(s,b,h));collideHoopBalls(s.hoopBalls);remain-=h;}return s.hoopRemaining<=0&&!s.hoopBalls.length;}
export function tickCabinetBall(s,id,dt,elapsed=dt){if(id==="hoops")return tickHoops(s,dt,elapsed);if(!s.flight)return false;
 // Carry the sub-frame remainder so a low or uneven refresh rate cannot
 // change the collision steps for an otherwise identical roll.
 const h=1/120,f=s.flight;f.stepCarry=(f.stepCarry??0)+Math.min(.12,Math.max(0,dt));
 while(f.stepCarry+1e-9>=h){advanceSkee(s,h);f.stepCarry=Math.max(0,f.stepCarry-h);}
 if(s.flight.mode!=="return"||s.flight.settle<.65)return false;
 s.flight=null;s.shotPosition=0;s.shotAngle=0;s.shotPower=.55;s.arcadeBall=origin(id);s.shotStage=0;s.cool=.12;return s.shots>=9;
}
