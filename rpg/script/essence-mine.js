import {moveThroughPortal} from "./house.js";
import {resetJump} from "./player-motion.js";
import {interactionScore} from "./interaction-reach.js";
import {deliverDungeonReward} from "./fisher-quest.js";
import {ESSENCE_WIDTH,ESSENCE_HEIGHT,ESSENCE_SPAWN,ESSENCE_EXIT,ESSENCE_CHESTS,essenceSupported,essenceRockAt,essenceBonusAt} from "./essence-mine-layout.js";
export {ESSENCE_PLATFORMS,ESSENCE_CHEST,essenceSupported,essenceRockAt,essenceBonusAt} from "./essence-mine-layout.js";

export const ESSENCE_MINE="essence-mine",ESSENCE_ORE="rune_ore",ESSENCE_ITEM="rune_essence",ESSENCE_ROD="rod_of_runecrafting";
export const ESSENCE_RUN_MS=60000,ROD_CHANCE=5000,STRIKE_MS=650;
const NAME="Rune Essence Dungeon";

export function essenceTimeLabel(run,now=Date.now()){
 const seconds=Math.max(0,Math.ceil((run?.endsAt-now)/1000)||0);
 return Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");
}
export function addEssenceMine(world,returnPoint){
 const width=ESSENCE_WIDTH,height=ESSENCE_HEIGHT,tiles=Array.from({length:height},(_,z)=>Array.from({length:width},(_,u)=>z===0||z===height-1||u===0||u===width-1?"#":".").join(""));
 const d={id:ESSENCE_MINE,name:NAME,dungeon:true,essenceMine:true,parkourSupports:essenceSupported,elevation:-1,width,height,tileSize:world.tileSize,items:world.items,tiles,spawn:ESSENCE_SPAWN,objects:[],portals:[{...ESSENCE_EXIT,target:"outside",label:"Leave safely · Keep dungeon loot"}],regions:[{name:NAME,startY:0,endY:height}],trees:new Map(),rocks:new Map(),treeByTile:{},rockByTile:{},buildings:[],furniture:[],enemySpawns:[],enemies:[]};
 world.interiors[ESSENCE_MINE]=d;
 world.returnPoints[ESSENCE_MINE]={x:returnPoint.x,y:returnPoint.y+1};
 return d;
}
export function essenceEntryAllowed(game){
 if(game.combat.hostile()){game.notify("Escape combat before entering the dungeon.");return false;}
 if(game.player.testFlight||game.player.mount||game.player.jumpActive||game.player.climb){game.notify("Enter from the ground and on foot.");return false;}
 if(game.dying||game.saves?.blocked||game.saves?.deathPending||game.saves?.bankPending){game.notify("You cannot enter right now.");return false;}
 return !!game.world?.items?.[ESSENCE_ITEM];
}
export function enterEssenceMine(game,now=Date.now()){
 if(game.scene.essenceMine||!essenceEntryAllowed(game))return false;
 game.combat.clearEncounter();game.workQueue.cancel("");game.clearKeys();resetJump(game.player);
 const d=moveThroughPortal(game.world,game.player,{target:ESSENCE_MINE});
 game.essenceRun={player:game.player,scene:d,startsAt:now,endsAt:now+ESSENCE_RUN_MS,opened:new Set(),claimedNode:-1,lastStrikeAt:-Infinity};
 game.dungeonLoot=[];game.dungeonRunRewards=[];game.dungeonCleared=false;
 updateEssenceMine(game,now);
 game.location.textContent=d.name;
 game.notify("One minute! Mine the traveling rock. Dungeon loot is lost if you fall, but you keep it on a safe exit or when time expires.");
 return true;
}
export function clearEssenceRun(game){
 game.essenceRun=null;game.dungeonLoot=[];game.dungeonRunRewards=[];game.dungeonCleared=false;
}
function secureLoot(game,bag){
 const secured={kept:0,overflow:0};
 for(const {id,quantity} of bag){
  const n=Math.min(quantity,game.inventory.capacityFor(id));
  const held=n>0&&game.inventory.add(id,n)?n:0;
  secured.kept+=held;
  if(held<quantity&&deliverDungeonReward(game,id,quantity-held))secured.overflow+=quantity-held;
 }
 return secured;
}
export function abandonEssenceMine(game){
 if(game.dungeonLoot?.length&&!confirm("Leave the dungeon? Your unsecured essence and loot will be lost."))return false;
 return leaveEssenceMine(game,"abandon");
}
export function leaveEssenceMine(game,reason="leave"){
 if(!game.scene?.essenceMine)return false;
 const keep=reason==="leave"||reason==="time",bag=game.dungeonLoot??[];
 const amount=bag.reduce((n,d)=>n+d.quantity,0);
 const secured=keep?secureLoot(game,bag):null;
 clearEssenceRun(game);game.combat.clearEncounter();game.workQueue.cancel("");game.clearKeys();resetJump(game.player);
 const d=moveThroughPortal(game.world,game.player,{target:"outside"});
 game.player.sprinting=false;game.player.gatherAnim=null;game.player.motionScene=null;game.player.attackAnim=null;
 game.location.textContent=d.name;
 game.notify(keep?(reason==="time"?"Time’s up! ":"Safe exit. ")+"Dungeon loot secured"+(secured.overflow?"; overflow sent to the bank or home reward chest.":"."):reason==="abandon"?"Dungeon abandoned. Unsecured essence and loot were lost.":amount?"You fell into the chasm. This run’s essence and loot were lost. Your original gear and items are safe.":"You fell into the chasm. Your original gear and items are safe.");
 if(keep&&amount)void game.saves?.save();
 return true;
}
function activeRun(game,now){
 const r=game.essenceRun;return r?.player===game.player&&r?.scene===game.scene&&now<r.endsAt?r:null;
}
export function updateEssenceMine(game,now=Date.now()){
 if(!game.scene?.essenceMine||game.dying)return false;
 const r=activeRun(game,now);
 if(!r){if((game.player.parkourFallDepth??0)>0)return false;return leaveEssenceMine(game,game.essenceRun?"time":"fall");}
 game.scene.essenceRock=essenceRockAt(now-r.startsAt);
 const bonus=essenceBonusAt(now-r.startsAt);game.scene.essenceBonus=bonus?.id!==r.claimedNode?bonus:null;
 game.scene.essenceOpenedChests=[...r.opened];
 return false;
}
export function checkEssenceLanding(game){
 const scene=game.scene,p=game.player;
 if(!scene.essenceMine||game.dying||p.testFlight||p.devFlying||!p.parkourFallDone)return false;
 p.stats.health=0;
 game.defeated();
 return true;
}
export function essenceTarget(game,now=Date.now()){
 const scene=game.scene,p=game.player,t=scene.tileSize,r=activeRun(game,now);
 if(!scene.essenceMine||!r||p.jumpActive||!essenceSupported(p.x/t,p.y/t))return null;
 const elapsed=now-r.startsAt,rock=essenceRockAt(elapsed),node=essenceBonusAt(elapsed);
 const points=ESSENCE_CHESTS.map(chest=>({...chest,kind:"chest",label:r.opened.has(chest.id)?"Inspect emptied "+chest.label:"Open "+chest.label,reach:.67}));
 if(rock.mineable)points.push({...rock,kind:"rock",label:"Mine rune ore",reach:.95});
 if(node&&node.id!==r.claimedNode)points.push({...node,kind:"bonus",label:"Mine bonus essence node",reach:.67});
 return points.map(point=>({...point,score:interactionScore(p,point.x*t,point.z*t,point.reach*t,.18*t)})).filter(p=>Number.isFinite(p.score)).sort((a,b)=>a.score-b.score)[0]??null;
}
function addRunLoot(g,id,quantity){
 if(!g.world.items[id]||!Number.isSafeInteger(quantity)||quantity<1)return;
 const bag=g.dungeonLoot??=[],old=bag.find(s=>s.id===id);
 if(old)old.quantity+=quantity;else bag.push({id,quantity});
}
function playStrike(game,pick){
 const p=game.player;p.gatherAnim={start:performance.now()/1000,tool:{...pick,id:p.equipment.get("pickaxe")?.id,toolType:"pickaxe"}};
 game.audio.playEffect("mine");
}
export function strikePermanentRuneOre(game,rock,now=Date.now()){
 if(rock?.type!==ESSENCE_ORE)return false;
 const p=game.player,pick=p.equipment.item("pickaxe");
 if(pick?.toolType!=="pickaxe"){game.notify("Equip a pickaxe first.");return true;}
 if(now<(game.nextRuneOreStrikeAt??0))return true;
 if(game.scene.dungeon)addRunLoot(game,ESSENCE_ITEM,1);
 else if(!game.inventory.add(ESSENCE_ITEM,1)){game.notify("No inventory space for more rune essence.");return true;}
 game.nextRuneOreStrikeAt=now+STRIKE_MS;playStrike(game,pick);game.notify("Mined 1 rune essence.");return true;
}
export function interactEssenceMine(game,now=Date.now(),random=Math.random){
 if(!game.scene.essenceMine)return false;
 if(updateEssenceMine(game,now))return true;
 const target=essenceTarget(game,now),r=game.essenceRun,p=game.player;
 if(!r||!target){game.notify("Approach a stopped rune rock, a glowing node or a dungeon chest.");return true;}
 if(target.kind==="chest"){
  if(r.opened.has(target.id)){game.notify("You’ve already claimed this chest on this run.");return true;}
  r.opened.add(target.id);
  addRunLoot(game,ESSENCE_ITEM,target.essence);
  const rod=target.rodChance>0&&p.paidMembership===true&&game.world.items[ESSENCE_ROD]&&random()<1/target.rodChance;
  if(rod)addRunLoot(game,ESSENCE_ROD,1);
  game.notify(target.essence+" essence added to dungeon loot"+(rod?", plus an incomplete Rod of Runecrafting!":". Keep it by leaving safely."));
  game.audio.playEffect("interact");return true;
 }
 const pick=p.equipment.item("pickaxe");
 if(pick?.toolType!=="pickaxe"){game.notify("Equip a pickaxe first.");return true;}
 if(now-r.lastStrikeAt<STRIKE_MS)return true;
 const n=target.kind==="bonus"?3:1;addRunLoot(game,ESSENCE_ITEM,n);
 if(target.kind==="bonus")r.claimedNode=target.id;
 r.lastStrikeAt=now;playStrike(game,pick);
 game.notify(n+" rune essence added to dungeon loot.");
 return true;
}
