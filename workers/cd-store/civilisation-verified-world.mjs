import {soloMarchMillis} from "../../script/axolotl-civilisation-solo-speed.mjs";
import {reportLocations,routeReportLocations} from "../../script/axolotl-civilisation-reports.mjs";
import {applyVerifiedMayorBattle,advanceVerifiedMayors} from "./civilisation-verified-mayors.mjs";
import {restoreMayorCaptives} from "../../script/axolotl-civilisation-mayors.mjs";
import {advanceCivilisation,restoreCivilisation,serializeCivilisation,setTownPlan} from "../../script/axolotl-civilisation-core.mjs";
import {advanceSoloAi,createSoloAi,endSoloProtection,restoreSoloAi,soloProtectionActive,soloRivalDefense,soloRivalRelation,soloRivalAttack,loseRivalScouts,recordSoloScoutReport,soloJoinRequirement} from "../../script/axolotl-civilisation-solo-ai.mjs";
import {attackReportHasIntel,resolveDungeonBattle} from "../../script/axolotl-civilisation-battle.mjs";
import {resolveScouting} from "../../script/axolotl-civilisation-scouting.mjs";
import {abandonedCity,abandonedDefense,abandonedAssault,restoreAbandonedRecord} from "../../script/axolotl-civilisation-abandoned.mjs";
import {conquestCheck,inheritBarbarianCity} from "../../script/axolotl-civilisation-conquest.mjs";
import {observeMedals} from "../../script/axolotl-civilisation-empire.mjs";
import {restoreCityTransfers,advanceCityTransfers,nextCityTransfer,cityTransferInvolves} from "../../script/axolotl-civilisation-city-transfers.mjs";
import {wallLevel,wallDurability,restoreExpeditions,lootCapacity,splitLoot,marchCapacity,nearestDungeonSite,dispatchDungeon} from "../../script/axolotl-civilisation-expeditions.mjs";
import {admitWounded,splitCasualties,recoveryPercent} from "../../script/axolotl-civilisation-hospital.mjs";
import {applyCityRaidGrievance} from "../../script/axolotl-civilisation-loyalty.mjs";
import {TROOP_BY_ID,TROOP_MAX,troopStats} from "../../script/axolotl-civilisation-training.mjs";
import {mayorStat,heroStats,awardHeroBattleXp} from "../../script/axolotl-civilisation-heroes.mjs";
import {townHallLevel} from "../../script/axolotl-civilisation-town-hall.mjs";
import {cityLevel} from "../../script/axolotl-civilisation-city-plots.mjs";
import {CAPITAL,addEmpireCity,restoreEmpire} from "../../script/axolotl-civilisation-empire.mjs";
import {canOccupySoloSlot,soloExpansionQuote,unlockSoloCitySlot} from "../../script/axolotl-civilisation-expansion.mjs";
import {settlementSite,settlementQuote,reserveSettlement,refundSettlement,stockFoundedCity} from "../../script/axolotl-civilisation-settlement.mjs";
import {ANCIENT_CITIES,ancientDefense,ancientAssault,ancientTile} from "../../script/axolotl-civilisation-ancient.mjs";
import {cityWorldId,parseMapCoordinates} from "../../script/axolotl-civilisation-world-navigation.mjs";
import {npcCityAt,npcCities} from "../../script/axolotl-civilisation-npc-world.mjs";
import {territoryKey,territoryTile,restoreTerritoryHoldings,territoryBonuses} from "../../script/axolotl-civilisation-territory.mjs";
import {CITY_SECTOR_SIZE,WORLD_SIZE,worldCity,worldDistance,terrainAt,legacyTerrainAt} from "../../script/axolotl-civilisation-world-map.mjs";
import {quoteMarchFood,spendMarchFood} from "../../script/axolotl-civilisation-march-food.mjs";
import {soloGameTime,soloWallTime} from "../../script/axolotl-civilisation-solo-clock.mjs";
import {advanceReliefAid,normalizeRelief,reliefOriginMatches} from "../../script/axolotl-civilisation-relief.mjs";
import {restorePrizeWheel} from "../../script/axolotl-civilisation-prize-wheel.mjs";
import {normalizePortableCampaignReceipts,normalizeSoloItems} from "../../script/axolotl-civilisation-portable-shop.mjs";
import {verifiedLocalDay,verifiedTimeZone,verifiedDayBoundary} from "./civilisation-verified-day.mjs";
import {watchQuestEvents,questEvents} from "../../script/axolotl-civilisation-quests.mjs";
import {DAILY_IDS} from "../../script/axolotl-civilisation-empire.mjs";
import {recordDungeonClears} from "../../script/axolotl-civilisation-age-two-quests.mjs";
import {deliverVerifiedMarket,nextVerifiedMarketDelivery,restoreVerifiedMarkets} from "./civilisation-verified-market.mjs";

import {advanceAutoDungeon,autoDungeonDue,restoreAutoDungeon} from "../../script/axolotl-civilisation-auto-dungeon.mjs";

export const VERIFIED_CITY_OPTIONS={upgradeAcademy:true,soloLoyalty:true,sharedResearch:true,classicHousing:true,classicResources:true,fastSolo:true};
const MAX_WINDOW=3*60*60*1000, MAX_STEPS=30;
const MATERIALS=["food","wood","stone","iron","gold"];
const total=army=>Object.values(army??{}).reduce((sum,n)=>sum+n,0);
const fmt=new Intl.NumberFormat("en-US");
const forces=army=>Object.entries(army).filter(([,n])=>n>0).map(([id,n])=>fmt.format(n)+" "+(TROOP_BY_ID[id]?.name??id)).join(" · ")||"None";
function spy(ai,state,order){
  const rival=ai.rivals.find(r=>r.id===order.attacker);
  const outcome=resolveScouting({attackers:order.troops,defenders:state.troops,classic:true,gatesOpen:state.gatesOpen!==false,
    attackerInformatics:Math.min(10,Math.floor((rival?.tier??1)/2)),
    attackerTech:soloRivalDefense(ai,order.attacker,{at:order.arrivesAt})?.tech,defenderTech:state.techLevels,
    defenderHeroAttack:mayorStat(state,"attack"),details:{wallHp:wallDurability(state),forts:state.expeditions.forts,tech:state.techLevels}});
  if(!outcome)return null;
  state.troops.scout=outcome.defenderSurvivors;
  return {enemyWiped:outcome.attackerSurvivors===0,enemyLosses:outcome.attackerLosses,intel:outcome.attackReport.intel,wallLevel:wallLevel(state),
    facts:[{label:"Enemy Scouts sent",value:String(outcome.attackReport.sent)},{label:"Enemy Scouts eliminated",value:String(outcome.attackerLosses)},
      {label:"Enemy Scouts escaped",value:String(outcome.attackerSurvivors)},{label:"Your Scout losses",value:String(outcome.defenderLosses)}]};
}
function raid(city,order,progress){
  const state=city.state;
  const own={...state.troops}, support=order.support??{}, open=state.gatesOpen!==false;
  const defenders=Object.fromEntries(Object.entries(own).map(([id,n])=>[id,open?n+(support[id]??0):0]));
  const battle=resolveDungeonBattle({attackers:order.troops,defenders,defenderTech:state.techLevels,wallHp:wallDurability(state),
    forts:state.expeditions.forts,classic:true,defenseWallLevel:wallLevel(state),defenderHeroAttack:mayorStat(state,"attack")});
  state.expeditions.forts=battle.forts;
  const lost={};
  for(const [id,n] of Object.entries(own)){
    const survivors=battle.defenders[id]??0;
    const home=open?Math.min(n,Math.ceil(survivors*n/Math.max(1,defenders[id]))):n;
    state.troops[id]=home;
    if(home<n)lost[id]=n-home;
  }
  if(state.hospital)admitWounded(state,splitCasualties(state,lost,recoveryPercent({defending:true})).wounded);
  const cargo=battle.won?splitLoot(Object.fromEntries(MATERIALS.map(id=>[id,Math.floor(Math.round(state.resources[id]*100)*.12)])),
    lootCapacity({techLevels:{}},battle.attackers)*100):{};
  const lootByResource=Object.fromEntries(MATERIALS.map(id=>[id,(cargo[id]??0)/100]));
  for(const id of MATERIALS)state.resources[id]=Math.max(0,(Math.round(state.resources[id]*100)-(cargo[id]??0))/100);
  if(battle.won&&state.loyalty)applyCityRaidGrievance(state.loyalty);
  const captivity=applyVerifiedMayorBattle(progress,{at:order.arrivesAt,kind:"raid",attacker:{kind:"rival",id:order.attacker,name:order.attackerName},defender:{kind:"player",id:city.uid,name:city.label},defenderState:state,battle});
  return {won:battle.won,lost,rounds:battle.rounds,lootByResource,facts:[{label:"Your losses",value:forces(lost)},...captivity,
    ...(attackReportHasIntel(order.troops,battle.attackers)?[{label:"Enemy army",value:forces(order.troops)},
      {label:"Enemy survivors",value:forces(battle.attackers)}]:[])]};
}
export function issueVerifiedRivalMarch(state,ai,rivalId,kind,army,at,place=CAPITAL,hero="",site=null){
  const rival=ai.rivals.find(row=>row.id===rivalId), home=worldCity(place);
  if(!rival||soloRivalRelation(ai,rival)==="ally"||state.expeditions.march||kind==="scout"&&
    Object.keys(army).some(id=>id!=="scout"&&army[id]>0))return null;
  const selected=Object.entries(army).filter(([,n])=>n>0);
  if(!selected.length||selected.some(([id,n])=>n>state.troops[id])||total(army)>marchCapacity(state))return null;
  const speed=Math.min(...selected.map(([id])=>troopStats(state,TROOP_BY_ID[id]).speed));
  const duration=soloMarchMillis(state,Math.max(1000,Math.ceil(worldDistance(home,site??rival)*2400/speed)*1000));
  const {foodCost,foodAllowed}=quoteMarchFood(state,army,duration);
  if(!foodAllowed||!spendMarchFood(state,foodCost))return null;
  for(const [id,n] of selected)state.troops[id]-=n;
  if(kind==="attack")endSoloProtection(ai,"attack",at);
  return {kind,target:rivalId,targetName:site?.name??rival.name,origin:place.uid??1,arrivesAt:at+duration,travelMs:duration,
    ...(site?{siteId:site.id,route:{fromX:home.x,fromY:home.y,toX:site.x,toY:site.y}}:{}),troops:Object.fromEntries(selected),...(hero?{hero}:{})};
}
export function verifiedValley(progress,place,x,y,at){
  if(npcCityAt(progress.ai,{x,y,region:place.region})||progress.cities.some(city=>{
    const p=worldCity(city);return city.region===place.region&&p.x===x&&p.y===y;
  }))return null;
  const key=territoryKey(place.region,x,y),holding=progress.territory[key];
  const tile=territoryTile(x,y,place,{now:at,cycleStartedAt:progress.ai.startedAt,holding,seed:"verified:"+progress.ai.startedAt});
  return tile?.resource?{...tile,holding}:null;
}
export function issueVerifiedValleyMarch(progress,place,{x,y,hero,troops},at){
  const tile=verifiedValley(progress,place,x,y,at),state=place.state;
  if(!tile||tile.holding?.owner||state.expeditions.march)return null;
  const selected=Object.entries(troops).filter(([,n])=>n>0);
  if(!selected.length||selected.some(([id,n])=>n>state.troops[id])||total(troops)>marchCapacity(state))return null;
  const origin=worldCity(place),speed=Math.min(...selected.map(([id])=>troopStats(state,TROOP_BY_ID[id]).speed));
  const travelMs=soloMarchMillis(state,Math.max(1000,Math.ceil(worldDistance(origin,tile)*2400/speed)*1000));
  const {foodCost,foodAllowed}=quoteMarchFood(state,troops,travelMs);
  if(!foodAllowed||!spendMarchFood(state,foodCost))return null;
  for(const [id,n] of selected)state.troops[id]-=n;
  endSoloProtection(progress.ai,"attack",at);
  return {kind:"territory",target:tile.key,targetName:tile.label,origin:place.uid,arrivesAt:at+travelMs,travelMs,
    route:{fromX:origin.x,fromY:origin.y,toX:x,toY:y},troops:Object.fromEntries(selected),...(hero?{hero}:{})};
}
export function issueVerifiedAncientMarch(progress,place,{x,y,hero,troops},at){
  const site=ancientTile(x,y,place.region),state=place.state;
  if(!site||state.expeditions.march||progress.ancients[site.id]?.captured||npcCityAt(progress.ai,site))return null;
  const selected=Object.entries(troops).filter(([,n])=>n>0);
  if(!selected.length||selected.some(([id,n])=>n>state.troops[id])||total(troops)>marchCapacity(state))return null;
  const origin=worldCity(place),speed=Math.min(...selected.map(([id])=>troopStats(state,TROOP_BY_ID[id]).speed));
  const travelMs=soloMarchMillis(state,Math.max(1000,Math.ceil(worldDistance(origin,site)*2400/speed)*1000));
  const {foodCost,foodAllowed}=quoteMarchFood(state,troops,travelMs);
  if(!foodAllowed||!spendMarchFood(state,foodCost))return null;
  for(const [id,n] of selected)state.troops[id]-=n;
  endSoloProtection(progress.ai,"attack",at);
  return {kind:"ancient",target:site.id,targetName:site.name,origin:place.uid,arrivesAt:at+travelMs,travelMs,
    route:{fromX:origin.x,fromY:origin.y,toX:x,toY:y},troops:Object.fromEntries(selected),...(hero?{hero}:{})};
}
function resolveRivalMarch(city,ai,order,at,progress){
  const state=city.state,locations=routeReportLocations(order.route,city.region);
  if(order.returnsAt){
    for(const [id,n] of Object.entries(order.troops))state.troops[id]=Math.min(TROOP_MAX,(state.troops[id]??0)+n);
    return null;
  }
  if(order.kind==="ancient"){
    const site=ANCIENT_CITIES.find(row=>row.id===order.target), prior=site&&progress.ancients[site.id];
    if(!site||prior?.captured||npcCityAt(ai,site))return {...order,returnsAt:at+order.travelMs};
    const defense=ancientDefense(site,prior,at);
    const battle=resolveDungeonBattle({attackers:order.troops,defenders:defense.troops,heroAttack:heroStats(state,order.hero)?.attack??0,
      defenderTech:defense.tech,wallHp:defense.wallHp,forts:defense.forts,defenderStackLimit:20_000_000,classic:true,defenseWallLevel:site.level});
    let siege=ancientAssault(site,prior,{...battle,allowCapture:!progress.settlement&&canOccupySoloSlot(realmOf(progress))},at);
    if(siege.captured){
      const captured=restoreCivilisation({economyVersion:17,lastTickAt:at,buildings:{townHall:10,storehouse:4,rallyStation:10,workshop:1,school:1,farm:1,woodcutter:1,quarry:1,ironMine:1},
        city:{base:{townHall:1,storehouse:4,rallyStation:1,workshop:1,school:1},levels:{walls:10}},
        fieldLevels:Object.fromEntries(["farm","woodcutter","quarry","ironMine"].map(id=>[id,{0:site.level}]))},at,VERIFIED_CITY_OPTIONS);
      setTownPlan(captured,progress.cities[0].state.city?.plan);captured.techLevels={...state.techLevels};
      const next=addEmpireCity(realmOf(progress),captured,verifiedTotals(progress.cities),progress.cities[0],{
        ancient:site.id,x:Math.floor(site.x/CITY_SECTOR_SIZE),y:Math.floor(site.y/CITY_SECTOR_SIZE),worldX:site.x,worldY:site.y,region:1});
      if(next){progress.cities.push({...next,uid:cityWorldId(next)});if(site.objective)progress.victory={at};}
      else siege=ancientAssault(site,prior,{...battle,allowCapture:false},at);
    }
    progress.ancients[site.id]=siege;
    if(order.hero){const defeated=Object.keys(defense.troops).reduce((n,id)=>n+Math.max(0,defense.troops[id]-(battle.defenders[id]??0)),0);awardHeroBattleXp(state,order.hero,defeated,battle.won);}
    ai.events.push({id:String(++ai.serial),type:"playerAttack",at,cityId:city.uid,attackTarget:"ancient",won:battle.won,...locations,
      message:siege.captured?"Conquered "+site.name+".":siege.unclaimed?"Open a city slot to claim "+site.name+".":battle.won?site.name+" defeated. Loyalty: "+siege.loyalty+"%.":site.name+" repelled the assault."});
    if(ai.events.length>72)ai.events.shift();
    return total(battle.attackers)?{...order,troops:battle.attackers,returnsAt:at+order.travelMs}:null;
  }
  if(order.kind==="abandoned"||order.kind==="scoutAbandoned"){
    const row=progress.abandoned[order.target], defense=row&&!row.captured?abandonedDefense(row,at):null;
    if(!defense||npcCityAt(ai,row))return {...order,returnsAt:at+order.travelMs};
    if(order.kind==="scoutAbandoned"){
      const facts=[{label:"Garrison",value:forces(defense.troops)},{label:"Walls",value:String(defense.wallHp)}];
      recordSoloScoutReport(ai,"scoutAttack",{at,cityId:city.uid,won:true,message:"Scouts surveyed "+row.name+".",facts,...locations});
      return {...order,returnsAt:at+order.travelMs};
    }
    const battle=resolveDungeonBattle({attackers:order.troops,defenders:defense.troops,attackerTech:state.techLevels,
      heroAttack:heroStats(state,order.hero)?.attack??0,defenderTech:defense.tech,wallHp:defense.wallHp,forts:defense.forts,classic:true,defenseWallLevel:row.level});
    const desired=abandonedAssault(row,{...battle,allowCapture:!progress.settlement&&canOccupySoloSlot(realmOf(progress))},at);
    let next=null;
    if(desired.captured){
      const inherited=inheritBarbarianCity({allowed:true,tile:{...row,kind:"barbarian"},status:{stock:{}}},at);
      if(inherited){
        const captured=restoreCivilisation(serializeCivilisation(inherited.state),at,VERIFIED_CITY_OPTIONS);
        captured.techLevels={...state.techLevels};
        next=addEmpireCity(realmOf(progress),captured,verifiedTotals(progress.cities),progress.cities[0],
          {x:row.sectorX,y:row.sectorY,worldX:row.x,worldY:row.y,region:row.region,plainLevel:row.level,settlement:true});
        if(next)progress.cities.push({...next,uid:cityWorldId(next)});
      }
    }
    const outcome=desired.captured&&!next?abandonedAssault(row,{...battle,allowCapture:false},at):desired;
    progress.abandoned[row.id]=outcome;
    const facts=applyVerifiedMayorBattle(progress,{at,kind:"attack",attacker:{kind:"player",id:city.uid,name:city.label},defender:{kind:"barbarian",id:row.id,name:row.name},battle});
    if(order.hero)awardHeroBattleXp(state,order.hero,Object.keys(defense.troops).reduce((n,id)=>n+Math.max(0,defense.troops[id]-(battle.defenders[id]??0)),0),battle.won);
    ai.events.push({id:String(++ai.serial),type:"playerAttack",at,cityId:city.uid,attackTarget:"abandoned",won:battle.won,facts,...locations,
      message:outcome.captured?"Conquered "+row.name+".":outcome.unclaimed?"Unlock a city slot to claim "+row.name+".":battle.won?row.name+" defeated. Loyalty: "+outcome.loyalty+"%.":row.name+" repelled the assault."});
    if(ai.events.length>72)ai.events.shift();
    return total(battle.attackers)?{...order,troops:battle.attackers,returnsAt:at+order.travelMs}:null;
  }
  if(order.kind==="territory"){
    const tile=verifiedValley(progress,city,order.route.toX,order.route.toY,at);
    if(!tile||tile.holding?.owner)return {...order,returnsAt:at+order.travelMs};
    const battle=resolveDungeonBattle({attackers:order.troops,defenders:tile.troops,heroAttack:heroStats(state,order.hero)?.attack??0,classic:true});
    if(battle.won){
      progress.territory[tile.key]={region:city.region,x:tile.x,y:tile.y,level:tile.level,terrain:tile.type,owner:city.uid,acquiredAt:at};
      state.territoryRates=territoryBonuses(progress.territory,city.uid);
    }
    if(order.hero){const defeated=Object.keys(tile.troops).reduce((n,id)=>n+Math.max(0,tile.troops[id]-(battle.defenders[id]??0)),0);awardHeroBattleXp(state,order.hero,defeated,battle.won);}
    ai.events.push({id:String(++ai.serial),type:"playerAttack",at,cityId:city.uid,attackTarget:"territory",won:battle.won,...locations,
      message:battle.won?city.label+" conquered "+tile.label+" level "+tile.level+".":tile.label+" repelled your army.",detail:"Valley at "+tile.x+", "+tile.y+"."});
    if(ai.events.length>72)ai.events.shift();
    return total(battle.attackers)?{...order,troops:battle.attackers,returnsAt:at+order.travelMs}:null;
  }
  if(order.siteId){
    const site=npcCityAt(ai,{x:order.route.toX,y:order.route.toY,region:city.region});
    if(!site||site.id!==order.siteId||site.ownerId!==order.target)return {...order,returnsAt:at+order.travelMs};
  }
  const defense=soloRivalDefense(ai,order.target,{at,reinforce:order.kind==="attack"});
  if(!defense)return {...order,returnsAt:at+order.travelMs};
  let survivors;
  if(order.kind==="scout"){
    const result=resolveScouting({attackers:order.troops,defenders:defense.troops,classic:true,
      attackerInformatics:state.techLevels.informatics??0,attackerTech:state.techLevels,defenderTech:defense.tech,details:{wallHp:defense.wallHp,tech:defense.tech}});
    if(!result)return {...order,returnsAt:at+order.travelMs};
    loseRivalScouts(ai,order.target,result.defenderLosses,at);
    const intel=result.attackReport.intel;
    const facts=[{label:"Your Scouts",value:String(result.attackReport.sent)},{label:"Your Scout losses",value:String(result.attackerLosses)},
      ...(intel?[{label:"Garrison",value:intel.troops.map(unit=>(TROOP_BY_ID[unit.id]?.name??unit.id)+" "+(unit.count??unit.band??"present")).join(" · ")||"None"},
        ...(intel.wallHp?[{label:"Wall durability",value:String(intel.wallHp)}]:[])]:[])];
    recordSoloScoutReport(ai,"scoutAttack",{at,cityId:city.uid,targetId:order.target,won:result.attackReport.disclosed,
      message:result.attackReport.disclosed?"Scouts surveyed "+order.targetName+".":"Scouts found no usable intel at "+order.targetName+".",facts,...locations});
    survivors={scout:result.attackerSurvivors};
  }else{
    const defenders=Object.fromEntries(Object.keys(TROOP_BY_ID).map(id=>[id,(defense.troops[id]??0)+(defense.support?.[id]??0)]));
    const battle=resolveDungeonBattle({attackers:order.troops,defenders,attackerTech:state.techLevels,
      heroAttack:heroStats(state,order.hero)?.attack??0,defenderTech:defense.tech,wallHp:defense.wallHp,classic:true});
    const remaining=Object.fromEntries(Object.entries(defense.troops).map(([id,n])=>[id,
      Math.min(n,Math.ceil((battle.defenders[id]??0)*n/Math.max(1,defenders[id])))]));
    if(order.hero){
      const defeated=Object.keys(defenders).reduce((n,id)=>n+Math.max(0,defenders[id]-(battle.defenders[id]??0)),0);
      awardHeroBattleXp(state,order.hero,defeated,battle.won);
    }
    const intel=attackReportHasIntel(defenders,battle.defenders);
    const lost=Object.fromEntries(Object.entries(order.troops).map(([id,n])=>[id,Math.max(0,n-(battle.attackers[id]??0))]));
    soloRivalAttack(ai,order.target,{cityId:city.uid,cityName:city.label,now:at,won:battle.won,
      defendersRemaining:remaining,attackersRemaining:battle.attackers});
    const report=ai.events.findLast(e=>e.type==="playerAttack"&&e.at===at&&e.cityId===city.uid);
    if(report)Object.assign(report,locations);
    if(report)report.facts=[{label:"Your losses",value:forces(lost)},...(intel?[{label:"Defending army",value:forces(defenders)},
      {label:"Defenders remaining",value:forces(battle.defenders)}]:[{label:"Enemy intelligence",value:"Withheld: fewer than 10% of defenders were defeated."}])];
    const captivity=applyVerifiedMayorBattle(progress,{at,kind:"attack",attacker:{kind:"player",id:city.uid,name:city.label},defender:{kind:"rival",id:order.target,name:order.targetName},battle});
    if(report&&captivity.length)report.facts.push(...captivity);
    survivors=battle.attackers;
  }
  const troops=Object.fromEntries(Object.entries(survivors).filter(([,n])=>n>0));
  return total(troops)?{...order,troops,returnsAt:at+order.travelMs}:null;
}
function mergeTech(cities){
  const research={};
  for(const {state} of cities)for(const [key,n] of Object.entries(state.techLevels))research[key]=Math.max(n,research[key]??0);
  for(const {state} of cities)state.techLevels={...research};
}
export function verifiedTotals(cities){
  return {townHall:Math.max(1,...cities.map(({state})=>townHallLevel(state))),
    prestige:cities.reduce((sum,{state})=>Math.min(Number.MAX_SAFE_INTEGER,sum+(Number.isSafeInteger(state?.prestige)&&state.prestige>0?state.prestige:0)),0)};
}
function realmOf(progress){
  return {cityCapacity:progress.capacity,cities:progress.cities.slice(1),medals:progress.medals};
}
function places(progress,region=progress.active?.region??1){
  return [...progress.cities,...npcCities(progress.ai,region),...Object.values(progress.abandoned).filter(s=>!s.captured).map(s=>({...s,kind:"rival-city"})),
    ...ANCIENT_CITIES.map(r=>({...r,kind:"rival-city",worldX:r.x,worldY:r.y}))];
}
export function expandVerified(progress,t){
  const result=unlockSoloCitySlot(realmOf(progress),verifiedTotals(progress.cities));
  if(result.ok){
    progress.capacity=result.capacity;
    progress.medals={...progress.medals,[result.goal.medalTier]:(progress.medals[result.goal.medalTier]??0)-result.goal.medals};
  }
  return result;
}
function abandonedOn(progress,x,y,region){
  const row=progress.abandoned["abandoned-"+region+"-"+x+"-"+y];
  return row&&!row.captured?row:null;
}
export function verifiedAbandonQuote(progress,city,at){
  if(city.ancient||city.npc)return null;
  const p=worldCity(city);
  return abandonedCity({region:city.region,worldX:p.x,worldY:p.y,plainLevel:territoryTile(p.x,p.y,{region:city.region,worldX:(p.x+1)%WORLD_SIZE,worldY:p.y},
    {now:at,cycleStartedAt:progress.ai.startedAt,seed:"verified:"+progress.ai.startedAt})?.level},{now:at});
}
export function abandonVerifiedCity(progress,city,at){
  const existing=verifiedAbandonQuote(progress,city,at);
  if(!existing||progress.ai.gameOver||progress.settlement?.origin===city.uid||Object.keys(progress.abandoned).length>=800)return false;
  const uid=city.uid;
  progress.abandoned[existing.id]=existing;
  progress.ai.incoming=progress.ai.incoming.filter(m=>m.cityId!==uid);
  progress.ai.scouts=progress.ai.scouts.filter(m=>m.cityId!==uid);
  progress.ai.pressure=progress.ai.pressure.filter(m=>m.cityId!==uid);
  delete progress.rivalMarches[uid];
  if(progress.autoDungeon?.origin===uid)progress.autoDungeon=null;
  for(const row of Object.values(progress.territory))if(row.owner===uid){row.owner=null;row.vacatedAt=at;}
  if(progress.cities.length===1){
    progress.ai.gameOver=true;progress.ai.incoming=[];progress.ai.scouts=[];
  }else{
    progress.cities.splice(progress.cities.indexOf(city),1);
    progress.cities.forEach((place,i)=>{place.label="City "+(i+1);});
    selectVerifiedCity(progress,progress.cities[0].uid);
  }
  progress.ai.events.push({id:String(++progress.ai.serial),type:progress.ai.gameOver?"gameOver":"lost",at,cityId:uid,message:city.label+" was abandoned and became a Barbarian city."});
  if(progress.ai.events.length>72)progress.ai.events.shift();
  return true;
}
export function issueVerifiedAbandonedMarch(progress,place,{x,y,hero,troops,kind},at){
  const site=abandonedOn(progress,x,y,place.region),state=place.state;
  if(!site||state.expeditions.march)return null;
  const selected=Object.entries(troops).filter(([,n])=>n>0);
  if(!selected.length||selected.some(([id,n])=>n>state.troops[id]||kind==="scout"&&id!=="scout")||total(troops)>marchCapacity(state))return null;
  const origin=worldCity(place),speed=Math.min(...selected.map(([id])=>troopStats(state,TROOP_BY_ID[id]).speed));
  const travelMs=soloMarchMillis(state,Math.max(1000,Math.ceil(worldDistance(origin,site)*2400/speed)*1000));
  const {foodCost,foodAllowed}=quoteMarchFood(state,troops,travelMs);
  if(!foodAllowed||!spendMarchFood(state,foodCost))return null;
  for(const [id,n] of selected)state.troops[id]-=n;
  return {kind:kind==="scout"?"scoutAbandoned":"abandoned",target:site.id,targetName:site.name,origin:place.uid,arrivesAt:at+travelMs,travelMs,
    route:{fromX:origin.x,fromY:origin.y,toX:x,toY:y},troops:Object.fromEntries(selected),...(hero?{hero}:{})};
}
export function moveVerifiedCity(progress,id,selection){
  const city=progress.active,uid=city.uid;
  if(cityTransferInvolves(progress.cityTransfers,uid))return {error:"Wait for the active resource transport before moving this city."};
  if(!(progress.shopStock.soloItems[id]>0))return {error:"You don’t own that teleport."};
  if(city.ancient||city.npc||city.state.expeditions.march||progress.settlement||Object.keys(progress.rivalMarches).length||
    progress.ai.incoming.some(order=>order.cityId===uid)||Object.values(progress.territory).some(row=>row.owner===uid)||
    progress.markets[uid]?.orders?.length||Object.keys(progress.heroLoyalty[uid]??{}).length||
    progress.mayorCaptives.some(row=>(row.defender.kind==="player"&&row.defender.id===String(uid))||(row.attacker.kind==="player"&&row.attacker.id===String(uid)))||
    progress.relief.orders.some(order=>reliefOriginMatches({...city,id:uid},order)))
    return {error:"Move an ordinary city without active marches, valleys, trades, or prisoner ties."};
  const roster=[...progress.cities,...npcCities(progress.ai,city.region),...Object.values(progress.abandoned).filter(s=>!s.captured).map(s=>({...s,kind:"rival-city"})),...ANCIENT_CITIES.map(site=>({...site,kind:"rival-city"}))];
  const quote=target=>settlementSite({roster,place:city,target});
  let destination;
  if(id==="advancedTp"){
    const target=parseMapCoordinates(selection);
    if(target)destination=quote(target);
  }else{
    const offset=globalThis.crypto.getRandomValues(new Uint32Array(1))[0]%(WORLD_SIZE**2);
    for(let i=0;i<WORLD_SIZE**2&&!destination;i++){
      const p=(i+offset)%(WORLD_SIZE**2);
      destination=quote({x:p%WORLD_SIZE,y:Math.floor(p/WORLD_SIZE)});
    }
  }
  if(!destination)return {error:"Choose an empty Plains tile that no city occupies."};
  Object.assign(city,destination);
  if(city!==progress.cities[0])city.uid=cityWorldId(city);
  if(--progress.shopStock.soloItems[id]===0)delete progress.shopStock.soloItems[id];
  return {ok:true};
}
export function beginVerifiedSettlement(progress,active,target,at){
  if(progress.settlement)return {allowed:false,reason:"A settling party is already traveling."};
  const draft=settlementQuote({state:active.state,empire:realmOf(progress),totals:verifiedTotals(progress.cities),roster:places(progress),
    place:active,target,chargeFood:true,busy:!!progress.rivalMarches[active.uid]});
  if(reserveSettlement(active.state,draft))progress.settlement={origin:active.uid,target:draft.settlement,arrivesAt:at+draft.travelMs,travelMs:draft.travelMs,foodSpent:draft.foodCost,suppliesVersion:draft.suppliesVersion};
  return draft;
}
function settleCity(progress,at){
  const order=progress.settlement;
  progress.settlement=null;
  const origin=progress.cities.find(city=>city.uid===order.origin);
  if(!origin)return;
  if(order.recalledAt!==undefined){refundSettlement(origin.state,order.foodSpent,order.suppliesVersion);return;}
  const site=settlementSite({roster:places(progress,origin.region),place:origin,target:order.target});
  if(!site||!canOccupySoloSlot(realmOf(progress))){refundSettlement(origin.state,order.foodSpent,order.suppliesVersion);return;}
  const newState=restoreCivilisation(null,at,VERIFIED_CITY_OPTIONS);
  stockFoundedCity(newState,order.suppliesVersion);
  setTownPlan(newState,progress.cities[0].state.city?.plan);
  newState.techLevels={...progress.cities[0].state.techLevels};
  const added=addEmpireCity(realmOf(progress),newState,verifiedTotals(progress.cities),progress.cities[0],site);
  if(!added){refundSettlement(origin.state,order.foodSpent,order.suppliesVersion);return;}
  progress.cities.push({...added,uid:cityWorldId(added)});
}
function recordVerifiedDaily(progress,events,realAt){
  const day=verifiedLocalDay(realAt,progress.timeZone);
  if(progress.daily.day!==day)progress.daily={day,counts:Object.fromEntries(DAILY_IDS.map(id=>[id,0])),claims:[],scriptAwarded:false};
  for(const id of DAILY_IDS){const gained=events?.[id]??0;if(gained>0)progress.daily.counts[id]=Math.min(Number.MAX_SAFE_INTEGER,progress.daily.counts[id]+gained);}
}
export function serializeVerifiedWorld(progress){
  const [capital,...others]=progress.cities;
  return {city:serializeCivilisation(capital.state),capitalPlace:placeMeta(capital),
    empire:{sieges:progress.sieges,cities:others.map((city,i)=>({...placeMeta(city),id:i+2,state:serializeCivilisation(city.state)})),
      cityCapacity:progress.capacity,medals:progress.medals,claims:progress.questBook.claims,
      dungeonClears:progress.questBook.dungeonClears,builderScripts:progress.questBook.builderScripts,daily:progress.daily},
    active:progress.active.uid,autoDungeon:progress.autoDungeon,settlement:progress.settlement,rivalMarch:null,rivalMarches:progress.rivalMarches,
    ai:progress.ai,abandoned:progress.abandoned,mayorCaptives:progress.mayorCaptives,medalSight:progress.medalSight,ancients:progress.ancients,victory:progress.victory,prizeWheel:progress.prizeWheel,shopStock:progress.shopStock,territory:progress.territory,relief:progress.relief,cityTransfers:progress.cityTransfers,heroLoyalty:Object.fromEntries(progress.cities.filter(city=>Object.hasOwn(progress.heroLoyalty,String(city.uid)))
      .map(city=>[String(city.uid),progress.heroLoyalty[String(city.uid)]])),markets:Object.fromEntries(progress.cities.filter(city=>Object.hasOwn(progress.markets,String(city.uid)))
      .map(city=>[String(city.uid),progress.markets[String(city.uid)]]))};
}
function placeMeta({uid,label,x,y,region,worldX,worldY,settlement,ancient,npc}){
  return {uid,label,x,y,region,...(worldX!==undefined?{worldX,worldY}:{}),...(settlement?{settlement:true}:{}),...(ancient?{ancient}:{}),...(npc?{npc}:{})};
}
export function selectVerifiedCity(progress,uid){
  const city=progress.cities.find(c=>c.uid===uid);
  if(!city)return false;
  progress.active=city;progress.state=city.state;
  return true;
}
/** A bounded read may checkpoint before returning to keep long absences tractable. */
export function advanceVerifiedWorld(record,now){
  const requested=soloGameTime(record.clock,now), start=soloGameTime(record.clock,record.updatedAt);
  const ai=record.ai?restoreSoloAi(record.ai,record.difficulty,requested):createSoloAi(record.difficulty,start);
  const floor=Math.min(requested,ai.updatedAt), restored=restoreEmpire(record.empire,{solo:true});
  const cities=[{...CAPITAL,...record.capitalPlace,state:record.city},...restored.cities]
    .map((city,i)=>({...city,label:"City "+(i+1),uid:i===0?(city.uid??1):cityWorldId(city),
      state:restoreCivilisation(city.state,floor,VERIFIED_CITY_OPTIONS)}));
  mergeTech(cities);
  const savedAuto=restoreAutoDungeon(record.autoDungeon);
  const origin=cities.find(city=>city.uid===record.autoDungeon?.origin)?.uid;
  const progress={cities,ai,autoDungeon:savedAuto&&origin?{...savedAuto,origin}:null,capacity:restored.cityCapacity,medals:record.empire?.medals?restored.medals:{...restored.medals,cross:record.crossMedals??0},
    medalSight:Object.assign(Object.create(null),record.medalSight??{}),
    sieges:restored.sieges??{},
    abandoned:Object.fromEntries(Object.entries(record.abandoned??{}).slice(0,800).flatMap(([id,raw])=>{const row=restoreAbandonedRecord(raw,floor);return row?.id===id?[[id,row]]:[];})),
    ancients:Object.fromEntries(ANCIENT_CITIES.filter(site=>Object.hasOwn(record.ancients??{},site.id)).map(site=>[site.id,record.ancients[site.id]])),
    victory:record.victory??null,
    daily:restored.daily,timeZone:verifiedTimeZone(record.timeZone)??"UTC",
    prizeWheel:restorePrizeWheel(record.prizeWheel,verifiedLocalDay(now,verifiedTimeZone(record.timeZone)??"UTC")),
    shopStock:{soloItems:normalizeSoloItems(record.shopStock?.soloItems),
      tradeExpress:Number.isSafeInteger(record.shopStock?.tradeExpress)&&record.shopStock.tradeExpress>0?record.shopStock.tradeExpress:0,
      soloBoostUntil:Number.isSafeInteger(record.shopStock?.soloBoostUntil)?record.shopStock.soloBoostUntil:0,
      portableShopReceipts:normalizePortableCampaignReceipts(record.shopStock?.portableShopReceipts),
      dynamite:Number.isSafeInteger(record.shopStock?.dynamite)&&record.shopStock.dynamite>0?record.shopStock.dynamite:0},
    territory:restoreTerritoryHoldings(record.territory),
    relief:normalizeRelief(record.relief),cityTransfers:restoreCityTransfers(record.cityTransfers),
    questBook:{claims:restored.claims,dungeonClears:restored.dungeonClears??[],builderScripts:restored.builderScripts},
    heroLoyalty:Object.assign(Object.create(null),record.heroLoyalty??{}),
    mayorCaptives:restoreMayorCaptives(record.mayorCaptives),
    markets:restoreVerifiedMarkets(record.markets,cities),
    settlement:record.settlement?structuredClone(record.settlement):null,
    rivalMarches:Object.fromEntries(cities.map(city=>[city.uid,record.rivalMarches?.[city.uid]??(record.rivalMarch?.origin===city.uid?record.rivalMarch:null)]).filter(([,order])=>order).map(([id,order])=>[id,structuredClone(order)]))};
  for(const city of cities)city.state.territoryRates=territoryBonuses(progress.territory,city.uid);
  const target=Math.min(requested,ai.updatedAt+MAX_WINDOW);
  if(soloProtectionActive(ai)&&verifiedTotals(cities).townHall>=5)endSoloProtection(ai,"townHall",ai.updatedAt);
  function resolveBarbarian(city,report,time){
    const verdict=conquestCheck({state:city.state,empire:realmOf(progress),totals:verifiedTotals(cities),roster:[...cities,...npcCities(ai,city.region)],place:city,report,time});
    if(!verdict?.allowed||progress.settlement)return;
    const inherited=inheritBarbarianCity(verdict,time);
    if(!inherited)return;
    const state=restoreCivilisation(serializeCivilisation(inherited.state),time,VERIFIED_CITY_OPTIONS);
    state.techLevels={...city.state.techLevels};
    const added=addEmpireCity(realmOf(progress),state,verifiedTotals(cities),cities[0],{...inherited.site,region:city.region});
    if(!added)return;
    cities.push({...added,uid:cityWorldId(added)});
    ai.events.push({id:String(++ai.serial),type:"playerAttack",at:time,cityId:city.uid,attackTarget:"barbarian",won:true,message:"Conquered Barbarian city level "+verdict.tile.level+"."});
    if(ai.events.length>72)ai.events.shift();
  }
  const settle=when=>{
    for(const city of [...cities]){
      const before=watchQuestEvents(city.state), known=progress.sieges[city.region];
      if(known)city.state.expeditions.barbarians=restoreExpeditions({barbarians:known},city.state.lastTickAt,true).barbarians;
      advanceCivilisation(city.state,when,{unlimitedOffline:true,onBattle:(report,at)=>resolveBarbarian(city,report,at)});
      if(Object.keys(city.state.expeditions.barbarians??{}).length)progress.sieges[city.region]=structuredClone(city.state.expeditions.barbarians);
      const medal={medals:progress.medals,seen:progress.medalSight,builderScripts:progress.questBook.builderScripts};
      observeMedals(medal,city.state,when,city.uid);progress.questBook.builderScripts=medal.builderScripts;
      recordVerifiedDaily(progress,questEvents(before,city.state,when),soloWallTime(record.clock,when));
      deliverVerifiedMarket(progress,city,when);
    }
    mergeTech(cities);
    advanceCityTransfers(progress.cityTransfers,when,id=>cities.find(city=>city.uid===id)?.state,id=>cities.some(city=>city.uid===id));
    advanceVerifiedMayors(progress,when);
    advanceReliefAid({relief:progress.relief,ai,now:when,getCity:(id,order)=>cities.find(city=>city.uid===id&&reliefOriginMatches({...city,id},order))?.state});
  };
  // A shipment previously held at the absolute resource ceiling can settle now
  // without forcing the clock to loop on a deadline already in the past.
  if(!ai.gameOver)for(const city of cities)deliverVerifiedMarket(progress,city,floor);
  const worldPlainLevel=(site,at)=>territoryTile(site.x,site.y,{region:site.region,worldX:(site.x+1)%WORLD_SIZE,worldY:site.y},
    {now:at,cycleStartedAt:ai.startedAt,seed:"verified:"+ai.startedAt})?.level??0;
  const npcTerritory={
    wallTime:at=>soloWallTime(record.clock,at),
    playerSite(city,at){
      const point=worldCity(city),site={...point,region:city.region},plain=!city.ancient&&!city.npc&&
        (terrainAt(point.x,point.y)==="plains"||city.settlement&&legacyTerrainAt(point.x,point.y)==="plains");
      return {...site,name:city.label,level:city.ancient?ANCIENT_CITIES.find(a=>a.id===city.ancient)?.level??10:townHallLevel(city.state),
        plainLevel:plain?worldPlainLevel(site,at):0};
    },
    blocked(){
      const destinations=cities.flatMap(city=>{const route=(progress.rivalMarches[city.uid]??city.state.expeditions.march)?.route;
        return route?[{region:city.region,x:route.toX,y:route.toY}]:[];});
      const settlement=progress.settlement?.target;
      return [...cities.map(city=>({...worldCity(city),region:city.region})),...destinations,
        ...Object.values(progress.territory).filter(row=>row.owner!=null),
        ...(settlement?[{region:settlement.region,x:settlement.worldX,y:settlement.worldY}]:[])];
    },
    barbarians:()=>Object.values(progress.abandoned).filter(row=>!row.captured),
    plainLevel:worldPlainLevel,
    abandon(site,at){
      const entry=abandonedCity({...site,worldX:site.x,worldY:site.y},{now:at});
      if(!entry)return false;
      progress.abandoned[entry.id]=entry;return true;
    }
  };
  function step(horizon){
    const totals=verifiedTotals(cities);
    advanceSoloAi(ai,horizon,{territory:npcTerritory,cities:cities.map(c=>({...c,id:c.uid,name:c.label})),
      stats:{...totals,embassyLevel:Math.max(...cities.map(c=>cityLevel(c.state,"embassy"))),troops:cities.reduce((n,c)=>n+total(c.state.troops),0)},
      resolveScout:(order,city)=>{settle(order.arrivesAt);return spy(ai,city.state,order);},
      resolveRaid:(order,city)=>{settle(order.arrivesAt);return raid(city,order,progress);},
      loseCity:id=>{
        const i=cities.findIndex(city=>city.uid===id);
        if(i<0)return false;
        delete progress.rivalMarches[id];
        if(progress.autoDungeon?.origin===id)progress.autoDungeon=null;
        if(progress.settlement?.origin===id)progress.settlement=null;
        // Keep the last city's state for the defeat screen; the AI marks game over.
        if(cities.length>1)cities.splice(i,1);
        for(const row of Object.values(progress.territory))if(row.owner===id){row.owner=null;row.vacatedAt=ai.updatedAt;}
        return true;
      }});
    if(!ai.gameOver)settle(ai.updatedAt);
  }
  for(let i=0;i<MAX_STEPS&&!ai.gameOver;i++){
    const hallDue=soloProtectionActive(ai)?Math.min(Infinity,...cities.map(({state})=>
      townHallLevel(state)===4&&!state.construction?.downgrade&&state.construction?.id==="townHall"?
        Math.max(ai.updatedAt,state.construction.finishesAt):Infinity)):Infinity;
    const researchDue=Math.min(Infinity,...cities.map(({state})=>state.research?.finishesAt??Infinity));
    const pending=Object.values(progress.rivalMarches).map(march=>({march,due:Math.max(ai.updatedAt,march.returnsAt??march.arrivesAt)})).sort((a,b)=>a.due-b.due||a.march.origin-b.march.origin);
    const marchDue=pending[0]?.due??Infinity;
    const settleDue=progress.settlement?Math.max(ai.updatedAt,progress.settlement.returnsAt??progress.settlement.arrivesAt):Infinity;
    const marketDue=nextVerifiedMarketDelivery(progress,ai.updatedAt);
    const transferDue=nextCityTransfer(progress.cityTransfers,ai.updatedAt);
    const expeditionDue=Math.min(Infinity,...cities.map(({state})=>{const march=state.expeditions.march;return march?Math.max(ai.updatedAt,march.returnsAt??march.arrivesAt):Infinity;}));
    const reliefDue=Math.min(Infinity,...progress.relief.orders.filter(row=>!row.refundPending&&row.arrivesAt>ai.updatedAt).map(row=>row.arrivesAt));
    const currentWall=soloWallTime(record.clock,ai.updatedAt), targetWall=soloWallTime(record.clock,target);
    const boundary=verifiedDayBoundary(currentWall,targetWall,progress.timeZone);
    const dayDue=Number.isFinite(boundary)?Math.max(ai.updatedAt+1,soloGameTime(record.clock,boundary)-1):Infinity;
    const autoDue=Math.max(ai.updatedAt,autoDungeonDue(progress.autoDungeon));
    const next=Math.min(target,hallDue,researchDue,marchDue,settleDue,marketDue,reliefDue,dayDue,expeditionDue,autoDue,transferDue);
    if(ai.updatedAt<next)step(next);
    else if(researchDue<=ai.updatedAt||expeditionDue<=ai.updatedAt||transferDue<=ai.updatedAt||progress.cityTransfers.orders.some(row=>row.waiting))settle(ai.updatedAt);
    if(ai.updatedAt<next||ai.gameOver)break;
    let changed=researchDue<=ai.updatedAt||marketDue<=ai.updatedAt||reliefDue<=ai.updatedAt||dayDue<=ai.updatedAt||expeditionDue<=ai.updatedAt||transferDue<=ai.updatedAt;
    if(hallDue<=ai.updatedAt&&verifiedTotals(cities).townHall>=5){endSoloProtection(ai,"townHall",ai.updatedAt);changed=true;}
    for(const {march,due} of pending){
      if(due>ai.updatedAt)break;
      const origin=cities.find(city=>city.uid===march.origin);
      if(!origin||progress.rivalMarches[march.origin]!==march)continue;
      const next=resolveRivalMarch(origin,ai,march,ai.updatedAt,progress);
      if(next)progress.rivalMarches[march.origin]=next;else delete progress.rivalMarches[march.origin];
      changed=true;
    }
    if(progress.settlement&&settleDue<=ai.updatedAt){settleCity(progress,ai.updatedAt);changed=true;}
    if(autoDue<=ai.updatedAt&&progress.autoDungeon){
      const plan=progress.autoDungeon,city=cities.find(c=>c.uid===plan.origin);
      if(!city)progress.autoDungeon=null;
      else{
        const {state}=city,home=worldCity(city),now=ai.updatedAt;
        const tile=nearestDungeonSite(state,plan.level,now,home);
        const occupied=tile&&cities.some(c=>{const p=worldCity(c);return c.region===city.region&&p.x===tile.x&&p.y===tile.y;});
        const nextPlan=advanceAutoDungeon(plan,state,now,{
          busy:!!progress.rivalMarches[city.uid]||progress.settlement?.origin===city.uid,
          ready:!!tile&&!occupied,
          launch:(level,troops)=>dispatchDungeon(state,level,troops,now,"",tile,home,()=>true,{chargeFood:true})});
        progress.autoDungeon={...nextPlan,origin:city.uid};
      }
      changed=true;
    }
    if(ai.updatedAt>=target||!changed)break;
  }
  for(const city of cities){const known=progress.sieges[city.region];if(known)city.state.expeditions.barbarians=restoreExpeditions({barbarians:known},ai.updatedAt,true).barbarians;}
  recordVerifiedDaily(progress,null,now);
  recordDungeonClears(progress.questBook,...cities.map(city=>city.state));
  cities.forEach((city,i)=>{city.label="City "+(i+1);});
  selectVerifiedCity(progress,record.active??1)||selectVerifiedCity(progress,cities[0].uid);
  return {...progress,gameNow:ai.updatedAt,catchingUp:!ai.gameOver&&ai.updatedAt<requested};
}
export function initialVerifiedWorld(difficulty,now,city,timeZone){
  const ai=createSoloAi(difficulty,now);
  return advanceVerifiedWorld({city,difficulty,ai,timeZone,updatedAt:now,clock:{offset:0}},now);
}
export function verifiedExpansionView(progress){
  return {cities:progress.cities.map(placeMeta),active:progress.active.uid,settlement:progress.settlement,
    unlock:soloExpansionQuote(realmOf(progress),verifiedTotals(progress.cities))};
}
export function verifiedPublicWorld(state,ai,rivalMarch=null,cities=[],place=CAPITAL){
  const size=n=>n<25?"fewer than 25":n<100?"25–99":n<500?"100–499":n<2500?"500–2,499":"2,500 or more";
  return {protected:soloProtectionActive(ai),gameOver:ai.gameOver,rivalMarch,
    npcSites:npcCities(ai,place.region).map(site=>{
      const owner=ai.rivals.find(row=>row.id===site.ownerId);
      return {id:site.id,ownerId:site.ownerId,name:site.name,label:site.label??site.name,x:site.x,y:site.y,tier:site.tier??owner?.tier??1,
        prestige:owner?.prestige??0,honor:owner?.honor??0,relation:soloRivalRelation(ai,owner)};
    }),
    playerAlliance:ai.playerAlliance,
    alliancePanel:{alliances:ai.alliances.map(({id,name,owner,members,wars,prestige,embassyLevel})=>({id,name,owner,members,wars,prestige,embassyLevel})),
      tasks:ai.playerAlliance?ai.tasks.map(({id,name,kind,target,reward,claimed})=>({id,name,kind,target,reward,claimed})):[],
      plans:ai.plans.filter(p=>p.source===ai.playerAlliance).map(({source,target,arrivesAt})=>({source,target,arrivesAt})),
      events:ai.events.slice(-8).map(({message})=>({message})),
      attacksWon:ai.events.filter(e=>e.type==="playerAttack"&&e.won).length},
    alliances:ai.alliances.map(a=>({id:a.id,name:a.name,owner:a.owner,members:a.members.length,
      needs:soloJoinRequirement(ai,a,{prestige:state.prestige,embassyLevel:cityLevel(state,"embassy"),townHall:townHallLevel(state),troops:total(state.troops)})})),
    tasks:ai.tasks.map(t=>({id:t.id,name:t.name,claimed:t.claimed})),
    rivals:ai.rivals.map(r=>({id:r.id,name:r.name,tier:r.tier,prestige:r.prestige,honor:r.honor??0,relation:soloRivalRelation(ai,r)})),
    incoming:ai.incoming.map(order=>{
      const city=cities.find(c=>String(c.uid)===String(order.cityId));
      const observer=city?cityLevel(city.state,"beaconTower"):0;
      return {id:order.id,issuedAt:order.issuedAt,attacker:order.attacker,kind:order.kind,from:order.attackerName,city:city?.label??"your city",cityId:city?.uid,arrivesAt:order.arrivesAt,observerLevel:observer,
        ...(observer>=5?{strength:observer>=10?String(total(order.troops)):size(total(order.troops))}:{}),
        ...(observer>=10?{troops:forces(order.troops),troopCounts:{...order.troops}}:{})};
    }),
    reports:ai.events.filter(row=>["raid","siege","scoutDefense","gameOver","lost","playerAttack","scoutAttack"].includes(row.type)).slice(-30)
      .map(row=>{
        const {id,type,at,cityId,targetId,attackerName,message,detail,facts,lootByResource,won}=row;
        return {id,type,at,cityId,targetId,attackerName,message,detail,facts,lootByResource,won,...reportLocations(row,{covert:type==="scoutDefense"})};
      })};
}
