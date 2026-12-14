import test from "node:test";
import assert from "node:assert/strict";
import {installEssenceTrials,enterEssenceTrials,interactEssenceTrial,essenceTrialTarget,essenceTrialObjective,travelEssenceTrial,leaveEssenceTrials,RUNE_GUARDIAN} from "../rpg/script/essence-trials.js";
import {Combat,createEnemies} from "../rpg/script/combat.js";
import {createPlayer, movePlayer} from "../rpg/script/player.js";
import {canOccupy} from "../rpg/script/world.js";
import {portalNear} from "../rpg/script/house.js";
import {incomingAttackProfile} from "../rpg/script/combat-incoming.js";
import {dungeonSavePosition} from "../rpg/script/dungeon-exit.js";
import {stripWorldSignboards} from "../rpg/script/map-signs.js";
import {placeEssenceSorcerer} from "../rpg/script/essence-quest.js";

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
function use(game,key){
 const relic=game.scene.objects.find(o=>o.trialKey===key);
 assert.equal(relic.type,"rune-relic"); walkTo(game,relic,true); assert.equal(essenceTrialTarget(game)?.key,key); assert.ok(interactEssenceTrial(game));
}
function gate(game,callback){
 const portal=game.scene.portals.find(p=>p.essenceTrialGate);
 walkTo(game,portal);
 assert.equal(portalNear(game.scene,game.player),portal);
 assert.ok(travelEssenceTrial(game,portal,callback));
}
test("the starter fighter can defeat a real level-5 guardian, then walk and clear all three chambers",t=>{
 const {game:g,scenes}=fixture(), [entry,balance,prism]=scenes;
 assert.equal(g.scene,entry);assert.equal(entry.enemies.length,1);const guardian=entry.enemies[0];
 assert.equal(guardian.level,5);assert.equal(guardian.monsterId,RUNE_GUARDIAN);assert.equal(incomingAttackProfile(guardian.def).rawMaxHit,2);assert.equal(guardian.boss,false);
 assert.deepEqual(scenes.slice(1).flatMap(s=>s.enemies),[]);
 assert.match(essenceTrialObjective(g),/defeat the Rune Guardian/);
 use(g,"clue");assert.match(g.last,/Defeat the Rune Guardian/);
 gate(g);assert.equal(g.scene,entry);assert.match(g.last,/guarded/);
 const battle=Object.create(Combat.prototype),starterSword={category:"Weapon",attackSpeed:4};
 Object.assign(g,{combat:battle,fisherQuest:{stage:0},canOccupy,gainXp(){},skillsHUD:{render(){}}});
 g.audio.creatureSound=()=>{};
 g.player.equipment={item:slot=>slot==="sword"?starterSword:null,get:()=>({id:"starter-sword"})};
 Object.assign(battle,{game:g,time:0,nextAttack:0,stop(){this.target=null;},clearEncounter(){}});
 t.mock.method(Math,"random",()=>0); // Lowest successful rolls exercise the full starter combat path.
 walkTo(g,{x:8,y:13});
 for(let i=0;i<18&&guardian.hp;i++){battle.time=battle.nextAttack;assert.equal(battle.tryAttack(guardian),"");}
 assert.equal(guardian.hp,0);assert.match(g.last,/Rune Guardian defeated/);assert.equal(guardian.respawn,Infinity);
 assert.deepEqual(g.dungeonLoot,[]);assert.equal(g.player.staminaShards,undefined);
 use(g,"clue");assert.match(g.last,/morning haze, then the bones of the mountain/);
 use(g,"spark");assert.match(g.last,/reset/);
 for(const key of ["mist","stone","spark"])use(g,key);
 assert.match(essenceTrialObjective(g),/solved/);
 gate(g);assert.equal(g.scene,balance);
 use(g,"clue");assert.match(g.last,/exactly 6/);
 use(g,"silver");use(g,"gold");assert.match(essenceTrialObjective(g),/7\/6/);
 gate(g);assert.equal(g.scene,balance);assert.match(g.last,/locked/);
 use(g,"silver");use(g,"copper");gate(g);assert.equal(g.scene,prism);
 use(g,"clue");assert.match(g.last,/Amber beam East/);
 let requests=0;const finish=p=>{assert.equal(p.target,"essence-mine");requests++;return false;};
 gate(g,finish);assert.equal(requests,0);
 use(g,"amber");use(g,"violet");use(g,"violet");
 gate(g,finish);assert.equal(requests,1);assert.ok(g.essenceTrialRun,"failed transfer is retryable");
 gate(g,()=>{requests++;return true;});assert.equal(requests,2);assert.equal(g.essenceTrialRun,null);
});
test("retreat and saving never persist a trial room or retain the prior guardian state",()=>{
 const {game:g,scenes}=fixture();
 for(const s of scenes){
  g.player.mapId=s.id;
  assert.deepEqual(dungeonSavePosition(g.world,g.player),{x:(arrival.x+.5)*48,y:(arrival.y+.5)*48,mapId:"outside",facing:"down"});
  assert.ok(leaveEssenceTrials(g));assert.equal(g.essenceTrialRun,null);assert.equal(g.scene,g.world);
 }
 assert.ok(enterEssenceTrials(g,createEnemies));g.scene.enemies[0].hp=0;use(g,"mist");
 assert.ok(leaveEssenceTrials(g));assert.ok(enterEssenceTrials(g,createEnemies));
 assert.equal(g.scene.enemies[0].hp,18);assert.match(essenceTrialObjective(g),/defeat/);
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
