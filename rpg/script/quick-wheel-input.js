export const WHEEL_HOLD_MS=500;
// Hotbar stays on a quick tap. Cancel any in-flight press when leaving play.
export function quickWheelPress(since=null,now,held,started){
 if(!held){
  if(since===null)return {since:null,action:null};
  return {since:null,action:now-since>=WHEEL_HOLD_MS?"wheel":"hotbar"};
 }
 if(since===null&&!started)return {since:null,action:null};
 const start=since??now;
 return now-start>=WHEEL_HOLD_MS?{since:null,action:"wheel"}:{since:start,action:null};
}

export function wheelChoice(x,y,staff){
 if(Math.hypot(x,y)<.38)return null;
 if(Math.abs(x)>Math.abs(y))return x>0?"calculator":"chat";
 return y<0?"wiki":staff?"admin":"close";
}
