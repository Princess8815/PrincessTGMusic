// Long-axis air hockey. All coordinates match the portrait playing surface.
export const HOCKEY_WIDTH=440,HOCKEY_HEIGHT=720,HOCKEY_GOAL=140,HOCKEY_RAIL=16;
const W=HOCKEY_WIDTH,H=HOCKEY_HEIGHT,R=HOCKEY_RAIL,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const puck=()=>({x:W/2,y:H/2,r:12,vx:0,vy:0});
export function resetHockey(s,aim){
 s.player={x:W/2,y:H-82,r:27,vx:0,vy:0};s.opponent={x:W/2,y:82,r:27,vx:0,vy:0};
 aim.x=s.player.x;aim.y=s.player.y;s.ball=puck();s.serve=.65;s.serveDirection=1;s.stall=0;s.cornerTime=0;s.hockeyCarry=0;
}
function serve(s,direction){s.ball=puck();s.serve=.65;s.serveDirection=direction;s.stall=0;s.cornerTime=0;}
function moveMallet(m,x,y,speed,dt,lower){
 const minY=lower?H/2+m.r:R+m.r,maxY=lower?H-R-m.r:H/2-m.r;
 x=clamp(x,R+m.r,W-R-m.r);y=clamp(y,minY,maxY);
 const dx=x-m.x,dy=y-m.y,len=Math.hypot(dx,dy),f=Math.min(1,speed*dt/Math.max(.001,len));
 const nx=m.x+dx*f,ny=m.y+dy*f;m.vx=(nx-m.x)/dt;m.vy=(ny-m.y)/dt;m.x=nx;m.y=ny;
}
function contact(b,m){
 let dx=b.x-m.x,dy=b.y-m.y,d=Math.hypot(dx,dy),r=b.r+m.r;
 if(d>=r)return;if(d<.001){dx=0;dy=m.y>H/2?-1:1;d=1;}
 const nx=dx/d,ny=dy/d;b.x=m.x+nx*(r+.04);b.y=m.y+ny*(r+.04);
 const rel=(b.vx-m.vx)*nx+(b.vy-m.vy)*ny;
 if(rel<0){b.vx-=1.88*rel*nx;b.vy-=1.88*rel*ny;}
}
function walls(s){
 const b=s.ball,min=R+b.r,maxX=W-min,maxY=H-min;
 if(b.x<min){b.x=min;b.vx=Math.abs(b.vx)*.94;}
 if(b.x>maxX){b.x=maxX;b.vx=-Math.abs(b.vx)*.94;}
 if(b.y<=min||b.y>=maxY){
  if(Math.abs(b.x-W/2)<HOCKEY_GOAL/2-b.r){const top=b.y<=min;if(top)s.score++;else s.opponentScore++;serve(s,top?-1:1);return true;}
  if(b.y<=min){b.y=min;b.vy=Math.abs(b.vy)*.94;}else{b.y=maxY;b.vy=-Math.abs(b.vy)*.94;}
 }return false;
}
function step(s,aim,dt){
 const p=s.player,o=s.opponent,b=s.ball;
 moveMallet(p,aim.x,aim.y,760,dt,true);
 // Defend the goal, approach from behind the puck when it enters CPU territory.
 const attack=b.y<H*.48&&b.vy<180,tx=attack?b.x+(b.x-W/2)*.10:W/2+(b.x-W/2)*.58,ty=attack?b.y-32:95;
 moveMallet(o,tx,ty,410,dt,false);
 if(s.serve>0){s.serve-=dt;if(s.serve<=0){b.vx=(Math.random()-.5)*150;b.vy=s.serveDirection*260;}return;}
 const ox=b.x,oy=b.y;
 b.x+=b.vx*dt;b.y+=b.vy*dt;if(walls(s))return;
 // Resolve moving striker contacts and rails in alternating order, preventing tunnelling or a corner clamp oscillation.
 for(let i=0;i<3;i++){contact(b,p);contact(b,o);if(walls(s))return;}
 const speed=Math.hypot(b.vx,b.vy);if(speed>1000){b.vx*=1000/speed;b.vy*=1000/speed;}
 const damp=Math.exp(-.055*dt);b.vx*=damp;b.vy*=damp;
 const moved=Math.hypot(b.x-ox,b.y-oy);s.stall=moved<28*dt||speed<35?s.stall+dt:Math.max(0,s.stall-dt*2);
 // Release a pinned or motionless puck without giving either side a point.
 const nearSide=Math.min(b.x,W-b.x)<R+b.r+20,nearEnd=Math.min(b.y,H-b.y)<R+b.r+20;
 s.cornerTime=nearSide&&nearEnd?(s.cornerTime??0)+dt:0;
 if(s.stall>1.15||s.cornerTime>.8){serve(s,b.y<H/2?1:-1);}
}
export function tickHockey(s,aim,dt){s.hockeyCarry+=Math.min(.10,Math.max(0,dt));while(s.hockeyCarry>=1/240&&s.score<7&&s.opponentScore<7){step(s,aim,1/240);s.hockeyCarry-=1/240;}}
