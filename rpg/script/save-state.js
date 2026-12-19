import {captureRailTravel,restoreRailTravel} from "./railway-travel.js?v=fleet-1-rail-pass-1-coach-1-route-circuit-1-chairs-1-walk-on-1-full-size-1-level-boarding-1-clear-aisle-1-offline-ride-1-ticket-departure-1-persist-fare-1-east-loop-1-boarding-solid-1-forecourt-1-rail-view-1-vestibule-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-station-fast-travel-1-boardwalk-guards-1-midway-in-world-1-boardwalk-gardens-1-law-garden-1-whole-park-1";
import {centralSavedTunnel,safeBoardwalkSavePosition,boardwalkRetiredPlatform} from "./terminal-public-layout.js?v=station-sweep-1-full-size-1-level-boarding-1-station-approach-1-east-loop-1-forecourt-1-vestibule-scale-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-boardwalk-reload-1-boardwalk-guards-1";
import {legacyBoardwalkExit,inBoardwalkBasin,nearestBoardwalkPath} from "./theme-park-world.js?v=rail-pass-1-boardwalk-access-1-boardwalk-gardens-1-law-garden-1-whole-park-1-ride-queues-1";
import {captureGroveResources,restoreGroveResources} from "./secret-skilling.js";
import {restoreCombatLoadouts} from "./combat-loadouts.js?v=combat-input-2-spell-grid-1-bar-items-1-ten-bar-slots-1";
import {MAGIC_SKILL,magicSpell} from "./magic.js";
import {ARCANE_SKILL} from "./arcane-catalog.js";
import {restoreAlbumItemDefinitions,restoreMissingAlbums} from "./album-items.js";
import {persistedActiveTool} from "./equipment.js";
import {restoreOffers} from "./grand-exchange.js";
import {restoreShards} from "./stamina-shards.js";
import {ratState} from "./mayor-quest.js";
import {restoreLodestones} from "./lodestones.js";
import {restoreCharacter} from "./character.js";
import {restoreBurrowDiscovery} from "./dungeon-approach.js";
import {questState,DUNGEON_ID,queueDungeonReward,claimDungeonRewards} from "./fisher-quest.js";
import {isQuestItem} from "./item-stacking.js";
import {validCapacity} from "./inventory-capacity.js";
import {restoreDungeonTimes} from "./dungeon-timing.js";
import {restoreBank} from "./bank.js";
import {removeRock} from "./rock-system.js";
import { validGameTime } from "./calendar.js";
import { levelForXp,parseXp,encodeXp } from "./skills.js";
import { sceneFor,validMapId } from "./house.js";
import { canOccupy } from "./world.js?v=boarding-solid-1-forecourt-1-vestibule-scale-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1-midway-in-world-1-boardwalk-gardens-1-law-garden-1-whole-park-1-ride-queues-1";
import {ejectFromPaidArea,areaAccess} from "./expansion-areas.js";
import {reservoirShore} from "./moonmere-reservoir.js";
import {walkHeight,slopeAt} from "./landscape-3d.js?v=station-approach-1-east-loop-1-forecourt-1-vestibule-scale-1-extra-trains-1-boardwalk-access-1-boardwalk-guards-1";
import {captureFarmPlots,restoreFarm} from "./farming.js?v=central-crops-farm-assets-1";
import {initConstruction,retireLegacyExpansions} from "./construction.js";
import {restoreLand} from "./farm-land.js";
import {dungeonSavePosition} from "./dungeon-exit.js";
import {restoreGuides} from "./guides.js";
// Feature modules own their schema and defaults; never store trusted entitlements here.
export function restoreFeatures(raw){return raw&&typeof raw==='object'&&!Array.isArray(raw)?structuredClone(raw):{};}
export function captureSave(game){
  const {player:p,inventory:i,world:w,tools}=game;const climb=p.climb,anchor=climb?.path?.points?.[climb.down?climb.path.points.length-1:0],exit=game.parkRideAnchor??game.railRide?.origin??game.railStationReturn??(p.chairSeat?.origin?.mapId===p.mapId?p.chairSeat.origin:null)??dungeonSavePosition(w,p)??(p.shaftFall&&p.jumpSafe?{...p.jumpSafe,mapId:p.mapId,facing:p.facing}:null)??(anchor?{x:anchor.x*w.tileSize,y:anchor.z*w.tileSize,mapId:p.mapId,facing:p.facing}:null);
  const features={...restoreFeatures(game.featureState),extraEquipment:p.equipment.extraSnapshot()};
  captureRailTravel(game,features);
  const grove=captureGroveResources(w);
  if(grove.trees.length||grove.rocks.length)features.secretGroveResources=grove;else delete features.secretGroveResources;
  if(p.skills[ARCANE_SKILL])features.arcaneCrafting={xp:encodeXp(p.skills[ARCANE_SKILL].xp)};
  if(game.combatLoadouts)features.combatLoadouts=restoreCombatLoadouts(game.combatLoadouts.data);
  if(p.skills[MAGIC_SKILL])features.magicCombat={xp:encodeXp(p.skills[MAGIC_SKILL].xp),spell:magicSpell(p.magicSpell)?.id??""};
  return {
    features,
    position:{x:exit?.x??Math.round((p.testFlight?.scene===game.scene?p.testFlight.safe.x:p.x)*100)/100,y:exit?.y??Math.round((p.testFlight?.scene===game.scene?p.testFlight.safe.y:p.y)*100)/100,facing:exit?.facing??p.facing,mapId:exit?.mapId??validMapId(w,p.mapId),gameMinutes:game.clock.minutes,boardwalkRailVisit:p.boardwalkRailVisit===true,stationTunnel:exit?.stationTunnel===true||!exit&&p.stationTunnel===true,layoutVersion:2,abyssalHighestClear:p.abyssalHighestClear??0,staminaShards:restoreShards(p.staminaShards),ratQuest:ratState(game.ratQuest),elevation:p.elevation??0,lodestones:restoreLodestones(p.lodestones),mineResources:Object.fromEntries(Object.values(w.interiors).filter(d=>d.mine&&([...d.rocks.values()].some(r=>r.remaining<r.maxHardness)||d.objects.some(o=>o.id.startsWith("rock-drop-")||d.customMineFloor&&o.id.startsWith("tree-drop-"))||d.customMineFloor&&[...d.trees.values()].some(t=>t.remaining<t.maxHardness))).map(d=>[d.id,{rocks:[...d.rocks.values()].filter(r=>r.remaining<r.maxHardness).map(r=>({x:r.x,y:r.y,remaining:r.remaining})),mined:d.objects.filter(o=>o.id.startsWith("rock-drop-")).map(o=>({x:o.x,y:o.y,collected:o.collected})),...(d.customMineFloor?{trees:[...d.trees.values()].filter(t=>t.remaining<t.maxHardness).map(t=>({x:t.x,y:t.y,remaining:t.remaining})),felled:d.objects.filter(o=>o.id.startsWith("tree-drop-")).map(o=>({x:o.x,y:o.y,collected:o.collected,quantity:o.quantity}))}:{})}])),dungeonRewards:{...game.dungeonRewards},dungeonBestTimes:restoreDungeonTimes(game.dungeonBestTimes,w),dungeonTutorialSeen:game.dungeonTutorialSeen===true,slimeBurrowDiscovered:p.slimeBurrowDiscovered===true,guidesSeen:restoreGuides(game.guidesSeen),farmEstateVersion:1,farmLand:[...(w.farmLand??[])],farmTiles:captureFarmPlots(w),farmLastDay:game.farmLastDay??0,waterSupply:{...game.waterSupply},villageJob:game.villageJob??null,...(game.saves?.testMode?{testGroveOwned:game.testGroveOwned===true,testExchangeOffers:restoreOffers(game.exchangeOffers,w.items)}:{}),combatStyle:p.combatStyle,weaponSheathed:!!(game.rangeRun?.sheathed??p.weaponSheathed),quickFood:null,completedQuests:(p.completedQuests??[]).filter(id=>typeof id==="string"&&/^[a-z0-9_]{1,40}$/.test(id)).slice(0,100)},
    character:restoreCharacter(p.character),bank:structuredClone(game.bank),fisherQuest:{...game.fisherQuest},pickupRemaining:Object.fromEntries([...w.objects,...Object.values(w.interiors??{}).filter(s=>!s.dungeon).flatMap(s=>s.objects)].filter(o=>o.type==="pickup"&&!o.collected&&!o.monsterLoot&&Number.isInteger(o.quantity)&&o.quantity>0&&!o.id.startsWith("tree-drop-")&&!o.id.startsWith("rock-drop-")).map(o=>[o.id,o.quantity])),
    messages:game.messages.snapshot(),
    shopPurchases:{...game.shopPurchases},
    stats:{health:p.stats.health,stamina:p.stats.stamina},
    skills:Object.fromEntries(Object.entries(p.skills).filter(([id])=>id!==ARCANE_SKILL&&id!==MAGIC_SKILL).map(([id,s])=>[id,encodeXp(s.xp)])),
    inventory:{coins:i.coins,slots:i.slots.slice(0,Math.max(30,i.unlockedSlots)).map(s=>s?{id:s.id,quantity:s.quantity}:null),unlockedSlots:i.unlockedSlots,selected:i.selected},
    equipment:structuredClone(game.rangeRun?.slots??p.equipment.slots),activeTool:persistedActiveTool(game.rangeRun?.tool??tools.currentType),
    trees:[...w.trees.values()].filter(t=>!t.protected&&t.remaining<t.maxHardness).map(t=>({x:t.x,y:t.y,remaining:t.remaining})).concat([...w.streamTreeDamage??[]].filter(([,n])=>n>0).map(([k,remaining])=>{const [x,y]=k.split(",").map(Number);return {x,y,remaining};})),
    felled:w.objects.filter(o=>o.id.startsWith("tree-drop-")).map(o=>({x:o.x,y:o.y,collected:o.collected})),
    rocks:[...w.rocks.values()].filter(r=>r.remaining<r.maxHardness).map(r=>({x:r.x,y:r.y,remaining:r.remaining})).concat([...w.streamRockDamage??[]].filter(([,n])=>n>0).map(([k,remaining])=>{const [x,y]=k.split(",").map(Number);return {x,y,remaining};})),
    mined:w.objects.filter(o=>o.id.startsWith("rock-drop-")).map(o=>({x:o.x,y:o.y,collected:o.collected})),
    collected:[...w.objects,...Object.values(w.interiors??{}).filter(s=>!s.dungeon).flatMap(s=>s.objects)].filter(o=>o.collected&&!o.monsterLoot&&!o.id.startsWith("tree-drop-")&&!o.id.startsWith("rock-drop-")).map(o=>o.id)
  };
}
const bounded=(value,min,max,fallback)=>Number.isFinite(value)?Math.min(max,Math.max(min,value)):fallback;
export function restoreSave(game,state){
  game.featureState=restoreFeatures(state?.features);
  restoreGroveResources(game.world,game.featureState.secretGroveResources);
  if(game.combatLoadouts)game.combatLoadouts.data=restoreCombatLoadouts(game.featureState.combatLoadouts,game.featureState.magicCombat?.spell);
  restoreAlbumItemDefinitions(game.world,game.featureState);
  game.exchangeOffers=restoreOffers(game.saves?.testMode?state?.position?.testExchangeOffers:null,game.world.items);
  game.player.abyssalHighestClear=Math.max(0,Math.min(3,Number.isInteger(state?.position?.abyssalHighestClear)?state.position.abyssalHighestClear:(state?.position?.completedQuests??[]).includes("abyssal_mines_clear")?2:0));
  game.player.staminaShards=restoreShards(state?.position?.staminaShards);game.player.stats.maxStamina+=game.player.staminaShards.upgrades;
  game.guidesSeen=restoreGuides(state?.position?.guidesSeen);game.pendingRainGuide=false;
  game.ratQuest=ratState(state?.position?.ratQuest);game.player.lodestones=restoreLodestones(state?.position?.lodestones);game.player.character=restoreCharacter(state?.character);game.messages.restore(state?.messages);game.bank=restoreBank(state?.bank,game.world.items);game.fisherQuest=questState(state?.fisherQuest);game.player.slimeBurrowDiscovered=restoreBurrowDiscovery(state?.position,game.fisherQuest);game.dungeonLoot=[];game.essenceRun=null;game.essenceTrialRun=null;game.dungeonCleared=false;game.dungeonRun=null;game.dungeonTutorialSeen=state?.position?.dungeonTutorialSeen===true;game.testGroveOwned=game.saves?.testMode===true&&state?.position?.testGroveOwned===true;game.dungeonBestTimes=restoreDungeonTimes(state?.position?.dungeonBestTimes,game.world);game.dungeonRewards={};for(const [id,n] of Object.entries(state?.position?.dungeonRewards??{}))queueDungeonReward(game,id,n);for(const [id,n] of Object.entries(game.bank.stacks))if(isQuestItem(id,game.world.items[id])){delete game.bank.stacks[id];queueDungeonReward(game,id,n);}
  game.shopPurchases={};const purchases=state?.shopPurchases;if(Number.isSafeInteger(purchases?.day)){game.shopPurchases.day=purchases.day;for(const id of [...Object.keys(game.world.shopStock),"iron_nails"])if(Number.isInteger(purchases[id])&&purchases[id]>=0)game.shopPurchases[id]=purchases[id];}
  const job=state?.position?.villageJob;game.villageJob=job&&Number.isInteger(job.day)&&Number.isInteger(job.completed)&&job.completed>=0&&job.completed<=5&&Number.isInteger(job.index)&&job.index>=0&&job.index<4?{...job}:null;
  if(!state||typeof state!=="object"){restoreFarm(game,null);restoreRailTravel(game,null);return;}
  const {player:p,inventory:i,world:w,tools}=game;
  const offset=state.position?.layoutVersion===2?0:w.legacyOffsetX??0;
  p.equipment.restoreExtra(game.featureState.extraEquipment);
  const pos=state.position;p.weaponSheathed=pos?.weaponSheathed===true;restoreLand(w,pos?.farmLand);initConstruction(game);
  p.elevation=0; // Ground level until vertical traversal is implemented.
  p.magicSpell=magicSpell(game.featureState.magicCombat?.spell)?.id??"";
  for(const [id,skill] of Object.entries(p.skills)){
    const raw=id===ARCANE_SKILL?game.featureState.arcaneCrafting?.xp:id===MAGIC_SKILL?game.featureState.magicCombat?.xp:state.skills?.[id];
    const xp=(id===ARCANE_SKILL||id===MAGIC_SKILL)&&typeof raw==="string"&&raw.length>128?null:parseXp(raw);if(xp!==null){skill.xp=xp;skill.level=levelForXp(xp,skill.curve);}
  }
  if(["attack","strength","defense"].includes(pos?.combatStyle))p.combatStyle=pos.combatStyle;
  p.quickFood=null; // Legacy assigned food removed; selected hotbar food is used instead.
  p.completedQuests=Array.isArray(pos?.completedQuests)?[...new Set(pos.completedQuests.filter(id=>typeof id==="string"&&/^[a-z0-9_]{1,40}$/.test(id)))].slice(0,100):[];
  p.stats.maxHealth=p.skills.health.level;
  p.stats.health=bounded(state.stats?.health,0,p.stats.maxHealth,p.stats.health);
  p.stats.stamina=bounded(state.stats?.stamina,0,p.stats.maxStamina,p.stats.stamina);
  if(validCapacity(state.inventory?.unlockedSlots))i.unlockedSlots=state.inventory.unlockedSlots;
  i.coins=Number.isSafeInteger(state.inventory?.coins)?Math.max(0,Math.min(1000000000,state.inventory.coins)):0;
  if(Array.isArray(state.inventory?.slots))for(let index=0;index<i.unlockedSlots;index++){
    const slot=state.inventory.slots[index];
    if(slot&&Object.hasOwn(w.items,slot.id)&&!w.items[slot.id].temporary&&Number.isInteger(slot.quantity)&&slot.quantity>=1&&slot.quantity<=9999){if(slot.id==="coin"){i.coins+=slot.quantity;continue;}const qty=Math.min(slot.quantity,i.stackLimit(slot.id));i.slots[index]={id:slot.id,quantity:qty};const excess=slot.quantity-qty;if(excess)queueDungeonReward(game,slot.id,excess);}
  }
  if(Number.isInteger(state.inventory?.selected)&&state.inventory.selected>=0&&state.inventory.selected<10)i.selected=i.inspected=state.inventory.selected;
  for(const [slot,entry] of Object.entries(state.equipment??{})){if(!Object.hasOwn(p.equipment.slots,slot))continue;if(entry===null)p.equipment.slots[slot]=null;else if(entry&&!w.items[entry.id]?.temporary&&p.equipment.accepts(slot,entry.id,entry.quantity))p.equipment.slots[slot]={id:entry.id,quantity:entry.quantity};}
  const treeCoords=entry=>w.terminalOne?.relocatedTreeSources?.get((entry.x+offset)+","+entry.y)??{x:entry.x+offset,y:entry.y};
  if(Array.isArray(state.trees))for(const entry of state.trees){
    if(!entry||!Number.isInteger(entry.x)||!Number.isInteger(entry.y)||!Number.isInteger(entry.remaining)||entry.remaining<=0)continue;
    const {x,y}=treeCoords(entry),key=x+","+y,t=w.trees.get(key)??w.streamTreeAt?.(x,y);
    if(t&&!t.protected){t.remaining=Math.min(t.maxHardness,entry.remaining);if(t.streamed)w.streamTreeDamage.set(key,t.remaining);}
  }
  if(Array.isArray(state.felled))for(const entry of state.felled){
    if(!entry)continue;const {x,y}=treeCoords(entry),t=w.trees.get(x+","+y)??w.streamTreeAt?.(x,y);
    if(!t||t.protected)continue;
    if(t.streamed){w.streamTreeDamage.set(t.x+","+t.y,0);w.objects.push({id:"tree-drop-"+t.x+"-"+t.y,type:"pickup",item:t.dropItem,quantity:1,x:t.x,y:t.y,collected:entry.collected===true});continue;}
    const row=w.tiles[t.y];w.tiles[t.y]=row.slice(0,t.x)+"G"+row.slice(t.x+1);w.trees.delete(t.x+","+t.y);
    w.objects.push({id:"tree-drop-"+t.x+"-"+t.y,type:"pickup",item:t.dropItem,quantity:1,x:t.x,y:t.y,collected:entry.collected===true});
  }
  if(Array.isArray(state.rocks))for(const entry of state.rocks){if(!entry)continue;const r=w.rocks.get((entry.x+offset)+","+entry.y)??w.streamRockAt?.(entry.x+offset,entry.y);if(r&&Number.isInteger(entry.remaining)&&entry.remaining>0){r.remaining=Math.min(r.maxHardness,entry.remaining);if(r.streamed)w.streamRockDamage.set(r.x+","+r.y,r.remaining);}}
  if(Array.isArray(state.mined))for(const entry of state.mined){if(!entry)continue;const r=w.rocks.get((entry.x+offset)+","+entry.y)??w.streamRockAt?.(entry.x+offset,entry.y);if(r)removeRock(w,r,entry.collected===true);}
  for(const [id,v] of Object.entries(pos?.mineResources??{})){const d=w.interiors[id];if(!d?.mine)continue;for(const e of v.rocks??[]){const r=d.rocks.get(e.x+","+e.y);if(r&&Number.isInteger(e.remaining)&&e.remaining>0)r.remaining=Math.min(r.maxHardness,e.remaining);}for(const e of v.mined??[]){const r=d.rocks.get(e.x+","+e.y);if(r)removeRock(d,r,e.collected===true);}if(d.customMineFloor){for(const e of v.trees??[]){const t=d.trees.get(e.x+","+e.y);if(t&&Number.isInteger(e.remaining)&&e.remaining>0)t.remaining=Math.min(t.maxHardness,e.remaining);}for(const e of v.felled??[]){const k=e.x+","+e.y,t=d.trees.get(k);if(!t)continue;d.trees.delete(k);const row=d.tiles[t.y];d.tiles[t.y]=row.slice(0,t.x)+":"+row.slice(t.x+1);d.objects.push({id:"tree-drop-"+t.x+"-"+t.y,type:"pickup",item:t.dropItem,quantity:1,x:t.x,y:t.y,collected:e.collected===true});}}}
  const collected=new Set(Array.isArray(state.collected)?state.collected:[]);
  // Older alpha versions represented farm sticks as direct pickups. Preserve cleared tiles and planted soil without awarding another stick.
  const farmKeys=new Set(Array.isArray(pos?.farmTiles)?pos.farmTiles.map(v=>v?.x+","+v?.y):Object.keys(pos?.farmPlots??{}));
  for(const [key,t] of [...w.trees])if(t.type==="stick"&&(collected.has("farm-stick-"+t.x+"-"+t.y)||farmKeys.has(key))){const row=w.tiles[t.y];w.tiles[t.y]=row.slice(0,t.x)+"G"+row.slice(t.x+1);w.trees.delete(key);w.objects.push({id:"tree-drop-"+t.x+"-"+t.y,type:"pickup",item:"stick",quantity:1,x:t.x,y:t.y,collected:true});}
  for(const obj of [...w.objects,...Object.values(w.interiors??{}).flatMap(s=>s.objects)])if(["pickup","chest"].includes(obj.type)&&collected.has(obj.id))obj.collected=true;
  for(const o of [...w.objects,...Object.values(w.interiors??{}).filter(s=>!s.dungeon).flatMap(s=>s.objects)]){const n=state.pickupRemaining?.[o.id];if(o.type==="pickup"&&!o.collected&&Number.isInteger(n)&&n>0&&n<=o.quantity)o.quantity=n;}
  if(validGameTime(pos?.gameMinutes))game.clock.minutes=pos.gameMinutes;
  const missingMine=typeof pos?.mapId==="string"&&pos.mapId.startsWith("ore-mine-")&&!w.interiors[pos.mapId];const safe=w.spawn??w.houseReturn;
  const savedExit=missingMine?{x:(safe.x+.5)*w.tileSize,y:(safe.y+.5)*w.tileSize,mapId:"outside",facing:"down"}:legacyBoardwalkExit(w,pos)??dungeonSavePosition(w,{mapId:pos?.mapId}),mapId=savedExit?.mapId??validMapId(w,pos?.mapId),scene=sceneFor(w,mapId);if(scene.arcade||scene.arcadeBar)p.weaponSheathed=true;
  const visit=Number.isFinite(pos?.x)&&Number.isFinite(pos?.y)&&mapId==="outside"&&inBoardwalkBasin((savedExit?.x??pos.x)/w.tileSize,(savedExit?.y??pos.y)/w.tileSize);
  p.boardwalkRailVisit=(visit&&pos?.boardwalkRailVisit!==false)||mapId==="arcane-altar-law"&&pos?.boardwalkRailVisit===true;
  if(savedExit){p.x=savedExit.x;p.y=savedExit.y;p.mapId=savedExit.mapId;p.facing=savedExit.facing;}
  let walkableSave=false;
  if(!savedExit&&pos&&Number.isFinite(pos.x)&&Number.isFinite(pos.y)){
   const x=pos.x+(mapId==="outside"?offset*w.tileSize:0);
   // Older saves could only be under the tracks here. New saves distinguish
   // the tunnel from the surface so neither location reloads into the other.
   p.stationTunnel=mapId==="outside"&&centralSavedTunnel(w,x/w.tileSize,pos.y/w.tileSize,pos.stationTunnel);
   const oldX=p.x,oldY=p.y;p.x=x;p.y=pos.y;
   walkableSave=!(visit&&p.boardwalkRailVisit&&boardwalkRetiredPlatform(w,x/w.tileSize,pos.y/w.tileSize))&&canOccupy(scene,x,pos.y,p.radius,{terrainSlopes:p.stationTunnel||visit&&p.boardwalkRailVisit});
   if(walkableSave)p.mapId=mapId;
   else{p.x=oldX;p.y=oldY;p.stationTunnel=false;}
  }
  if(!walkableSave&&mapId!=="outside"){p.mapId=mapId;p.x=(scene.spawn.x+.5)*scene.tileSize;p.y=(scene.spawn.y+.5)*scene.tileSize;}
  else if(!walkableSave&&!savedExit&&pos&&mapId==="outside"){
   const t=w.tileSize,walkable=(x,y)=>canOccupy(w,x,y,p.radius,{terrainSlopes:true,railArrival:true}),boardwalk=nearestBoardwalkPath(w,p,pos.x+offset*t,pos.y,walkable)??safeBoardwalkSavePosition(w,p,pos.x+offset*t,pos.y,walkable),q=boardwalk??reservoirShore(w,pos.x+offset*t,pos.y,(x,y)=>areaAccess(w,p,x,y,p.radius)&&canOccupy(w,x,y,p.radius,{terrainSlopes:true})&&slopeAt((a,b)=>walkHeight(w,a,b),x/t,y/t).grade<=.55);
   if(q){p.x=q.x;p.y=q.y;p.mapId="outside";if(boardwalk)p.stationTunnel=false;}
  }
  if(["up","down","left","right"].includes(pos?.facing))p.facing=pos.facing;
  retireLegacyExpansions(game);restoreFarm(game,pos);ejectFromPaidArea(w,p);
  restoreRailTravel(game,game.featureState);
  tools.refresh(state.activeTool);
  restoreMissingAlbums(game);claimDungeonRewards(game);i.render();game.skillsHUD.render();game.equipmentHUD.render();game.vitals.render(p.stats);
}
