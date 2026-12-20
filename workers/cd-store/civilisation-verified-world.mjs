import {advanceCivilisation,restoreCivilisation} from "../../script/axolotl-civilisation-core.mjs";
import {advanceSoloAi,createSoloAi,endSoloProtection,restoreSoloAi,soloProtectionActive,soloRivalDefense,soloRivalRelation,soloRivalAttack,loseRivalScouts,recordSoloScoutReport,soloJoinRequirement} from "../../script/axolotl-civilisation-solo-ai.mjs";
import {attackReportHasIntel,resolveDungeonBattle} from "../../script/axolotl-civilisation-battle.mjs";
import {resolveScouting} from "../../script/axolotl-civilisation-scouting.mjs";
import {wallLevel,wallDurability,lootCapacity,splitLoot,marchCapacity} from "../../script/axolotl-civilisation-expeditions.mjs";
import {admitWounded,splitCasualties,recoveryPercent} from "../../script/axolotl-civilisation-hospital.mjs";
import {applyCityRaidGrievance} from "../../script/axolotl-civilisation-loyalty.mjs";
import {TROOP_BY_ID,TROOP_MAX,troopStats} from "../../script/axolotl-civilisation-training.mjs";
import {mayorStat} from "../../script/axolotl-civilisation-heroes.mjs";
import {townHallLevel} from "../../script/axolotl-civilisation-town-hall.mjs";
import {cityLevel} from "../../script/axolotl-civilisation-city-plots.mjs";
import {worldCity,worldDistance} from "../../script/axolotl-civilisation-world-map.mjs";
import {quoteMarchFood,spendMarchFood} from "../../script/axolotl-civilisation-march-food.mjs";
import {soloGameTime} from "../../script/axolotl-civilisation-solo-clock.mjs";

export const VERIFIED_CITY_OPTIONS={upgradeAcademy:true,soloLoyalty:true,sharedResearch:true,classicHousing:true,classicResources:true};
const MAX_WINDOW=3*60*60*1000;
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
function raid(state,order){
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
  return {won:battle.won,lost,rounds:battle.rounds,lootByResource,facts:[{label:"Your losses",value:forces(lost)},
    ...(attackReportHasIntel(order.troops,battle.attackers)?[{label:"Enemy army",value:forces(order.troops)},
      {label:"Enemy survivors",value:forces(battle.attackers)}]:[])]};
}
export function issueVerifiedRivalMarch(state,ai,rivalId,kind,army,at){
  const rival=ai.rivals.find(row=>row.id===rivalId), home=worldCity();
  if(!rival||soloRivalRelation(ai,rival)==="ally"||state.expeditions.march||kind==="scout"&&
    Object.keys(army).some(id=>id!=="scout"&&army[id]>0))return null;
  const selected=Object.entries(army).filter(([,n])=>n>0);
  if(!selected.length||selected.some(([id,n])=>n>state.troops[id])||total(army)>marchCapacity(state))return null;
  const speed=Math.min(...selected.map(([id])=>troopStats(state,TROOP_BY_ID[id]).speed));
  const duration=Math.max(1000,Math.ceil(worldDistance(home,rival)*2400/speed)*1000);
  const {foodCost,foodAllowed}=quoteMarchFood(state,army,duration);
  if(!foodAllowed||!spendMarchFood(state,foodCost))return null;
  for(const [id,n] of selected)state.troops[id]-=n;
  if(kind==="attack")endSoloProtection(ai,"attack",at);
  return {kind,target:rivalId,targetName:rival.name,arrivesAt:at+duration,travelMs:duration,troops:Object.fromEntries(selected)};
}
function resolveRivalMarch(state,ai,order,at){
  if(order.returnsAt){
    for(const [id,n] of Object.entries(order.troops))state.troops[id]=Math.min(TROOP_MAX,(state.troops[id]??0)+n);
    return null;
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
    recordSoloScoutReport(ai,"scoutAttack",{at,cityId:1,targetId:order.target,won:result.attackReport.disclosed,
      message:result.attackReport.disclosed?"Scouts surveyed "+order.targetName+".":"Scouts found no usable intel at "+order.targetName+".",facts});
    survivors={scout:result.attackerSurvivors};
  }else{
    const defenders=Object.fromEntries(Object.keys(TROOP_BY_ID).map(id=>[id,(defense.troops[id]??0)+(defense.support?.[id]??0)]));
    const battle=resolveDungeonBattle({attackers:order.troops,defenders,attackerTech:state.techLevels,
      heroAttack:mayorStat(state,"attack"),defenderTech:defense.tech,wallHp:defense.wallHp,classic:true});
    const remaining=Object.fromEntries(Object.entries(defense.troops).map(([id,n])=>[id,
      Math.min(n,Math.ceil((battle.defenders[id]??0)*n/Math.max(1,defenders[id])))]));
    const intel=attackReportHasIntel(defenders,battle.defenders);
    const lost=Object.fromEntries(Object.entries(order.troops).map(([id,n])=>[id,Math.max(0,n-(battle.attackers[id]??0))]));
    soloRivalAttack(ai,order.target,{cityId:1,cityName:"City 1",now:at,won:battle.won,
      defendersRemaining:remaining,attackersRemaining:battle.attackers});
    const report=ai.events.findLast(e=>e.type==="playerAttack"&&e.at===at&&e.cityId===1);
    if(report)report.facts=[{label:"Your losses",value:forces(lost)},...(intel?[{label:"Defending army",value:forces(defenders)},
      {label:"Defenders remaining",value:forces(battle.defenders)}]:[{label:"Enemy intelligence",value:"Withheld: fewer than 10% of defenders were defeated."}])];
    survivors=battle.attackers;
  }
  const troops=Object.fromEntries(Object.entries(survivors).filter(([,n])=>n>0));
  return total(troops)?{...order,troops,returnsAt:at+order.travelMs}:null;
}
/** A bounded read may checkpoint before returning to keep long absences tractable. */
export function advanceVerifiedWorld(record,now){
  const requested=soloGameTime(record.clock,now), start=soloGameTime(record.clock,record.updatedAt);
  const ai=record.ai?restoreSoloAi(record.ai,record.difficulty,requested):createSoloAi(record.difficulty,start);
  const state=restoreCivilisation(record.city,Math.min(requested,ai.updatedAt),VERIFIED_CITY_OPTIONS);
  const target=Math.min(requested,ai.updatedAt+MAX_WINDOW);
  let rivalMarch=record.rivalMarch?structuredClone(record.rivalMarch):null;
  if(soloProtectionActive(ai)&&townHallLevel(state)>=5)endSoloProtection(ai,"townHall",ai.updatedAt);
  const settle=when=>advanceCivilisation(state,when,{unlimitedOffline:true});
  function step(horizon){
    advanceSoloAi(ai,horizon,{cities:[{id:1,name:"City 1",region:0,state}],
      stats:{townHall:townHallLevel(state),embassyLevel:cityLevel(state,"embassy"),prestige:state.prestige,troops:total(state.troops)},
      resolveScout:order=>{settle(order.arrivesAt);return spy(ai,state,order);},
      resolveRaid:order=>{settle(order.arrivesAt);return raid(state,order);}});
    settle(ai.updatedAt);
  }
  for(let i=0;i<8&&!ai.gameOver;i++){
    const build=state.construction, hallDue=soloProtectionActive(ai)&&townHallLevel(state)===4&&!build?.downgrade&&build?.id==="townHall"?
      Math.max(ai.updatedAt,build.finishesAt):Infinity;
    const marchDue=rivalMarch?Math.max(ai.updatedAt,rivalMarch.returnsAt??rivalMarch.arrivesAt):Infinity;
    const next=Math.min(target,hallDue,marchDue);
    if(ai.updatedAt<next)step(next);
    if(ai.updatedAt<next||ai.gameOver)break;
    let changed=false;
    if(hallDue<=ai.updatedAt&&townHallLevel(state)>=5){endSoloProtection(ai,"townHall",ai.updatedAt);changed=true;}
    if(rivalMarch&&marchDue<=ai.updatedAt){rivalMarch=resolveRivalMarch(state,ai,rivalMarch,ai.updatedAt);changed=true;}
    if(ai.updatedAt>=target||!changed)break;
  }
  return {state,ai,rivalMarch,gameNow:ai.updatedAt,catchingUp:!ai.gameOver&&ai.updatedAt<requested};
}
export function initialVerifiedWorld(difficulty,now,city){
  return {state:restoreCivilisation(city,now,VERIFIED_CITY_OPTIONS),ai:createSoloAi(difficulty,now),gameNow:now,catchingUp:false};
}
export function verifiedPublicWorld(state,ai,rivalMarch=null){
  const observer=cityLevel(state,"beaconTower"), size=n=>n<25?"fewer than 25":n<100?"25–99":n<500?"100–499":n<2500?"500–2,499":"2,500 or more";
  return {protected:soloProtectionActive(ai),gameOver:ai.gameOver,rivalMarch,
    playerAlliance:ai.playerAlliance,alliances:ai.alliances.map(a=>({id:a.id,name:a.name,owner:a.owner,members:a.members.length,
      needs:soloJoinRequirement(ai,a,{prestige:state.prestige,embassyLevel:cityLevel(state,"embassy"),townHall:townHallLevel(state),troops:total(state.troops)})})),
    tasks:ai.tasks.map(t=>({id:t.id,name:t.name,claimed:t.claimed})),
    rivals:ai.rivals.map(r=>({id:r.id,name:r.name,tier:r.tier,x:r.x,y:r.y,relation:soloRivalRelation(ai,r)})),
    incoming:ai.incoming.map(order=>({id:order.id,from:order.attackerName,arrivesAt:order.arrivesAt,
      ...(observer>=5?{strength:observer>=10?String(total(order.troops)):size(total(order.troops))}:{}),
      ...(observer>=10?{troops:forces(order.troops)}:{})})),
    reports:ai.events.filter(row=>["raid","siege","scoutDefense","gameOver","lost","playerAttack","scoutAttack"].includes(row.type)).slice(-30)
      .map(({id,type,at,message,detail,facts,lootByResource})=>({id,type,at,message,detail,facts,lootByResource}))};
}
