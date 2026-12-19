import {LOOM_LOW_ENDS} from "./loom-low-routes.js";
import {clearEssenceRun,isEssenceMining} from "./essence-mine.js";
import {moveThroughPortal} from "./house.js";
import {resetJump} from "./player-motion.js";
import {interactionScore} from "./interaction-reach.js";
import {cancelDungeonRun} from "./dungeon-timing.js";
import {installTrialLayout,TRIAL_HUB,trialWingId} from "./essence-trial-world.js";
import {SLIDE_GOAL,TRIAL_COLOR_TARGET,resetTrialLevers,toggleTrialLever,allTrialLeversOn,trialLeverOn,trialLeverTile,TRIAL_LEVER_GATES,TRIAL_LEVER_HANDLES,TRIAL_LEVER_NAMES,trialGateOpen,trialLeverReach,trialGuardianAlive,trialStoneAhead,slideCells,blockTrialSolved,pushRoomStone,resetRoomStones,SLIDE_NAMES,TRIAL_VALVES,TRIAL_DRAIN,TRIAL_CHANNELS,toggleRoomValve,advanceRoomValves,resetRoomValves} from "./essence-trial-puzzles.js";
export const RUNE_GUARDIAN="rune_guardian"; // Existing catalog identifier.
const relic=(trialKey,text,x,y,relicForm="pedestal")=>({id:"essence-trial-"+trialKey,trialKey,text,name:text,x,y,type:"rune-relic",relicForm});
const props=i=>i===0?[relic("reset","Wall Reset",2,10,"tablet")]:
 i===1?[...TRIAL_VALVES.map(([x,z],k)=>relic("valve-"+k,TRIAL_CHANNELS[k]+" valve",x,z)),relic("drain","Drain",...TRIAL_DRAIN)]:
 TRIAL_LEVER_HANDLES.map(({id,key,x,z})=>({...relic("lever-"+key,TRIAL_LEVER_NAMES[id]+" Lever",x,z),trialCircuit:id}));
function tile(i,x,z,fallback){
 if(i!==2)return fallback;
 if(Object.values(TRIAL_LEVER_GATES).some(([a,b])=>a===x&&b===z))return ".";
 if(z===13)return x===5?".":"#";
 if(z===7&&x>0&&x<23||x===11&&z>0&&z<13)return "#";
 return fallback;
}
export function installEssenceTrials(world,arrival){
 const scenes=installTrialLayout(world,arrival,props,tile),wing=scenes[2],prior=wing.visualTile;
 wing.visualTile=(x,z)=>trialLeverTile(wing,x,z,prior?.call(wing,x,z)??wing.tiles[z]?.[x]);
 return scenes;
}
const inRun=g=>g.essenceTrialRun?.player===g.player?g.essenceTrialRun:null;
const roomState=g=>inRun(g)?.states[g.scene.essenceTrialIndex];
function move(g,portal){
 g.combat.clearEncounter();g.workQueue.cancel("");g.clearKeys();resetJump(g.player);
 const scene=moveThroughPortal(g.world,g.player,portal);
 g.player.sprinting=false;g.player.gatherAnim=null;g.player.motionScene=null;g.location.textContent=scene.name;
 return scene;
}
function resetPuzzleState(g){
 const hub=g.world.interiors?.[TRIAL_HUB];if(hub)hub.trialOpenSeals=0;
 for(let i=0;i<3;i++){const s=g.world.interiors?.[trialWingId(i)];if(!s)continue;resetTrialLevers(s);resetRoomValves(s);resetRoomStones(s);s.trialSealOpen=false;}
}
function resetGuardians(g,createGroundEnemies){
 resetPuzzleState(g);
 for(let i=0;i<3;i++){
  const scene=g.world.interiors?.[trialWingId(i)];if(!scene)continue;
  scene.enemies=createGroundEnemies(scene,g.world.monsters);
  for(const e of scene.enemies)e.summonedBy="essence-gate-seal";
  scene.objects=scene.objects.filter(o=>!o.monsterLoot);
 }
}
export function exitDefeatedEssence(g,createGroundEnemies){
 const scene=g.scene;
 if(!scene?.essenceTrial)return false;
 const portal={target:"outside",arrival:g.world.returnPoints?.[TRIAL_HUB]};
 clearEssenceRun(g);g.essenceTrialRun=null;cancelDungeonRun(g);
 resetGuardians(g,createGroundEnemies);
 move(g,portal);g.player.trialSafe=null;
 return true;
}
export function enterEssenceTrials(g,createGroundEnemies){
 if(!g.world.interiors?.[TRIAL_HUB]||g.scene?.dungeon||g.combat.hostile()||g.player.mount||g.player.testFlight||g.player.climb||g.player.jumpActive)return false;
 clearEssenceRun(g);resetGuardians(g,createGroundEnemies);
 g.essenceTrialRun={player:g.player,states:Array.from({length:3},()=>({solved:false}))};
 g.dungeonLoot=[];g.dungeonRunRewards=[];g.dungeonCleared=false;cancelDungeonRun(g);
 const next=move(g,{target:TRIAL_HUB});g.player.trialSafe=null;if(g.renderer){g.renderer.yaw=0;g.renderer.pitch=-.13;}g.notify(next.name);
 return true;
}
export function leaveEssenceTrials(g){
 if(!g.scene?.essenceTrial)return false;
 const portal={target:"outside",arrival:g.world.returnPoints?.[TRIAL_HUB]};
 resetPuzzleState(g);g.essenceTrialRun=null;g.dungeonLoot=[];g.dungeonRunRewards=[];g.dungeonCleared=false;cancelDungeonRun(g);
 move(g,portal);g.notify("Back with Vey. The trials reset when you leave.");return true;
}
const hasGuardian=g=>trialGuardianAlive(g.scene);
export function loomFairyTarget(g){
 const s=g.scene,p=g.player,t=s?.tileSize;
 if(!s?.essenceTrialHub||g.dying||p.jumpActive||p.mount||p.climb||p.testFlight||p.devFlying||p.loomFairyFlight||g.combat.hostile()||!s.parkourSupports(p.x/t,p.y/t))return null;
 return LOOM_LOW_ENDS.find(f=>s.parkourSurfaceAt(p.x/t,p.y/t)===f.y&&Math.hypot(p.x/t-f.fairyX,p.y/t-f.fairyZ)<=.75)??null;
}
export function tickLoomFairy(g,dt){
 const p=g.player,f=p.loomFairyFlight,s=g.scene;
 if(!f)return false;
 if(s!==f.scene||g.dying){delete p.loomFairyFlight;resetJump(p);return false;}
 f.elapsed+=dt;
 const q=Math.min(1,f.elapsed/2.1),e=q*q*(3-2*q),to=17.5*s.tileSize;
 p.x=f.x+(to-f.x)*e;p.y=f.y+(to-f.y)*e;
 p.motionX=p.x;p.motionY=p.y;
 p.jumpGround=f.altitude*(1-e)+3.55*Math.sin(Math.PI*q);
 p.jumpHeight=p.jumpGround-(s.parkourSurfaceAt(p.x/s.tileSize,p.y/s.tileSize)??0);
 if(q<1)return true;
 delete p.loomFairyFlight;resetJump(p);p.motionScene=s;p.trialSafe={x:to,y:to};
 g.notify("The wind fairy sets you down at the center.");
 return true;
}
export function essenceTrialTarget(g){
 const scene=g.scene,p=g.player,t=scene.tileSize,r=roomState(g);
 if(loomFairyTarget(g))return {key:"loom-fairy",label:"Ask the wind fairy for a lift"};
 if(!scene.essenceTrial||!r||p.jumpActive||p.climb||p.testFlight||hasGuardian(g)||g.combat.hostile())return null;
 const stone=trialStoneAhead(scene,p);
 if(stone)return {key:"stone",stone,label:"Push "+SLIDE_NAMES[stone.index]+" stone"};
 const o=scene.objects.filter(o=>o.trialKey).map(o=>({o,score:o.trialCircuit?trialLeverReach(scene,p,o):interactionScore(p,(o.x+.5)*t,(o.y+.5)*t,1.05*t,.21*t)}))
  .filter(q=>Number.isFinite(q.score)).sort((a,b)=>a.score-b.score)[0]?.o;
 if(!o)return null;
 const k=o.trialKey,id=o.trialCircuit;
 return {key:k,circuit:id,label:id?(trialLeverOn(scene,id)?"Switch off ":"Switch on ")+o.text:k==="reset"?"Reset stones":k.startsWith("valve-")?(scene.trialValveFlow?.[Number(k.slice(6))]?"Close ":"Open ")+o.text:k==="drain"?"Drain the mixer":"Use "+o.text,text:o.text};
}
export function essenceTrialObjective(g){
 const scene=g.scene,run=inRun(g),r=roomState(g);
 if(!scene.essenceTrial)return "";
 if(isEssenceMining(g))return g.essenceRun.startsAt==null?"Break your first essence to start mining.":"Chase the rune stone, bonus nodes, or chests.";
 if(!run)return "Return to Vey to restart the trials.";
 if(scene.essenceTrialHub){const n=run.states.filter(s=>s.solved).length;return n===3?"All three circles are lit. The rune stone is at the center.":n+"/3 seals open · Explore the three wings.";}
 if(hasGuardian(g))return "Defeat "+(scene.enemies.find(e=>e.hp>0)?.def?.name??"the guardian")+".";
 if(r?.solved)return "Seal open. Return to the central platform.";
 const hints=["Slide the stones onto the matching sockets.","Match the wall light with the three valves.","Power all four circuits. Both Sun handles control the same shutter."];
 const shortcut=canCompleteTrialAsAdmin(g)?(g.mobile?.inputKind==="playstation"?"Triangle":"Y")+" · Complete puzzle (admin)":"";
 return [hints[scene.essenceTrialIndex],shortcut].filter(Boolean).join("\n");
}
function completeRoom(g,scene,r){
 if(!r||r.solved||g.scene!==scene||roomState(g)!==r)return false;
 r.solved=true;scene.trialSealOpen=true;
 g.world.interiors[TRIAL_HUB].trialOpenSeals=inRun(g).states.reduce((mask,s,i)=>s.solved?mask|(1<<i):mask,0);
 g.audio.playEffect("interact");g.notify("The seal opens. Return to the central platform.");return true;
}
export function canCompleteTrialAsAdmin(g){
 const s=g.scene,p=g.player,run=inRun(g),r=run?.states[s?.essenceTrialIndex];
 return Boolean(g.active&&s?.essenceTrial&&r&&!r.solved&&g.adminTest?.allowed===true&&
  g.saves?.uid&&g.saves.auth?.currentUser?.uid===g.saves.uid&&!g.saves.blocked&&
  !g.saves.resetting&&!g.saves.deathPending&&!g.saves.bankPending&&!g.mobile?.menuOpen&&
  !g.developer?.active&&!p?.jumpActive&&!p?.climb&&!p?.mount&&!p?.testFlight&&
  !trialGuardianAlive(s)&&!g.combat.hostile());
}
export function completeTrialAsAdmin(g){
 if(!canCompleteTrialAsAdmin(g)||g.paused?.())return false;
 const s=g.scene,r=roomState(g);
 if(s.essenceTrialIndex===0)s.trialStoneCells=[...SLIDE_GOAL];
 if(s.essenceTrialIndex===1){s.trialColorMix=[...TRIAL_COLOR_TARGET];s.trialValveFlow=[false,false,false];}
 if(s.essenceTrialIndex===2)s.trialLeverState={a:true,b:true,c:true,d:true};
 return completeRoom(g,s,r);
}
export function tickEssenceTrialPuzzles(g,dt){
 const scene=g.scene;if(!scene?.essenceTrial||scene.essenceTrialIndex!==1||trialGuardianAlive(scene))return;
 const r=roomState(g);if(r&&!r.solved&&advanceRoomValves(scene,dt))completeRoom(g,scene,r);
}
export function interactEssenceTrial(g){
 if(!g.scene.essenceTrial)return false;
 if(g.player.loomFairyFlight)return true;
 const fairy=loomFairyTarget(g);
 if(fairy){
  const p=g.player;g.workQueue.cancel("");g.clearKeys();p.moving=false;p.sprinting=false;
  p.loomFairyFlight={scene:g.scene,x:p.x,y:p.y,elapsed:0};
  p.loomFairyFlight.altitude=fairy.y;
  p.jumpActive=true;p.jumpGround=fairy.y;
  g.audio.playEffect("interact");g.notify("The wind fairy catches the current.");return true;
 }
 const target=essenceTrialTarget(g);if(!target)return false;
 if(hasGuardian(g)){g.notify("Defeat the guardian first.");return true;}
 const scene=g.scene,r=roomState(g),k=target.key;
 if(r.solved){g.notify("The seal is open.");return true;}
 const solve=()=>completeRoom(g,scene,r);
 if(k==="reset"){resetRoomStones(scene);g.audio.playEffect("interact");g.notify("The stones slide back to their starting positions.");return true;}
 if(k==="stone"){
  if(pushRoomStone(scene,target.stone)){
   g.audio.playEffect("interact");
   if(blockTrialSolved(slideCells(scene)))solve();
  }else g.audio.playEffect("miss");
  return true;
 }
 if(k.startsWith("valve-")){
  toggleRoomValve(scene,Number(k.slice(6)));g.audio.playEffect("interact");
  if(advanceRoomValves(scene,0))solve();return true;
 }
 if(k==="drain"){resetRoomValves(scene);g.audio.playEffect("interact");return true;}
 if(k.startsWith("lever-")){
  const id=target.circuit;
  const was=scene.trialLeverState;
  const updated={...was,[id]:!trialLeverOn(scene,id)};
  const next={trialLeverState:updated};
  const t=scene.tileSize,radius=(g.player.radius??11)/t;
  for(const [gate,[x,z]] of Object.entries(TRIAL_LEVER_GATES)){
   if(!allTrialLeversOn(next)&&trialGateOpen(scene,gate)&&!trialGateOpen(next,gate)&&
      Math.abs(g.player.x/t-x-.5)<.5+radius&&Math.abs(g.player.y/t-z-.5)<.5+radius){
    g.notify("Step clear of the shutter before closing it.");return true;
   }
  }
  toggleTrialLever(scene,id);
  if(allTrialLeversOn(scene))solve();else g.audio.playEffect("interact");
  return true;
 }
 return false;
}
export function travelEssenceTrial(g,portal,onComplete){
 if(!g.scene.essenceTrial||!g.scene.portals.includes(portal))return false;
 if(g.player.jumpActive||g.player.climb||g.player.testFlight||g.combat.hostile()){g.notify("Reach the stone safely before using it.");return true;}
 if(isEssenceMining(g)){g.notify("The three seals are already open. Mine the stone at the center.");return true;}
 const run=inRun(g);if(!run){g.notify("Return to Vey to restart the trials.");return true;}
 if(!(Number.isInteger(portal.essenceTrialWing)||portal.essenceTrialReturn))return false;
 const next=move(g,portal);g.audio.playEffect("interact");
 if(Number.isInteger(portal.essenceTrialWing)){
  for(const e of next.enemies??[]){
   if(e.hp<=0||!e.def?.aggressive)continue;
   e.alert=true;e.returning=false;e.nav=null;e.regenCarry=0;e.patrolTarget=null;
   e.facingAngle=Math.atan2(g.player.y-e.y,g.player.x-e.x);
   e.attackAt=(g.combat.time??0)+650;
  }
 }
 if(portal.essenceTrialReturn&&run.states.every(s=>s.solved)&&typeof onComplete==="function"){
  if(onComplete())return true;
 }
 g.notify(next.name);return true;
}
