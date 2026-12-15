import {moveThroughPortal} from "./house.js";
import {resetJump} from "./player-motion.js";
import {checkTrialHubLanding} from "./essence-trial-world.js";
import {interactionScore} from "./interaction-reach.js";
import {deliverDungeonReward} from "./fisher-quest.js";
import {TRIAL_HUB,essenceRockAt,essenceBonusAt,essenceChestsAt} from "./essence-mine-layout.js";
export const ESSENCE_MINE="essence-mine",ESSENCE_ORE="rune_ore",ESSENCE_ITEM="rune_essence",ESSENCE_ROD="rod_of_runecrafting";
export const ESSENCE_RUN_MS=60000,ESSENCE_FALL_TIME_MS=5000,ROD_CHANCE=5000,STRIKE_MS=650;
export const isEssenceMining=g=>g.scene?.essenceTrialHub===true&&g.essenceRun?.player===g.player&&g.essenceRun?.scene===g.scene;
export function essenceTimeLabel(run,now=Date.now()){
 if(run?.startsAt==null)return "Ready";
 const seconds=Math.max(0,Math.ceil((run.endsAt-now)/1000));
 return Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");
}
export function essenceEntryAllowed(game,{quiet=false}={}){
 if(game.combat.hostile()){if(!quiet)game.notify("Escape combat before entering the dungeon.");return false;}
 if(game.player.testFlight||game.player.mount||game.player.jumpActive||game.player.climb){if(!quiet)game.notify("Enter from the ground and on foot.");return false;}
 if(game.dying||game.saves?.blocked||game.saves?.deathPending||game.saves?.bankPending){if(!quiet)game.notify("You cannot enter right now.");return false;}
 return !!game.world?.items?.[ESSENCE_ITEM];
}
export function enterEssenceMine(game,now=Date.now(),{quiet=false}={}){
 const hub=game.world.interiors?.[TRIAL_HUB];
 if(!hub||isEssenceMining(game)||!essenceEntryAllowed(game,{quiet}))return false;
 const inHub=game.scene===hub;
 if(inHub ? hub.trialOpenSeals!==7 : game.scene.dungeon)return false;
 if(!inHub){
  game.combat.clearEncounter();game.workQueue.cancel("");game.clearKeys();resetJump(game.player);
  moveThroughPortal(game.world,game.player,{target:TRIAL_HUB,arrival:{x:17,y:19}});
  // Once Vey has authorized repeat mining, don't replay the three trials.
  hub.trialOpenSeals=7;game.player.trialSafe=null;
  if(game.renderer){game.renderer.yaw=0;game.renderer.pitch=-.13;}
 }
 // Do not move the player or start the clock when the three quest seals open.
 game.essenceRun={player:game.player,scene:hub,startsAt:null,endsAt:null,opened:new Set(),claimedNodes:new Set(),lastStrikeAt:-Infinity};
 game.dungeonLoot=[];game.dungeonRunRewards=[];game.dungeonCleared=false;
 updateEssenceMine(game,now);
 game.location.textContent=hub.name;
 game.notify("The Rune Essence stone is awake. Break your first essence to start the minute.");
 return true;
}
export function clearEssenceRun(game){
 const hub=game.world?.interiors?.[TRIAL_HUB];
 if(hub){hub.essenceRock=null;hub.essenceBonuses=[];hub.essenceChests=[];hub.essenceOpenedChests=[];}
 game.essenceRun=null;game.dungeonLoot=[];game.dungeonRunRewards=[];game.dungeonCleared=false;
}
function secureLoot(game,bag){
 const secured={bank:0,overflow:0};
 // Use the same bank-first delivery as other cleared dungeons. Overflow
 // remains claimable from the home reward chest, never the backpack.
 for(const {id,quantity} of bag){
  const previous=game.dungeonRewards?.[id]??0;
  if(!deliverDungeonReward(game,id,quantity))continue;
  const overflow=(game.dungeonRewards?.[id]??0)-previous;
  secured.bank+=quantity-overflow;secured.overflow+=overflow;
 }
 return secured;
}
export function abandonEssenceMine(game,confirmed=false){
 if(!confirmed&&game.dungeonLoot?.length&&!confirm("Leave the dungeon? Your unsecured essence and loot will be lost."))return false;
 return leaveEssenceMine(game,"abandon");
}
export function leaveEssenceMine(game,reason="leave"){
 if(!isEssenceMining(game))return false;
 const keep=reason==="leave"||reason==="time",bag=game.dungeonLoot??[];
 const amount=bag.reduce((n,d)=>n+d.quantity,0);
 const secured=keep?secureLoot(game,bag):null;
 clearEssenceRun(game);game.essenceTrialRun=null;game.combat.clearEncounter();game.workQueue.cancel("");game.clearKeys();resetJump(game.player);
 const d=moveThroughPortal(game.world,game.player,{target:"outside"});
 game.player.sprinting=false;game.player.trialSafe=null;game.player.gatherAnim=null;game.player.motionScene=null;game.player.attackAnim=null;
 game.location.textContent=d.name;
 game.notify(keep?(reason==="time"?"Time’s up! ":"Safe exit. ")+(secured.overflow?(secured.bank?"Loot sent to your bank. Overflow is in your home reward chest.":"Bank full. Loot sent to your home reward chest."):"Loot sent to your bank."):reason==="abandon"?"Dungeon abandoned. Unsecured essence and loot were lost.":amount?"You fell into the chasm. This run’s essence and loot were lost. Your original gear and items are safe.":"You fell into the chasm. Your original gear and items are safe.");
 if(keep&&amount)void (game.saves?.flush?.()??game.saves?.save?.());
 return true;
}
const elapsed=(r,now)=>r.startsAt==null?null:Math.max(0,now-r.startsAt);
export function updateEssenceMine(game,now=Date.now()){
 if(!isEssenceMining(game)||game.dying)return false;
 const r=game.essenceRun,p=game.player,t=game.scene.tileSize;
 if(r.endsAt!=null&&now>=r.endsAt){
  // An airborne player is recovered before their run can safely settle.
  if(p.parkourFallDone||(p.parkourFallDepth??0)>0||!game.scene.parkourSupports(p.x/t,p.y/t))return false;
  return leaveEssenceMine(game,"time");
 }
 const time=elapsed(r,now);
 game.scene.essenceRock=essenceRockAt(time);
 game.scene.essenceBonuses=essenceBonusAt(time).filter(n=>!r.claimedNodes.has(n.id));
 game.scene.essenceChests=essenceChestsAt(time);
 game.scene.essenceOpenedChests=[...r.opened];
 return false;
}
export function checkEssenceLanding(game,now=Date.now()){
 const p=game.player,r=game.essenceRun;
 if(!isEssenceMining(game)||r.startsAt==null||game.dying||p.testFlight||p.devFlying)return false;
 // Track safe upper platforms even during mining. The normal trial fall
 // remains separate; a mining fall never defeats the player.
 if(!p.parkourFallDone)return checkTrialHubLanding(game);
 r.endsAt=Math.max(r.startsAt,r.endsAt-ESSENCE_FALL_TIME_MS);
 const hpLost=Math.min(2,Math.max(0,p.stats.health-1));
 if(!checkTrialHubLanding(game,{nonlethal:true,notice:"Caught by the wind. "+(hpLost?"−"+hpLost+" HP, ":"")+"−5 seconds."}))return false;
 updateEssenceMine(game,now);
 return true;
}
export function essenceTarget(game,now=Date.now()){
 if(!isEssenceMining(game)||game.dying)return null;
 const scene=game.scene,p=game.player,t=scene.tileSize,r=game.essenceRun;
 if(r.endsAt!=null&&now>=r.endsAt||p.jumpActive||(p.parkourFallDepth??0)>0||!scene.parkourSupports(p.x/t,p.y/t))return null;
 const time=elapsed(r,now),rock=essenceRockAt(time);
 const points=essenceChestsAt(time).map(chest=>({...chest,kind:"chest",label:r.opened.has(chest.id)?"Inspect emptied "+chest.label:"Open "+chest.label,reach:.87}));
 if(rock.mineable)points.push({...rock,kind:"rock",label:r.startsAt==null?"Break first rune essence":"Mine rune ore",reach:r.startsAt==null?1.32:.95});
 for(const node of essenceBonusAt(time))if(!r.claimedNodes.has(node.id))points.push({...node,kind:"bonus",label:"Mine bonus essence node",reach:.8});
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
 if(!isEssenceMining(game))return false;
 if(updateEssenceMine(game,now))return true;
 const target=essenceTarget(game,now),r=game.essenceRun,p=game.player;
 if(!r||!target){game.notify("Approach a stopped rune rock, a glowing node or a dungeon chest.");return true;}
 if(target.kind==="chest"){
  if(r.opened.has(target.id)){game.notify("You’ve already claimed this chest on this run.");return true;}
  r.opened.add(target.id);
  addRunLoot(game,ESSENCE_ITEM,target.essence);
  const rod=target.rodChance>0&&p.paidMembership===true&&game.world.items[ESSENCE_ROD]&&random()<1/target.rodChance;
  if(rod)addRunLoot(game,ESSENCE_ROD,1);
  game.notify(target.essence+" essence added to dungeon loot"+(rod?", plus an incomplete Rod of Runecrafting!":"."));
  game.audio.playEffect("interact");return true;
 }
 const pick=p.equipment.item("pickaxe");
 if(pick?.toolType!=="pickaxe"){game.notify("Equip a pickaxe first.");return true;}
 if(now-r.lastStrikeAt<STRIKE_MS)return true;
 const n=target.kind==="bonus"?3:1;addRunLoot(game,ESSENCE_ITEM,n);
 if(target.kind==="bonus")r.claimedNodes.add(target.id);
 const first=r.startsAt==null;
 if(first){r.startsAt=now;r.endsAt=now+ESSENCE_RUN_MS;}
 r.lastStrikeAt=now;playStrike(game,pick);updateEssenceMine(game,now);
 game.notify(first?"One minute. Chase the stone or look for bonus nodes and chests.":n+" rune essence added to dungeon loot.");
 return true;
}
