// One fixed-speed circuit, one stop per coin, one narrow jackpot lamp.
export const LIGHT_COUNT=72,LIGHT_SPEED=24,LIGHT_ATTEMPTS=1,LIGHT_LIMIT=45,LIGHT_JACKPOT=100;
export const lightIndex=time=>Math.floor(Math.max(0,time)*LIGHT_SPEED)%LIGHT_COUNT;
export const jackpotValue=v=>Math.max(100,Math.min(1000,Math.floor(Number(v)||100)));
export function lightReward(index,jackpot=LIGHT_JACKPOT){return index===0?jackpotValue(jackpot):1;}
export function lightPot(g){const root=g.featureState??={};const pot=root.lightChasePot??={amount:100,npcWait:12};pot.amount=jackpotValue(pot.amount);return pot;}
export function settleLightPot(pot,index){const reward=lightReward(index,pot.amount);pot.amount=index===0?100:jackpotValue(pot.amount+1);return reward;}
export function tickLightNpc(g,dt){const w=g.scene;if(!w?.arcade||g.arcadeRun||g.rangeRun||g.developer?.active||g.paused())return;const station=w.objects.find(o=>o.game==="lights");if(!station)return;const pot=lightPot(g);w.lightJackpot=pot.amount;const npc=w.objects.find(o=>o.id==="light-chase-visitor");pot.npcWait=(pot.npcWait??12)-dt;if(npc){const playing=pot.npcWait<=3,tx=playing?station.x:npc.homeX,ty=playing?station.y+2:npc.homeY,dx=tx-npc.x,dy=ty-npc.y,d=Math.hypot(dx,dy),step=Math.min(d,dt*1.5);if(d>.01){npc.x+=dx/d*step;npc.y+=dy/d*step;}npc.npcMoving=d>.05;npc.facing=playing?"up":"left";}if(pot.npcWait<=0){settleLightPot(pot,Math.floor(Math.random()*LIGHT_COUNT));pot.npcWait=12+Math.random()*20;w.lightJackpot=pot.amount;void g.saves?.save();}}
export function currentLight(s){return s.lightStop!=null?s.lightStop:lightIndex(s.time);}
export function stopLight(s){
 if(s.shots>=LIGHT_ATTEMPTS||s.time>=LIGHT_LIMIT||s.cool>0||!Number.isInteger(s.lightShown))return false;
 const index=s.lightShown;if(index<0||index>=LIGHT_COUNT)return false;
 s.lightStop=index;s.lightPoints=lightReward(index,s.jackpot);s.lightHoldUntil=s.time+.65;s.cool=.65;s.shots++;s.score+=s.lightPoints;return true;
}
export function lightDisplay(canvas,s,finished=false,jackpot=100){
 const c=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
 c.fillStyle="#220e14";c.fillRect(0,0,w,h);c.strokeStyle="#b89b62";c.lineWidth=5;c.strokeRect(3,3,w-6,h-6);
 const label=(value,y,size,color)=>{c.fillStyle=color;c.font="bold "+size+"px monospace";c.textAlign="center";c.textBaseline="middle";c.fillText(value,w/2,y,w-18);};
 if(!s){label("JACKPOT",h*.14,28,"#ffe190");label(String(jackpotValue(jackpot)),h*.43,82,"#ff4f54");label("INSERT COIN TO PLAY",h*.79,25,"#ffe190");return;}
 const stopped=s.lightStop!=null;
 label(stopped?"TICKETS WON":"JACKPOT",h*.13,24,"#ffcbb9");label(String(stopped?s.score:jackpotValue(s.jackpot)),h*.43,82,"#ff4f54");
 label(stopped?(s.lightStop===0?"JACKPOT!":"TRY AGAIN"):finished?"TIME UP":"STOP ON GOLD",h*.76,28,"#ffe074");
}
