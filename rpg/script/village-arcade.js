import {MOONLIGHT_CLAW,MOONLIGHT_LABEL,openMoonlightClaw,openMoonlightAlbum,moonlightCollection} from "./moonlight-claw.js";
import {createArcadeBoard} from "./arcade-scoreboard.js";
import {isLoungeGame,loungeModes,initPool,adjustPool,holdPool,releasePool,poolReady,tickPool,poolStatus,initDarts,aimDarts,throwDart,tickDarts,dartsStatus,loungeScore,cueBall,movePoolCursor,confirmPoolCursor,undoPoolCall} from "./lounge-games.js";
import {PAC_MAPS,initPac,tickPac,steerPac,pacStick} from "./pacolotl.js";
import {isBallCabinet,initBallCabinet,launchCabinetBall,tickCabinetBall,adjustCabinetShot,cabinetShotStatus,hoopSeconds} from "./arcade-ball-cabinets.js";
import {stopLight,LIGHT_ATTEMPTS,LIGHT_LIMIT,lightPot,settleLightPot} from "./light-chase.js";
import {isScreenGame,drawScreenGame,initClam,hitClam,tickClam} from "./arcade-attract.js";
import {ARCADE_PACKS,EXTRA_PRIZES,registerRangePrizes,packContents} from "./arcade-range-prizes.js";
import {machineFor,buyPusherDrop,registerPusherPrizes,claimPusherPrizes} from "./coin-pusher.js";
import {paintWheel,startWheel,tickWheel,WHEEL_IDLE_ANGLE,wheelSpeed} from "./ticket-wheel.js";
import {HOCKEY_WIDTH,HOCKEY_HEIGHT,HOCKEY_GOAL,HOCKEY_RAIL,resetHockey,tickHockey} from "./air-hockey.js";
import {arcadeStationLayout} from "./arcade-station-layout.js";
import {canOccupy} from "./world.js";
import {openBowling} from "./arcade-bowling.js";
// Village arcade: isolated cabinet controls, finite paid rounds and shared tickets.
export const ARCADE_GAMES={
 skee:["Skee Ball","Aim and roll nine balls into the scoring rings.",100],
 hoops:["Basketball","Shoot as many baskets as possible in 60 seconds. Attack improves accuracy.",10],
 pacolotl:["Pacolotl","Eat coins, avoid big fish; power coins let you eat fish!",100],
 lights:["Light Chase","One stop on the narrow gold jackpot lamp.",1],
 wheel:["Ticket Wheel","Spin the wheel to win tickets.",1],
 [MOONLIGHT_CLAW]:[MOONLIGHT_LABEL,"Aim and drop the claw to collect original Club Claw plushies.",1],
 pusher:["Coin Pusher","Drop coins continuously into a shared machine and push tickets and plushies over the edge.",1],
 bowling:["Bowling","Aim and bowl ten frames, with spares and strikes.",20],
 hockey:["Air Hockey","Move your mallet and score against the computer.",1],
 pool:["Pool","Choose a match and play on the real pool table.",10],
 darts:["Darts","Choose a match and throw at the real dartboard.",50],
 foos:["Foosball","Move your rods and strike the ball past the computer.",1],
 breakout:["Coral Breaker","Bounce the pearl to break coral blocks.",50],
 whack:["Clam Pop","Hit the glowing clams before they close.",10]
};
export const ARCADE_TICKET="range_ticket";
const W=720,H=440,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const rnd=(a,b)=>a+Math.random()*(b-a);
const DART_NUMBERS=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
export function dartValue(x,y){const dx=x-W/2,dy=y-H/2,r=Math.hypot(dx,dy);if(r>175)return 0;if(r<=7)return 50;if(r<=17)return 25;const a=(Math.atan2(dx,-dy)+Math.PI*2+Math.PI/20)%(Math.PI*2),n=DART_NUMBERS[Math.floor(a/(Math.PI/10))];return n*(r>=165?2:r>=97&&r<=107?3:1);}
const dartAim=(aim,s)=>({x:aim.x+Math.sin(s.time*3.9)*11,y:aim.y+Math.cos(s.time*5.1)*9});
export function arcadeScore(g,id,score,tickets){
 const root=g.featureState??={},all=root.arcade??={},s=all[id]??={best:0,scores:[]};
 score=Math.max(0,Math.floor(score));tickets=Math.max(0,Math.floor(tickets));
 s.best=Math.max(s.best,score);s.scores=[...s.scores,score].sort((a,b)=>b-a).slice(0,20);
 all.pending=(all.pending||0)+tickets;
 if(all.pending&&g.inventory.add(ARCADE_TICKET,all.pending))all.pending=0;
 void g.saves?.save();return {best:s.best,pending:all.pending};
}
export function arcadePrizes(g){
 const root=g.featureState??={},all=root.arcade??={};
 if(claimPusherPrizes(g))void g.saves?.save();
 if(all.pending&&g.inventory.add(ARCADE_TICKET,all.pending)){all.pending=0;void g.saves?.save();}
 const d=document.createElement("dialog");d.style.cssText="padding:20px;max-width:520px;width:90%;max-height:85vh;overflow-y:auto;background:#17243d;color:#fff;border:2px solid #eac66c;border-radius:15px";
 const title=document.createElement("h2");title.textContent="Starlight Prize Counter";d.append(title);
 const info=document.createElement("p");d.append(info);
 const list=document.createElement("div");d.append(list);
 const refresh=()=>{info.textContent=g.inventory.count(ARCADE_TICKET)+" tickets"+(all.pending?" · "+all.pending+" waiting for space":"");list.replaceChildren();const pendingPlush=Object.values(all.plushPending??{}).reduce((a,b)=>a+b,0);if(pendingPlush){const p=document.createElement("p");p.textContent=pendingPlush+" plush prizes waiting for inventory space.";list.append(p);}
 for(const [id,cost] of [["arcade_plush",25],["arcade_trophy",100],["arcade_crown",250],["arcade_pearl",500],...EXTRA_PRIZES]){const b=document.createElement("button");b.style.cssText="display:block;width:100%;margin:8px 0";b.textContent=g.world.items[id].name+" · "+cost+" tickets";b.onclick=()=>{if(g.inventory.exchange([{id:ARCADE_TICKET,quantity:cost}],[{id,quantity:1}])){g.notify("Prize redeemed!");void g.saves?.save();refresh();}else g.notify("Not enough tickets or inventory space.");};list.append(b);}
 for(const pack of ARCADE_PACKS){const b=document.createElement("button");b.style.cssText="display:block;width:100%;margin:8px 0";b.textContent=pack.name+" ("+pack.min+"–"+pack.max+") · "+pack.cost+" tickets";b.onclick=()=>{const outputs=packContents(pack,g.world.items);if(!outputs.length){g.notify("Pack unavailable.");return;}if(g.inventory.exchange([{id:ARCADE_TICKET,quantity:pack.cost}],outputs)){g.notify("Received "+outputs.map(q=>q.quantity+" "+g.world.items[q.id].name).join(", "));void g.saves?.save();refresh();}else g.notify("Not enough tickets or inventory space.");};list.append(b);}
 for(const [id,[name]] of Object.entries(ARCADE_GAMES)){if(id===MOONLIGHT_CLAW){const b=document.createElement("button");b.textContent="Moonlight Plush Collection · "+Object.values(moonlightCollection(g)).filter(n=>Number.isSafeInteger(n)&&n>0).length+" discovered";b.onclick=()=>openMoonlightAlbum(g);list.append(b);continue;}const p=document.createElement("p");p.textContent=name+" best: "+(all[id]?.best??0);if(isLoungeGame(id)){p.textContent=name+" high scores";list.append(p);for(const [key,label] of loungeModes(id)){const line=document.createElement("p");line.style.marginLeft="1em";line.textContent=label+": "+(all[id+":"+key]?.best??0);list.append(line);}}else list.append(p);}
 const a=document.createElement("p");a.textContent="Archery best: "+(g.featureState?.archeryRange?.best??0);list.append(a);};
 const close=document.createElement("button");close.textContent="Close";close.onclick=()=>d.close();d.append(close);d.addEventListener("close",()=>d.remove());g.clearKeys();document.body.append(d);refresh();d.showModal();
}
export function registerArcadePrizes(items){registerPusherPrizes(items);registerRangePrizes(items);for(const [id,name,icon] of [["arcade_plush","Axolotl Arcade Plush","🧸"],["arcade_trophy","Starlight Arcade Trophy","🏆"],["arcade_crown","Arcade Champion Crown","👑"],["arcade_pearl","Legendary Arcade Pearl","🔮"]])items[id]={name,icon,category:"Misc",maxStack:1,stackLimit:1,description:"A prize from the village arcade.",...(id==="arcade_plush"?{iconAsset:"assets/arcade/arcade_plush.svg"}:{})};}
// Only match setup uses a menu. All gameplay remains on the physical table or board.
function chooseLounge(g,id,station){
 const modes=loungeModes(id);let mode=0,level=5,row=0,foul=0,call=0,prior=[],frame=0,closed=false;const panel=document.createElement("div");
 panel.style.cssText="position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);background:#102333f5;color:white;border:1px solid #c5a45a;border-radius:12px;padding:20px;z-index:6000;width:min(430px,90vw);text-align:center;font:16px system-ui";
 const title=document.createElement("h2");title.textContent=id==="pool"?"Pool match":"Darts match";const fields=Array.from({length:id==="pool"?5:3},()=>document.createElement("button")),help=document.createElement("small");help.textContent="Left stick / D-pad / arrows: select or change · A / Enter: confirm · B / Esc: back";
 for(const b of fields)b.style.cssText="display:block;width:100%;margin:12px 0;padding:12px;font:inherit";panel.append(title,...fields,help);document.body.append(panel);
 const fouls=["Ball in hand","Ball in kitchen"],calls=["Slop","Call pocket","Call shot (ordered contacts)","Call only on 8"],lastRow=fields.length-1;
 const render=()=>{fields[0].textContent="Mode: ‹ "+modes[mode][1]+" ›";fields[1].textContent="Bot level: ‹ "+level+" / 10 ›";if(id==="pool"){fields[2].textContent="Scratch / foul: ‹ "+fouls[foul]+" ›";fields[3].textContent="Shot rules: ‹ "+calls[call]+" ›";}fields[lastRow].textContent="Start · 1 Village Coin";fields.forEach((b,i)=>b.style.outline=i===row?"3px solid #e5bf66":"none");};
 const change=d=>{if(row===0)mode=(mode+d+modes.length)%modes.length;else if(row===1)level=Math.max(1,Math.min(10,level+d));else if(id==="pool"&&row===2)foul=(foul+d+2)%2;else if(id==="pool"&&row===3)call=(call+d+4)%4;render();};
 const moveRow=d=>{row=(row+d+fields.length)%fields.length;render();};
 const close=()=>{if(closed)return;closed=true;cancelAnimationFrame(frame);window.removeEventListener("keydown",key,true);panel.remove();if(g.arcadeRun===run)g.arcadeRun=null;g.clearKeys();};
 const start=()=>{const options={mode:modes[mode][0],level,foul:["hand","kitchen"][foul],call:["slop","pocket","shot","eight"][call]};close();openArcade(g,id,station,options);};
 const confirm=()=>{if(row===lastRow)start();else moveRow(1);};
 const key=e=>{e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;if(e.key==="Escape"||e.key==="Backspace"){close();return;}if(e.key==="ArrowUp"||e.key==="ArrowDown")moveRow(e.key==="ArrowUp"?-1:1);else if(e.key==="ArrowLeft"||e.key==="ArrowRight")change(e.key==="ArrowLeft"?-1:1);else if(e.key==="Enter"||e.key===" ")confirm();};
 fields.forEach((b,i)=>b.onclick=()=>{row=i;if(i===lastRow)start();else change(1);});
 const run={scene:g.scene,open:true,close};g.arcadeRun=run;g.clearKeys();g.desktopMouse?.release();window.addEventListener("keydown",key,true);render();
 let armed=false,stick="",repeatAt=0;
 const loop=(now=0)=>{if(closed)return;if(g.scene!==run.scene||!g.active){close();return;}
 const pad=Array.from(navigator.getGamepads?.()??[]).find(Boolean);
 if(pad){const a=[0,1,12,13,14,15,7].map(i=>!!pad.buttons[i]?.pressed),x=pad.axes[0]||0,y=pad.axes[1]||0,mag=Math.max(Math.abs(x),Math.abs(y));
 if(!a.some(Boolean)&&mag<.25)armed=true;
 if(armed){const hit=i=>a[i]&&!prior[i];if(hit(1)){close();return;}
 if(hit(2)||hit(3)){moveRow(hit(2)?-1:1);}
 if(hit(4)||hit(5))change(hit(4)?-1:1);
 if(mag<.30){stick="";repeatAt=0;}else if(mag>.58&&!a.slice(2,6).some(Boolean)){const dir=Math.abs(x)>Math.abs(y)?(x>0?"right":"left"):(y>0?"down":"up");if(dir!==stick||now>=repeatAt){const initial=dir!==stick;stick=dir;repeatAt=now+(initial?340:155);if(dir==="up"||dir==="down"){moveRow(dir==="up"?-1:1);}else change(dir==="left"?-1:1);}}
 if(hit(0)||hit(6))confirm();}prior=a;}
 else{armed=false;stick="";prior=[];}
 if(!closed)frame=requestAnimationFrame(loop);};frame=requestAnimationFrame(loop);
}
export function openArcade(g,id,station,options=null){
 if(station?.type==="arcade-station")id=station.game;
 if(g.arcadeRun||g.rangeRun||!ARCADE_GAMES[id]||!station)return;
 if(isLoungeGame(id)&&!options){chooseLounge(g,id,station);return;}
 if(id===MOONLIGHT_CLAW){openMoonlightClaw(g,station);return;}
 if(id==="bowling"){openBowling(g,station,arcadeScore);return;}
 if(!g.renderer.view?.shown){g.notify("Switch to a 3D camera to play this arcade station.");return;}
 if(g.inventory.capacityFor(ARCADE_TICKET)<1){g.notify("Free space at the bank deposit chest first.");return;}
 if(id!=="pusher"&&g.inventory.count("coin")<1){g.notify("You need one Village Coin.");return;}
 const W=id==="hockey"?HOCKEY_WIDTH:720,H=id==="hockey"?HOCKEY_HEIGHT:440;
 const t=g.scene.tileSize,q=arcadeStationLayout(id),endX=(station.x+.5)*t,endY=(station.y+.5+q.d/2+.55)*t;
 if((id==="hockey"||id==="wheel"||id==="pusher")&&!canOccupy(g.scene,endX,endY,11)){g.notify("The player end of this table is blocked.");return;}
 const [name,help,divisor]=ARCADE_GAMES[id],d=document.createElement("div");d.style.cssText="position:fixed;top:8%;left:50%;transform:translateX(-50%);z-index:5000;background:#102033e8;color:white;border:1px solid #65c9dd;border-radius:8px;padding:8px 18px;text-align:center;pointer-events:none;max-width:90vw;font:14px system-ui";
 const h=document.createElement("strong");h.textContent=name;const info=document.createElement("div");const hint=document.createElement("small");hint.textContent="Stick / mouse to aim · A / Space to act · B / Backspace to exit";hint.style.opacity=".75";
 const canvas=document.createElement("canvas");canvas.width=W;canvas.height=H;canvas.style.cssText="width:100%;max-height:54vh;object-fit:contain;background:#16263d;touch-action:none;border-radius:8px";const c=canvas.getContext("2d");if(id==="wheel")paintWheel(canvas);
 const start={disabled:false,textContent:""},quit={textContent:""};d.append(h,info);const board=createArcadeBoard(id,d);d.append(hint);info.style.cssText="min-height:2.8em;line-height:1.4;overflow-wrap:anywhere";
 const shotHud=document.createElement("div"),shotSteps=document.createElement("div"),meter=document.createElement("div"),fill=document.createElement("div"),powerLabel=document.createElement("div");
 if(id==="skee"){shotHud.style.cssText="position:fixed;bottom:4%;left:3%;width:min(300px,27vw);z-index:5001;background:#101b2ded;border:1px solid #d1ae72;border-radius:8px;color:#fff;padding:12px 16px;font:14px system-ui;text-align:center;pointer-events:none";shotSteps.style.cssText="display:flex;justify-content:center;gap:8px;margin-bottom:8px";powerLabel.style.cssText="font-weight:700;margin:5px 0";meter.style.cssText="height:14px;border:1px solid #d5bf8c;border-radius:4px;background:#23374b;overflow:hidden";fill.style.cssText="height:100%;background:linear-gradient(90deg,#56c4d2,#e5d35c,#e98258);width:55%";meter.append(fill);shotHud.append(shotSteps,powerLabel,meter);document.body.append(shotHud);}
 const drawShotHud=()=>{if(id!=="skee"||!s)return;shotHud.style.display=finished?"none":"block";const stage=s.shotStage??0,labels=["POSITION","ANGLE","POWER"];if(shotSteps.dataset.stage!==String(stage)){shotSteps.dataset.stage=String(stage);shotSteps.replaceChildren(...labels.map((label,i)=>{const e=document.createElement("span");e.textContent=label;e.style.cssText="padding:4px 8px;border-radius:4px;background:"+(i===stage?"#c5a45a":"#263c4e")+";color:"+(i===stage?"#142235":"#d1dce5");return e;}));}fill.style.width=(s.shotPower*100)+"%";meter.style.visibility=stage===2&&!s.flight?"visible":"hidden";powerLabel.textContent=s.flight?"Ball rolling":stage===2?"Power "+Math.round(s.shotPower*100)+"% · confirm to throw":cabinetShotStatus(s);};
 let audioStamp=null,lastFx=0;const soundTick=()=>{if(!s)return;const p=s.lounge,stamp={score:s.score,other:s.opponentScore,shots:s.shots,life:s.lives,darts:p?.visits??0,seq:p?.soundSeq??0,poolShots:p?.shots??0,flight:!!p?.flight,spin:!!s.wheelSpin,tickets:s.tickets??0,plush:s.plushWon??0,rim:(s.hoopBalls??[]).reduce((sum,b)=>sum+(b.rimHits??0),0),vx:s.ball?.vx??0,vy:s.ball?.vy??0};if(audioStamp){let effect=null;if(stamp.life<audioStamp.life)effect="lose";else if(stamp.score>audioStamp.score||stamp.other>audioStamp.other)effect=id==="pacolotl"?"coin":"score";else if(stamp.tickets>audioStamp.tickets||stamp.plush>audioStamp.plush)effect="score";else if(stamp.rim>audioStamp.rim)effect="rail";else if(stamp.seq!==audioStamp.seq)effect=p.sound;else if(stamp.darts!==audioStamp.darts)effect="dart";else if(stamp.poolShots!==audioStamp.poolShots||stamp.shots!==audioStamp.shots||stamp.flight&&!audioStamp.flight||stamp.spin&&!audioStamp.spin)effect=id==="pusher"?"coin":id==="darts"?"throw":id==="wheel"?"spin":id==="hoops"||id==="skee"?"roll":"tap";else if(["hockey","foos","breakout"].includes(id)&&(stamp.vx*audioStamp.vx<0||stamp.vy*audioStamp.vy<0))effect="clack";if(effect&&performance.now()-lastFx>48){g.audio?.playEffect("arcade-"+effect);lastFx=performance.now();}}audioStamp=stamp;};
 const keys=new Set(),aim={x:W/2,y:H/2};let s=null,frame=0,last=0,prior=true,priorBack=true,finished=false,hoopArmed=false;
 const circle=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 const label=(v,x,y,size=18,col="#fff")=>{c.fillStyle=col;c.font="bold "+size+"px system-ui";c.textAlign="center";c.fillText(v,x,y);};
 const line=(a,b,col="#fff",width=2)=>{c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();};
 const ball=(x,y,r=12)=>({x,y,r,vx:0,vy:0});
 const move=(b,dt)=>{b.x+=b.vx*dt;b.y+=b.vy*dt;};
 const bounce=(b,x0,y0,x1,y1)=>{if(b.x-b.r<x0){b.x=x0+b.r;b.vx=Math.abs(b.vx);}if(b.x+b.r>x1){b.x=x1-b.r;b.vx=-Math.abs(b.vx);}if(b.y-b.r<y0){b.y=y0+b.r;b.vy=Math.abs(b.vy);}if(b.y+b.r>y1){b.y=y1-b.r;b.vy=-Math.abs(b.vy);}};
 const strike=(b,x,y,power)=>{const a=Math.atan2(y-b.y,x-b.x);b.vx=Math.cos(a)*power;b.vy=Math.sin(a)*power;};
 const collide=(a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy),rr=a.r+b.r;if(l>=rr||l<.001)return;const nx=dx/l,ny=dy/l,q=rr-l;a.x-=nx*q/2;a.y-=ny*q/2;b.x+=nx*q/2;b.y+=ny*q/2;const v=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;if(v>0){a.vx-=v*nx;a.vy-=v*ny;b.vx+=v*nx;b.vy+=v*ny;}};
 const bowlingScore=rolls=>{let total=0,i=0;for(let f=0;f<10&&i<rolls.length;f++){const a=rolls[i],b=rolls[i+1]??0;if(a===10){total+=10+b+(rolls[i+2]??0);i++;}else{total+=a+b+(a+b===10?(rolls[i+2]??0):0);i+=2;}}return total;};
 const finish=()=>{if(!s||finished)return;finished=true;g.audio?.playEffect("arcade-end");if(isBallCabinet(id))shotHud.style.display="none";const tickets=id==="pusher"?s.tickets:id==="wheel"||id==="lights"?s.score:Math.max(1,Math.floor(s.score/divisor));if(id==="pusher"){s.done=true;claimPusherPrizes(g);}play.finished=true;const r=arcadeScore(g,isLoungeGame(id)?id+":"+options.mode:id,s.score,id==="pusher"?0:tickets);info.textContent=(isLoungeGame(id)?s.lounge.message+" · Score: "+s.score:["hockey","foos"].includes(id)?"You "+s.score+" : "+s.opponentScore+" CPU · "+(s.score>s.opponentScore?"You win!":s.score===s.opponentScore?"Draw":"CPU wins"):"Score: "+s.score)+" · Best: "+r.best+" · Tickets: "+tickets+(id==="pusher"?" · Plushies: "+s.plushWon:"")+(r.pending?" · Collect waiting tickets at the prize counter.":"");start.disabled=false;hint.textContent="A / Space: play again (1 coin) · B / Backspace: exit";};
 const init=()=>{if(s&&!finished)return;if(g.inventory.capacityFor(ARCADE_TICKET)<1){info.textContent="Free inventory space at the bank deposit chest first.";return;}if(id!=="pusher"&&!g.inventory.exchange([{id:"coin",quantity:1}],[])){info.textContent="You need one Village Coin.";return;}void g.saves?.save();
 finished=false;audioStamp=null;g.audio?.playEffect("arcade-start");play.finished=false;start.disabled=true;hint.textContent=id==="wheel"?"A / RT / Space: spin · B / Backspace: exit":id==="hockey"?"Left stick / mouse: move mallet · B / Backspace: exit":"Stick / mouse to aim · A / Space to act · B / Backspace to exit";s={score:0,opponentScore:0,time:0,shots:0,ball:ball(W/2,H-45),balls:[],cool:0,lives:3,frame:0,rolls:[],pins:[],player:{x:W/2,y:H-55,r:24},opponent:{x:W/2,y:65,r:24},blocks:[],dots:[],fish:[],power:0,dir:[1,0],cell:[1,1],step:0,coins:[],spin:0,stage:0};
 if(id==="lights"){s.jackpot=lightPot(g).amount;g.scene.lightJackpot=s.jackpot;hint.textContent="A / RT / Space / click: stop the light · B / Backspace: exit";}
 if(isBallCabinet(id)){initBallCabinet(s,id,aim,W,H);s.hoopAttack=g.player.skills?.attack?.level??1;hint.textContent=id==="hoops"?"Left stick / D-pad / A,D: move · A / RT / Space: shoot (hold for rapid shots) · B: exit":"Left stick / D-pad / A,D: adjust · A / RT / Space: confirm each stage · B: exit";}
 if(id==="wheel")s.angle=WHEEL_IDLE_ANGLE;
 if(id==="bowling"){for(let row=0;row<4;row++)for(let j=0;j<=row;j++)s.pins.push(ball(W/2+(j-row/2)*29,75-row*19,10));}
 if(id==="pool"){s.lounge=initPool(options.mode,options.level,options);hint.textContent="Right stick: cue angle · Left stick: English · Hold A / RT then release to shoot · B: exit";}
 if(id==="darts"){s.lounge=initDarts(options.mode,options.level,g.player.skills?.ranged?.level??1);hint.textContent="Left stick / mouse: aim · A / RT: throw · Ranged improves steadiness · B: exit";}if(isLoungeGame(id))h.textContent=name+" · "+loungeModes(id).find(m=>m[0]===options.mode)[1];
 if(id==="hockey"){resetHockey(s,aim);}
 if(id==="foos"){s.ball=ball(W/2,H/2,11);s.ball.vy=120;aim.x=W/2;aim.y=H-55;}
 if(id==="breakout"){s.ball=ball(W/2,H-90,8);s.ball.vx=160;s.ball.vy=-235;for(let y=0;y<5;y++)for(let x=0;x<10;x++)s.blocks.push({x:65+x*60,y:45+y*23,w:54,h:17});}
 if(id==="pacolotl"){initPac(s);hint.textContent="Left stick / D-pad / WASD / arrows: steer · B / Backspace: exit";}
 if(id==="pusher"){s.machine=machineFor(g);g.scene.coinPusher=s.machine;s.tickets=0;s.plushWon=0;s.done=false;g.pusherRound=s;aim.x=W/2;hint.textContent="Left stick / mouse: aim · Hold A / RT / Space: drop (1 coin each) · B: exit";}
 if(id==="whack"){initClam(s);aim.x=W/2;aim.y=H/2;hint.textContent="Move crosshair: left stick / mouse · A / RT / Space: pop · B: exit";}
 };
 
 function shoot(){if(!s||finished||s.cool>0)return;
 if(id==="darts"){if(s.lounge.turn===0)throwDart(s.lounge);return;}if(id==="pool"){if(["call","place"].includes(s.lounge.phase))confirmPoolCursor(s.lounge);else holdPool(s.lounge);return;}
 if(id==="lights"){if(stopLight(s)&&s.shots>=LIGHT_ATTEMPTS){const pot=lightPot(g);settleLightPot(pot,s.lightStop);g.scene.lightJackpot=pot.amount;finish();}return;}
 if(id==="wheel"){startWheel(s,g.player.skills?.strength?.level??1);return;}
 if(id==="whack"){hitClam(s,aim);g.audio?.playEffect("arcade-tap");return;}
 if(id==="pusher"){if(buyPusherDrop(g,s.machine,aim.x/W*100)){s.shots++;s.cool=.10;void g.saves?.save();}else{s.cool=.35;if(g.inventory.count("coin")<1)g.notify("You need a Village Coin for each drop.");}return;}
 if(id==="hockey")return;
 if(id==="foos"){if(dist(s.player,s.ball)<85)strike(s.ball,aim.x,H/2-150,500);s.cool=.2;return;}
 if(id==="pacolotl"||id==="breakout")return;
 if(Math.hypot(s.ball.vx,s.ball.vy)>8)return;
 if(isBallCabinet(id)){launchCabinetBall(s,id);return;}
 if(id==="bowling"){s.shots++;s.ball.x=clamp(aim.x,220,500);s.ball.y=H-45;strike(s.ball,W/2+(aim.x-W/2)*.30,40,530);s.cool=.3;}
 if(id==="pool"){if(s.shots>=12||s.balls.some(q=>Math.hypot(q.vx,q.vy)>8))return;s.shots++;strike(s.ball,aim.x,aim.y,560);s.cool=.2;}
 }
 function tick(dt,elapsed=dt){if(!s||finished)return;s.time+=dt;s.cool=Math.max(0,s.cool-(id==="hoops"?elapsed:dt));
 if(isLoungeGame(id)){const done=id==="pool"?tickPool(s.lounge,dt):tickDarts(s.lounge,dt);s.score=loungeScore(id,s.lounge);if(done)finish();return;}
 if(isBallCabinet(id)){if(tickCabinetBall(s,id,dt,elapsed))finish();return;}
 if(id==="wheel"){if(tickWheel(s,dt))finish();return;}
 if(id==="lights"){if(s.time>=LIGHT_LIMIT)finish();return;}
 if(id==="pacolotl"){if(tickPac(s,dt))finish();return;}
 if(id==="whack"){if(tickClam(s))finish();return;}
 if(id==="pusher")return;
 if(id==="hockey"){tickHockey(s,aim,dt);if(s.score>=7||s.opponentScore>=7||s.time>=90)finish();return;}
 const b=s.ball;
 if(id==="foos"){const p=s.player,o=s.opponent,px=clamp(aim.x,55,W-55),py=id==="foos"?H-75:clamp(aim.y,H/2+15,H-25);p.vx=clamp((px-p.x)*12,-650,650);p.vy=clamp((py-p.y)*12,-650,650);p.x+=p.vx*dt;p.y+=p.vy*dt;o.vx=clamp((b.x-o.x)*5,-300,300);o.vy=id==="hockey"?clamp((clamp(b.y-30,45,H/2-30)-o.y)*3,-165,165):0;o.x=clamp(o.x+o.vx*dt,45,W-45);o.y+=o.vy*dt;
 const mallets=id==="foos"?[p,o,...Array.from({length:4},(_,j)=>Array.from({length:5},(_,i)=>({x:clamp((j%2?p.x:o.x)+(i-2)*95,30,W-30),y:75+j*97,r:12,vx:j%2?p.vx:o.vx,vy:0}))).flat()]:[p,o];for(const m of mallets)if(dist(m,b)<m.r+b.r){const a=Math.atan2(b.y-m.y,b.x-m.x);b.x=m.x+Math.cos(a)*(m.r+b.r+1);b.y=m.y+Math.sin(a)*(m.r+b.r+1);b.vx=Math.cos(a)*250+m.vx*.65;b.vy=Math.sin(a)*250+m.vy*.65;}const speed=Math.hypot(b.vx,b.vy);if(speed>700){b.vx*=700/speed;b.vy*=700/speed;}move(b,dt);if(b.y<20||b.y>H-20){if(Math.abs(b.x-W/2)<95){if(b.y<20)s.score++;else s.opponentScore++;s.ball=ball(W/2,H/2,11);s.ball.vy=b.y<20?180:-180;}else{b.y=clamp(b.y,20,H-20);b.vy*=-1;}}if(b.x<20||b.x>W-20){b.x=clamp(b.x,20,W-20);b.vx*=-1;}if(s.score>=7||s.opponentScore>=7||s.time>90)finish();return;}
 if(id==="breakout"){s.player.x=clamp(aim.x,65,W-65);move(b,dt);if(b.x<8||b.x>W-8)b.vx*=-1;if(b.y<8)b.vy=Math.abs(b.vy);if(b.vy>0&&b.y>H-35&&b.y<H-18&&Math.abs(b.x-s.player.x)<65){b.vy=-Math.abs(b.vy);b.vx=(b.x-s.player.x)*5;}for(const q of s.blocks)if(b.x>q.x-8&&b.x<q.x+q.w+8&&b.y>q.y-8&&b.y<q.y+q.h+8){s.blocks.splice(s.blocks.indexOf(q),1);s.score+=50;b.vy*=-1;break;}if(b.y>H){s.lives--;s.ball=ball(W/2,H-80,8);s.ball.vx=160;s.ball.vy=-235;}if(!s.lives||!s.blocks.length||s.time>120)finish();return;}
 if(id==="pool"){const all=[b,...s.balls];for(const q of all){move(q,dt);q.vx*=Math.pow(.24,dt);q.vy*=Math.pow(.24,dt);bounce(q,35,35,W-35,H-35);}for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)collide(all[i],all[j]);const pockets=[[45,45],[W/2,45],[W-45,45],[45,H-45],[W/2,H-45],[W-45,H-45]];s.balls=s.balls.filter(q=>{if(pockets.some(([x,y])=>dist(q,{x,y})<24)){s.score+=10;return false;}return true;});if(pockets.some(([x,y])=>dist(b,{x,y})<20))s.ball=ball(220,220,11);if(!s.balls.length||s.shots>=12&&all.every(q=>Math.hypot(q.vx,q.vy)<8))finish();return;}
 if(b.vx||b.vy){move(b,dt);
 if(id==="bowling"){for(const p of s.pins)if(!p.hit&&dist(p,b)<p.r+b.r+13){p.hit=true;for(const q of s.pins)if(!q.hit&&dist(q,p)<34&&Math.random()<.65)q.hit=true;}if(b.y<15||b.x<190||b.x>530){const knocked=s.pins.filter(p=>p.hit).length,previous=s.rolls.at(-1)??0,n=knocked-(s.stage?previous:0);s.rolls.push(Math.max(0,n));s.score=bowlingScore(s.rolls);s.ball=ball(W/2,H-45);if(s.frame===9){const a=s.rolls[s.tenth??=s.rolls.length-1],count=s.rolls.length-s.tenth;if(count===1&&a===10){for(const p of s.pins)p.hit=false;s.stage=0;}else if(count===2&&(a===10||a+s.rolls.at(-1)===10)){if(a!==10||knocked===10)for(const p of s.pins)p.hit=false;s.stage=a===10&&knocked!==10?1:0;}else if(count>=2){s.frame++;finish();}else s.stage=1;}else if(knocked===10||s.stage===1){s.frame++;s.stage=0;for(const p of s.pins)p.hit=false;}else s.stage=1;}return;}
 const target={x:W/2,y:id==="skee"?100:125};if(b.y<target.y){const dx=Math.abs(b.x-target.x),points=id==="skee"?(dx<20?100:dx<43?50:dx<75?30:dx<110?10:0):(dx<35?20:0);s.score+=points;s.ball=ball(W/2,H-45);if(s.shots>=(id==="skee"?9:10))finish();}else if(b.x<0||b.x>W){s.ball=ball(W/2,H-45);if(s.shots>=(id==="skee"?9:10))finish();}
 }
 }
 function draw(){board.update(s);if(id==="pool"&&s&&!finished){const p=s.lounge;hint.textContent=p.phase==="place"?"Left stick / mouse: place cue ball · A: confirm":p.phase==="call"?(p.rules.call==="shot"?"Left stick / mouse: select · A: mark · X: undo · Ball twice: green, then pocket":"Left stick / mouse: choose ball, then pocket · A: mark · X: undo"):"Right stick: angle · Left stick: English · Hold A / RT, release to shoot · X: recall · B: exit";}if(isLoungeGame(id)){if(s&&!finished)info.textContent=s.lounge.message+(id==="pool"&&s.lounge.holding?" · Charging "+["▏","▎","▍","▌","▋","▊","▉","█"][Math.min(7,Math.floor(s.lounge.charge*8))]:"");return;}if(isBallCabinet(id)){drawShotHud();if(s&&!finished)info.textContent=id==="hoops"?"Score "+s.score+" · "+hoopSeconds(s)+"s · Shots "+s.shots+(s.hoopRemaining<=0?" · Final balls in play":""):"Score "+s.score+" · Balls "+s.shots+"/9 · "+cabinetShotStatus(s)+(s.lastShot!=null?" · Last: "+s.lastShot:"");return;}if(id==="lights"){if(!finished&&s)info.textContent="One stop · Hit the gold jackpot · "+Math.max(0,Math.ceil(LIGHT_LIMIT-s.time))+"s remaining";return;}if(id==="pusher"){if(s&&!finished)info.textContent="Coins dropped "+s.shots+" · Village Coins "+g.inventory.count("coin")+" · Tickets "+s.tickets+" · Plushies "+s.plushWon+" · NPC bonus "+s.machine.bonus;return;}if(id==="wheel"){if(!finished)info.textContent=s?.wheelSpin?"Wheel spinning…":"1 Village Coin · Spin power "+Math.round(wheelSpeed(g.player.skills?.strength?.level??1)/22*100)+"% · A / Space to spin";return;}rect(0,0,W,H,"#14263e");if(!s){label(name,W/2,H/2,36,"#7ce3ee");return;}
 if(id==="darts"){const cx=W/2,cy=H/2;circle(cx,cy,203,"#262425");const wedge=(r1,r2,a,b,col)=>{c.fillStyle=col;c.beginPath();c.arc(cx,cy,r2,a,b);c.arc(cx,cy,r1,b,a,true);c.closePath();c.fill();};for(let i=0;i<20;i++){const a=-Math.PI/2+(i-.5)*Math.PI/10,b=a+Math.PI/10;for(const [r1,r2,col] of [[17,175,i%2?"#e9d8ad":"#26282b"],[97,107,i%2?"#b63843":"#31856a"],[165,175,i%2?"#b63843":"#31856a"]])wedge(r1,r2,a,b,col);const angle=(a+b)/2;label(DART_NUMBERS[i],cx+190*Math.cos(angle),cy+190*Math.sin(angle)+5,16,"#f4e8d6");}circle(cx,cy,17,"#328d70");circle(cx,cy,7,"#bf3c48");for(const q of s.dots){line({x:q.x,y:q.y},{x:q.x+13,y:q.y-13},"#e5b358",3);circle(q.x,q.y,2,"#fff");}if(!finished){const q=dartAim(aim,s);c.strokeStyle="#f6d37e";c.lineWidth=2;c.beginPath();c.arc(q.x,q.y,9,0,Math.PI*2);c.stroke();line({x:q.x-13,y:q.y},{x:q.x+13,y:q.y},"#f6d37e");line({x:q.x,y:q.y-13},{x:q.x,y:q.y+13},"#f6d37e");}}
 else if(isScreenGame(id))drawScreenGame(c,id,s,id==="whack"?aim:null,finished);
 else if(id==="pusher"){rect(135,40,450,320,"#35465a");rect(150,45,420,75+Math.sin(s.time*3)*42,"#7fb4c5");rect(135,350,450,12,"#ffcc67");for(const b of s.coins){circle(b.x,b.y,b.r,"#edb949");circle(b.x,b.y,8,"#ffdd85");}}
 else if(id==="skee"||id==="hoops"){rect(170,40,380,380,"#8b644d");if(id==="skee")for(const [r,col] of [[115,"#6fafe0"],[78,"#5f79a3"],[44,"#e6a568"],[20,"#efcf62"]])circle(W/2,100,r,col);else{rect(W/2-100,65,200,65,"#eee");rect(W/2-45,105,90,9,"#f58b50");}circle(s.ball.x,s.ball.y,12,"#f6b45d");line(s.ball,aim,"#f5e8a3");}
 else if(id==="bowling"){rect(195,25,330,390,"#bc9368");for(let i=0;i<8;i++)rect(200+i*40,25,2,390,"#a8835f");for(const p of s.pins)if(!p.hit)circle(p.x,p.y,10,"#fff");circle(s.ball.x,s.ball.y,13,"#6054ba");label("Frame "+(s.frame+1),610,75,18);}
 else if(id==="pool"){rect(20,20,W-40,H-40,"#976742");rect(35,35,W-70,H-70,"#247c69");for(const x of [45,W/2,W-45])for(const y of [45,H-45])circle(x,y,18,"#101b22");for(const [i,b] of s.balls.entries())circle(b.x,b.y,b.r,["#edbd46","#e85c68","#6fa6f0","#c47ce1"][i%4]);circle(s.ball.x,s.ball.y,11,"#fff");line(s.ball,aim,"#cceacb");}
 else if(id==="hockey"){const r=HOCKEY_RAIL;rect(0,0,W,H,"#314254");rect(r,r,W-2*r,H-2*r,"#d8eff4");for(let x=r+9;x<W-r;x+=15)for(let y=r+9;y<H-r;y+=15)circle(x,y,1,"#a7c6d0");line({x:r,y:H/2},{x:W-r,y:H/2},"#427ba2",3);c.strokeStyle="#427ba2";c.lineWidth=3;for(const [y,rad] of [[H/2,52],[r,82],[H-r,82]]){c.beginPath();c.arc(W/2,y,rad,0,Math.PI*2);c.stroke();}rect((W-HOCKEY_GOAL)/2,0,HOCKEY_GOAL,r,"#b14f60");rect((W-HOCKEY_GOAL)/2,H-r,HOCKEY_GOAL,r,"#2879b4");label("CPU",W/2,44,16,"#52738a");label("YOU",W/2,H-30,16,"#52738a");}
 else if(id==="foos"){rect(20,20,W-40,H-40,id==="foos"?"#247b60":"#c9e9ee");line({x:20,y:H/2},{x:W-20,y:H/2},"#b37ec5",4);rect(W/2-95,12,190,10,"#e65c70");rect(W/2-95,H-22,190,10,"#57a9e8");if(id==="foos")for(let j=0;j<4;j++){const y=75+j*97;line({x:20,y},{x:W-20,y},"#8db3b0",3);for(let i=-2;i<=2;i++)circle(clamp((j%2?s.player.x:s.opponent.x)+i*95,30,W-30),y,10,j%2?"#57a9e8":"#e65c70");}if(id==="foos"){circle(s.player.x,s.player.y,24,"#388bd5");circle(s.opponent.x,s.opponent.y,24,"#eb526d");circle(s.ball.x,s.ball.y,11,"#263241");}else{c.strokeStyle="#4083aa";c.lineWidth=3;c.beginPath();c.arc(W/2,H/2,52,0,Math.PI*2);c.stroke();for(const y of [20,H-20]){c.beginPath();c.arc(W/2,y,78,0,Math.PI*2);c.stroke();}}}
 if(!finished)info.textContent=id==="pacolotl"?"Score "+s.score+" · Lives "+s.lives+"/3 · Maze "+(s.pacLevel+1)+" · "+PAC_MAPS[s.pacLevel%PAC_MAPS.length]+(s.power>0?" · Power "+Math.ceil(s.power)+"s":""):["hockey","foos"].includes(id)?"You "+s.score+"  :  "+s.opponentScore+" CPU · First to 7 · "+Math.max(0,90-Math.floor(s.time))+"s":"Score "+s.score+" · "+(id==="whack"?Math.max(0,Math.ceil(30-s.time))+"s remaining":id==="darts"?"Darts "+s.shots+"/9":id==="bowling"?"Frame "+Math.min(10,s.frame+1):Math.floor(s.time)+"s");}
 function direction(dx,dy,cabinetDt=1/60){if(id==="pool"){if(["call","place"].includes(s?.lounge?.phase))movePoolCursor(s.lounge,dx,dy,1/60);else adjustPool(s?.lounge,dx,0,dy,1/60);return;}if(id==="darts"){aimDarts(s?.lounge,dx,dy,1/60);return;}if(isBallCabinet(id)){adjustCabinetShot(s,id,dx||-dy,cabinetDt);return;}if(id==="pacolotl"&&s){steerPac(s,dx,dy);}else{aim.x=clamp(aim.x+dx*10,0,W);aim.y=clamp(aim.y+dy*10,0,H);}}
 const play={station,canvas,scene:g.scene,state:null,id,hud:d};const screen=g.screen??document.getElementById("game-screen");const style=document.createElement("style");style.textContent="#game-screen.hockey-active .game-hud,#game-screen.hockey-active .game-bottom,#game-screen.hockey-active .rpg-map-rail,#game-screen.hockey-active #interaction-prompt,#game-screen.hockey-active #rpg-resume-camera,#game-screen.hockey-active .mobile-action-controls,#game-screen.hockey-active .rpg-touch-stick{display:none!important}";let closed=false;
 const close=()=>{if(closed)return;if(id==="pusher"&&s&&!finished)finish();if(id==="pusher")g.pusherRound=null;closed=true;cancelAnimationFrame(frame);window.removeEventListener("keydown",keydown,true);window.removeEventListener("keyup",keyup,true);window.removeEventListener("pointermove",pointer,true);window.removeEventListener("pointerdown",click,true);window.removeEventListener("pointerup",releaseClick,true);if(g.arcadeRun===run)g.arcadeRun=null;delete g.player.arcadePlay;screen?.classList.remove("hockey-active");style.remove();g.clearKeys();shotHud.remove();d.remove();};
 const run={open:true,close,scene:g.scene};
 const keydown=e=>{if(closed)return;const k=e.key.length===1?e.key.toLowerCase():e.key;e.preventDefault();e.stopImmediatePropagation();if(["Backspace","Escape","BrowserBack","b"].includes(k)){if(!e.repeat)close();return;}if(id==="pool"&&k==="x"&&!e.repeat){undoPoolCall(s?.lounge);return;}keys.add(k);if(!e.repeat&&(k===" "||k==="Enter")){if(!s||finished){init();if(id==="wheel"&&!finished)shoot();}else shoot();}};
 const keyup=e=>{keys.delete(e.key.length===1?e.key.toLowerCase():e.key);if(id==="pool"&&(e.key===" "||e.key==="Enter"))releasePool(s?.lounge);e.stopImmediatePropagation();};
 const pointer=e=>{if(closed)return;if(isBallCabinet(id)){const width=g.renderer.view?.renderer?.domElement?.clientWidth||window.innerWidth;adjustCabinetShot(s,id,e.clientX/width*2-1,0,true);return;}const uv=g.renderer.view?.arcadePointer?.(e.clientX,e.clientY);if(!uv)return;if(id==="darts"&&s?.lounge&&s.lounge.turn===0){s.lounge.aim.x=uv.x*2-1;s.lounge.aim.y=1-uv.y*2;return;}if(id==="pool"&&s?.lounge&&["call","place"].includes(s.lounge.phase)){movePoolCursor(s.lounge,(uv.x-.5)*2.58,(uv.y-.5)*1.46,0,true);return;}if(id==="pool"&&s?.lounge&&poolReady(s.lounge)){const b=cueBall(s.lounge);if(b)s.lounge.angle=Math.atan2((uv.y-.5)*1.46-b.z,(uv.x-.5)*2.58-b.x);return;}aim.x=clamp(uv.x*W,0,W);aim.y=clamp(uv.y*H,0,H);};
 const click=e=>{if(closed)return;if(e.target instanceof HTMLElement&&e.target.closest("button"))return;if(isBallCabinet(id)){e.preventDefault();e.stopImmediatePropagation();if(finished)init();else shoot();return;}const uv=g.renderer.view?.arcadePointer?.(e.clientX,e.clientY);if(!uv)return;e.preventDefault();e.stopImmediatePropagation();pointer(e);if(finished){init();if(id==="wheel"&&!finished)shoot();return;}if(id==="pacolotl"&&s){const dx=aim.x-(40+s.cell[0]*32),dy=aim.y-(28+s.cell[1]*32);direction(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):0,Math.abs(dy)>=Math.abs(dx)?Math.sign(dy):0);}else shoot();};
 const releaseClick=e=>{if(id==="pool")releasePool(s?.lounge);};
 const loop=now=>{if(closed)return;if(g.scene!==run.scene||!g.active||g.dying||g.sleeping||!g.renderer.view){close();return;}const elapsed=Math.max(0,(now-(last||now))/1000),dt=Math.min(id==="hoops"?.25:.04,elapsed);last=now;if(id==="hoops")tick(dt,elapsed);
 // Ball cabinet controls use elapsed time, not one notional 60 Hz step per frame.
 const cabinetDt=Math.min(.12,elapsed);
 if(id==="skee"){
  const dx=Number(keys.has("ArrowRight")||keys.has("d"))-Number(keys.has("ArrowLeft")||keys.has("a"));
  const dy=Number(keys.has("ArrowDown")||keys.has("s"))-Number(keys.has("ArrowUp")||keys.has("w"));
  if(dx||dy)direction(dx,dy,cabinetDt);
 }else{
  if(keys.has("ArrowLeft")||keys.has("a"))direction(-1,0);if(keys.has("ArrowRight")||keys.has("d"))direction(1,0);if(keys.has("ArrowUp")||keys.has("w"))direction(0,-1);if(keys.has("ArrowDown")||keys.has("s"))direction(0,1);
 }
 const pad=Array.from(navigator.getGamepads?.()??[]).find(Boolean);if(pad){const back=!!pad.buttons[1]?.pressed;if(back&&!priorBack){close();return;}priorBack=back;const x=pad.axes[0]||0,y=pad.axes[1]||0;if(id==="pool"){if(["call","place"].includes(s?.lounge?.phase))movePoolCursor(s.lounge,x,y,dt);else adjustPool(s?.lounge,pad.axes[2]||0,x,y,dt);const undo=!!pad.buttons[2]?.pressed;if(undo&&!s.poolUndo)undoPoolCall(s.lounge);s.poolUndo=undo;}else if(id==="darts"){aimDarts(s?.lounge,x,y,dt);}else if(isBallCabinet(id)){const d=Number(!!pad.buttons[15]?.pressed)-Number(!!pad.buttons[14]?.pressed);adjustCabinetShot(s,id,d|| (Math.abs(x)>.22?x:0),id==="skee"?cabinetDt:dt);}else if(id==="pacolotl"){const dx=Number(!!pad.buttons[15]?.pressed)-Number(!!pad.buttons[14]?.pressed),dy=Number(!!pad.buttons[13]?.pressed)-Number(!!pad.buttons[12]?.pressed);if(dx||dy)steerPac(s,dx,dy);else pacStick(s,x,y);}else if(Math.abs(x)>.2||Math.abs(y)>.2){{aim.x=clamp(aim.x+x*dt*(id==="hockey"?650:480),0,W);aim.y=clamp(aim.y+y*dt*(id==="hockey"?650:480),id==="hockey"?H/2:0,H);}}const pressed=!!(pad.buttons[0]?.pressed||pad.buttons[7]?.pressed);if(id==="pool"&&!pressed&&prior)releasePool(s?.lounge);if(id==="hoops"&&!pressed)hoopArmed=true;if(pressed&&(!prior||id==="pusher"||(id==="hoops"&&hoopArmed&&!finished))){if(finished){if(!prior){init();if(id==="wheel"&&!finished)shoot();}}else shoot();}prior=pressed;}
 if((id==="pusher"||id==="hoops")&&(keys.has(" ")||keys.has("Enter")))shoot();
 if(id!=="hoops")tick(dt);soundTick();draw();play.state=s;play.aimX=aim.x/W;play.aimY=aim.y/H;frame=requestAnimationFrame(loop);};
 g.clearKeys();g.desktopMouse?.release();g.workQueue?.cancel("");g.combat?.stop();g.player.moving=false;g.arcadeRun=run;g.player.arcadePlay=play;if(id==="hockey"||id==="wheel"||id==="pusher"){g.player.x=endX;g.player.y=endY;g.player.facing="up";g.renderer.yaw=0;}screen?.classList.add("hockey-active");document.head.append(style);d.style.top="1%";{d.style.left="2%";d.style.transform="none";d.style.width="min(340px,29vw)";d.style.maxWidth="min(340px,29vw)";d.style.textAlign="left";if(window.innerWidth<750){d.style.left="50%";d.style.transform="translateX(-50%)";d.style.width="min(360px,90vw)";d.style.maxWidth="90vw";shotHud.style.left="50%";shotHud.style.transform="translateX(-50%)";shotHud.style.width="min(320px,88vw)";}}if(id==="pool"){d.style.boxSizing="border-box";d.style.width="min(340px,25vw)";d.style.maxWidth="none";d.style.padding="8px 12px";d.style.maxHeight="96vh";d.style.overflow="auto";if(window.innerWidth<750){d.style.width="min(360px,94vw)";d.style.maxHeight="44vh";} }document.body.append(d);
 if(matchMedia("(pointer: coarse)").matches){const back=document.createElement("button");back.textContent="Exit";back.style.pointerEvents="auto";back.onclick=close;d.append(back);const action=document.createElement("button");action.textContent="Action";action.style.pointerEvents="auto";if(id==="pool"){action.textContent="Hold to shoot";action.onpointerdown=()=>finished?init():shoot();action.onpointerup=()=>releasePool(s?.lounge);}else action.onclick=()=>finished?init():shoot();d.append(action);}
 init();if(id==="hockey")hint.textContent="Left stick / mouse: move mallet · B / Backspace: exit";draw();play.state=s;window.addEventListener("keydown",keydown,true);window.addEventListener("keyup",keyup,true);window.addEventListener("pointermove",pointer,true);window.addEventListener("pointerdown",click,true);window.addEventListener("pointerup",releaseClick,true);frame=requestAnimationFrame(loop);
}
