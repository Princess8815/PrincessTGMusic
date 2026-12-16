import {roomDungeonRoot} from "./dev-rooms.js";
import {dungeonShards} from "./stamina-shards.js";
import {enterDungeonRun,payDungeonEntry} from "./dungeon-tutorial.js";
import {createEnemies} from "./combat.js";
import {slamHits,IMPACT_MS} from "./boss-slam.js";
import {isQuestItem} from "./item-stacking.js";
import {recordDungeonReward,showDungeonResults} from "./dungeon-results.js?v=dungeon-checkpoint-1";
import {moveThroughPortal} from "./house.js";
import {cancelDungeonRun,finishDungeonRun} from "./dungeon-timing.js";
import {showQuestCelebration} from "./quest-celebration.js";
import {abandonDungeon,devRoomExit} from "./dungeon-exit.js";
export const QUEST_ID="fishermens_lost_rod",DUNGEON_ID="slime-dungeon";
export const STAGES=["Talk to Old Fin by the village river.","Defeat five slimes in Slime Meadow.","Return to Old Fin.","Find the suspected underground slime nest in Slime Meadow and search for the missing rod.","Bring the broken rod to Old Fin.","Repair the broken rod at the blacksmith's anvil.","Return the repaired rod to Old Fin.","Quest complete: Fishing unlocked."];
export function questState(raw){return {stage:Number.isInteger(raw?.stage)&&raw.stage>=0&&raw.stage<=7?raw.stage:0,kills:Number.isInteger(raw?.kills)?Math.max(0,Math.min(5,raw.kills)):0,highestClear:Math.max(raw?.stage>=4?1:0,[0,1,2,3].includes(raw?.highestClear)?raw.highestClear:0)};}
export function createDungeon(world){const width=13,height=29,tiles=Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>x===0||x===width-1||y===0||y===height-1?"#":y<10||[4,5,6,7,8].includes(x)?"." : "#").join(""));return {id:DUNGEON_ID,name:"Slime Burrow",dungeon:true,elevation:-1,width,height,tileSize:world.tileSize,tiles,items:world.items,spawn:{x:6,y:26},portals:[{x:6,y:27,target:"outside",label:"Leave dungeon"}],objects:[{id:"burrow-chest-1",type:"chest",item:"cooked_shrimp",quantity:2,x:4,y:20,collected:false},{id:"burrow-chest-2",type:"chest",item:"coin",quantity:8,x:8,y:11,collected:false},...[[4,25],[8,23],[4,17],[8,14],[2,8],[10,8],[2,3],[10,3],[5,2],[8,6]].map(([x,y],i)=>({id:"burrow-decor-"+i,type:"burrow-decor",style:i%4,x,y}))],enemySpawns:[{id:"giant-slime",monster:"giant_slime",boss:true,x:6,y:4},...[[5,24],[7,21],[5,18],[7,15],[5,12],[3,7],[9,7]].map(([x,y],i)=>({id:"burrow-slime-"+i,monster:"slime",x,y}))],regions:[{id:DUNGEON_ID,name:"Slime Burrow",startY:0,endY:height}],trees:new Map(),rocks:new Map(),treeByTile:{},rockByTile:{},buildings:[],furniture:[]};}
export const SLIME_MODES=["easy","medium","hard"];
export function slimeCanEnter(q,mode){return SLIME_MODES.includes(mode)&&(q.stage===3?mode==="easy":q.stage===7&&SLIME_MODES.indexOf(mode)<=(q.highestClear??1));}
export function resetDungeon(g,mode="easy"){
 const d=g.world.interiors[DUNGEON_ID];
 d.originalObjects??=structuredClone(d.objects.filter(o=>!o.monsterLoot));
 d.mode=mode;d.dungeon=mode!=="explore";d.name="Slime Burrow · "+(mode==="explore"?"Exploration":mode[0].toUpperCase()+mode.slice(1));d.regions[0].name=d.name;
 d.objects=structuredClone(d.originalObjects).filter(o=>mode!=="explore"||o.type==="burrow-decor");for(const o of d.objects)o.collected=false;
 d.enemies=mode==="explore"?[]:createEnemies(d,g.world.monsters);
 if(mode==="medium"||mode==="hard"){const tier=mode==="medium"?2:3;for(const e of d.enemies){e.def={...e.def,maxHealth:e.def.maxHealth*tier,attack:e.def.attack+tier-1,strength:e.def.strength+tier-1,defense:e.def.defense+tier-1,maxHit:e.def.maxHit+tier-1};e.hp=e.maxHp=e.def.maxHealth;e.level+=tier*2;}}
 g.slimeRun={mode};g.dungeonLoot=[];g.dungeonRunRewards=[];g.dungeonCleared=false;cancelDungeonRun(g);
}
export function openSlimeEntrance(g){
 const q=g.fisherQuest;
 if(q.stage!==7&&(q.stage!==3||g.inventory.count("broken_fishing_rod")||g.inventory.count("repaired_fishing_rod")||g.dungeonRewards?.broken_fishing_rod||q.highestClear)){g.notify("Speak to Old Fin to continue the quest.");return;}
 if(g.combat.hostile())return;
 const enter=mode=>{if(mode==="explore"?q.stage!==7:!slimeCanEnter(q,mode))return;if(!payDungeonEntry(g))return;resetDungeon(g,mode);g.combat.stop();const d=moveThroughPortal(g.world,g.player,{target:DUNGEON_ID});if(d.id===DUNGEON_ID&&g.player.mapId===DUNGEON_ID)g.player.slimeBurrowDiscovered=true;g.clearKeys();g.location.textContent=d.name;g.audio.playEffect("interact");if(d.dungeon)enterDungeonRun(g,d);};
 if(q.stage===3){enter("easy");return;}
 const h=g.servicesHUD;if(!h.open({name:"Slime Burrow",heading:"Choose how to enter",empty:""},"slime-selection"))return;
 h.content.replaceChildren();
 for(const mode of ["explore",...SLIME_MODES]){const b=document.createElement("button");b.type="button";b.className="cellar-mode";b.textContent=mode==="explore"?"Explore Slime Burrow":mode[0].toUpperCase()+mode.slice(1);b.disabled=mode!=="explore"&&!slimeCanEnter(q,mode);if(b.disabled)b.textContent+=" · Clear "+(mode==="medium"?"Easy":"Medium")+" first";b.textContent+=" · 10 stamina";b.onclick=()=>{h.close();enter(mode);};h.content.append(b);}
}
export function queueDungeonReward(g,id,quantity){
 if(!Object.hasOwn(g.world.items,id)||!Number.isSafeInteger(quantity)||quantity<1)return false;
 const rewards=g.dungeonRewards??={};const next=(rewards[id]??0)+quantity;if(!Number.isSafeInteger(next))return false;rewards[id]=next;return true;
}
export function claimDungeonRewards(g){
 if(!g.inventory||!g.bank||g.saves?.bankPending||g.saves?.blocked)return;
 const rewards=g.dungeonRewards??={};
 for(const [id,n] of Object.entries(rewards)){
  if(isQuestItem(id,g.world.items[id])){
   const qty=Math.min(n,g.inventory.capacityFor(id));if(qty&&g.inventory.add(id,qty)){rewards[id]-=qty;}
  }
  if(rewards[id]===0)delete rewards[id];
 }
}
// Only new cleared loot is offered to the bank. Overflow stays in the home chest.
export function deliverDungeonReward(g,id,quantity){
 if(!Object.hasOwn(g.world.items,id)||!Number.isSafeInteger(quantity)||quantity<1||isQuestItem(id,g.world.items[id]))return false;
 if(id==="coin"&&g.inventory.add(id,quantity)){recordDungeonReward(g,id,quantity,"Currency pouch");return true;}
 const b=g.bank,old=b.stacks[id]??0,room=old||Object.keys(b.stacks).length<b.capacity?Math.max(0,1000000000-old):0;
 const banked=Math.min(quantity,room),overflow=quantity-banked;
 if(overflow&&!queueDungeonReward(g,id,overflow))return false;
 if(banked){b.stacks[id]=old+banked;recordDungeonReward(g,id,banked,"Bank");}
 if(overflow)recordDungeonReward(g,id,overflow,"Home reward chest");
 return true;
}
export function collectDungeonLoot(g,id,quantity){
 if(!Object.hasOwn(g.world.items,id)||!Number.isSafeInteger(quantity)||quantity<1)return false;
 if(isQuestItem(id,g.world.items[id])){
  if(!g.inventory.add(id,quantity)){if(!queueDungeonReward(g,id,quantity))return false;recordDungeonReward(g,id,quantity,"Quest reward reserved");g.notify("Quest item reserved; free inventory space to receive it.");}
  else recordDungeonReward(g,id,quantity,"Inventory · Quest item");
  return true;
 }
 if(g.dungeonCleared&&!g.scene?.deepMineFloor)return deliverDungeonReward(g,id,quantity);
 const bag=g.dungeonLoot??=[];const old=bag.find(s=>s.id===id);
 if(old){if(!Number.isSafeInteger(old.quantity+quantity))return false;old.quantity+=quantity;}else bag.push({id,quantity});
 return true;
}
export function dungeonCapacity(g,id,quantity){return Object.hasOwn(g.world.items,id)&&Number.isSafeInteger(quantity)&&quantity>0?quantity:0;}
export function clearDungeon(g){
 if(g.dungeonCleared)return;
 const sceneWasSlime=g.scene.id===DUNGEON_ID;
 g.dungeonCleared=true;dungeonShards(g);if(g.scene.id===DUNGEON_ID){const mode=g.slimeRun?.mode??"easy";g.fisherQuest.highestClear=Math.max(g.fisherQuest.highestClear??0,SLIME_MODES.indexOf(mode)+1);}
 const finalScene=g.scene.devRoom?roomDungeonRoot(g.world,g.scene):g.scene,name=finalScene.name,timing=finishDungeonRun(g,finalScene.id,g.dungeonVictoryAt??performance.now());
 // Record rewards actually delivered, including overflow and quest items, before clearing the run.
 for(const d of g.dungeonLoot??[])deliverDungeonReward(g,d.id,d.quantity);g.dungeonLoot=[];
 claimDungeonRewards(g);const results=(g.dungeonRunRewards??[]).map(r=>({...r}));
 g.combat.clearEncounter();g.workQueue.cancel("");g.clearKeys();
 const destination=moveThroughPortal(g.world,g.player,devRoomExit(g.scene,g.world)??{target:g.scene.id==="rat-cellar"?"townhall":g.scene.id==="mining-dungeon"?"ore-mine-willowfin-mines-1":"outside",...(g.scene.id==="mining-dungeon"?{arrival:{x:11,y:3}}:{})});
 g.player.attackAnim=null;g.location.textContent=destination.name;
 g.notify("LEVEL CLEAR! "+name+" completed.");g.audio.playEffect("play");
 showDungeonResults(g,name,results,timing,{checkpoint:sceneWasSlime});
 
}
export function exitDungeon(g){
 if(!g.dungeonCleared&&g.dungeonLoot?.length&&!confirm("Leave before defeating the boss? All unsecured dungeon loot will be lost. No Star Coins or health will be lost for leaving."))return false;
 if(!abandonDungeon(g))return false;
 g.notify("Dungeon abandoned. Unsecured loot lost.");return true;
}
export function questKill(g,e){const q=g.fisherQuest;if(q.stage===1&&g.scene.id==="outside"&&e.monsterId==="slime"&&g.world.regions.some(r=>r.id==="slime-meadow"&&e.homeX/g.world.tileSize>=r.startX&&e.homeX/g.world.tileSize<r.endX&&e.homeY/g.world.tileSize>=r.startY&&e.homeY/g.world.tileSize<r.endY)){q.kills=Math.min(5,q.kills+1);if(q.kills===5){q.stage=2;g.notify("Five slimes defeated! Return to Old Fin.");}}}
export function fisherTalk(g){const q=g.fisherQuest,i=g.inventory;let text="",afterClose=null;
 if(q.stage===0){text="I'm Old Fin. A slime stole my fishing rod! Could you defeat some slimes in the eastern meadow and see if you can find it?";q.stage=1;q.kills=0;}
 else if(q.stage===1)text="Any luck finding my rod? Try looking among the slimes in the eastern meadow.";
 else if(q.stage===2){q.stage=3;text="Hmm, not one of those little slimes, then. I think there might be an underground slime nest somewhere in Slime Meadow. Would you search the meadow and see if you can find it? My rod may be down there.";}
 else if(q.stage===3){if(i.count("broken_fishing_rod")){q.stage=4;text="That's my rod, but it's snapped! Take it to the blacksmith's anvil and repair it, then come back.";}else text="Keep looking for that underground slime nest in Slime Meadow. My rod might be inside.";}
 else if(q.stage===4)text="The anvil can repair my broken rod. Bring it back when it's repaired.";
 else if(q.stage===5){
  if(!i.count("repaired_fishing_rod"))text="Bring me the repaired rod.";
  else {text="My old fins aren't what they used to be. You've gone to so much trouble to find my rod and repair it. You keep it, young adventurer. You've earned it!";afterClose=()=>completeFisherQuest(g);}
 }
 else text="Enjoy fishing, young adventurer!";
 if(g.servicesHUD.open({name:"Old Fin",heading:"Fishermen's Lost Rod",empty:text},"quest",afterClose)){g.notify(text);g.servicesHUD.content.textContent=text;g.renderQuest();}
}
// Grant once, only after Old Fin's final dialogue is dismissed.
export function completeFisherQuest(g){
 const q=g.fisherQuest,i=g.inventory,p=g.player;
 if(!g.active||g.saves?.blocked||g.saves?.resetting||g.saves?.deathPending||g.saves?.bankPending||q?.stage!==5||(p.completedQuests??[]).includes(QUEST_ID)||!i.count("repaired_fishing_rod"))return false;
 const replay=g.featureState?.questResetArchive?.[QUEST_ID];
 const alreadyEquipped=Boolean(p.equipment.get("fishing_rod"));
 if(!i.exchange([{id:"repaired_fishing_rod",quantity:1}],alreadyEquipped&&!replay?[{id:"fishing_rod",quantity:1}]:[])){g.notify("Make room for the fishing rod, then speak to Old Fin again.");return false;}
 if(!alreadyEquipped&&!replay)p.equipment.slots.fishing_rod={id:"fishing_rod",quantity:1};
 p.completedQuests??=[];p.completedQuests.push(QUEST_ID);q.stage=7;q.highestClear=Math.max(1,q.highestClear??0,replay?.best??0);
 const followTutorial=g.tutorial?.stage==="oldFin"&&g.questLog?.tracked===QUEST_ID;
 if(followTutorial)g.questLog.setTracking(g.tutorial.questId);
 g.tutorial?.checkEarly();
 g.tools.refresh("fishing_rod");g.equipmentHUD.render();g.renderQuest();
 g.notify("Quest complete: Fishermen's Lost Rod! +1 Quest Point. Fishing unlocked.");
 showQuestCelebration(g,{name:"Fishermen's Lost Rod",description:"You braved the Slime Burrow, recovered Old Fin's lost rod, and repaired it. Willowfin has a new fisher!",rewards:[
 {icon:"✦",label:"+1 Quest Point",detail:"Added to your quest log"},
 ...(replay?[]:[{item:"fishing_rod",label:"Fishing Rod ×1",detail:alreadyEquipped?"Added to your inventory":"Equipped in your fishing tool slot"}]),
 {icon:"🎣",label:"Fishing unlocked",detail:"You can now fish in suitable waters."},{icon:"🔓",label:"Medium Slime Burrow unlocked"}
 ]});
 
 return true;
}
export function repairRod(g){if(g.fisherQuest.stage!==4||!g.inventory.count("broken_fishing_rod"))return false;if(!g.inventory.exchange([{id:"broken_fishing_rod",quantity:1}],[{id:"repaired_fishing_rod",quantity:1}]))return false;g.fisherQuest.stage=5;g.notify("Repaired fishing rod. Return to Old Fin.");g.renderQuest();return true;}
export function bossJump(game,e,dt,canOccupy,time){
  if(!e.boss||!e.alert||e.hp<=0)return false;
  const p=game.player,damage=Math.max(1,e.def.jumpDamage??6),warning=Math.max(500,e.def.jumpWarning??1250),cooldown=Math.max(1000,e.def.jumpCooldown??6000);
  if(!e.nextJump)e.nextJump=time+cooldown;
  if(e.jump){
    const j=e.jump;
    if(time<j.land)return true;
    e.jump=null;e.nextJump=time+cooldown;
    e.x=j.x;e.y=j.y;e.impact={x:j.x,y:j.y,start:time,end:time+IMPACT_MS};
    e.attackAt=Math.max(e.attackAt??0,time+e.def.cooldown);
    if(slamHits(p,j)){
      // No accuracy roll, armor, defense style, or damage reduction.
      p.stats.health=Math.max(0,p.stats.health-damage);
      const now=performance.now()/1000;p.damageFlash=now+.5;p.hitDisplay={hit:damage,start:now,unblockable:true};
      game.notify("Unblockable slime slam! -"+damage+" HP");
      if(!p.stats.health){game.defeated();return true;}
    }else game.notify("You dodged the slime slam!");
    return true;
  }
  if(e.impact&&time<e.impact.end)return true;
  e.impact=null;
  if(time>=e.nextJump){
    if(!canOccupy(game.scene,p.x,p.y,p.radius??11))return false;
    e.attackAnim=null;e.jump={fromX:e.x,fromY:e.y,x:p.x,y:p.y,start:time,land:time+warning};
    game.workQueue.cancel("");
    game.notify("Giant Slime is leaping! Run out of the shadow!");
    return true;
  }
  return false;
}
