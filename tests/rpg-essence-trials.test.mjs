import test from "node:test";
import assert from "node:assert/strict";
import {installEssenceTrials,enterEssenceTrials,interactEssenceTrial,essenceTrialTarget,essenceTrialObjective,tickEssenceTrialPuzzles,canCompleteTrialAsAdmin,completeTrialAsAdmin,travelEssenceTrial,leaveEssenceTrials,exitDefeatedEssence} from "../rpg/script/essence-trials.js";
import {SLIDE_DIRS,slideCells,slideCell,SLIDE_GOAL,TRIAL_VALVES,TRIAL_DRAIN,TRIAL_COLOR_TARGET,TRIAL_LEVER_GATES,allTrialLeversOn,trialGateOpen} from "../rpg/script/essence-trial-puzzles.js";
import {createEnemies,attackPathClear} from "../rpg/script/combat.js";
import {createPlayer, movePlayer} from "../rpg/script/player.js";
import {canOccupy} from "../rpg/script/world.js";
import {dungeonSavePosition} from "../rpg/script/dungeon-exit.js";
import {stripWorldSignboards} from "../rpg/script/map-signs.js";
import {placeEssenceSorcerer,resetEssenceQuestAfterDefeat,essenceQuestStage,RUNE_STAGE} from "../rpg/script/essence-quest.js";

import {addEssenceMine,ESSENCE_MINE} from "../rpg/script/essence-mine.js";

const arrival={x:31,y:24};
function fixture(){
 const world={id:"outside",name:"Willowfin",spawn:arrival,tileSize:48,items:{},monsters:{},interiors:{},returnPoints:{}};
 const scenes=installEssenceTrials(world,arrival);
 const p=createPlayer(world);p.mapId="outside";
 const game={world,player:p,get scene(){return world.interiors[p.mapId]??world;},notify(s){this.last=s;},combat:{hostile:()=>false,clearEncounter(){}},workQueue:{cancel(){}},clearKeys(){},location:{},audio:{playEffect(){}}};
 assert.ok(enterEssenceTrials(game,createEnemies));return {game,scenes};
}
// Use the same movement, collision, facing and reach as the keyboard entry point.
function walkTo(game,target,adjacent=false){
 const w=game.scene,p=game.player,t=w.tileSize;
 const initial={x:Math.floor(p.x/t),y:Math.floor(p.y/t),route:[]};
 const dirs=[[0,-1,"w","up"],[0,1,"s","down"],[-1,0,"a","left"],[1,0,"d","right"]];
 const seen=new Set([initial.x+","+initial.y]),pending=[initial];let goal=null;
 for(let i=0;i<pending.length;i++){
  const a=pending[i],dist=Math.abs(a.x-target.x)+Math.abs(a.y-target.y);
  if(dist===Number(adjacent)){goal=a;break;}
  for(const [dx,dy,key] of dirs){
   const x=a.x+dx,y=a.y+dy,k=x+","+y;
   if(!seen.has(k)&&canOccupy(w,(x+.5)*t,(y+.5)*t,p.radius)){
    seen.add(k);pending.push({x,y,route:[...a.route,{x,y,key}]});
   }
  }
 }
 assert.ok(goal,"could not walk to "+JSON.stringify(target)+" in "+w.name);
 for(const a of goal.route){
  const x=(a.x+.5)*t,y=(a.y+.5)*t;
  for(let n=0;n<30&&Math.hypot(p.x-x,p.y-y)>.001;n++){
   movePlayer(p,w,new Set([a.key]),Math.min(.04,Math.hypot(p.x-x,p.y-y)/p.speed));
  }
  assert.ok(Math.hypot(p.x-x,p.y-y)<.001,"walking stalled at "+a.x+","+a.y+" in "+w.name);
 }
 if(adjacent)p.facing=dirs.find(([dx,dy])=>goal.x+dx===target.x&&goal.y+dy===target.y)[3];
}
function portal(game,predicate,done){
 const portal=game.scene.portals.find(predicate);
 assert.ok(portal); assert.ok(travelEssenceTrial(game,portal,done));
}
function useLever(game,id,point,facing){
 walkTo(game,point);game.player.facing=facing;
 assert.equal(essenceTrialTarget(game)?.circuit,id);
 assert.ok(interactEssenceTrial(game));
}
test("the hub gates the mine behind all three seals and lets a failed transfer retry",()=>{
 const {game:g,scenes}=fixture(),hub=g.scene;
 assert.equal(hub.essenceTrialHub,true);
 assert.equal(scenes.length,3);
 assert.equal(new Set(scenes.flatMap(s=>s.enemies.map(e=>e.monsterId))).size,3);
 for(const s of scenes){assert.equal(s.enemies.length,1);assert.equal(s.enemies[0].summonedBy,"essence-gate-seal");}
 let requests=0;const finish=()=>{requests++;return false;};
 portal(g,p=>p.essenceTrialGate,finish);assert.equal(requests,0);assert.equal(g.scene,hub);
 for(const i of [1,0]){
  portal(g,p=>p.essenceTrialWing===i);assert.equal(g.scene,scenes[i]);assert.match(essenceTrialObjective(g),/Defeat/);
  // The block and RGB mechanics are resolved through actual controls in their
  // own tests; mark only their two seals here to exercise the hub transitions.
  g.essenceTrialRun.states[i].solved=true;scenes[i].trialSealOpen=true;
  portal(g,p=>p.essenceTrialReturn);assert.equal(g.scene,hub);
 }
 portal(g,p=>p.essenceTrialGate,finish);assert.equal(requests,0);
 portal(g,p=>p.essenceTrialWing===2);assert.equal(g.scene,scenes[2]);g.scene.enemies[0].hp=0;
 useLever(g,"a",{x:10,y:10},"up");
 useLever(g,"b",{x:18,y:11},"up");
 useLever(g,"a",{x:12,y:10},"up");
 useLever(g,"c",{x:18,y:5},"up");
 useLever(g,"d",{x:4,y:5},"up");
 useLever(g,"a",{x:10,y:10},"up");
 assert.equal(g.essenceTrialRun.states[2].solved,true);
 assert.equal(g.scene.trialSealOpen,true);assert.equal(hub.trialOpenSeals,7);
 assert.ok(canOccupy(g.scene,17.5*48,7.5*48,g.player.radius),"completion opens the locked corridor");
 portal(g,p=>p.essenceTrialReturn);assert.equal(g.scene,hub);
 portal(g,p=>p.essenceTrialGate,finish);assert.equal(requests,1);assert.ok(g.essenceTrialRun);
 portal(g,p=>p.essenceTrialGate,()=>{requests++;return true;});assert.equal(requests,2);assert.equal(g.essenceTrialRun,null);
});
test("retreat and saving never persist a trial room or retain an old seal",()=>{
 const {game:g,scenes}=fixture(),hub=g.scene;
 for(const s of [...scenes,hub]){
  g.player.mapId=s.id;
  assert.deepEqual(dungeonSavePosition(g.world,g.player),{x:(arrival.x+.5)*48,y:(arrival.y+.5)*48,mapId:"outside",facing:"down"});
  assert.ok(leaveEssenceTrials(g));assert.equal(g.essenceTrialRun,null);assert.equal(g.scene,g.world);
 }
 assert.ok(enterEssenceTrials(g,createEnemies));assert.equal(g.scene,hub);
 assert.ok(g.essenceTrialRun.states.every(s=>!s.solved));
});
test("rune clues render as distinct stone relics without any signboard assets",async()=>{
 const {drawEssenceRelic}=await import("../rpg/script/essence-relic-art.js");
 const {game,scenes}=fixture();
 game.world.objects=[];placeEssenceSorcerer(game.world,arrival);
 game.world.objects.push({type:"sign",id:"wooden-guide"});
 stripWorldSignboards(game.world);
 assert.equal(game.world.objects.some(o=>o.type==="sign"),false);
 const outdoor=game.world.objects.filter(o=>o.type==="rune-relic");
 assert.equal(outdoor.length,2);
 for(const o of [...outdoor,...scenes.flatMap(s=>s.objects)]){
  const parts=[];
  assert.equal(o.type,"rune-relic");
  drawEssenceRelic((...a)=>parts.push(a),o,o.x+.5,0,o.y+.5);
  assert.ok(parts.length>=5);
  assert.ok(parts.every(p=>p.slice(1).every(Number.isFinite)));
 }
 const profiles=["tablet","focus","pedestal"].map(relicForm=>{
  const types=[];drawEssenceRelic(type=>types.push(type),{relicForm},0,0,0);return types.join(",");
 });
 assert.equal(new Set(profiles).size,3);
});

test("defeat exits from the hub, any wing, or the first mine run and resets the three guardians and seals",()=>{
 for(const source of ["essence-trial-hub",0,1,2,ESSENCE_MINE]){
  const {game:g,scenes}=fixture();
  addEssenceMine(g.world,arrival);
  g.player.mapId=typeof source==="number"?scenes[source].id:source;
  g.featureState={essenceQuest:{version:3,stage:source===ESSENCE_MINE?RUNE_STAGE.REPORT:RUNE_STAGE.READY}};
  g.dungeonLoot=[{id:"rune_essence",quantity:3}];g.dungeonRunRewards=[{id:"rod",quantity:1}];
  g.essenceTrialRun.states.forEach(s=>s.solved=true);
  g.essenceRun={scene:g.scene};g.dungeonRun={id:source};
  for(const s of scenes){s.enemies[0].hp=0;s.trialSealOpen=true;s.trialStoneCells=[1,2,3];s.trialColorMix={r:1};s.objects.push({id:"loose-loot",monsterLoot:true});}
  assert.equal(exitDefeatedEssence(g,createEnemies),true);
  resetEssenceQuestAfterDefeat(g);
  assert.equal(g.scene,g.world);
  assert.deepEqual([g.player.x,g.player.y],[(arrival.x+.5)*48,(arrival.y+.5)*48]);
  assert.deepEqual(g.dungeonLoot,[]);assert.deepEqual(g.dungeonRunRewards,[]);
  assert.equal(g.essenceRun,null);assert.equal(g.essenceTrialRun,null);assert.equal(g.dungeonRun,null);
  assert.equal(essenceQuestStage(g),RUNE_STAGE.READY);
  for(const s of scenes){assert.equal(s.enemies[0].hp,s.enemies[0].maxHp);assert.ok(!s.objects.some(o=>o.monsterLoot));assert.equal(s.trialColorMix,undefined);assert.equal(s.trialSealOpen,false);assert.equal(s.trialStoneCells,undefined);}
  assert.ok(enterEssenceTrials(g,createEnemies));
  assert.ok(g.essenceTrialRun.states.every(s=>!s.solved));
 }
});

test("wing portals leave the landing center clear",async()=>{
 const {drawArcaneAltarPortal}=await import("../rpg/script/arcane-altars.js");
 const {game:g,scenes}=fixture(),hub=g.scene;
 const iron=hub.portals.find(p=>p.essenceTrialWing===0);
 assert.ok(travelEssenceTrial(g,iron));
 for(const p of [...hub.portals.filter(p=>p.essenceTrialWing!==undefined),...scenes.flatMap(s=>s.portals)]){
  const parts=[];
  drawArcaneAltarPortal((...args)=>parts.push(args),p,()=>0);
  assert.ok(parts.length>0);
  const mid=parts.filter(([, ,x,y,z])=>x===p.x+.5&&z===p.y+.5&&y>.10&&y<2);
  assert.deepEqual(mid,[],"the entry lane has no stone rising from it");
 }
});


test("the Iron guardian can move and be hit, then all stones are pushed using real movement and interactions",()=>{
 const {game:g}=fixture(),hub=g.scene;
 portal(g,p=>p.essenceTrialWing===0);
 const room=g.scene,guardian=room.enemies[0],p=g.player;
 // The previous table shared the guardian's exact spawn tile and blocked arrows.
 assert.ok(canOccupy(room,guardian.x,guardian.y,10));
 assert.ok(attackPathClear(room,p,guardian,canOccupy));
 walkTo(g,{x:9,y:9});
 assert.equal(essenceTrialTarget(g),null);
 assert.equal(interactEssenceTrial(g),false);
 guardian.hp=0;
 const directions=["up","right","down","left"];
 for(const move of [0,4,5,8,1,10,11,8,9,10]){
  const index=move>>2,dir=move%4,[dx,dz]=SLIDE_DIRS[dir],[x,z]=slideCell(slideCells(room)[index]);
  walkTo(g,{x:Math.floor(x-dx),y:Math.floor(z-dz)});
  p.facing=directions[dir];
  const target=essenceTrialTarget(g);
  assert.deepEqual([target?.key,target?.stone?.index,target?.stone?.dir],["stone",index,dir]);
  assert.equal(interactEssenceTrial(g),true);
 }
 assert.deepEqual(slideCells(room),SLIDE_GOAL);assert.equal(room.trialSealOpen,true);
 assert.equal(hub.trialOpenSeals,1);
});

test("all three world valves mix with room time and the physical drain clears the basin",()=>{
 const {game:g}=fixture(),hub=g.scene;portal(g,p=>p.essenceTrialWing===1);
 const room=g.scene;room.enemies[0].hp=0;
 const use=(point,key)=>{
  walkTo(g,{x:point[0],y:point[1]+1});g.player.facing="up";
  assert.equal(essenceTrialTarget(g)?.key,key);
  assert.ok(interactEssenceTrial(g));
 };
 use(TRIAL_VALVES[0],"valve-0");tickEssenceTrialPuzzles(g,.5);
 assert.ok(room.trialColorMix[0]>0);
 use(TRIAL_DRAIN,"drain");assert.equal(room.trialColorMix,undefined);assert.equal(room.trialValveFlow,undefined);
 for(const [i,amount] of [145,208,70].entries()){
  use(TRIAL_VALVES[i],"valve-"+i);tickEssenceTrialPuzzles(g,amount/58.82);
  use(TRIAL_VALVES[i],"valve-"+i);
 }
 assert.equal(room.trialSealOpen,true);assert.equal(hub.trialOpenSeals,2);
 assert.match(essenceTrialObjective(g),/Seal open/);
});


test("the Archive's two Sun handles are usable from their own sides only",()=>{
 const {game:g}=fixture();portal(g,p=>p.essenceTrialWing===2);g.scene.enemies[0].hp=0;
 walkTo(g,{x:10,y:10});g.player.facing="up";
 assert.equal(essenceTrialTarget(g)?.key,"lever-a");assert.ok(interactEssenceTrial(g));
 walkTo(g,{x:12,y:10});g.player.facing="up";
 assert.equal(essenceTrialTarget(g)?.key,"lever-a-east");assert.ok(interactEssenceTrial(g));
 assert.equal(trialGateOpen(g.scene,"ab"),false);
 assert.equal(g.scene.trialLeverState.a,false);
 // The side-wall footprint and the two handles must not obstruct the crossing.
 assert.equal(canOccupy(g.scene,11.5*48,10.5*48,g.player.radius),false);
});

test("the Archive stays solvable from every reachable lever arrangement and position",()=>{
 const {game:g}=fixture();portal(g,p=>p.essenceTrialWing===2);const room=g.scene,p=g.player;
 room.enemies[0].hp=0;
 const dirs=[[0,-1,"up"],[1,0,"right"],[0,1,"down"],[-1,0,"left"]];
 const q=[{x:12,z:19,bits:0}],reverse=[[]],keys=new Map([["12,19,0",0]]),finished=[];
 for(let i=0;i<q.length;i++){
  const {x,z,bits}=q[i];if(bits===15){finished.push(i);continue;}
  const set=mask=>{room.trialLeverState=Object.fromEntries(["a","b","c","d"].map((id,j)=>[id,!!(mask&(1<<j))]));};
  const push=(x,z,bits)=>{const k=[x,z,bits].join(",");if(!keys.has(k)){keys.set(k,q.length);q.push({x,z,bits});reverse.push([]);}reverse[keys.get(k)].push(i);};
  set(bits);p.x=(x+.5)*48;p.y=(z+.5)*48;
  for(const [dx,dz,face] of dirs){
   const a=x+dx,b=z+dz;
   if(canOccupy(room,(a+.5)*48,(b+.5)*48,p.radius))push(a,b,bits);
   p.facing=face;const id=essenceTrialTarget(g)?.circuit;
   if(id){const next=bits^(1<<"abcd".indexOf(id));
    const open=Object.entries(TRIAL_LEVER_GATES).filter(([key,[a,b]])=>x===a&&z===b&&trialGateOpen(room,key));
    set(next);if(next===15||open.every(([key])=>trialGateOpen(room,key)))push(x,z,next);set(bits);
   }
  }
 }
 assert.ok(q.length>1000&&finished.length>0);
 const reachable=new Set(finished),queue=[...finished];
 for(const n of queue)for(const back of reverse[n])if(!reachable.has(back)){reachable.add(back);queue.push(back);}
 assert.equal(reachable.size,q.length,"a reachable switch sequence must not trap the player");
});

test("only the verified signed-in administrator can complete a room puzzle, after its guardian",()=>{
 const {game:g}=fixture(),hub=g.scene;
 g.active=true;g.adminTest={allowed:true};g.saves={uid:"owner",auth:{currentUser:{uid:"owner"}}};
 for(let i=0;i<3;i++){
  portal(g,p=>p.essenceTrialWing===i);
  assert.equal(completeTrialAsAdmin(g),false,"do not skip the fight");
  g.scene.enemies[0].hp=0;
  g.adminTest.allowed=false;assert.equal(completeTrialAsAdmin(g),false);
  g.adminTest.allowed=true;g.saves.auth.currentUser.uid="other";assert.equal(completeTrialAsAdmin(g),false);
  g.saves.auth.currentUser.uid="owner";g.paused=()=>true;assert.equal(completeTrialAsAdmin(g),false);
  g.paused=()=>false;assert.ok(canCompleteTrialAsAdmin(g));assert.ok(completeTrialAsAdmin(g));
  assert.equal(g.scene.trialSealOpen,true);
  assert.equal(hub.trialOpenSeals,(1<<(i+1))-1);
  assert.equal(completeTrialAsAdmin(g),false,"cannot repeat rewards");
  if(i===0)assert.deepEqual(slideCells(g.scene),SLIDE_GOAL);
  if(i===1)assert.deepEqual(g.scene.trialColorMix,TRIAL_COLOR_TARGET);
  if(i===2)assert.ok(allTrialLeversOn(g.scene));
  portal(g,p=>p.essenceTrialReturn);
 }
 assert.equal(completeTrialAsAdmin(g),false);
});
