// L3 tap toggles the weapon; hold starts sprinting without changing sheath preference.
export const L3_SPRINT_MS=180;
export function l3Press(since=null,now,held,started,combo=false){
 if(combo)return {since:null,sheath:false,sprint:false};
 if(!held)return {since:null,sheath:since!==null&&now-since<L3_SPRINT_MS,sprint:false};
 if(since===null&&!started)return {since:null,sheath:false,sprint:false};
 const start=since??now;
 return {since:start,sheath:false,sprint:now-start>=L3_SPRINT_MS};
}

export function wheelChoice(x,y,staff){
 if(Math.hypot(x,y)<.38)return null;
 if(Math.abs(x)>Math.abs(y))return x>0?"calculator":"chat";
 return y<0?"wiki":staff?"admin":"close";
}
