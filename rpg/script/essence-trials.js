import {clearEssenceRun} from "./essence-mine.js";
import {moveThroughPortal} from "./house.js";
import {resetJump} from "./player-motion.js";
import {interactionScore} from "./interaction-reach.js";
import {cancelDungeonRun} from "./dungeon-timing.js";
import {installTrialLayout,TRIAL_HUB,trialWingId} from "./essence-trial-world.js";
import {openBlockTrial,openColorTrial,resetBlockTrial,resetEssenceTrialPuzzles,resetTrialLevers,toggleTrialLever,allTrialLeversOn,trialLeverOn,trialLeverTile,TRIAL_LEVER_GATES,TRIAL_LEVER_SWITCHES} from "./essence-trial-puzzles.js";
export const RUNE_GUARDIAN="rune_guardian"; // Existing catalog identifier.
const relic=(trialKey,text,x,y,relicForm="pedestal")=>({id:"essence-trial-"+trialKey,trialKey,text,name:text,x,y,type:"rune-relic",relicForm});
const props=i=>i===0?[relic("stones","Sliding Stones",12,15),relic("reset","Wall Reset",2,15,"tablet")]:
 i===1?[relic("valves","Prism Valves",12,8),relic("target","Wall Light",12,1,"tablet")]:
 Object.entries(TRIAL_LEVER_SWITCHES).map(([id,[x,y]],j)=>relic("lever-"+id,["Sun Lever","Moon Lever","Star Lever","Dawn Lever"][j],x,y));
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
 resetEssenceTrialPuzzles(g);
 const hub=g.world.interiors?.[TRIAL_HUB];if(hub)hub.trialOpenSeals=0;
 for(let i=0;i<3;i++){const s=g.world.interiors?.[trialWingId(i)];if(!s)continue;resetTrialLevers(s);delete s.trialColorMix;delete s.trialStoneCells;s.trialSealOpen=false;}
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
 if(!scene?.essenceTrial&&!scene?.essenceMine)return false;
 const hub=g.world.interiors?.[TRIAL_HUB],portal=hub?.portals.find(p=>p.essenceTrialExit)??{target:"outside"};
 clearEssenceRun(g);g.essenceTrialRun=null;cancelDungeonRun(g);
 resetGuardians(g,createGroundEnemies);
 move(g,portal);g.player.trialSafe=null;
 return true;
}
export function enterEssenceTrials(g,createGroundEnemies){
 if(!g.world.interiors?.[TRIAL_HUB]||g.scene?.dungeon||g.combat.hostile()||g.player.mount||g.player.testFlight||g.player.climb||g.player.jumpActive)return false;
 resetGuardians(g,createGroundEnemies);
 g.essenceTrialRun={player:g.player,states:Array.from({length:3},()=>({solved:false}))};
 g.dungeonLoot=[];g.dungeonRunRewards=[];g.dungeonCleared=false;cancelDungeonRun(g);
 const next=move(g,{target:TRIAL_HUB});g.player.trialSafe=null;if(g.renderer){g.renderer.yaw=0;g.renderer.pitch=-.13;}g.notify(next.name);
 return true;
}
export function leaveEssenceTrials(g){
 if(!g.scene?.essenceTrial)return false;
 const hub=g.world.interiors[TRIAL_HUB],portal=hub?.portals.find(p=>p.essenceTrialExit);
 if(!portal)return false;
 resetPuzzleState(g);g.essenceTrialRun=null;g.dungeonLoot=[];g.dungeonRunRewards=[];g.dungeonCleared=false;cancelDungeonRun(g);
 move(g,portal);g.notify("Back with Vey. The trials reset when you leave.");return true;
}
const hasGuardian=g=>Boolean(g.scene.essenceTrialIndex>=0&&g.scene.enemies?.some(e=>e.hp>0));
export function essenceTrialTarget(g){
 const scene=g.scene,p=g.player,t=scene.tileSize,r=roomState(g);
 if(!scene.essenceTrial||!r||p.jumpActive||p.climb||p.testFlight||g.combat.hostile())return null;
 const o=scene.objects.filter(o=>o.trialKey).map(o=>({o,score:interactionScore(p,(o.x+.5)*t,(o.y+.5)*t,1.05*t,.21*t)}))
  .filter(q=>Number.isFinite(q.score)).sort((a,b)=>a.score-b.score)[0]?.o;
 if(!o)return null;
 const k=o.trialKey,id=k.startsWith("lever-")?k.slice(6):null;
 return {key:k,label:id?(trialLeverOn(scene,id)?"Switch off ":"Switch on ")+o.text:k==="reset"?"Reset stones":k==="target"?"Inspect wall light":"Use "+o.text,text:o.text};
}
export function essenceTrialObjective(g){
 const scene=g.scene,run=inRun(g),r=roomState(g);
 if(!scene.essenceTrial)return "";
 if(!run)return "Return to Vey to restart the trials.";
 if(scene.essenceTrialHub){const n=run.states.filter(s=>s.solved).length;return n===3?"All three seals are open. Enter the Rune Essence cavern.":n+"/3 seals open · Explore the three wings.";}
 if(hasGuardian(g))return "Defeat "+(scene.enemies.find(e=>e.hp>0)?.def?.name??"the guardian")+".";
 return r?.solved?"Seal open. Return to the central platform.":["Slide the stones onto the matching sockets.","Match the wall light with the three valves.","Open all four lever circuits."][scene.essenceTrialIndex]??"";
}
export function interactEssenceTrial(g){
 if(!g.scene.essenceTrial)return false;
 const target=essenceTrialTarget(g);if(!target)return false;
 if(hasGuardian(g)){g.notify("Defeat the guardian first.");return true;}
 const scene=g.scene,r=roomState(g),k=target.key;
 if(r.solved){g.notify("The seal is open.");return true;}
 const solve=()=>{if(g.scene!==scene||roomState(g)!==r)return;r.solved=true;scene.trialSealOpen=true;g.world.interiors[TRIAL_HUB].trialOpenSeals=inRun(g).states.reduce((mask,s,i)=>s.solved?mask|(1<<i):mask,0);g.audio.playEffect("interact");g.notify("The seal opens. Return to the central platform.");};
 if(k==="reset"){resetBlockTrial(g);g.audio.playEffect("interact");g.notify("The stones slide back to their starting positions.");return true;}
 if(k==="target"){g.notify("Match that light at the valves.");return true;}
 if(k==="stones"||k==="valves"){
  g.desktopMouse?.release();g.mobile?.setMenu(false);
  return k==="stones"?openBlockTrial(g,solve):openColorTrial(g,solve,scene);
 }
 if(k.startsWith("lever-")){
  const id=k.slice(6),gate=TRIAL_LEVER_GATES.ab,t=scene.tileSize;
  if(id==="a"&&trialLeverOn(scene,id)&&Math.abs(g.player.x/t-gate[0]-.5)<.75&&Math.abs(g.player.y/t-gate[1]-.5)<.65){g.notify("Step out of the gate before closing it.");return true;}
  toggleTrialLever(scene,id);
  if(allTrialLeversOn(scene))solve();else g.audio.playEffect("interact");
  return true;
 }
 return false;
}
export function travelEssenceTrial(g,portal,onComplete){
 if(!g.scene.essenceTrial||!g.scene.portals.includes(portal))return false;
 if(g.player.jumpActive||g.player.climb||g.player.testFlight||g.combat.hostile()){g.notify("Reach the arch safely before using it.");return true;}
 if(portal.essenceTrialExit)return leaveEssenceTrials(g);
 const run=inRun(g);if(!run){g.notify("Return to Vey to restart the trials.");return true;}
 if(Number.isInteger(portal.essenceTrialWing)||portal.essenceTrialReturn){const next=move(g,portal);g.audio.playEffect("interact");g.notify(next.name);return true;}
 if(!portal.essenceTrialGate)return false;
 if(!run.states.every(s=>s.solved)){g.notify("The three wing seals must be opened first.");return true;}
 if(typeof onComplete==="function"&&onComplete(portal))g.essenceTrialRun=null;
 return true;
}
