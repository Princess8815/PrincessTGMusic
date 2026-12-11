// Physical shots: position, launch angle and power. No destination selection.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),G=9.8;
export const isBallCabinet=id=>id==="skee"||id==="hoops";
export const SKEE_RINGS=[{x:0,z:-1.39,r:.105,score:50},{x:0,z:-1.30,r:.23,score:40},{x:0,z:-1.21,r:.36,score:30},{x:0,z:-1.12,r:.49,score:20},{x:-.55,z:-1.54,r:.10,score:100},{x:.55,z:-1.54,r:.10,score:100}];
export const SKEE_CUPS=[{x:0,z:-1.39,r:.082,score:50},{x:0,z:-1.235,r:.078,score:40},{x:0,z:-1.075,r:.078,score:30},{x:0,z:-.915,r:.078,score:20},{x:0,z:-.755,r:.078,score:10},{x:-.55,z:-1.54,r:.085,score:100},{x:.55,z:-1.54,r:.085,score:100}];
export const HOOP={x:0,y:1.50,z:-1.18,r:.18};
export const SKEE_TILT=Math.atan2(1.04,1.22),SKEE_SCALE=.86;
export const skeeHeight=z=>z>-.48?.43+.15*clamp((1.48-z)/1.96,0,1):.58+1.04*clamp((-.48-z)/1.22,0,1);
export function skeePoints(x,z){for(const cup of SKEE_CUPS)if(Math.hypot(x-cup.x,(z-cup.z)/Math.cos(SKEE_TILT))<=cup.r)return cup.score;for(const ring of [...SKEE_RINGS.slice(4),...SKEE_RINGS.slice(0,4)])if(Math.hypot(x-ring.x,(z-ring.z)/Math.cos(SKEE_TILT))<=ring.r)return ring.score;return Math.abs(x)<.69&&z<-.48&&z>-1.71?10:0;}
const origin=(id,x=0)=>({x,y:id==="skee"?skeeHeight(1.18)+.066:.80,z:1.18});
export function initBallCabinet(s,id,aim,W,H){s.arcadeBall=origin(id);s.flight=null;s.lastShot=null;s.cool=0;s.shotStage=0;s.shotPosition=0;s.shotAngle=0;s.shotPower=.55;aim.x=W/2;aim.y=H/2;}
export function adjustCabinetShot(s,id,value,dt,absolute=false){
 if(!s||s.flight)return;value=clamp(value,-1,1);
 const fields=["shotPosition","shotAngle","shotPower"],limits=[[-.55,.55],[-24,24],[.08,1]],rates=[.65,32,.65],i=s.shotStage??0,[lo,hi]=limits[i],k=fields[i];
 s[k]=absolute?lo+(value+1)/2*(hi-lo):clamp(s[k]+value*dt*rates[i],lo,hi);
 s.arcadeBall=origin(id,s.shotPosition);
}
export function cabinetShotStatus(s){if(s.flight)return "Ball in play";return ["POSITION "+Math.round(s.shotPosition*100)+" cm","ANGLE "+s.shotAngle.toFixed(1)+"°","POWER "+Math.round(s.shotPower*100)+"%"][s.shotStage];}
export function launchCabinetBall(s,id){
 if(s.flight||s.cool>0||s.shots>=(id==="skee"?9:10))return false;
 if(s.shotStage<2){s.shotStage++;return false;}
 const a=s.shotAngle*Math.PI/180,p=s.shotPower,speed=id==="skee"?1.5+3.7*p:3.4+5.3*p,angle=id==="skee"?0:55*Math.PI/180,v=speed*Math.cos(angle);
 s.arcadeBall=origin(id,s.shotPosition);s.shots++;s.flight={t:0,mode:id==="skee"?"roll":"air",vx:Math.sin(a)*v,vz:-Math.cos(a)*v,vy:speed*Math.sin(angle),scored:false,settle:0};return true;
}
function scoreShot(s,f,points){if(f.scored)return;f.scored=true;f.mode="return";f.settle=0;s.score+=points;s.lastShot=points;}
function advance(s,id,dt){const f=s.flight,b=s.arcadeBall;f.t+=dt;
 if(f.mode==="return"){f.settle+=dt;b.y-=dt*1.5;b.z+=dt*.4;return;}
 const old={...b};
 if(f.mode==="roll"){f.vz*=Math.exp(-.20*dt);f.vx*=Math.exp(-.20*dt);b.x+=f.vx*dt;b.z+=f.vz*dt;b.y=skeeHeight(b.z)+.066;
 if(Math.abs(b.x)>.64){b.x=Math.sign(b.x)*.64;f.vx*=-.55;}
 if(b.z<=-.48){if(Math.abs(f.vz)<1.65){scoreShot(s,f,0);return;}b.z=-.48;b.y=skeeHeight(b.z)+.068;f.mode="air";f.vy=-f.vz*1.55;}else if(f.t>5||Math.abs(f.vz)<.25)scoreShot(s,f,0);return;}
 f.vy-=G*dt;b.x+=f.vx*dt;b.y+=f.vy*dt;b.z+=f.vz*dt;
 if(Math.abs(b.x)>.66){b.x=Math.sign(b.x)*.66;f.vx*=-.45;}
 if(id==="skee"){const floor=skeeHeight(b.z)+.066;if(b.z< -1.70){scoreShot(s,f,10);return;}if(b.y<=floor&&b.z<-.48){scoreShot(s,f,skeePoints(b.x,b.z));return;}if(b.y<.32||f.t>6)scoreShot(s,f,0);}
 else{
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
