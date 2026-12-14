import {roomScene} from "./dev-rooms.js";
import {moveThroughPortal} from "./house.js";
import {resetJump} from "./player-motion.js";
import {interactionScore} from "./interaction-reach.js";
import {cancelDungeonRun} from "./dungeon-timing.js";

export const RUNE_GUARDIAN="rune_guardian";
const GUARDIAN=Object.freeze({
 name:"Rune Guardian",attack:6,strength:4,defense:3,maxHealth:18,maxHit:2,
 cooldown:3000,respawn:600000,speed:52,aggroRange:80,appearance:"golem",color:"#7ab8c2",aggressive:true
});
const id=i=>"essence-trial-"+(i+1);
const relics=(a)=>a.map(([key,text,x,y])=>({x,y,type:"rune-relic",text,trialKey:key,relicForm:key==="clue"?"tablet":"pedestal"}));
const GLYPHS=["mist","stone","spark"];
const CHARGES=Object.freeze({copper:2,silver:3,gold:4});
const DIRECTIONS=["North","East","South","West"];
const BEAMS=[1,0,2];
const def=[
 {name:"The Gate of Echoes",wall:"k",w:17,h:19,spawn:{x:8,y:16},gate:{x:8,y:2},
  walls:[[6,10,6,2],[10,10,10,2],[2,7,5,7],[11,7,14,7]],
  clue:"Carved riddle: “First the morning haze, then the bones of the mountain, then the tiny light that starts a fire.”",
  props:relics([["clue","Carved Riddle",8,10],["stone","Stone",4,10],["spark","Spark",12,10],["mist","Mist",8,5]])},
 {name:"The Balance Gallery",wall:"a",w:19,h:17,spawn:{x:9,y:14},gate:{x:9,y:2},
  walls:[[2,8,7,8],[11,8,16,8],[6,4,6,7],[12,4,12,7]],
  clue:"The lock requires exactly 6 charge. Copper adds 2, Silver 3, and Gold 4. Touch a weight again to remove it.",
  props:relics([["clue","Balance Instructions",9,11],["copper","Copper · 2",4,10],["silver","Silver · 3",14,10],["gold","Gold · 4",9,5]])},
 {name:"The Prism Hall",wall:"c",w:19,h:21,spawn:{x:9,y:18},gate:{x:9,y:2},
  walls:[[5,15,5,10],[13,15,13,10],[5,6,13,6]],
  clue:"Turn each prism clockwise. Point the Amber beam East, the Jade beam North, and the Violet beam South.",
  props:relics([["clue","Beam Diagram",9,14],["amber","Amber Prism",3,12],["jade","Jade Prism",9,9],["violet","Violet Prism",15,12]])}
];
const inRun=g=>g.essenceTrialRun?.player===g.player?g.essenceTrialRun:null;
const roomState=g=>inRun(g)?.states[g.scene.essenceTrialIndex];
const restart=()=>def.map(()=>({solved:false,sequence:0,weights:new Set(),beams:[0,0,0]}));

export function installEssenceTrials(world,arrival){
 world.monsters??={};world.monsters[RUNE_GUARDIAN]={...GUARDIAN};
 world.interiors??={};world.returnPoints??={};
 return def.map((d,i)=>{
  const rows=Array.from({length:d.h},(_,y)=>Array.from({length:d.w},(_,x)=>
   !x||!y||x===d.w-1||y===d.h-1?d.wall:"."));
  for(const [x1,y1,x2,y2] of d.walls){
   for(let y=Math.min(y1,y2);y<=Math.max(y1,y2);y++)for(let x=Math.min(x1,x2);x<=Math.max(x1,x2);x++)rows[y][x]=d.wall;
  }
  const retreat={x:d.spawn.x,y:d.h-2};
  const scene=roomScene(world,{id:id(i),name:d.name,width:d.w,height:d.h,tiles:rows.map(row=>row.join("")),
   spawn:d.spawn,exit:retreat,enemies:i===0?[{monster:RUNE_GUARDIAN,x:8,y:12}]:[],props:d.props},
   id(i),"outside",arrival,true);
  scene.devRoom=false;scene.essenceTrial=true;scene.essenceTrialIndex=i;
  // Reuse the existing luminous arch art without invoking the crafting focus.
  scene.portals=[
   {...retreat,target:"outside",arrival:{...arrival},essenceTrialExit:true,label:"Return to the sorcerer",arcaneAltar:"air",arcaneExit:true,arcaneRotation:2},
   {...d.gate,target:i<2?id(i+1):"essence-mine",essenceTrialGate:true,label:i<2?"Open the next trial chamber":"Enter the Rune Essence Dungeon",arcaneAltar:"air",arcaneExit:true}
  ];
  scene.enemies=[];
  world.interiors[scene.id]=scene;world.returnPoints[scene.id]={...arrival};
  return scene;
 });
}

function move(g,portal){
 g.combat.clearEncounter();g.workQueue.cancel("");g.clearKeys();resetJump(g.player);
 const scene=moveThroughPortal(g.world,g.player,portal);
 g.player.sprinting=false;g.player.gatherAnim=null;g.player.motionScene=null;g.location.textContent=scene.name;
 return scene;
}
export function enterEssenceTrials(g,createGroundEnemies){
 if(!g.world.interiors?.[id(0)]||g.scene?.dungeon||g.combat.hostile()||g.player.mount||g.player.testFlight||g.player.climb||g.player.jumpActive)return false;
 for(let i=0;i<def.length;i++){
  const scene=g.world.interiors[id(i)];scene.enemies=createGroundEnemies(scene,g.world.monsters);
  // The seal summons its guardian only for the trial; no repeatable loot or permanent shards.
  for(const e of scene.enemies)if(e.monsterId===RUNE_GUARDIAN)e.summonedBy="essence-gate-seal";
  scene.objects=scene.objects.filter(o=>!o.monsterLoot);
 }
 g.essenceTrialRun={player:g.player,states:restart()};
 g.dungeonLoot=[];g.dungeonRunRewards=[];g.dungeonCleared=false;cancelDungeonRun(g);
 move(g,{target:id(0)});
 g.notify("The Gate of Echoes · defeat the level 5 Rune Guardian, then read the carved riddle.");
 return true;
}
export function leaveEssenceTrials(g){
 if(!g.scene?.essenceTrial)return false;
 const portal=g.scene.portals.find(p=>p.essenceTrialExit);
 g.essenceTrialRun=null;g.dungeonLoot=[];g.dungeonRunRewards=[];g.dungeonCleared=false;cancelDungeonRun(g);
 move(g,portal);
 g.notify("Back with the sorcerer. The trials will reset when you return.");
 return true;
}
const hasGuardian=g=>g.scene.essenceTrialIndex===0&&g.scene.enemies.some(e=>e.monsterId===RUNE_GUARDIAN&&e.hp>0);
export function essenceTrialTarget(g){
 const scene=g.scene,p=g.player,t=scene.tileSize,idx=scene.essenceTrialIndex,r=roomState(g);
 if(!scene.essenceTrial||!r||p.jumpActive||p.climb||g.combat.hostile())return null;
 const o=scene.objects.filter(o=>o.trialKey).map(o=>({o,score:interactionScore(p,(o.x+.5)*t,(o.y+.5)*t,.82*t,.22*t)}))
   .filter(q=>Number.isFinite(q.score)).sort((a,b)=>a.score-b.score)[0]?.o;
 if(!o)return null;
 const k=o.trialKey,beam=["amber","jade","violet"].indexOf(k);
 const label=k==="clue"?"Read "+o.text:
  idx===1?(r.weights.has(k)?"Remove ":"Place ")+o.text:
  idx===2?"Turn "+o.text+" · "+DIRECTIONS[r.beams[beam]]:"Touch "+o.text;
 return {key:k,label,text:o.text};
}
export function essenceTrialObjective(g){
 if(!g.scene.essenceTrial)return "";
 const idx=g.scene.essenceTrialIndex,r=roomState(g);
 if(!r)return "Return to the sorcerer to restart the trials.";
 if(hasGuardian(g))return "Trial 1/3: defeat the Rune Guardian (level 5).";
 if(r.solved)return "Trial "+(idx+1)+"/3 solved. Use the arch at the north end.";
 if(idx===1)return "Trial 2/3: balance the charge at 6 ("+charge(r)+"/6).";
 if(idx===2)return "Trial 3/3: align the three prisms. Read the beam diagram.";
 return "Trial 1/3: solve the carved riddle ("+r.sequence+"/3 glyphs).";
}
const charge=r=>[...r.weights].reduce((n,k)=>n+CHARGES[k],0);
export function interactEssenceTrial(g){
 if(!g.scene.essenceTrial)return false;
 const target=essenceTrialTarget(g);
 if(!target)return false;
 if(hasGuardian(g)){g.notify("Defeat the Rune Guardian before waking the glyphs.");return true;}
 const {key:k,text}=target,idx=g.scene.essenceTrialIndex,d=def[idx],r=roomState(g);
 if(k==="clue"){g.notify(d.clue);return true;}
 if(r.solved){g.notify("This chamber is solved. Take the arch at the north end.");return true;}
 let result;
 if(idx===0){
  if(k!==GLYPHS[r.sequence]){r.sequence=k===GLYPHS[0]?1:0;result=r.sequence?"The sequence restarted with Mist.":"The sequence reset. Read the carved riddle if you need a hint.";}
  else{r.sequence++;result=text+" resonated · "+r.sequence+"/3.";}
  r.solved=r.sequence===GLYPHS.length;
 }else if(idx===1){
  if(r.weights.has(k))r.weights.delete(k);else r.weights.add(k);
  const n=charge(r);r.solved=n===6;result="Charge: "+n+"/6"+(n>6?" · remove a weight.":".");
 }else{
  const n=["amber","jade","violet"].indexOf(k);r.beams[n]=(r.beams[n]+1)%4;
  r.solved=r.beams.every((v,i)=>v===BEAMS[i]);result=text+" now points "+DIRECTIONS[r.beams[n]]+".";
 }
 g.audio.playEffect("interact");
 g.notify(r.solved?(idx===2?"The three seals release. The rune essence rock has appeared beyond the north arch.":"The seal opens. The north arch leads to the next trial."):result);
 return true;
}
export function travelEssenceTrial(g,portal,onComplete){
 if(!g.scene.essenceTrial||!g.scene.portals.includes(portal))return false;
 if(portal.essenceTrialExit)return leaveEssenceTrials(g);
 if(!portal.essenceTrialGate)return false;
 if(g.player.jumpActive||g.player.climb||g.player.testFlight||g.combat.hostile()){g.notify("Reach the arch safely before using it.");return true;}
 if(!roomState(g)?.solved){g.notify(hasGuardian(g)?"The seal is guarded. Defeat the Rune Guardian first.":"The seal is locked. Solve this chamber’s puzzle first.");return true;}
 if(g.scene.essenceTrialIndex===2){
  // Keep progress so a failed entry can be retried; only drop it after transfer.
  if(typeof onComplete==="function"&&onComplete(portal))g.essenceTrialRun=null;
  return true;
 }
 const next=move(g,portal);g.audio.playEffect("interact");g.notify(next.name+" · look for the carved tablet.");
 return true;
}
