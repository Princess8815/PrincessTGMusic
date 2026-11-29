// Shared combat/renderer geometry. Time is the active combat clock in milliseconds.
export const SLAM_RADIUS=52;
export const IMPACT_MS=480;
export function slamPose(j,time){
 const q=Math.max(0,Math.min(1,(time-j.start)/(j.land-j.start)));
 const flight=Math.max(0,Math.min(1,(q-.14)/.86));
 const travel=flight*flight*(3-2*flight);
 const height=145*Math.sin(Math.PI*flight);
 const crouch=q<.14?Math.sin(q/.14*Math.PI/2):0;
 const stretch=flight>0?Math.sin(Math.PI*flight):0;
 const shadowProgress=Math.min(1,q/.88);
 return {x:j.fromX+(j.x-j.fromX)*travel,y:j.fromY+(j.y-j.fromY)*travel,height,
   sx:1+.23*crouch-.13*stretch,sy:1-.28*crouch+.20*stretch,
   shadowRadius:12+(SLAM_RADIUS-12)*shadowProgress,progress:q};
}
export function slamHits(player,j){return Math.hypot(player.x-j.x,player.y-j.y)<=SLAM_RADIUS;}
