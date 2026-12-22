import {resolveDungeonBattle} from "./axolotl-civilisation-battle.mjs?v=production-cap-1";
import {TROOPS,TROOP_MAX,troopCosts} from "./axolotl-civilisation-training.mjs?v=production-cap-1";

const WEEK_MS=7*24*60*60*1000;
const FIRST_MONDAY=4*24*60*60*1000;
const STACK_LIMIT=20_000_000;
const MAX_LOOT_SCALE=100_000;
const PRICE_BASIS={classicHousing:true,classicResources:true};
const positive=(value,limit)=>Number.isSafeInteger(value)&&value>0?Math.min(value,limit):0;
const floorNumber=level=>positive(level,Number.MAX_SAFE_INTEGER)||1;
const active=counts=>Object.values(counts).some(n=>n>0);
const compact=(counts,limit)=>Object.fromEntries(TROOPS.flatMap(({id})=>{
  const n=positive(counts?.[id],limit);
  return n?[[id,n]]:[];
}));

export function infinityWeek(realTimestamp){
  if(!Number.isSafeInteger(realTimestamp))throw new TypeError("An integer UTC timestamp is required.");
  return FIRST_MONDAY+Math.floor((realTimestamp-FIRST_MONDAY)/WEEK_MS)*WEEK_MS;
}
export const infinityResetAt=week=>week+WEEK_MS;

// A continuous curve, not a finite encounter table. Advanced defenders first
// enter as small detachments, then scale at their own pace.
export function infinityGarrison(level){
  const x=floorNumber(level)-1;
  const formation={warrior:Math.min(STACK_LIMIT,2+Math.floor(1.25*x+.8*x**1.6+.035*x**2.45))};
  for(const [id,gate,mult] of [["pikeman",6,1],["swordsman",9,.91],["archer",13,.8],["cavalry",20,.65],["cataphract",32,.49],
    ["ballista",44,.43],["batteringRam",55,.35],["catapult",70,.29]]){
    if(x<gate)continue;
    const age=x-gate;
    formation[id]=Math.min(STACK_LIMIT,1+Math.floor(mult*(.75*age**1.25+.016*age**2.4)));
  }
  return formation;
}
function defenseTech(level){
  const lv=Math.min(10,Math.floor((floorNumber(level)-1)/5));
  return {militaryTradition:lv,ironWorking:lv,medicine:lv,archery:lv,horsebackRiding:lv,compass:lv};
}
export function infinityFloorLoot(level){
  const x=floorNumber(level)-1;
  const scale=Math.min(MAX_LOOT_SCALE,1+x*.10+.035*x**1.45);
  return Object.fromEntries(Object.entries({food:300,wood:240,stone:200,iron:160,gold:40})
    .map(([id,amount])=>[id,Math.round(amount*scale)]));
}

export function resolveInfinityWave({level=1,troops,defenders,defenderWounds,state,heroAttack=0}={}){
  const sent=compact(troops,TROOP_MAX), before=compact(defenders??infinityGarrison(level),STACK_LIMIT);
  const wounds=Object.fromEntries(Object.entries(compact(defenderWounds,10_000)).filter(([id])=>before[id]));
  if(!active(sent)||!active(before)){
    return {returned:sent,losses:{},defenders:before,defenderWounds:wounds,refund:{},loot:{},cleared:false};
  }
  const battle=resolveDungeonBattle({attackers:sent,defenders:before,attackerTech:state?.techLevels??{},heroAttack,defenderTech:defenseTech(level),
    defenderStackLimit:STACK_LIMIT,classic:true,roundLimit:1,contact:true,defenderWounds:wounds});
  const returned=compact(battle.attackers,TROOP_MAX), remaining=compact(battle.defenders,STACK_LIMIT);
  const losses={},refund={};
  for(const troop of TROOPS){
    const dead=(sent[troop.id]??0)-(returned[troop.id]??0);
    if(!dead)continue;
    losses[troop.id]=dead;
    for(const [id,amount] of Object.entries(troopCosts(troop,dead,PRICE_BASIS)))refund[id]=(refund[id]??0)+amount;
  }
  const cleared=!active(remaining);
  return {returned,losses,defenders:remaining,defenderWounds:battle.defenderWounds,refund,loot:cleared?infinityFloorLoot(level):{},cleared};
}
