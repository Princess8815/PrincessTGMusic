// Pinsetter sequence in simulation seconds; physics timestep remains 240 Hz.
export const PINSETTER_DURATION=8;
const mix=(a,b,t)=>a+(b-a)*Math.max(0,Math.min(1,t));
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
// A completed frame (or fresh rack for a tenth-frame bonus) clears every old pin.
export function clearsRackAfterRoll(frame,rolls){
 const n=rolls.length;
 if(frame<9)return n>=2||(n===1&&rolls[0]===10);
 if(n===1)return rolls[0]===10;
 if(n===2)return rolls[0]!==10||rolls[1]===10;
 return n>=3;
}
export function preserveStandingPins(clearRack,standingMask,targetMask){return !clearRack&&(standingMask&1023)===(targetMask&1023);}
export function pinsetterPose(t,liftStanding=true){
 const gateY=t<.75?mix(.92,.135,smooth(t/.75)):t<5.05?.135:mix(.135,.92,smooth((t-5.05)/.45));
 const z=t<2.75?17.85:t<4.65?mix(17.85,20.52,smooth((t-2.75)/1.9)):t<5.5?20.52:t<6.2?mix(20.52,17.85,smooth((t-5.5)/.7)):17.85;
 const table=t<.75?.94:t<1.65?mix(.94,.31,smooth((t-.75)/.9)):t<1.9?.31:t<2.75?mix(.31,.94,smooth((t-1.9)/.85)):t<6.2?.94:t<7.05?mix(.94,.31,smooth((t-6.2)/.85)):t<7.3?.31:mix(.31,.94,smooth((t-7.3)/.7));
 return {gateY,z,table,grip:t>=1.65&&t<7.3&&(liftStanding||t>=5.05)};
}
// A ground roll can rebound slightly, but never vault a pin. Gutters remain free.
export function ballVerticalCorrection(p,v,radius,width,deckEnd){
 if(p.z>deckEnd||Math.abs(p.x)>width/2+.025)return null;
 const ceiling=radius+.014;
 if(p.y<=ceiling&&v.y<=.18)return null;
 return {y:Math.min(p.y,ceiling),vy:Math.min(v.y,p.y>=ceiling?0:.18)};
}
