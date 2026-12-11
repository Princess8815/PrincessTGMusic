// Arcade bowling uses the standalone game's SI-unit physics and regulation scoring.
import {makeRack,release,step,LENGTH,WIDTH} from "../../script/bowling-physics.mjs";
import {nextRoll,scoreFrames,rollSymbols} from "../../script/bowling-core.mjs";
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const BOWL_SCALE=.50;
export const BOWL_LANE_SPACING=.94;
export function createBowling(){return {frames:Array.from({length:10},()=>[]),frame:0,score:0,position:0,angle:0,power:.72,hook:0,phase:"aim",pins:makeRack(),ball:null,elapsed:0,carry:0,done:false,lastPins:0};}
export function aimBowling(s,x,y,dt){if(s.phase!=="aim")return;s.position=clamp(s.position+x*65*dt,-100,100);s.power=clamp(s.power-y*.55*dt,.25,1);}
export function launchBowling(s){if(s.phase!=="aim")return;const dy=160,ms=clamp(160/(.3+s.power*1.05),75,300);s.ball=release(s.position,s.angle*160,dy,ms);s.ball.spin=s.hook*12;s.phase="roll";s.elapsed=0;s.carry=0;s.before=s.pins.filter(p=>p.standing).length;}
export function tickBowling(s,dt){if(s.phase==="done"||s.phase==="aim")return;s.elapsed+=dt;if(s.phase==="roll"){s.carry+=dt;while(s.carry>=1/240){step(s.ball,s.pins,1/240);s.carry-=1/240;}if(s.ball.z>21.2||s.elapsed>10||Math.hypot(s.ball.vx,s.ball.vz)<.15){s.phase="settle";s.elapsed=0;}return;}
 if(s.phase==="settle"){s.carry+=dt;while(s.carry>=1/240){step(null,s.pins,1/240);s.carry-=1/240;}if(s.elapsed<.85)return;const n=clamp(s.before-s.pins.filter(p=>p.standing).length,0,s.before);s.lastPins=n;const result=nextRoll(s.frames,s.frame,n);s.frame=result.frame;s.score=scoreFrames(s.frames).total;s.reset=result.reset;s.done=result.done;s.phase="sweep";s.elapsed=0;return;}
 if(s.phase==="sweep"&&s.elapsed>1.15){s.pins=s.reset?makeRack():s.pins.filter(p=>p.standing);s.ball=null;s.phase=s.done?"done":"aim";s.elapsed=0;}
}
export function bowlingScoreboard(s){const scored=scoreFrames(s.frames);return s.frames.map((f,i)=>({label:i+1,rolls:rollSymbols(f,i).join(" "),total:scored.frames[i].total}));}
