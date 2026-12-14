import {moveThroughPortal} from "./house.js";
import {resetJump} from "./player-motion.js";
import {interactionScore} from "./interaction-reach.js";

export const ESSENCE_MINE="essence-mine",ESSENCE_ORE="rune_ore",ESSENCE_ITEM="rune_essence",ESSENCE_ROD="rod_of_runecrafting";
export const ESSENCE_RUN_MS=300000,ROD_CHANCE=5000,STRIKE_MS=650;
const NAME="Rune Essence Cavern";
const BONUS_PERIOD=21000,BONUS_START=11000,BONUS_DURATION=9000,DOCK_MS=5200,CROSS_MS=3600;
const WIDTH=17,HEIGHT=27;
export const ESSENCE_PLATFORMS=Object.freeze([
 [6,22,5,4],[5,18,5,3],[7,14,5,3],[4,10,5,3],[6,6,5,3],[5,1,6,4]
].map(Object.freeze));
export const ESSENCE_CHEST=Object.freeze({x:7.5,z:2.15});
const DOCKS=[[8.5,23.4],[6.45,19.5],[10.45,15.5],[5.5,11.5],[9.5,7.5],[9.65,3.55]];
const NODES=[[5.8,20.35],[11.2,16.4],[4.9,10.65],[7.1,7.25],[6.1,3.3]];
const TRACK=[0,1,2,3,4,5,4,3,2,1];
export function essenceSupported(x,z){return ESSENCE_PLATFORMS.some(([a,b,w,d])=>x>=a&&x<a+w&&z>=b&&z<b+d);}
export function essenceRockAt(elapsed){
 const step=DOCK_MS+CROSS_MS,phase=Math.max(0,elapsed),i=Math.floor(phase/step)%TRACK.length,t=Math.max(0,(phase%step-DOCK_MS)/CROSS_MS),blend=t*t*(3-2*t),a=DOCKS[TRACK[i]],b=DOCKS[TRACK[(i+1)%TRACK.length]];
 return {x:a[0]+(b[0]-a[0])*blend,z:a[1]+(b[1]-a[1])*blend,bob:Math.sin(t*Math.PI)*.72,mineable:t===0};
}
export function essenceBonusAt(elapsed){
 const gap=elapsed-BONUS_START;if(gap<0||gap%BONUS_PERIOD>=BONUS_DURATION)return null;
 const id=Math.floor(gap/BONUS_PERIOD),[x,z]=NODES[id%NODES.length];return {id,x,z};
}
export function essenceTimeLabel(run,now=Date.now()){
 const seconds=Math.max(0,Math.ceil((run?.endsAt-now)/1000)||0);
 return Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");
}
export function addEssenceMine(world,{x,y}){
 const width=WIDTH,height=HEIGHT,tiles=Array.from({length:height},(_,z)=>Array.from({length:width},(_,u)=>z===0||z===height-1||u===0||u===width-1?"#":".").join(""));
 const d={id:ESSENCE_MINE,name:NAME,dungeon:true,essenceMine:true,elevation:-1,width,height,tileSize:world.tileSize,items:world.items,tiles,spawn:{x:8,y:24},objects:[],portals:[{x:8,y:25,target:"outside",label:"Leave Rune Essence Cavern"}],regions:[{name:NAME,startY:0,endY:height}],trees:new Map(),rocks:new Map(),treeByTile:{},rockByTile:{},buildings:[],furniture:[],enemySpawns:[],enemies:[]};
 world.interiors[ESSENCE_MINE]=d;
 world.portals.push({x,y,target:ESSENCE_MINE,label:"Enter Rune Essence Cavern · 5 minutes"});
 world.returnPoints[ESSENCE_MINE]={x,y:y+1};
 return d;
}
export function enterEssenceMine(game,portal,now=Date.now()){
 if(game.combat.hostile()){game.notify("Escape combat before entering the cavern.");return false;}
 if(game.player.testFlight||game.player.mount||game.player.jumpActive||game.player.climb){game.notify("Enter from the ground and on foot.");return false;}
 if(game.scene.essenceMine||!game.world.items[ESSENCE_ITEM])return false;
 game.combat.clearEncounter();game.workQueue.cancel("");game.clearKeys();resetJump(game.player);
 const d=moveThroughPortal(game.world,game.player,portal);
 game.essenceRun={player:game.player,scene:d,startsAt:now,endsAt:now+ESSENCE_RUN_MS,chestOpened:false,claimedNode:-1,lastStrikeAt:-Infinity};
 game.dungeonLoot=[];game.dungeonRunRewards=[];game.dungeonCleared=false;
 game.location.textContent=d.name;
 game.notify("Five minutes! Jump the gaps, mine the traveling rock and watch for bright bonus nodes.");
 return true;
}
export function leaveEssenceMine(game,reason="leave"){
 if(!game.scene?.essenceMine)return false;
 game.essenceRun=null;game.combat.clearEncounter();game.workQueue.cancel("");game.clearKeys();resetJump(game.player);
 const d=moveThroughPortal(game.world,game.player,{target:"outside"});
 game.player.sprinting=false;game.player.gatherAnim=null;game.player.motionScene=null;
 game.location.textContent=d.name;game.notify(reason==="fall"?"You slipped into the chasm. The run ended; everything you collected is safe.":reason==="time"?"Time’s up! You’re back outside with the essence you collected.":"You left Rune Essence Cavern with everything you collected.");
 return true;
}
function activeRun(game,now){
 const r=game.essenceRun;return r?.player===game.player&&r?.scene===game.scene&&now<r.endsAt?r:null;
}
// Call before frame/menu branching. An inactive tab cannot pause a wall-clock run.
export function updateEssenceMine(game,now=Date.now()){
 if(!game.scene?.essenceMine)return false;
 const r=activeRun(game,now);
 if(!r)return leaveEssenceMine(game,"time");
 game.scene.essenceRock=essenceRockAt(now-r.startsAt);
 const bonus=essenceBonusAt(now-r.startsAt);game.scene.essenceBonus=bonus?.id!==r.claimedNode?bonus:null;
 game.scene.essenceChestOpened=r.chestOpened;
 return false;
}
// Platform collision is decided by the player's center when not airborne.
export function checkEssenceLanding(game){
 const scene=game.scene,p=game.player,t=scene.tileSize;
 return scene.essenceMine&&!p.jumpActive&&!essenceSupported(p.x/t,p.y/t)&&leaveEssenceMine(game,"fall");
}
export function essenceTarget(game,now=Date.now()){
 const scene=game.scene,p=game.player,t=scene.tileSize,r=activeRun(game,now);
 if(!scene.essenceMine||!r||p.jumpActive||!essenceSupported(p.x/t,p.y/t))return null;
 const elapsed=now-r.startsAt,rock=essenceRockAt(elapsed),node=essenceBonusAt(elapsed);
 const points=[{...ESSENCE_CHEST,kind:"chest",label:r.chestOpened?"Inspect looted chest":"Open cavern chest",reach:.67}];
 if(rock.mineable)points.push({...rock,kind:"rock",label:"Mine rune ore",reach:.95});
 if(node&&node.id!==r.claimedNode)points.push({...node,kind:"bonus",label:"Mine bonus essence node",reach:.67});
 return points.map(point=>({...point,score:interactionScore(p,point.x*t,point.z*t,point.reach*t,.18*t)})).filter(p=>Number.isFinite(p.score)).sort((a,b)=>a.score-b.score)[0]??null;
}
function addEssence(game,quantity){
 const n=Math.min(quantity,game.inventory.capacityFor(ESSENCE_ITEM));
 return n>0&&game.inventory.add(ESSENCE_ITEM,n)?n:0;
}
function playStrike(game,pick,now){
 const p=game.player;p.gatherAnim={start:performance.now()/1000,tool:{...pick,id:p.equipment.get("pickaxe")?.id,toolType:"pickaxe"}};
 game.audio.playEffect("mine");
}
export function strikePermanentRuneOre(game,rock,now=Date.now()){
 if(rock?.type!==ESSENCE_ORE)return false;
 const p=game.player,pick=p.equipment.item("pickaxe");
 if(pick?.toolType!=="pickaxe"){game.notify("Equip a pickaxe first.");return true;}
 if(now<(game.nextRuneOreStrikeAt??0))return true;
 const n=addEssence(game,1);if(!n){game.notify("No inventory space for more rune essence.");return true;}
 game.nextRuneOreStrikeAt=now+STRIKE_MS;playStrike(game,pick,now);game.notify("Mined 1 rune essence.");return true;
}
export function interactEssenceMine(game,now=Date.now(),random=Math.random){
 if(!game.scene.essenceMine)return false;
 if(updateEssenceMine(game,now))return true;
 const target=essenceTarget(game,now),r=game.essenceRun,p=game.player;
 if(!target){game.notify("Approach a stopped rune rock, a glowing node or the cavern chest.");return true;}
 if(target.kind==="chest"){
  if(r.chestOpened){game.notify("You’ve already opened this run’s chest.");return true;}
  if(!p.paidMembership){game.notify("The cavern chest’s incomplete rod is members only.");return true;}
  if(!game.world.items[ESSENCE_ROD]||game.inventory.capacityFor(ESSENCE_ROD)<1){game.notify("Leave one free inventory slot before opening the chest.");return true;}
  r.chestOpened=true;
  if(random()<1/ROD_CHANCE&&game.inventory.add(ESSENCE_ROD,1)){game.notify("You found the incomplete Rod of Runecrafting!");void game.saves?.save();}
  else game.notify("No rod this time. The chest will reset on your next run.");
  game.audio.playEffect("interact");return true;
 }
 const pick=p.equipment.item("pickaxe");
 if(pick?.toolType!=="pickaxe"){game.notify("Equip a pickaxe first.");return true;}
 if(now-r.lastStrikeAt<STRIKE_MS)return true;
 const n=addEssence(game,target.kind==="bonus"?3:1);
 if(!n){game.notify("No inventory space for more rune essence.");return true;}
 if(target.kind==="bonus")r.claimedNode=target.id;
 r.lastStrikeAt=now;playStrike(game,pick,now);
 game.notify("Mined "+n+" rune essence"+(target.kind==="bonus"?" from a bonus node.":"."));
 return true;
}
