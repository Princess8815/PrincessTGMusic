import {soloSpeed} from "./axolotl-civilisation-solo-speed.mjs?v=1";
import {classicFortData} from "./axolotl-civilisation-classic-data.mjs?v=classic-parity-1";
import {recalledReturn} from "./axolotl-civilisation-march-recall.mjs";
import {quoteMarchFood,spendMarchFood} from "./axolotl-civilisation-march-food.mjs?v=production-cap-1";
import {ACADEMY_VERSION,cityLevel} from "./axolotl-civilisation-city-plots.mjs";
import {LOYALTY_VERSION,restoreLoyalty,advanceLoyalty,applyRaidGrievance} from "./axolotl-civilisation-loyalty.mjs";
import {NPC_RECOVERY_PERCENT,splitCasualties,admitWounded} from "./axolotl-civilisation-hospital.mjs?v=production-cap-1";
import {addPrestige} from "./axolotl-civilisation-prestige.mjs";
import {BARBARIAN_CITIES,BARBARIAN_RESERVE_MS,BARBARIAN_DEFENSE_MS,BARBARIAN_RECOVERY_TICK_MS,NPC_LOYALTY_RECOVERY,applyBarbarianSiege,isBarbarian,fullNpcResearch} from "./axolotl-civilisation-barbarian-cities.mjs?v=production-cap-1";
import {DUNGEON_TILES,DUNGEON_TRAVEL_MS,RETIRED_DUNGEON_TILES,BARBARIAN_TILES,TERRAIN_VERSION,battleTile,expeditionRouteTile,legacyResourceTile,marchQuote,resourceTile,restoreResourceRoute,restoreRoute,worldCity,worldDistance} from "./axolotl-civilisation-world-map.mjs?v=production-cap-1";
import {HERO_IDS,canLeadArmy,heroStats,awardHeroBattleXp,mayorTimeFactor,HERO_XP_INTEGER_LIMIT} from "./axolotl-civilisation-heroes.mjs";

import {FORTS,emptyForts,attackReportHasIntel,resolveDungeonBattle} from "./axolotl-civilisation-battle.mjs?v=production-cap-1";
import {TROOPS,TROOP_MAX,troopStats} from "./axolotl-civilisation-training.mjs?v=production-cap-1";
import {MAX_STORAGE,incomingWholeResourceRoom} from "./axolotl-civilisation-storage.mjs?v=production-cap-1";
import {ACQUIRED_LAND_LIMIT,grantLand} from "./axolotl-civilisation-tech.mjs?v=production-cap-1";

export const MARCH_MS = DUNGEON_TRAVEL_MS;
export const RETURN_MS = DUNGEON_TRAVEL_MS;
export const DUNGEON_REGEN_MS = 5 * 60_000;
export const DUNGEON_ATTACK_RESET_MS = 60 * 60_000;
export const RALLY_MAX_LEVEL = 10;
export const FORT_SPACE_LIMIT = 55_000;
const MATERIALS = ["food","wood","stone","iron","gold"];
export const RESOURCE_ROUTE_TERRAIN_VERSION = TERRAIN_VERSION;
function canonicalBarbarian(target){
  if(!target)return null;
  const site=target.id?BARBARIAN_TILES.find(row=>row.id===target.id):battleTile(target.x,target.y);
  return isBarbarian(site)&&(target.x===undefined||target.x===site.x)&&(target.y===undefined||target.y===site.y)?site:null;
}
function canonicalBattleSite(target){
  if(!target)return null;
  if(isBarbarian(target)||/^b\d+$/.test(target.id??""))return canonicalBarbarian(target);
  const site=battleTile(target.x,target.y);
  return site&&(!target.id||target.id===site.id)?site:null;
}
const barbarianTemplate=site=>BARBARIAN_CITIES[site.level-1];
// Stable by march origin, destination and scheduled arrival; reloading cannot reroll.
export const BUILDER_SCRIPT_DROP_CHANCE = 0.005;
function builderScriptRoll(route,at){
  if(!route||!Number.isSafeInteger(at)||at<=0)return false;
  const site=battleTile(route.toX,route.toY);
  if(!isBarbarian(site)||site.level!==10)return false;
  let hash=2166136261;
  for(const char of "builder-script:"+site.id+":"+route.fromX+":"+route.fromY+":"+at)
    hash=Math.imul(hash^char.charCodeAt(0),16777619);
  hash=Math.imul(hash^(hash>>>16),0x85ebca6b);
  hash=Math.imul(hash^(hash>>>13),0xc2b2ae35);
  return ((hash^(hash>>>16))>>>0)/0x100000000 < BUILDER_SCRIPT_DROP_CHANCE;
}
function fullyFortifiedBarbarian(tile,defense){
  if(!isBarbarian(tile)||tile.level!==10||!defense||defense.captured)return false;
  const full=barbarianTemplate(tile);
  return defense.wallHp===full.wallHp&&Object.entries(full.forts).every(([id,n])=>defense.forts?.[id]===n);
}
const rosterIds = TROOPS.map(t => t.id);
const count = (n,max) => Number.isFinite(n) ? Math.max(0,Math.min(max,Math.trunc(n))) : 0;
const stamp = n => Number.isSafeInteger(n) && n > 0 ? n : 0;
const roster = (raw = {},max = TROOP_MAX) => Object.fromEntries(rosterIds
  .flatMap(id => count(raw?.[id],max) ? [[id,count(raw[id],max)]] : []));
const fortRoster = raw => Object.fromEntries(Object.keys(FORTS).map(id=>[id,count(raw?.[id],FORT_SPACE_LIMIT)]));
const lootTable = raw => Object.fromEntries(MATERIALS.flatMap(id=>count(raw?.[id],MAX_STORAGE) ? [[id,count(raw[id],MAX_STORAGE)]] : []));
export const DUNGEONS = Object.freeze([
  ["The Mudgate", "Two Warriors guard the old entrance. No tech, no walls.", {warrior:2}, {}, 0, {}, 2, [450,250,140,100,30]],
  ["Root Cellar", "Pikemen wait under the old roots.", {warrior:18,pikeman:8}, {militaryTradition:1}, 0,{},3,[2600,1700,850,650,210]],
  ["Lantern Cavern", "Archers cover the narrow approach.", {warrior:60,pikeman:35,archer:25}, {militaryScience:1,militaryTradition:2,ironWorking:1,archery:1}, 0,{},4,[14000,9200,5500,4300,1100]],
  ["Floodgate Keep", "The first stone wall protects a mixed garrison.", {warrior:230,swordsman:100,archer:160}, {militaryScience:2,militaryTradition:3,ironWorking:2,medicine:1,archery:2,engineering:1},3500,{trap:18,archerTower:5},6,[78000,51000,34000,26000,5200]],
  ["Reed Bastion", "Abatis and archers guard the causeway.", {pikeman:650,swordsman:450,archer:650,cavalry:210}, {militaryScience:3,militaryTradition:3,ironWorking:4,medicine:3,archery:4,horsebackRiding:2},14000,{trap:48,abatis:38,archerTower:24},8,[340000,220000,150000,115000,24000]],
  ["Echo Ramparts", "Cavalry screen towers and rolling logs.", {pikeman:2000,swordsman:1700,archer:2100,cavalry:800}, {militaryScience:5,ironWorking:5,militaryTradition:4,medicine:4,archery:6,horsebackRiding:4,compass:3,engineering:3,logistics:2},36000,{trap:140,abatis:120,archerTower:90,rollingLog:65},11,[1250000,880000,630000,520000,115000]],
  ["Ironpool Citadel", "Heavy riders defend a reinforced gate.", {swordsman:5500,archer:6200,cavalry:3100,cataphract:1900,ballista:1200}, {militaryScience:6,militaryTradition:6,ironWorking:7,medicine:5,archery:6,horsebackRiding:6,compass:5,engineering:5,logistics:4,metalCasting:5,construction:3},84000,{trap:300,abatis:250,archerTower:240,rollingLog:130,trebuchet:45},15,[4700000,3600000,2400000,2000000,540000]],
  ["Blackwater Vault", "Siege engines and deep defenses guard the vault.", {warrior:25000,pikeman:6500,swordsman:8000,archer:7000,cavalry:3000,cataphract:1900,ballista:1600}, {militaryScience:7,militaryTradition:8,ironWorking:7,medicine:7,archery:9,horsebackRiding:6,compass:6,engineering:7,logistics:6,metalCasting:7,construction:5,machinery:4,informatics:5},200000,{trap:600,abatis:500,archerTower:550,rollingLog:350,trebuchet:140},20,[14000000,10000000,6900000,5700000,1700000]],
  ["Sunken Crown", "All five fortification types cover the inner wall.", {warrior:62000,pikeman:20000,swordsman:16000,archer:12000,cavalry:8000,cataphract:5000,ballista:4000,batteringRam:2500,catapult:1500}, {militaryScience:9,militaryTradition:9,ironWorking:10,medicine:8,archery:9,horsebackRiding:8,compass:8,engineering:9,logistics:8,metalCasting:9,construction:8,machinery:8,informatics:8,fortifications:9,privateering:6},420000,{trap:1200,abatis:900,archerTower:1100,rollingLog:680,trebuchet:300},28,[35000000,27000000,18000000,15500000,4600000]],
  ["Heart of the Deep", "350,000 defenders and fully researched defenses guard the final vault.", {warrior:192500,pikeman:55000,swordsman:55000,archer:23000,cavalry:12000,cataphract:5000,ballista:4000,batteringRam:2500,catapult:1000},fullNpcResearch(10),950000,{trap:2500,abatis:1850,archerTower:2600,rollingLog:1400,trebuchet:730},40,[80000000,55000000,35000000,78000000,12000000]],
].map(([name,description,troops,tech,wallHp,forts,land,stock],i)=>Object.freeze({
  level:i+1,name,description,troops:Object.freeze(troops),tech:Object.freeze(tech),wallHp,
  forts:Object.freeze(fortRoster(forts)),land,loot:Object.freeze(Object.fromEntries(MATERIALS.map((id,i)=>[id,stock[i]]))),
})));
export const marchCapacity = state => (state.buildings?.rallyStation ?? 0) * 10_000;
export const wallLevel = state => state.city?cityLevel(state,"walls"):(state.techLevels?.fortifications??0);
export const wallSpace = state => Math.floor(550 * wallLevel(state) ** 2);
export const wallDurability = state => Math.round(1000 * wallLevel(state) ** 2
  * (1 + (state.techLevels?.engineering ?? 0) / 10 + (state.city?(state.techLevels?.fortifications??0)*.05:0)));
export function usedWallSpace(state) {
  const defenses=state.expeditions?.forts;
  const active=state.expeditions?.fortJob;
  return Object.entries(FORTS).reduce((total,[id,fort])=>total +
    ((defenses?.[id] ?? 0) + (active?.id === id ? active.count : 0)) * fort.space,0);
}
export function lootCapacity(state,troops) {
  return TROOPS.reduce((sum,troop)=>sum+(troops?.[troop.id]??0)*troopStats(state,troop).load,0);
}
export const lootTotal = stock => MATERIALS.reduce((sum,id)=>sum+(stock?.[id]??0),0);
export function splitLoot(stock, capacity) {
  // Preserve the dungeon's resource mix, then assign leftover whole units by largest remainder.
  const available=lootTable(stock), total=lootTotal(available), limit=Math.min(total,capacity);
  if (limit <= 0) return {};
  if (limit === total) return available;
  const shares=Object.entries(available).map(([id,n])=>{
    const exact=n*limit/total, share=Math.floor(exact);
    return {id,share,remainder:exact-share};
  });
  let left=limit-shares.reduce((sum,row)=>sum+row.share,0);
  shares.sort((a,b)=>b.remainder-a.remainder);
  for(const row of shares) if(left>0){row.share++;left--;}
  return Object.fromEntries(shares.filter(row=>row.share>0).map(row=>[row.id,row.share]));
}
function dungeonTimers(stock,at){
  const emptied=lootTotal(stock)===0;
  const resetAt=at+(emptied?DUNGEON_REGEN_MS:DUNGEON_ATTACK_RESET_MS);
  return {readyAt:emptied?resetAt:0,resetAt};
}
function restoreDungeonTimers(row,now,lastAttack){
  const readyAt=Math.min(stamp(row.readyAt),now+DUNGEON_REGEN_MS);
  const resetAt=readyAt||Math.min(stamp(row.resetAt)||(lastAttack?lastAttack+DUNGEON_ATTACK_RESET_MS:0),now+DUNGEON_ATTACK_RESET_MS);
  return {readyAt,resetAt};
}
const restoreDungeonStock=(raw,maximum)=>raw&&typeof raw==="object"?
  Object.fromEntries(Object.entries(maximum).map(([key,max])=>[key,count(raw[key],max)])):maximum;
export function restoreExpeditions(saved, now, keepLoyalty=false) {
  const recent=saved?.lastBattle;
  const stages={};
  for (const stage of DUNGEONS) {
    const row=saved?.stages?.[stage.level];
    if (!row || (stage.level > 1 && !stages[stage.level-1]?.clears)) continue;
    stages[stage.level]={
      troops:roster(row.troops),wallHp:count(row.wallHp,stage.wallHp),forts:fortRoster(row.forts),
      ...restoreDungeonTimers(row,now,!recent?.route&&recent?.level===stage.level?stamp(recent.at):0),
      captured:row.captured===true,stock:restoreDungeonStock(row.stock,stage.loot),clears:count(row.clears,1_000_000)
    };
  }
  const sites={};
  for(const tile of DUNGEON_TILES){
    const retired=RETIRED_DUNGEON_TILES[tile.level-1];
    const item=saved?.sites?.[tile.id]??saved?.sites?.[retired.id], stage=DUNGEONS[tile.level-1];
    if(!item)continue;
    sites[tile.id]={
      troops:roster(item.troops),forts:fortRoster(item.forts),wallHp:count(item.wallHp,stage.wallHp),
      ...restoreDungeonTimers(item,now,recent?.route&&expeditionRouteTile(recent.route.toX,recent.route.toY)?.kind==="dungeon"&&recent.level===tile.level?stamp(recent.at):0),
      captured:item.captured===true,stock:restoreDungeonStock(item.stock,stage.loot),
    };
  }
  const barbarians={};
  for(const tile of BARBARIAN_TILES){
    const item=saved?.barbarians?.[tile.id], stage=barbarianTemplate(tile);
    if(!item)continue;
    barbarians[tile.id]={troops:roster(item.troops),forts:fortRoster(item.forts),wallHp:count(item.wallHp,stage.wallHp),
      stock:Object.fromEntries(Object.entries(stage.loot).map(([key,max])=>[key,count(item.stock?.[key],max)])),
      reserveAt:Math.min(stamp(item.reserveAt),now+BARBARIAN_RESERVE_MS),
      defenseAt:Math.min(stamp(item.defenseAt),now+BARBARIAN_DEFENSE_MS),
      clears:count(item.clears,1_000_000),
      ...(keepLoyalty&&item.loyalty&&stamp(item.loyaltyAt)?{loyalty:restoreLoyalty(item.loyalty),loyaltyAt:Math.min(now,item.loyaltyAt)}:{})};
  }
  const m=saved?.march, f=saved?.fortJob, last=saved?.lastBattle;
  const marching=roster(m?.troops), woundedReturning=roster(m?.wounded);
  const route=restoreRoute(m?.route,m?.level,m?.arrivesAt);
  let march=m && Number.isInteger(m.level) && DUNGEONS[m.level-1] && stamp(m.arrivesAt) && (Object.keys(marching).length || stamp(m.returnsAt)&&(Object.keys(woundedReturning).length||HERO_IDS.includes(m.hero)&&(!route||expeditionRouteTile(route.toX,route.toY)?.kind==="dungeon")))
    ? {level:m.level,arrivesAt:Math.min(m.arrivesAt,now+(route?.travelMs??MARCH_MS)),troops:marching,...(route?{route}:{}),...(HERO_IDS.includes(m.hero)?{hero:m.hero}:{}),...(Object.keys(woundedReturning).length?{wounded:woundedReturning}:{})} : null;
  const originallyTargeted=route&&expeditionRouteTile(route.toX,route.toY);
  if(march&&!m.returnsAt&&march.arrivesAt>now&&originallyTargeted?.kind==="dungeon"&&route.travelMs>DUNGEON_TRAVEL_MS){
    const arrival=Math.max(now,route.departedAt+DUNGEON_TRAVEL_MS);
    march.arrivesAt=arrival;
    march.route={...route,travelMs:DUNGEON_TRAVEL_MS,departedAt:arrival-DUNGEON_TRAVEL_MS};
  }
  const fortCount=count(f?.count,FORT_SPACE_LIMIT);
  const fortJob=f && Object.hasOwn(FORTS,f.id) && fortCount && stamp(f.finishesAt)
    ? {id:f.id,count:fortCount,finishesAt:Math.min(f.finishesAt,now+Math.max(FORTS[f.id].seconds,classicFortData(f.id)?.seconds??0)*fortCount*1000)} : null;
  const lastBattle=last && Number.isInteger(last.level) && DUNGEONS[last.level-1] && stamp(last.at) ? {
    level:last.level,won:last.won===true,at:Math.min(last.at,now),returned:roster(last.returned),
    losses:roster(last.losses),...(last.wounded?{wounded:roster(last.wounded),recoveryPercent:count(last.recoveryPercent,65)}:{}),land:count(last.land,ACQUIRED_LAND_LIMIT),loot:lootTable(last.loot),rounds:count(last.rounds,100),...(last.enemyIntel===false?{enemyIntel:false}:{}),
    ...(HERO_IDS.includes(last.hero)?{hero:last.hero,heroXp:count(last.heroXp,HERO_XP_INTEGER_LIMIT)}:{})
  } : null;
  if(lastBattle && Number.isSafeInteger(last.capacity)) {
    lastBattle.capacity=count(last.capacity,1_000_000_000);
    lastBattle.enemyBefore=roster(last.enemyBefore);
    lastBattle.enemyAfter=roster(last.enemyAfter);
    lastBattle.wallBefore=count(last.wallBefore,1_000_000_000);
    lastBattle.wallAfter=count(last.wallAfter,1_000_000_000);
    const reportRoute=restoreRoute(last.route,last.level,last.at);
    if(reportRoute){lastBattle.route=reportRoute;lastBattle.stockLeft=count(last.stockLeft,MAX_STORAGE);}
    lastBattle.homeAt=Math.min(stamp(last.homeAt),lastBattle.at+(reportRoute?.travelMs??RETURN_MS));
    if(lastBattle.won) lastBattle.loot=splitLoot(lastBattle.loot,lastBattle.capacity);
    if(last.buildersScript===true&&lastBattle.level===10&&lastBattle.won&&lastBattle.rounds>0&&
      lastBattle.at===last.at&&lastBattle.wallBefore===BARBARIAN_CITIES[9].wallHp&&builderScriptRoll(reportRoute,lastBattle.at))
      lastBattle.buildersScript=true;
  }
  if(march && stamp(m.returnsAt)) {
    const recall=recalledReturn({...march,recalledAt:m.recalledAt,returnsAt:m.returnsAt},MARCH_MS);
    if(recall)Object.assign(march,recall);
    else if(lastBattle?.level===march.level && lastBattle.at===m.arrivesAt && lastBattle.homeAt===m.returnsAt &&
      m.returnsAt===m.arrivesAt+(route?.travelMs??RETURN_MS) && (Object.keys(lastBattle.returned).length||Object.keys(lastBattle.wounded??{}).length||march.hero&&lastBattle.hero===march.hero&&(!route||expeditionRouteTile(route.toX,route.toY)?.kind==="dungeon"))) {
      march.troops={...lastBattle.returned};
      if(Object.keys(lastBattle.wounded??{}).length)march.wounded={...lastBattle.wounded};
      march.returnsAt=m.returnsAt;
    } else march=null;
  }
  const lastResource=restoreResourceReport(saved?.lastResource,now);
  if(m?.kind==="resource")march=restoreResourceMarch(m,lastResource,now);
  return {stages,...(lastResource?{lastResource}:{}),...(Object.keys(sites).length?{sites}:{}),...(Object.keys(barbarians).length?{barbarians}:{}),march,lastBattle,forts:fortRoster(saved?.forts),fortJob,
    hasPlunder:saved?.hasPlunder===true && [...Object.values(stages),...Object.values(barbarians)].some(stage=>stage.clears>0)};
}
export function dungeonStatus(state, level, now) {
  const dungeon = DUNGEONS[level-1];
  const stages = state.expeditions?.stages ?? {};
  const row = stages[level];
  const unlocked = !!dungeon && (level === 1 || !!stages[level-1]?.clears);
  return {...currentDungeon(dungeon,row,unlocked,now),clears:row?.clears??0};
}
function currentDungeon(stage,row,unlocked,now){
  const readyAt=row?.readyAt??0, resetAt=row?.resetAt||readyAt;
  const refreshed=!row||(resetAt>0&&resetAt<=now);
  const current=refreshed?{...stage,stock:stage?.loot??{},captured:false}:row;
  return {...current,unlocked,ready:unlocked&&(refreshed||readyAt===0)&&lootTotal(current.stock)>0,
    readyAt:refreshed?0:readyAt,resetAt:refreshed?0:resetAt};
}
export function dungeonSiteStatus(state,tile,now){
  const unlocked=tile.level===1||!!state.expeditions?.stages?.[tile.level-1]?.clears;
  return currentDungeon(DUNGEONS[tile.level-1],state.expeditions?.sites?.[DUNGEON_TILES[tile.level-1]?.id],unlocked,now);
}
const refill=(current,max,steps,divisor)=>Math.min(max,(current??0)+Math.floor(max*steps/divisor));
const recoverRoster=(old,full,steps,divisor)=>Object.fromEntries(Object.entries(full).map(([id,max])=>[id,refill(old?.[id],max,steps,divisor)]));
const sinceTick=(now,deadline,cycle)=>{const origin=deadline?deadline-cycle:now;const ticks=Math.max(0,Math.floor((now-origin)/BARBARIAN_RECOVERY_TICK_MS));return {ticks,at:origin+ticks*BARBARIAN_RECOVERY_TICK_MS};};
export function barbarianCityStatus(state,target,now){
  const tile=canonicalBarbarian(target);
  if(!tile)return null;
  const city=barbarianTemplate(tile), row=state.expeditions?.barbarians?.[tile.id];
  const classic=state.economyVersion>=ACADEMY_VERSION;
  const reserve=sinceTick(now,row?.reserveAt,BARBARIAN_RESERVE_MS), defense=sinceTick(now,row?.defenseAt,BARBARIAN_DEFENSE_MS);
  const restocking=row?.reserveAt>now, recovering=row?.defenseAt>now;
  const stock=restocking?(classic?recoverRoster(row.stock,city.loot,reserve.ticks,80):row.stock):city.loot;
  const troops=recovering?(classic?recoverRoster(row.troops,city.troops,defense.ticks,10):row.troops):city.troops;
  const wallHp=recovering?(classic?refill(row.wallHp,city.wallHp,defense.ticks,10):row.wallHp):city.wallHp;
  const forts=recovering?(classic?recoverRoster(row.forts,city.forts,defense.ticks,10):row.forts):city.forts;
  const loyalty=restoreLoyalty(row?.loyalty);
  if(classic&&row?.loyaltyAt){loyalty.value=Math.min(100,loyalty.value+defense.ticks*NPC_LOYALTY_RECOVERY);loyalty.grievance=Math.max(0,loyalty.grievance-defense.ticks);}
  else advanceLoyalty(loyalty,0,row?.loyaltyAt?Math.max(0,Math.floor((now-row.loyaltyAt)/1000)):0);
  const defeated=!wallHp&&!forts.archerTower&&!Object.values(troops).some(Boolean);
  return {stock,troops,tech:city.tech,loyalty,wallHp,forts,captured:defeated,unlocked:true,ready:lootTotal(stock)>0||(classic&&loyalty.value<100),
    readyAt:restocking?row.reserveAt:0, defenseAt:recovering?row.defenseAt:0, stockTickAt:reserve.at,defenseTickAt:defense.at,clears:row?.clears??0};
}
export const expeditionSiteStatus=(state,tile,now)=>isBarbarian(tile)||/^b\d+$/.test(tile?.id??"")?barbarianCityStatus(state,tile,now):dungeonSiteStatus(state,tile,now);
export function nearestDungeonSite(state,level,now,city, availableOnly=true){
  const origin=worldCity(city);
  return DUNGEON_TILES.filter(tile=>tile.level===level && (!availableOnly||dungeonSiteStatus(state,tile,now).ready))
    .sort((a,b)=>worldDistance(origin,a)-worldDistance(origin,b)||a.id.localeCompare(b.id))[0]??null;
}
export function dispatchDungeon(state, level, raw, now, hero = "", target = null, city = null, beforeLaunch = () => true, {chargeFood=false} = {}) {
  if (!Number.isSafeInteger(level) || state.expeditions.march) return false;
  const site=canonicalBattleSite(target);
  if(target ? (!site||site.level!==level||!expeditionSiteStatus(state,site,now).ready) : !dungeonStatus(state,level,now).ready)return false;
  if (hero && !canLeadArmy(state,hero)) return false;
  const troops={};
  let total=0;
  for(const [id,quantity] of Object.entries(raw ?? {})) {
    if (!rosterIds.includes(id) || !Number.isSafeInteger(quantity) || quantity<0 || quantity > state.troops[id]) return false;
    if (!quantity) continue;
    troops[id]=quantity;
    total+=quantity;
  }
  if (!total || total > marchCapacity(state)) return false;
  let route=null;
  if(target){
    const tile=site;
    if(tile?.level!==level)return false;
    const origin=worldCity(city??undefined),quote=marchQuote(state,troops,origin,tile);
    if(!quote)return false;
    route={fromX:origin.x,fromY:origin.y,toX:tile.x,toY:tile.y,departedAt:now,travelMs:quote.travelMs};
  }
  const rations=chargeFood?quoteMarchFood(state,troops,route?.travelMs??MARCH_MS,route?.travelMs??RETURN_MS):null;
  if(rations&&!rations.foodAllowed||!beforeLaunch()||rations&&!spendMarchFood(state,rations.foodCost))return false;
  for(const [id,quantity] of Object.entries(troops)) state.troops[id]-=quantity;
  state.economyVersion=Math.max(state.economyVersion,isBarbarian(site)?11:route?10:8);
  state.expeditions.march={level,arrivesAt:now+(route?.travelMs??MARCH_MS),troops,...(route?{route}:{}),...(hero?{hero}:{})};
  return true;
}
export function finishExpedition(state) {
  if(state.expeditions.march?.kind==="resource")return finishResourceOutbound(state);
  const {level,arrivesAt,troops,hero,route}=state.expeditions.march;
  const tile=route&&expeditionRouteTile(route.toX,route.toY), barbarian=isBarbarian(tile);
  const target=barbarian?barbarianTemplate(tile):DUNGEONS[level-1];
  const defense=tile ? expeditionSiteStatus(state,tile,arrivesAt) : dungeonStatus(state,level,arrivesAt);
  const stock=defense.stock;
  const scriptEligible=level===10&&fullyFortifiedBarbarian(tile,defense);
  const battle=resolveDungeonBattle({attackers:troops,defenders:defense.troops,
    attackerTech:state.techLevels,heroAttack:heroStats(state,hero)?.attack ?? 0,defenderTech:target.tech,wallHp:defense.wallHp,forts:defense.forts,classic:!!state.classicResources&&barbarian,defenseWallLevel:barbarian?level:undefined});
  const returned=roster(battle.attackers), enemyAfter=roster(battle.defenders), casualties={};
  for(const [id,quantity] of Object.entries(troops)) if(quantity>(returned[id]??0)) casualties[id]=quantity-(returned[id]??0);
  const {losses,wounded}=splitCasualties(state,casualties);
  const hasWounded=Object.keys(wounded).length>0;
  const capacity=lootCapacity(state,returned);
  const loot=battle.won ? splitLoot(stock,capacity) : {};
  const homeAt=Object.keys(returned).length||hasWounded||state.fastSolo&&hero&&!barbarian ? arrivesAt+(route?.travelMs??RETURN_MS) : 0;
  const land=state.economyVersion<ACADEMY_VERSION && battle.won && homeAt && !defense.captured ? Math.min(ACQUIRED_LAND_LIMIT-state.acquiredLand,
    Math.floor(target.land*1.1**(state.techLevels.landManagement??0))) : 0;
  state.economyVersion=Math.max(state.economyVersion,8);
  const wallHp=Math.max(0,Math.floor(battle.wallHp));
  const priorClears=state.expeditions.stages[level]?.clears??0;
  const remaining=Object.fromEntries(MATERIALS.map(id=>[id,(stock[id]??0)-(loot[id]??0)]));
  if(barbarian){
    state.economyVersion=Math.max(state.economyVersion,11);
    state.expeditions.barbarians??={};
    const tracksLoyalty=state.economyVersion>=LOYALTY_VERSION;
    const classic=state.economyVersion>=ACADEMY_VERSION;
    if(tracksLoyalty&&battle.won&&(classic||battle.rounds>0||lootTotal(loot)>0)){
      if(classic)applyBarbarianSiege(defense.loyalty);else applyRaidGrievance(defense.loyalty);
    }
    const forts=fortRoster(battle.forts);
    if(classic)for(const [id,before] of Object.entries(defense.forts))forts[id]+=Math.floor(Math.max(0,before-forts[id])*.18);
    state.expeditions.barbarians[tile.id]={troops:enemyAfter,wallHp,forts,stock:remaining,
      reserveAt:classic?(lootTotal(remaining)<lootTotal(target.loot)?(defense.readyAt?defense.stockTickAt:arrivesAt)+BARBARIAN_RESERVE_MS:0):defense.readyAt||(lootTotal(loot)>0?arrivesAt+BARBARIAN_RESERVE_MS:0),
      defenseAt:classic?(battle.rounds>0||battle.won||defense.defenseAt?(defense.defenseAt?defense.defenseTickAt:arrivesAt)+BARBARIAN_DEFENSE_MS:0):defense.defenseAt||(battle.rounds>0?arrivesAt+BARBARIAN_DEFENSE_MS:0),
      clears:Math.min(1_000_000,defense.clears+Number(battle.won&&!defense.captured)),
      ...(tracksLoyalty?{loyalty:defense.loyalty,loyaltyAt:arrivesAt}:{})};
  }else if(tile){
    state.expeditions.sites??={};
    state.expeditions.sites[DUNGEON_TILES[level-1].id]={troops:enemyAfter,wallHp,forts:fortRoster(battle.forts),stock:remaining,
      captured:battle.won||defense.captured,...dungeonTimers(remaining,arrivesAt)};
    if(battle.won&&(!defense.captured||priorClears===0))state.expeditions.stages[level]={troops:{},wallHp:0,
      forts:emptyForts(),readyAt:0,resetAt:0,stock:target.loot,clears:Math.min(1_000_000,priorClears+1)};
  }else{
    state.expeditions.stages[level]={troops:enemyAfter,wallHp,forts:fortRoster(battle.forts),stock:remaining,captured:battle.won||defense.captured,
      ...dungeonTimers(remaining,arrivesAt),clears:Math.min(1_000_000,priorClears+Number(battle.won))};
  }
  const defeated=Object.entries(defense.troops).reduce((sum,[id,n])=>sum+n-(battle.defenders[id]??0),0);
  if(battle.won&&battle.rounds>0&&!defense.captured)addPrestige(state,(barbarian?40:25)*level+Math.min(2000,Math.floor(defeated/10)));
  const heroXp=awardHeroBattleXp(state,hero,defeated,battle.won&&!defense.captured);
  state.expeditions.lastBattle={level,won:battle.won,at:arrivesAt,homeAt,returned,losses,land,loot,capacity,
    ...(state.buildings.hospital?{wounded,recoveryPercent:NPC_RECOVERY_PERCENT}:{}),
    ...(state.classicResources&&!attackReportHasIntel(defense.troops,enemyAfter)?{enemyIntel:false}:
      {enemyBefore:defense.troops,enemyAfter,wallBefore:defense.wallHp,wallAfter:Math.max(0,Math.floor(battle.wallHp))}),
    rounds:battle.rounds,...(scriptEligible&&battle.won&&battle.rounds>0&&builderScriptRoll(route,arrivesAt)?{buildersScript:true}:{}),...(route?{route,stockLeft:lootTotal(remaining)}:{}),...(hero?{hero,heroXp}:{})};
  state.expeditions.march=homeAt ? {level,arrivesAt,returnsAt:homeAt,troops:{...returned},...(hasWounded?{wounded}:{}),...(route?{route}:{}),...(hero?{hero}:{})} : null;
}

export function finishReturn(state) {
  const march=state.expeditions.march, report=state.expeditions.lastBattle;
  if(march?.recalledAt!==undefined&&march.returnsAt){
    for(const [id,n] of Object.entries(march.troops))state.troops[id]=Math.min(TROOP_MAX,state.troops[id]+n);
    state.expeditions.march=null;return;
  }
  if(march?.kind==="resource")return finishResourceReturn(state);
  if(!march?.returnsAt || report?.homeAt!==march.returnsAt) return;
  for(const [id,n] of Object.entries(march.troops)) state.troops[id]=Math.min(TROOP_MAX,state.troops[id]+n);
  if(march.wounded){
    const overflow=admitWounded(state,march.wounded);
    for(const [id,n] of Object.entries(overflow)){
      report.losses[id]=(report.losses[id]??0)+n;
      report.wounded[id]-=n;
      if(!report.wounded[id])delete report.wounded[id];
    }
  }
  if(report.won) {
    for(const [id,n] of Object.entries(report.loot)) {
      const delivered=Math.min(n,Math.max(0,Math.floor(MAX_STORAGE-state.resources[id])));
      state.resources[id]=(Math.round(state.resources[id]*100)+delivered*100)/100;
      if(delivered) report.loot[id]=delivered;
      else delete report.loot[id];
    }
    report.land=state.economyVersion<ACADEMY_VERSION?grantLand(state,report.land):0;
    if(lootTotal(report.loot))state.expeditions.hasPlunder=true;
  }
  state.expeditions.march=null;
}

export function fortQuote(state,id,quantity) {
  if (!Object.hasOwn(FORTS,id) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > FORT_SPACE_LIMIT)
    return {error:"Choose a fortification and whole quantity."};
  const fort=FORTS[id],space=quantity*fort.space;
  const classic=state.classicHousing&&state.classicResources?classicFortData(id):null;
  const costs=Object.fromEntries(Object.entries(classic?.costs??fort.costs).filter(([,v])=>v>0).map(([key,v])=>[key,v*quantity]));
  const repairTech=(state.techLevels.machinery ?? 0) + (state.buildings?.workshop??0);
  const seconds=Math.max(1,Math.ceil((classic?.seconds??fort.seconds)*quantity * mayorTimeFactor(state,"politics") / ((1 + repairTech*.10)*soloSpeed(state))));
  const quote={space,costs,seconds};
  if (wallLevel(state)<fort.wallLevel) return {...quote,error:"Requires "+(state.city?"Walls Level ":"Fortification ")+fort.wallLevel+"."};
  if (state.expeditions.fortJob) return {...quote,error:"A defense order is already under construction."};
  if (usedWallSpace(state)+space > wallSpace(state)) return {...quote,error:"Not enough free wall space."};
  if (Object.entries(costs).some(([key,v])=>state.resources[key]<v)) return {...quote,error:"Not enough resources."};
  return quote;
}
export function startFort(state,id,quantity,now) {
  const quote=fortQuote(state,id,quantity);
  if (quote.error) return false;
  for (const [key,value] of Object.entries(quote.costs)) state.resources[key]=(Math.round(state.resources[key]*100)-value*100)/100;
  state.expeditions.fortJob={id,count:quantity,finishesAt:now+quote.seconds*1000};
  return true;
}
export function finishFort(state) {
  const job=state.expeditions.fortJob;
  state.expeditions.forts[job.id]+=job.count;
  state.expeditions.fortJob=null;
}

export function expeditionsUsed(state) {
  const e=state.expeditions;
  return !!(e?.march || e?.lastBattle || e?.lastResource || e?.fortJob || e?.hasPlunder || Object.keys(e?.sites ?? {}).length || Object.keys(e?.stages ?? {}).length
    || Object.values(e?.forts ?? {}).some(Boolean));
}

const resourceReportId=r=>`resource:${r.departedAt}:${r.fromX},${r.fromY}:${r.toX},${r.toY}`;
const routeResource=r=>{
  const origin={worldX:r.fromX,worldY:r.fromY};
  return r.terrainVersion===RESOURCE_ROUTE_TERRAIN_VERSION?resourceTile(r.toX,r.toY,origin):legacyResourceTile(r.toX,r.toY,origin);
};
const resourceStock=tile=>75*tile.level**2;

export function resourceExpeditionQuote(state,raw,target,city=null,{chargeFood=false}={}){
 const tile=resourceTile(target?.x,target?.y,city??undefined);
 if(!tile?.resource||state.expeditions?.march||!raw||typeof raw!=="object"||Array.isArray(raw))return null;
 const troops={};let total=0;
 for(const [id,n] of Object.entries(raw)){
  if(!rosterIds.includes(id)||!Number.isSafeInteger(n)||n<0||n>(state.troops?.[id]??0))return null;
  if(n>0){troops[id]=n;total+=n;}
 }
 if(total<=0||total>marchCapacity(state))return null;
 const origin=worldCity(city??undefined),travel=marchQuote(state,troops,origin,tile);
 const quantity=Math.min(resourceStock(tile),Math.floor(lootCapacity(state,troops)));
 if(!travel||quantity<1)return null;
 return {...travel,tile,origin,quantity,loot:{[tile.resource]:quantity},troops,...(chargeFood?quoteMarchFood(state,troops,travel.travelMs):{})};
}

export function dispatchResourceExpedition(state,raw,now,target,city=null,options={}){
 const q=resourceExpeditionQuote(state,raw,target,city,options);
 if(!q||!stamp(now)||!Number.isSafeInteger(now+q.travelMs*2)||!spendMarchFood(state,q.foodCost??0))return false;
 const route={fromX:q.origin.x,fromY:q.origin.y,toX:q.tile.x,toY:q.tile.y,departedAt:now,travelMs:q.travelMs,terrainVersion:RESOURCE_ROUTE_TERRAIN_VERSION};
 for(const [id,n] of Object.entries(q.troops))state.troops[id]-=n;
 state.expeditions.march={kind:"resource",level:q.tile.level,arrivesAt:now+route.travelMs,troops:q.troops,route,quantity:q.quantity};
 return true;
}
function finishResourceOutbound(state){
 const e=state.expeditions,m=e.march,tile=routeResource(m.route);
 const homeAt=m.arrivesAt+m.route.travelMs;
 e.lastResource={id:resourceReportId(m.route),kind:"resource",resource:tile.resource,level:tile.level,
   route:m.route,at:m.arrivesAt,homeAt,returned:{...m.troops},loot:{[tile.resource]:m.quantity}};
 m.returnsAt=homeAt;
}
function finishResourceReturn(state){
 const e=state.expeditions,m=e.march,r=e.lastResource;
 if(!r||r.completedAt||r.id!==resourceReportId(m.route)||r.homeAt!==m.returnsAt)return;
 for(const [id,n] of Object.entries(m.troops))state.troops[id]=Math.min(TROOP_MAX,(state.troops[id]??0)+n);
 const n=Math.min(r.loot[r.resource]??0,incomingWholeResourceRoom(state,r.resource));
 if(n>0)state.resources[r.resource]=(Math.round(state.resources[r.resource]*100)+n*100)/100;
 r.loot=n>0?{[r.resource]:n}:{};
 r.completedAt=m.returnsAt;
 e.march=null;
}
function restoreResourceReport(raw,now){
 const at=stamp(raw?.at),route=restoreResourceRoute(raw?.route,at);
 if(!route||at>now||raw?.kind!=="resource"||raw.id!==resourceReportId(route)||raw.homeAt!==at+route.travelMs)return null;
 const tile=routeResource(route),returned=roster(raw.returned);
 if(!tile?.resource||!Object.keys(returned).length||tile.resource!==raw.resource||tile.level!==raw.level)return null;
 const completedAt=raw.completedAt;
 if(completedAt!==undefined&&(completedAt!==raw.homeAt||completedAt>now))return null;
 const n=count(raw.loot?.[tile.resource],resourceStock(tile));
 if(!completedAt&&!n)return null;
 return {id:raw.id,kind:"resource",resource:tile.resource,level:tile.level,route,at,homeAt:raw.homeAt,returned,loot:n?{[tile.resource]:n}:{},...(completedAt?{completedAt}:{})};
}
function restoreResourceMarch(raw,report,now){
 const arrivesAt=stamp(raw.arrivesAt),route=restoreResourceRoute(raw.route,arrivesAt),troops=roster(raw.troops);
 if(!route||route.departedAt>now||!Object.keys(troops).length)return null;
 const tile=routeResource(route);
 if(!tile?.resource)return null;
 const quantity=count(raw.quantity,resourceStock(tile));
 if(!quantity||raw.level!==tile.level)return null;
 const march={kind:"resource",level:tile.level,arrivesAt,troops,route,quantity};
 if(raw.returnsAt!==undefined){
  const recall=recalledReturn(raw);
  if(recall)return {...march,...recall};
  if(!report||report.completedAt||report.id!==resourceReportId(route)||report.homeAt!==raw.returnsAt||report.loot[tile.resource]!==quantity||
    rosterIds.some(id=>(report.returned[id]??0)!==(troops[id]??0)))return null;
  march.returnsAt=raw.returnsAt;
 }
 return march;
}
