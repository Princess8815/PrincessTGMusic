import {createBowling,tickBowling,launchBowling,bowlingScoreboard} from "./arcade-bowling.js";
import {arcadeScore} from "./village-arcade.js";
// Rotate the original hall 180 degrees around its center. All world and physics coordinates use this frame.
export const HALL={count:12,first:3.1,spacing:2.35,foul:30.5,scale:1,playerLane:5};
export const hallX=x=>34-x,hallZ=z=>74-z;
export const laneX=i=>hallX(HALL.first+i*HALL.spacing);
export function hallObjects(){
 const objects=[{id:"bowling-hall",type:"bowling-hall",x:15,y:36,label:"Starlight Lanes"},
 {id:"bowling-cashier",type:"bowling-cashier",x:5,y:49,label:"Bowling Cashier"},
 {id:"bowling-bar",type:"bowling-bar",x:10,y:49,label:"Snack Bar"},
 {id:"bowling-cashier-npc",type:"npc",name:"Penny",x:5,y:48,skin:"#eac4a9",gills:"#cc8f78",facing:"down"},
 {id:"bowling-bar-npc",type:"npc",name:"Fizz",x:10,y:48,skin:"#a2d8c9",gills:"#6499ba",facing:"down"}];
 for(let i=0;i<HALL.count;i++){const x=HALL.first+i*HALL.spacing;objects.push({id:"bowling-rack-"+i,type:"bowling-rack",lane:i,label:"Lane "+(i+1)+" Ball Return",x:x+.65-.5,y:45.1});if([1,3,7,9,11].includes(i))objects.push({id:"bowler-"+i,type:"npc",name:["","Bubbles","","Coral","","","","Finley","","Pebble","","Splash"][i],x:x-.5,y:44.2,homeX:x-.5,homeY:44.2,skin:["#f2b0ce","#a6d7f3","#c8dfa7"][i%3],gills:"#d088ae",facing:"up"});}
 for(let i=0;i<6;i++)objects.push({id:"bowling-seat-"+i,type:"bowling-seat",x:3.5+i*4.6,y:47,label:"Bowling Seating"});
 return objects.map(o=>({...o,x:hallX(o.x+.5)-.5,y:hallZ(o.y+.5)-.5,...(o.homeX!=null?{homeX:hallX(o.homeX+.5)-.5,homeY:hallZ(o.homeY+.5)-.5}:{}),...(o.facing?{facing:o.facing==="up"?"down":"up"}:{})}));
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function bowlingCheckIn(g){
 if(g.hallBowling){g.notify("Your game is on lane "+(g.hallBowling.lane+1)+". Return to the ball rack.");return;}
 if(g.inventory.capacityFor("range_ticket")<1){g.notify("Make room for tickets at the deposit chest.");return;}
 if(!g.inventory.exchange([{id:"coin",quantity:1}],[])){g.notify("Penny: Bowling costs 1 Village Coin.");return;}
 const lane=HALL.playerLane,s=createBowling(),p=g.player,hud=document.createElement("div");hud.style.cssText="position:fixed;top:4%;left:50%;transform:translateX(-50%);z-index:4990;background:#13273deb;color:white;border:1px solid #70a7bd;border-radius:8px;padding:8px 12px;text-align:center;pointer-events:none;font:13px system-ui";
 document.body.append(hud);g.hallBowling={scene:g.scene,lane,s,hud,holding:false,vx:0,vz:0,oldSheath:p.weaponSheathed,lastX:p.x,lastY:p.y};g.notify("Penny: Lane "+(lane+1)+" is yours! Pick up a ball at the return.");void g.saves?.save();
}
export function bowlingRack(g,o){
 const r=g.hallBowling;if(!r){g.notify("Check in at the bowling cashier first.");return;}
 if(o.lane!==r.lane){g.notify("Your assigned lane is "+(r.lane+1)+".");return;}
 if(r.s.phase!=="aim"){g.notify("Wait for the pinsetter to finish.");return;}
 if(r.holding){bowlingDrop(g);return;}
 r.holding=true;r.lastX=g.player.x;r.lastY=g.player.y;g.player.bowlingBall=true;g.player.weaponSheathed=true;g.combat.stop();r.vx=r.vz=0;g.notify("Walk toward the foul line and press RT to bowl. B returns the ball.");
}
export function bowlingDrop(g){const r=g.hallBowling;if(!r?.holding)return false;r.holding=false;delete g.player.bowlingBall;g.player.weaponSheathed=r.oldSheath;g.notify("Ball returned to the rack.");return true;}
export function bowlingThrow(g){
 const r=g.hallBowling;if(!r?.holding)return false;const p=g.player,t=g.scene.tileSize,x=p.x/t,z=p.y/t,c=laneX(r.lane);
 if(Math.abs(x-c)>.52||z>HALL.foul-.04||z<HALL.foul-1.65){g.notify("Walk up to your lane's foul line before releasing.");return true;}
 const s=r.s;s.position=clamp((c-x)/.00405,-100,100);s.power=clamp(r.vz/3.3,.28,1);s.angle=clamp(r.vx*.36,-.85,.85);s.hook=clamp(r.vx*.55,-1,1);launchBowling(s);s.ball.vz=clamp(3.7+r.vz*1.10,3.7,11);s.ball.vx=clamp(r.vx*.48,-.9,.9);s.ball.spin=s.hook*12;r.holding=false;delete p.bowlingBall;p.weaponSheathed=r.oldSheath;g.audio.playEffect("interact");return true;
}
export function endHallBowling(g){const r=g.hallBowling;if(!r)return;delete g.player.bowlingBall;g.player.weaponSheathed=r.oldSheath;r.hud.remove();r.scene.hallSession=null;g.hallBowling=null;}
export function tickHallBowling(g,dt){
 tickNpcBowlers(g.scene,dt,g);
 const r=g.hallBowling;if(!r)return;if(g.scene!==r.scene||g.dying||g.sleeping||g.developer?.active){endHallBowling(g);return;}
 const p=g.player,t=g.scene.tileSize,dx=(p.x-r.lastX)/t/Math.max(.001,dt),dz=(p.y-r.lastY)/t/Math.max(.001,dt);r.lastX=p.x;r.lastY=p.y;
 if(r.holding&&dt>0){const a=Math.min(1,dt*9);r.vx+=(-dx-r.vx)*a;r.vz+=(Math.max(0,dz)-r.vz)*a;}
 tickBowling(r.s,dt);g.scene.hallSession=r;
 if(r.s.phase==="done"){const score=r.s.score,tickets=Math.max(1,Math.floor(score/20));arcadeScore(g,"bowling",score,tickets);g.notify("Penny: "+score+" points! "+tickets+" tickets earned.");g.scene.hallSession=null;endHallBowling(g);return;}
 const f=bowlingScoreboard(r.s).map(q=>q.label+": "+(q.rolls||"·")+(q.total==null?"":" ("+q.total+")")).join("  |  ");
 const msg="LANE "+(r.lane+1)+" · Frame "+(Math.min(9,r.s.frame)+1)+" · Score "+r.s.score+"\n"+f+"\n"+(r.holding?"Walk forward to build speed · Sideways movement adds hook · RT / E bowl · B return":r.s.phase==="aim"?"Pick up your next ball at the lane return":"Ball rolling / pinsetter");
 if(r.hud.textContent!==msg){r.hud.style.whiteSpace="pre-line";r.hud.textContent=msg;}
}
export function bowlingBar(g){
 const menu=[["bowling_soda",2],["bowling_pretzel",3],["bowling_nachos",4]];
 const d=document.createElement("dialog");d.style.cssText="background:#202940;color:white;padding:20px;border:1px solid #d5b077;border-radius:12px";const h=document.createElement("h2");h.textContent="Starlight Snack Bar";d.append(h);for(const [id,cost] of menu){const b=document.createElement("button");b.style.cssText="display:block;margin:8px 0";b.textContent=g.world.items[id].name+" · "+cost+" Village Coins";b.onclick=()=>{if(g.inventory.exchange([{id:"coin",quantity:cost}],[{id,quantity:1}])){g.notify("Enjoy your snack!");void g.saves?.save();}else g.notify("Not enough coins or inventory space.");};d.append(b);}const close=document.createElement("button");close.textContent="Close";close.onclick=()=>d.close();d.append(close);d.addEventListener("close",()=>d.remove());g.clearKeys();document.body.append(d);d.showModal();
}
export function registerBowlingFood(items){for(const [id,name,icon] of [["bowling_soda","Fizzy Berry Soda","🥤"],["bowling_pretzel","Warm Pretzel","🥨"],["bowling_nachos","Cheesy Nachos","🧀"]])items[id]={name,icon,category:"Food",maxStack:20,stackLimit:20,heal:3,restoreStamina:id==="bowling_soda"?8:4,healing:3,description:"A snack from Starlight Lanes."};}

export function tickNpcBowlers(scene,dt,g){
 if(!scene?.arcade||!scene.objects.some(o=>o.type==="bowling-hall")||g.paused()||g.developer?.active)return;
 const games=scene.hallNpcGames??={};
 for(const i of [1,3,7,9,11]){const npc=scene.objects.find(o=>o.id==="bowler-"+i);if(!npc)continue;
 const q=games[i]??={s:createBowling(),wait:1+i*.29,walk:0};const s=q.s;
 if(s.phase==="done"){q.s=createBowling();q.wait=3;continue;}
 if(s.phase==="aim"){q.wait-=dt;if(q.wait<=0){q.walk+=dt;npc.x=laneX(i)-.5+Math.sin(i+q.walk)*.08;npc.y=hallZ(45.0)+Math.min(1.35,q.walk*1.5)-.5;npc.facing="down";npc.npcMoving=true;npc.bowlingBall=true;
 if(q.walk>=.9){s.position=(Math.random()-.5)*130;s.angle=(Math.random()-.5)*.16;s.power=.6+Math.random()*.35;s.hook=(Math.random()-.5)*.3;launchBowling(s);q.walk=0;q.wait=2+Math.random()*3;npc.npcMoving=false;npc.bowlingBall=false;}}}
 else{tickBowling(s,dt);if(s.phase==="roll"||s.phase==="settle"){const target=hallZ(45)-.5;npc.y=Math.max(target,npc.y-dt*1.1);npc.facing="up";npc.npcMoving=npc.y>target;}else npc.npcMoving=false;}
 }
}
