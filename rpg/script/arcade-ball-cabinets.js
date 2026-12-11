// Shared world-space shot mechanics for real arcade cabinet geometry.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const isBallCabinet=id=>id==="skee"||id==="hoops";
export const SKEE_RINGS=[{x:0,z:-1.22,r:.105,score:50},{x:0,z:-1.22,r:.23,score:40},{x:0,z:-1.22,r:.36,score:30},{x:0,z:-1.22,r:.49,score:20},{x:-.55,z:-1.54,r:.10,score:100},{x:.55,z:-1.54,r:.10,score:100}];
export const HOOP={x:0,y:1.34,z:-1.18,r:.18};
export const SKEE_TILT=Math.atan2(1.04,1.22);
export const skeeHeight=z=>z>-.48?.43+.15*clamp((1.48-z)/1.96,0,1):.58+1.04*clamp((-.48-z)/1.22,0,1);
export function skeePoints(x,z){for(const ring of SKEE_RINGS.slice(4))if(Math.hypot(x-ring.x,(z-ring.z)/Math.cos(SKEE_TILT))<=ring.r)return ring.score;for(const ring of SKEE_RINGS.slice(0,4))if(Math.hypot(x-ring.x,(z-ring.z)/Math.cos(SKEE_TILT))<=ring.r)return ring.score;return Math.abs(x)<.69&&z<-.48&&z>-1.71?10:0;}
export function ballAim(id,aim,W,H){return id==="skee"?{x:clamp((aim.x/W-.5)*1.45,-.70,.70),z:-1.65+clamp(aim.y/H,0,1)*1.04}:{x:clamp((aim.x/W-.5)*1.28,-.64,.64),z:HOOP.z+(aim.y/H-.5)*.90};}
export function initBallCabinet(s,id,aim,W,H){s.arcadeBall={x:0,y:id==="skee"?skeeHeight(1.18)+.066:.76,z:1.18};s.flight=null;s.lastShot=null;s.cool=0;aim.x=W/2;aim.y=H/2;}
export function launchCabinetBall(s,id,aim,W,H){if(s.flight||s.cool>0||s.shots>=(id==="skee"?9:10))return false;const target=ballAim(id,aim,W,H);s.shots++;s.flight={t:0,target,from:{...s.arcadeBall},duration:id==="skee"?1.15:1.0,scored:false};return true;}
export function tickCabinetBall(s,id,dt){const f=s.flight;if(!f)return false;f.t+=dt;const q=clamp(f.t/f.duration,0,1),a=f.from,b=f.target;let points=0;
 if(id==="skee"){const r=clamp(q/.48,0,1),jump=clamp((q-.48)/.52,0,1);const z=q<.48?a.z+(-.48-a.z)*r:-.48+(b.z+.48)*jump,x=a.x+(b.x-a.x)*q;
 s.arcadeBall={x,y:skeeHeight(z)+.07+Math.sin(Math.PI*jump)*.22,z};if(q===1)points=skeePoints(b.x,b.z);
 }else{const y=a.y+(HOOP.y-a.y)*q+4.0*q*(1-q);s.arcadeBall={x:a.x+(b.x-a.x)*q,y,z:a.z+(b.z-a.z)*q};if(q===1)points=Math.hypot(b.x-HOOP.x,b.z-HOOP.z)<=HOOP.r-.065?20:0;}
 if(q===1&&!f.scored){f.scored=true;s.score+=points;s.lastShot=points;}
 if(f.t<f.duration+.42){if(q===1){const fall=f.t-f.duration;s.arcadeBall.y-=fall*1.6;}return false;}
 s.flight=null;s.arcadeBall={x:0,y:id==="skee"?skeeHeight(1.18)+.066:.76,z:1.18};s.cool=.12;return s.shots>=(id==="skee"?9:10);
}
