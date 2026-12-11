// One fixed-speed circuit, one stop per coin, one narrow jackpot lamp.
export const LIGHT_COUNT=72,LIGHT_SPEED=24,LIGHT_ATTEMPTS=1,LIGHT_LIMIT=45,LIGHT_JACKPOT=100;
export const lightIndex=time=>Math.floor(Math.max(0,time)*LIGHT_SPEED)%LIGHT_COUNT;
export function lightReward(index){return index===0?LIGHT_JACKPOT:1;}
export function currentLight(s){return s.lightStop!=null?s.lightStop:lightIndex(s.time);}
export function stopLight(s){
 if(s.shots>=LIGHT_ATTEMPTS||s.time>=LIGHT_LIMIT||s.cool>0||!Number.isInteger(s.lightShown))return false;
 const index=s.lightShown;if(index<0||index>=LIGHT_COUNT)return false;
 s.lightStop=index;s.lightPoints=lightReward(index);s.lightHoldUntil=s.time+.65;s.cool=.65;s.shots++;s.score+=s.lightPoints;return true;
}
export function lightDisplay(canvas,s,finished=false){
 const c=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
 c.fillStyle="#220e14";c.fillRect(0,0,w,h);c.strokeStyle="#b89b62";c.lineWidth=5;c.strokeRect(3,3,w-6,h-6);
 const label=(value,y,size,color)=>{c.fillStyle=color;c.font="bold "+size+"px monospace";c.textAlign="center";c.textBaseline="middle";c.fillText(value,w/2,y,w-18);};
 if(!s){label("JACKPOT",h*.14,28,"#ffe190");label(String(LIGHT_JACKPOT),h*.43,82,"#ff4f54");label("INSERT COIN TO PLAY",h*.79,25,"#ffe190");return;}
 const stopped=s.lightStop!=null;
 label(stopped?"TICKETS WON":"JACKPOT",h*.13,24,"#ffcbb9");label(String(stopped?s.score:LIGHT_JACKPOT),h*.43,82,"#ff4f54");
 label(stopped?(s.score===LIGHT_JACKPOT?"JACKPOT!":"TRY AGAIN"):finished?"TIME UP":"STOP ON GOLD",h*.76,28,"#ffe074");
}
