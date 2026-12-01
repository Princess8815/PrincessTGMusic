// SI units: lane length 18.29 m, width 1.054 m, 12-inch pin spacing.
export const WIDTH=1.054,LENGTH=18.288,BALL_RADIUS=.108,PIN_RADIUS=.0605;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function makeRack(){return Array.from({length:4},(_,r)=>Array.from({length:r+1},(_,i)=>({x:(i-r/2)*.3048,z:LENGTH+r*.3048*Math.sqrt(3)/2,vx:0,vz:0,mass:1.55,r:PIN_RADIUS,standing:true,tilt:0,angle:0}))).flat();}
export function release(position,dx,dy,ms){
 const angle=clamp(dx/Math.max(18,dy)*.13,-.20,.20),speed=clamp(3.5+Math.hypot(dx,dy)/Math.max(40,ms)*6,4,11);
 return {x:position*.00405,z:0,vx:Math.sin(angle)*speed,vz:Math.cos(angle)*speed,mass:6.8,r:BALL_RADIUS,spin:clamp(dx/Math.max(18,dy)*15,-12,12),gutter:false,rotation:0};
}
function impact(a,b){
 let dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),min=a.r+b.r;
 if(d>=min||d<1e-8)return;
 const nx=dx/d,nz=dz/d,invA=1/a.mass,invB=1/b.mass,sum=invA+invB,over=min-d;
 a.x-=nx*over*invA/sum;a.z-=nz*over*invA/sum;b.x+=nx*over*invB/sum;b.z+=nz*over*invB/sum;
 const closing=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;if(closing<=0)return;
 const impulse=1.48*closing/sum;
 a.vx-=impulse*nx*invA;a.vz-=impulse*nz*invA;b.vx+=impulse*nx*invB;b.vz+=impulse*nz*invB;
 for(const p of [a,b])if("standing" in p&&p.standing&&impulse>.48){p.standing=false;p.angle=Math.atan2(p.vx,p.vz);}
}
export function step(ball,pins,dt){
 if(ball){
  const b=ball,speed=Math.hypot(b.vx,b.vz),dry=clamp((b.z-11)/6,0,1),friction=.035+dry*.14;
  if(!b.gutter){b.vx+=b.spin*dry*.012*dt;b.spin*=Math.exp(-(.15+dry)*dt);const factor=Math.max(0,1-friction*9.81*dt/Math.max(.01,speed));b.vx*=factor;b.vz*=factor;}
  b.x+=b.vx*dt;b.z+=b.vz*dt;b.rotation+=speed*dt/BALL_RADIUS;
  if(!b.gutter&&Math.abs(b.x)>WIDTH/2){b.gutter=true;b.x=Math.sign(b.x)*.66;b.vx=0;}
  if(!b.gutter)for(const p of pins)impact(b,p);
 }
 for(const p of pins){
  if(!p.standing){p.tilt=Math.min(1,p.tilt+dt*5);p.r=PIN_RADIUS+p.tilt*.035;}
  p.x+=p.vx*dt;p.z+=p.vz*dt;const damp=Math.exp(-(p.standing?8:2.3)*dt);p.vx*=damp;p.vz*=damp;
  if(p.standing&&Math.abs(p.x)>WIDTH/2){p.standing=false;p.angle=Math.atan2(p.vx,p.vz);}
 }
 for(let i=0;i<pins.length;i++)for(let j=i+1;j<pins.length;j++)impact(pins[i],pins[j]);
}
