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

export function openBowling(g,station,onScore){
 if(g.arcadeRun||g.rangeRun)return;
 if(!g.renderer.view?.shown){g.notify("Switch to a 3D camera to bowl.");return;}
 if(g.inventory.capacityFor("range_ticket")<1){g.notify("Make room for arcade tickets first.");return;}
 if(!g.inventory.exchange([{id:"coin",quantity:1}],[])){g.notify("Bowling costs one Village Coin.");return;}
 const scene=g.scene,screen=g.screen??document.getElementById("game-screen"),s=createBowling(),play={id:"bowling",station,scene,state:s},keys=new Set();let frame=0,last=0,closed=false,awarded=false,priorA=true,priorB=true,priorX=true;
 const hud=document.createElement("div");hud.style.cssText="position:fixed;inset:0;z-index:5000;pointer-events:none;color:#fff;font:14px system-ui";
 const board=document.createElement("div");board.style.cssText="position:absolute;top:2%;left:50%;transform:translateX(-50%);width:min(850px,94vw);background:#14283bef;border:1px solid #7eb8d4;border-radius:8px;padding:8px;text-align:center";
 const title=document.createElement("strong");title.textContent="STARLIGHT LANES · Lane 2";const grid=document.createElement("div");grid.style.cssText="display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:2px;margin-top:7px";
 const cells=Array.from({length:10},(_,i)=>{const d=document.createElement("div");d.style.cssText="border:1px solid #52687e;border-radius:3px;min-width:0;padding:3px";grid.append(d);return d;});const status=document.createElement("div");status.style.marginTop="6px";board.append(title,grid,status);
 const lower=document.createElement("div");lower.style.cssText="position:absolute;bottom:3%;left:50%;transform:translateX(-50%);width:min(640px,94vw);text-align:center;background:#14283bef;border-radius:8px;padding:10px";
 const values=document.createElement("div"),help=document.createElement("div");help.style.cssText="font-size:12px;margin-top:7px";help.textContent="Left stick: position / power · Right stick: angle / hook · A or RT: bowl · X: reset aim · B: exit";const keyboard=document.createElement("small");keyboard.textContent="Keyboard: WASD position/power · Q/E angle · R/F hook · Space bowl · Backspace exit";keyboard.style.display="block";lower.append(values,help,keyboard);hud.append(board,lower);
 const css=document.createElement("style");css.textContent="#game-screen.arcade-bowling-active .game-hud,#game-screen.arcade-bowling-active .game-bottom,#game-screen.arcade-bowling-active .rpg-map-rail,#game-screen.arcade-bowling-active #interaction-prompt,#game-screen.arcade-bowling-active #rpg-resume-camera,#game-screen.arcade-bowling-active .mobile-action-controls,#game-screen.arcade-bowling-active .rpg-touch-stick,#game-screen.arcade-bowling-active #rpg-camera-crosshair{display:none!important}";document.head.append(css);
 const run={open:true,scene,close:()=>close()};const close=()=>{if(closed)return;closed=true;cancelAnimationFrame(frame);window.removeEventListener("keydown",down,true);window.removeEventListener("keyup",up,true);window.removeEventListener("blur",blur);if(g.arcadeRun===run)g.arcadeRun=null;delete g.player.arcadePlay;screen?.classList.remove("arcade-bowling-active");hud.remove();css.remove();g.clearKeys();};
 const resetAim=()=>{if(s.phase==="aim"){s.position=0;s.angle=0;s.power=.72;s.hook=0;}};
 const action=()=>{if(s.phase==="aim")launchBowling(s);};
 const down=e=>{if(closed)return;e.preventDefault();e.stopImmediatePropagation();const k=e.key.toLowerCase();if(["escape","backspace","browserback","b"].includes(k)){close();return;}keys.add(k);if(!e.repeat){if(k===" "||k==="enter")action();if(k==="x")resetAim();}};
 const up=e=>{keys.delete(e.key.toLowerCase());e.stopImmediatePropagation();};const blur=()=>keys.clear();
 let boardStamp="";const draw=()=>{const stamp=JSON.stringify([s.frames,s.frame]);if(stamp!==boardStamp){boardStamp=stamp;for(const [i,f] of bowlingScoreboard(s).entries()){cells[i].textContent="";const a=document.createElement("small");a.textContent=f.label;const b=document.createElement("div");b.textContent=f.rolls||"·";const c=document.createElement("strong");c.textContent=f.total??" ";cells[i].append(a,b,c);cells[i].style.background=i===s.frame?"#315b72":"transparent";}}
 status.textContent=s.phase==="done"?"Final score "+s.score+" · Press B / Backspace to leave":s.phase==="aim"?"Frame "+(s.frame+1)+" · Ball "+(s.frames[s.frame].length+1)+" · Score "+s.score:s.phase==="roll"?"Ball rolling…":s.phase==="settle"?"Pins settling…":"Pinsetter · "+s.lastPins+" down";
 values.textContent="Position "+Math.round(s.position)+"  |  Power "+Math.round(s.power*100)+"%  |  Angle "+Math.round(s.angle*100)+"  |  Hook "+Math.round(s.hook*100);};
 const loop=now=>{if(closed)return;if(g.scene!==scene||!g.active||!g.renderer.view||g.dying){close();return;}const dt=Math.min(.05,(now-(last||now))/1000);last=now;const pad=Array.from(navigator.getGamepads?.()??[]).find(Boolean),axis=n=>Math.abs(n??0)>.18?n:0;
 if(pad){const a=!!(pad.buttons[0]?.pressed||pad.buttons[7]?.pressed),b=!!pad.buttons[1]?.pressed,x=!!pad.buttons[2]?.pressed;if(b&&!priorB){close();return;}if(a&&!priorA)action();if(x&&!priorX)resetAim();priorA=a;priorB=b;priorX=x;if(s.phase==="aim"){aimBowling(s,axis(pad.axes[0]),axis(pad.axes[1]),dt);s.angle=clamp(s.angle+axis(pad.axes[2])*dt*.45,-.8,.8);s.hook=clamp(s.hook-axis(pad.axes[3])*dt*.75,-1,1);}}
 const k=(a,b)=>(keys.has(a)?1:0)-(keys.has(b)?1:0);if(s.phase==="aim"){aimBowling(s,k("d","a")+k("arrowright","arrowleft"),k("s","w")+k("arrowdown","arrowup"),dt);s.angle=clamp(s.angle+k("e","q")*dt*.45,-.8,.8);s.hook=clamp(s.hook+k("r","f")*dt*.75,-1,1);}
 tickBowling(s,dt);if(s.phase==="done"&&!awarded){awarded=true;const tickets=Math.max(1,Math.floor(s.score/20));onScore(g,"bowling",s.score,tickets);help.textContent="Earned "+tickets+" arcade tickets · B / Backspace exits";}draw();frame=requestAnimationFrame(loop);};
 if(matchMedia("(pointer: coarse)").matches){for(const [label,fn] of [["◀",()=>aimBowling(s,-1,0,.25)],["▶",()=>aimBowling(s,1,0,.25)],["Power +",()=>aimBowling(s,0,-1,.25)],["Bowl",action],["Exit",close]]){const b=document.createElement("button");b.textContent=label;b.style.pointerEvents="auto";b.onclick=fn;lower.append(b);}}
 g.clearKeys();g.desktopMouse?.release();g.workQueue?.cancel("");g.combat?.stop();g.player.moving=false;g.arcadeRun=run;g.player.arcadePlay=play;screen?.classList.add("arcade-bowling-active");document.body.append(hud);window.addEventListener("keydown",down,true);window.addEventListener("keyup",up,true);window.addEventListener("blur",blur);void g.saves?.save();draw();frame=requestAnimationFrame(loop);
}
