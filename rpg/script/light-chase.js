// Physical 24-position redemption ring. Position zero is the gold jackpot.
export const LIGHT_COUNT=24,LIGHT_SPEED=13,LIGHT_ATTEMPTS=5,LIGHT_LIMIT=45;
export const lightIndex=time=>Math.floor(Math.max(0,time)*LIGHT_SPEED)%LIGHT_COUNT;
export function lightReward(index){const d=Math.min(index,LIGHT_COUNT-index);return d===0?100:d===1?30:10;}
export function currentLight(s){return s.lightStop!=null&&(s.time<(s.lightHoldUntil??0)||s.shots>=LIGHT_ATTEMPTS||s.time>=LIGHT_LIMIT)?s.lightStop:lightIndex(s.time);}
export function stopLight(s){
 if(s.shots>=LIGHT_ATTEMPTS||s.time>=LIGHT_LIMIT||s.cool>0)return false;
 // Score the actual last rendered lamp, not a later simulation tick.
 const index=Number.isInteger(s.lightShown)?s.lightShown:currentLight(s);
 const points=lightReward(index);s.lightStop=index;s.lightPoints=points;s.lightHoldUntil=s.time+.65;s.cool=.65;s.shots++;s.score+=points;return true;
}
export function lightDisplay(canvas,s,finished=false){
 const c=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
 c.fillStyle="#101522";c.fillRect(0,0,w,h);c.strokeStyle="#b89b62";c.lineWidth=5;c.strokeRect(3,3,w-6,h-6);
 const label=(value,y,size,color)=>{c.fillStyle=color;c.font="bold "+size+"px monospace";c.textAlign="center";c.textBaseline="middle";c.fillText(value,w/2,y,w-18);};
 if(!s){label("LIGHT CHASE",h*.19,32,"#83efff");label("INSERT COIN",h*.48,36,"#ffe190");label("TO PLAY · 1 COIN",h*.77,24,"#fff");return;}
 label("SCORE",h*.13,24,"#ffcbb9");label(String(s.score).padStart(3,"0"),h*.39,70,"#ff4f54");
 const hold=s.lightStop!=null&&s.time<s.lightHoldUntil;
 label(finished?"TICKETS "+Math.max(1,Math.floor(s.score/10)):hold?(s.lightPoints===100?"JACKPOT!":"+"+s.lightPoints):"STOP THE LIGHT",h*.70,27,hold?"#ffe074":"#83efff");
 label(finished?"A: AGAIN":"STOPS "+s.shots+"/"+LIGHT_ATTEMPTS,h*.9,20,"#fff");
}
