import {createBowling,tickBowling,launchBowling} from "./arcade-bowling.js";
import {faceNpcMotion} from "./npcs.js";
import {arcadeScore} from "./village-arcade.js";
// Rotate the original hall 180 degrees around its center. All world and physics coordinates use this frame.
export const HALL={count:12,first:3.1,spacing:2.35,foul:30.5,scale:1,playerLane:5};
export const hallX=x=>34-x,hallZ=z=>74-z;
export const laneX=i=>hallX(HALL.first+i*HALL.spacing);
export function hallObjects(){
 const objects=[{id:"bowling-hall",type:"bowling-hall",x:15,y:36,label:"Starlight Lanes"},
 {id:"bowling-cashier",type:"bowling-cashier",x:1.85,y:50.7,label:"Bowling Cashier"},
 {id:"bowling-cashier-npc",type:"npc",name:"Penny",x:1,y:50.7,homeX:1,homeY:50.7,skin:"#eac4a9",gills:"#cc8f78",facing:"right"}];
 for(let i=0;i<HALL.count;i++){const x=HALL.first+i*HALL.spacing;objects.push({id:"bowling-rack-"+i,type:"bowling-rack",lane:i,label:"Lane "+(i+1)+" Ball Return",x:x+.65-.5,y:45.1});if([1,3,7,9,11].includes(i))objects.push({id:"bowler-"+i,type:"npc",npcMotion:"scripted",name:["","Bubbles","","Coral","","","","Finley","","Pebble","","Splash"][i],x:x-.5,y:44.2,homeX:x-.5,homeY:44.2,skin:["#f2b0ce","#a6d7f3","#c8dfa7"][i%3],gills:"#d088ae",facing:"up"});}
 for(let i=0;i<5;i++)objects.push({id:"bowling-seat-"+i,type:"bowling-seat",x:12.5+i*4.0,y:49,label:"Bowling Table"});
 return objects.map(o=>({...o,x:hallX(o.x+.5)-.5,y:hallZ(o.y+.5)-.5,...(o.homeX!=null?{homeX:hallX(o.homeX+.5)-.5,homeY:hallZ(o.homeY+.5)-.5}:{}),...(o.facing?{facing:({up:"down",down:"up",left:"right",right:"left"}[o.facing]??o.facing)}:{})}));
}
export const BALL_WEIGHTS=[6,8,10,12,14,16];
export const ballColor=weight=>[0xe67e97,0x39a6b0,0x5b8bd8,0x7956c0,0xe1a34d,0x384e79][Math.max(0,BALL_WEIGHTS.indexOf(weight))];
export const RETURN_SECONDS=1.4;
export function advanceBallReturn(r,dt){if(r.weight&&r.returnAge!=null&&!r.holding&&r.s.phase==="aim")r.returnAge=Math.min(RETURN_SECONDS,r.returnAge+dt);}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function bowlingCheckIn(g){
 if(document.querySelector("dialog[open]"))return;
 const scene=g.scene,d=document.createElement("dialog");d.id="bowling-reception-dialog";d.style.cssText="width:min(360px,90vw);padding:22px;background:#182b3a;color:#f5f1e7;border:1px solid #bfa36f;border-radius:12px";
 const title=document.createElement("h2"),desc=document.createElement("p"),actions=document.createElement("div");actions.style.cssText="display:grid;gap:8px";d.append(title,desc,actions);
 const button=(label,fn)=>{const b=document.createElement("button");b.textContent=label;b.style.cssText="padding:12px;width:100%";b.onclick=fn;actions.append(b);return b;};
 const close=()=>d.close();
 const screen=(heading,message)=>{title.textContent=heading;desc.textContent=message;actions.replaceChildren();};
 const assign=()=>{const lane=HALL.playerLane;screen("Lane "+(lane+1),"Penny: You're assigned lane "+(lane+1)+". One game costs 1 Village Coin. Pick up a ball at your lane's return.");
 const ok=button("OK",()=>{if(g.scene!==scene||g.hallBowling){close();return;}if(g.inventory.capacityFor("range_ticket")<1){desc.textContent="Make room for arcade tickets at the deposit chest.";return;}if(!g.inventory.exchange([{id:"coin",quantity:1}],[])){desc.textContent="You need 1 Village Coin to bowl.";return;}
 const s=createBowling(),p=g.player;g.hallBowling={scene,lane,s,holding:false,vx:0,vz:0,oldSheath:true,weight:null,returnAge:null,lastX:p.x,lastY:p.y};scene.hallSession=g.hallBowling;delete (scene.hallLastScores??={})[lane];close();g.notify("Penny: Lane "+(lane+1)+" is ready. Pick up a ball at the return.");void g.saves?.save();});button("Back",home);ok.focus();};
 const home=()=>{screen("Starlight Lanes Reception",g.hallBowling?"Your lane is "+(g.hallBowling.lane+1)+".":"Penny: Welcome! What would you like to do?");if(g.hallBowling){button("Return to lane "+(g.hallBowling.lane+1),close).focus();if(g.hallBowling.s.phase==="aim"&&!g.hallBowling.holding)button("Change ball weight",()=>{close();openBallWeights(g);});}else button("Bowling · 1 Village Coin",assign).focus();button("Close",close);};
 d.addEventListener("close",()=>{d.remove();g.clearKeys();g.canvas?.focus({preventScroll:true});});g.clearKeys();g.desktopMouse?.release();document.body.append(d);home();d.showModal();actions.querySelector("button")?.focus();
}
export function openBallWeights(g){
 const r=g.hallBowling;if(!r||r.holding||r.s.phase!=="aim"||document.querySelector("dialog[open]"))return;
 const d=document.createElement("dialog");d.id="bowling-weight-dialog";d.style.cssText="width:min(370px,90vw);padding:20px;background:#182b3a;color:white;border:1px solid #bfa36f;border-radius:12px";
 const h=document.createElement("h2");h.textContent="Choose a bowling ball";const info=document.createElement("p");info.textContent="Select a house ball to load onto your lane's return. Heavier balls carry more momentum, lighter balls are easier to release quickly.";d.append(h,info);
 const buttons=document.createElement("div");buttons.style.cssText="display:grid;grid-template-columns:1fr 1fr;gap:8px";d.append(buttons);
 for(const weight of BALL_WEIGHTS){const b=document.createElement("button");b.style.cssText="padding:12px";b.textContent=weight+" lb"+(weight===r.weight?" (current)":"");const dot=document.createElement("span");dot.style.cssText="display:inline-block;width:15px;height:15px;border-radius:50%;margin-right:8px;background:#"+ballColor(weight).toString(16).padStart(6,"0");b.prepend(dot);b.onclick=()=>{if(g.hallBowling!==r||r.s.phase!=="aim"||r.holding){d.close();return;}r.weight=weight;r.returnAge=0;d.close();g.notify(weight+" lb ball is coming up the return.");};buttons.append(b);}
 const cancel=document.createElement("button");cancel.textContent="Back";cancel.style.cssText="width:100%;margin-top:10px";cancel.onclick=()=>d.close();d.append(cancel);d.addEventListener("close",()=>{d.remove();g.clearKeys();g.canvas?.focus({preventScroll:true});});g.clearKeys();g.desktopMouse?.release();document.body.append(d);d.showModal();buttons.querySelector("button")?.focus();
}
export function bowlingRack(g,o){
 const r=g.hallBowling;if(!r){g.notify("Check in at the bowling cashier first.");return;}
 if(o.lane!==r.lane){g.notify("Your assigned lane is "+(r.lane+1)+".");return;}
 if(r.s.phase!=="aim"){g.notify("Wait for the pinsetter to finish.");return;}
 if(r.holding){bowlingDrop(g);return;}
 if(!r.weight){openBallWeights(g);return;}
 if((r.returnAge??0)<RETURN_SECONDS){g.notify("Your ball is still returning.");return;}
 r.holding=true;r.lastX=g.player.x;r.lastY=g.player.y;g.player.bowlingBall=r.weight;g.player.weaponSheathed=true;g.combat.stop();r.vx=r.vz=0;g.notify("Walk toward the foul line and press RT to bowl. B returns the ball.");
}
export function bowlingDrop(g){const r=g.hallBowling;if(!r?.holding)return false;r.holding=false;r.returnAge=RETURN_SECONDS;delete g.player.bowlingBall;g.player.weaponSheathed=r.oldSheath;g.notify("Ball returned to the rack.");return true;}
export function bowlingThrow(g){
 const r=g.hallBowling;if(!r?.holding)return false;const p=g.player,t=g.scene.tileSize,x=p.x/t,z=p.y/t,c=laneX(r.lane);
 if(Math.abs(x-c)>.52||z>HALL.foul-.04||z<HALL.foul-1.65){g.notify("Walk up to your lane's foul line before releasing.");return true;}
 const s=r.s;s.position=clamp((c-x)/.00405,-100,100);s.power=clamp(r.vz/3.3,.28,1);s.angle=clamp(r.vx*.36,-.85,.85);s.hook=clamp(r.vx*.55,-1,1);launchBowling(s);s.ball.mass=(r.weight??12)*.45359237;s.ball.vz=clamp((3.7+r.vz*1.10)*Math.sqrt(12/(r.weight??12)),3.0,12);s.ball.vx=clamp(r.vx*.48,-.9,.9);s.ball.spin=s.hook*12;r.holding=false;r.returnAge=null;delete p.bowlingBall;p.weaponSheathed=r.oldSheath;g.audio.playEffect("arcade-roll");return true;
}
export function endHallBowling(g){const r=g.hallBowling;if(!r)return;delete g.player.bowlingBall;g.player.weaponSheathed=r.oldSheath;r.scene.hallSession=null;g.hallBowling=null;}
export function tickHallBowling(g,dt){
 tickNpcBowlers(g.scene,dt,g);
 const r=g.hallBowling;if(!r)return;if(g.scene!==r.scene||g.dying||g.sleeping||g.developer?.active){endHallBowling(g);return;}
 const p=g.player,t=g.scene.tileSize,dx=(p.x-r.lastX)/t/Math.max(.001,dt),dz=(p.y-r.lastY)/t/Math.max(.001,dt);r.lastX=p.x;r.lastY=p.y;
 if(r.holding&&dt>0){const a=Math.min(1,dt*9);r.vx+=(-dx-r.vx)*a;r.vz+=(Math.max(0,dz)-r.vz)*a;}
 const previous=r.s.phase;tickBowling(r.s,dt);if(previous==="settle"&&r.s.phase==="sweep")g.audio?.playEffect(r.s.lastPins>0?"arcade-pins":"arcade-lose");if(previous!=="aim"&&r.s.phase==="aim")r.returnAge=0;advanceBallReturn(r,dt);g.scene.hallSession=r;
 if(r.s.phase==="done"){g.audio?.playEffect("arcade-end");const score=r.s.score,tickets=Math.max(1,Math.floor(score/20));arcadeScore(g,"bowling",score,tickets);g.notify("Penny: "+score+" points! "+tickets+" tickets earned.");(g.scene.hallLastScores??={})[r.lane]=r.s;g.scene.hallSession=null;endHallBowling(g);return;}

}
export function bowlingBar(g){
 const menu=[["bowling_soda",2],["bowling_pretzel",3],["bowling_nachos",4]];
 const d=document.createElement("dialog");d.style.cssText="background:#202940;color:white;padding:20px;border:1px solid #d5b077;border-radius:12px";const h=document.createElement("h2");h.textContent="Starlight Snack Bar";d.append(h);for(const [id,cost] of menu){const b=document.createElement("button");b.style.cssText="display:block;margin:8px 0";b.textContent=g.world.items[id].name+" · "+cost+" Village Coins";b.onclick=()=>{if(g.inventory.exchange([{id:"coin",quantity:cost}],[{id,quantity:1}])){g.notify("Enjoy your snack!");void g.saves?.save();}else g.notify("Not enough coins or inventory space.");};d.append(b);}const close=document.createElement("button");close.textContent="Close";close.onclick=()=>d.close();d.append(close);d.addEventListener("close",()=>d.remove());g.clearKeys();document.body.append(d);d.showModal();
}
export function registerBowlingFood(items){for(const [id,name,icon] of [["bowling_soda","Fizzy Berry Soda","🥤"],["bowling_pretzel","Warm Pretzel","🥨"],["bowling_nachos","Cheesy Nachos","🧀"]])items[id]={name,icon,category:"Food",maxStack:20,stackLimit:20,heal:3,restoreStamina:id==="bowling_soda"?8:4,healing:3,description:"A snack from Starlight Lanes."};}

// Each NPC plays regulation ten-frame games with the same pin physics and scoring as the player.
export const NPC_BOWLERS={1:{accuracy:.12,speed:7.0},3:{accuracy:.08,speed:8.1},7:{accuracy:.045,speed:8.8},9:{accuracy:.16,speed:6.6},11:{accuracy:.095,speed:7.6}};
function npcShot(q,profile){
 const s=q.s,standing=s.pins.filter(p=>p.standing),first=s.frames[s.frame]?.length===0;
 const target=standing.length===10&&first?{x:.13,z:18.288}:standing.slice().sort((a,b)=>a.z-b.z||Math.abs(a.x)-Math.abs(b.x))[0]??{x:0,z:18.288};
 const start=clamp(target.x*.55,-.35,.35),aim=target.x+(Math.random()*2-1)*profile.accuracy,velocity=profile.speed+(Math.random()-.5)*1.2;
 s.position=start/.00405;s.power=.75;s.angle=0;s.hook=0;launchBowling(s);
 s.ball.mass=q.weight*.45359237;s.ball.vz=velocity;s.ball.vx=(aim-start)/Math.max(1,target.z)*velocity;s.ball.spin=(Math.random()-.5)*.6;
}
export function tickNpcBowlers(scene,dt,g){
 if(!scene?.arcade||!scene.objects.some(o=>o.type==="bowling-hall")||g.paused()||g.developer?.active||dt<=0)return;
 const games=scene.hallNpcGames??={};
 for(const [key,profile] of Object.entries(NPC_BOWLERS)){const i=Number(key),npc=scene.objects.find(o=>o.id==="bowler-"+i);if(!npc)continue;
 const q=games[i]??={s:createBowling(),name:npc.name,wait:1+i*.29,walk:0,weight:BALL_WEIGHTS[i%BALL_WEIGHTS.length],returnAge:RETURN_SECONDS,completedGames:0};const s=q.s;q.name=npc.name;
 const rackX=laneX(i)-.10,rackZ=hallZ(45.6)-.22,lineZ=HALL.foul-.18;
 const pose=(x,z,facing,moving,holding=false)=>{const dx=x-.5-npc.x,dz=z-.5-npc.y;npc.x=x-.5;npc.y=z-.5;faceNpcMotion(npc,dx,dz,moving&&Math.hypot(dx,dz)>1e-6,facing);npc.bowlingBall=holding?q.weight:false;};
 if(s.phase==="done"){
  if(q.finalHold==null){q.finalHold=12;q.completedGames++;q.lastScore=s.score;q.best=Math.max(q.best??0,s.score);}
  q.finalHold-=dt;pose(rackX,rackZ,"down",false);
  if(q.finalHold<=0){q.s=createBowling();q.wait=2+i*.1;q.returnAge=0;q.walk=0;q.finalHold=null;}continue;
 }
 if(s.phase==="aim"){
  advanceBallReturn(q,dt);q.wait=Math.max(0,q.wait-dt);
  if(q.returnAge<RETURN_SECONDS||q.wait>0){pose(rackX,rackZ,"down",false);continue;}
  q.walk=Math.min(1,q.walk+dt/1.15);const f=q.walk;
  pose(rackX+(laneX(i)-rackX)*Math.min(1,f*2),rackZ+(lineZ-rackZ)*f,"down",true,true);
  if(f>=1){npcShot(q,profile);q.returnAge=null;q.walk=0;q.retreat=0;q.wait=1.5+Math.random()*2.0;pose(laneX(i),lineZ,"down",false);}continue;
 }
 const previous=s.phase;tickBowling(s,dt);
 q.retreat=Math.min(1,(q.retreat??0)+dt/1.3);const f=q.retreat;
 pose(laneX(i)+(rackX-laneX(i))*f,lineZ+(rackZ-lineZ)*f,f<1?"up":"down",f<1);
 if(previous!=="aim"&&s.phase==="aim")q.returnAge=0;
 }
}
