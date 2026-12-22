import {HEROES,HERO_IDS,canLeadArmy,heroStats,awardHeroBattleXp} from "../../script/axolotl-civilisation-heroes.mjs";
import {recruitedMayorName} from "../../script/axolotl-civilisation-mayors.mjs";
import {infinityWeek,infinityResetAt,infinityGarrison,resolveInfinityWave} from "../../script/axolotl-civilisation-infinity.mjs";
import {ITEMS,SOLO_STORE_ITEMS} from "../../script/axolotl-civilisation-shop-core.mjs";
import {awardSoloStoreItem} from "../../script/axolotl-civilisation-portable-shop.mjs";
import {grantMedal,MEDAL_TIERS,MEDAL_LABELS} from "../../script/axolotl-civilisation-medals.mjs";
import {TROOP_MAX,TROOPS} from "../../script/axolotl-civilisation-training.mjs";
import {marchCapacity} from "../../script/axolotl-civilisation-expeditions.mjs";
import {quoteMarchFood,spendMarchFood} from "../../script/axolotl-civilisation-march-food.mjs";
import {recallMarch} from "../../script/axolotl-civilisation-march-recall.mjs";
import {soloWallTime} from "../../script/axolotl-civilisation-solo-clock.mjs";
import {MAX_STORAGE,creditQuestResources} from "../../script/axolotl-civilisation-storage.mjs";

export const INFINITY_TRAVEL=60_000;
const maxWaves=24, perCity=4, coinAward=25, maxReports=72;
const materials=["food","wood","stone","iron","gold"];
const total=troops=>Object.values(troops??{}).reduce((sum,n)=>sum+n,0);
const initial=now=>({version:1,week:infinityWeek(now),floor:1,defenders:infinityGarrison(1),defenderWounds:{},serial:0,waves:[],
  crates:{refund:{},loot:{},bonus:{},coins:0},lastResult:null,reports:[]});
export function readInfinity(doc,now){
  if(!doc)return initial(now);
  try{
    const value=JSON.parse(doc.fields.payload.stringValue);
    if(value.version!==1||!Number.isSafeInteger(value.week)||!Number.isSafeInteger(value.floor)||value.floor<1||
       !Array.isArray(value.waves)||value.waves.length>maxWaves||!value.crates||!value.defenders)throw Error();
    value.reports=Array.isArray(value.reports)?value.reports.slice(-maxReports):[];
    for(const wave of value.waves)if(!HERO_IDS.includes(wave.hero))delete wave.hero;
    return value;
  }catch{throw Object.assign(Error("Infinity Dungeon could not load its saved progress."),{status:503});}
}
const checkpoint=(state,realAt)=>{
  if(state.week>=infinityWeek(realAt))return false;
  state.week=infinityWeek(realAt);delete state.inheritedTroops;state.floor=1;state.defenders=infinityGarrison(1);state.defenderWounds={};state.lastResult=null;
  return true;
};
const add=(bag,id,n)=>{if(n>0&&Number.isSafeInteger(n))bag[id]=Math.min(Number.MAX_SAFE_INTEGER,(bag[id]??0)+n);};
const pack=(bag,amounts)=>{for(const id of materials)add(bag,id,amounts?.[id]);};
const bonusLabel=id=>id.startsWith("medal:")?MEDAL_LABELS[id.slice(6)]+" Medal":ITEMS[id]?.name??id;
const bonusFor=level=>level===15?"coins":level%10===0?"builderScript":level%7===0?"medal:"+MEDAL_TIERS[(Math.floor(level/7)-1)%MEDAL_TIERS.length]:
  level%5===0?"speed15":level%3===0?SOLO_STORE_ITEMS[(Math.floor(level/3)-1)%SOLO_STORE_ITEMS.length]:null;
const number=n=>n.toLocaleString("en-US");
const unitNames=Object.fromEntries(TROOPS.map(({id,name})=>[id,name.replace(/^Axolotl /,"")]));
const describe=(amounts,labels={})=>Object.entries(amounts??{}).filter(([,n])=>n>0)
  .map(([id,n])=>number(n)+" "+(labels[id]??id)).join(" · ");
function waveReport(state,wave,from,at,before,result,returned,defenders,wounds){
  const down=Object.fromEntries(Object.entries(before).map(([id,n])=>[id,n-(defenders[id]??0)]));
  const facts=[
    {label:"Outcome",value:result.cleared?"Floor cleared":"Floor holds. Damage carries over."},
    {label:"Sent from",value:from},
    {label:"Troops sent",value:describe(wave.troops,unitNames)},
    {label:"Troops returning",value:describe(returned,unitNames)||"None"},
    {label:"Troops lost",value:describe(result.losses,unitNames)||"None"},
    {label:"Defenders defeated",value:describe(down,unitNames)||"None"},
    {label:"Defenders remaining",value:describe(defenders,unitNames)||"None"},
  ];
  if(result.heroName)facts.push({label:"Commander",value:result.heroName+" | +"+number(result.heroXp??0)+" XP"});
  if(total(wounds))facts.push({label:"Damage carried over",value:number(total(wounds))+" HP"});
  if(total(result.refund))facts.push({label:"Training-cost refund crate",value:describe(result.refund)});
  if(total(result.loot))facts.push({label:"Floor loot crate",value:describe(result.loot)});
  if(result.bonus)facts.push({label:"Bonus reward",value:result.bonus});
  state.reports??=[];
  state.reports.push({campaign:wave.campaign,cityId:wave.cityId,id:"infinity-wave:"+wave.id,type:"attack",at,
    title:"Infinity Dungeon · Floor "+number(wave.level),detail:result.cleared?"Floor cleared. Open any rewards in Item Inventory.":"The defenders held. Their losses and damage carry into the next wave.",facts});
  if(state.reports.length>maxReports)state.reports.shift();
}
export function advanceInfinity(progress,state,record,now,campaignKey){
  progress.infinityCampaign=campaignKey;
  let changed=false;
  if(progress.ai.gameOver&&state.waves.some(w=>w.campaign===campaignKey)){
    state.waves=state.waves.filter(w=>w.campaign!==campaignKey);changed=true;
  }
  function city(wave){return progress.cities.find(c=>c.uid===wave.cityId)??progress.cities[0];}
  while(true){
    const due=state.waves.filter(w=>w.campaign===campaignKey&&(w.returnsAt??w.arrivesAt)<=progress.gameNow)
      .sort((a,b)=>(a.returnsAt??a.arrivesAt)-(b.returnsAt??b.arrivesAt)||a.id-b.id)[0];
    if(!due)break;
    changed=true;
    const origin=city(due);
    if(due.returnsAt!==undefined){
      if(!progress.ai.gameOver&&origin)for(const [id,n] of Object.entries(due.troops)){
        origin.state.troops[id]=Math.min(TROOP_MAX,(origin.state.troops[id]??0)+n);
      }
      state.waves=state.waves.filter(w=>w!==due);
      continue;
    }
    const landedAt=soloWallTime(record.clock,due.arrivesAt);
    checkpoint(state,landedAt);
    if(due.week===state.week&&due.level===state.floor&&origin&&!progress.ai.gameOver){
      const before=state.defenders;
      const hero=origin.uid===due.cityId&&due.hero&&heroStats(origin.state,due.hero)?due.hero:null;
      const {returned,losses,defenders,defenderWounds,refund,loot,cleared}=resolveInfinityWave({level:due.level,troops:due.troops,defenders:state.defenders,defenderWounds:state.defenderWounds,state:origin.state,heroAttack:hero?heroStats(origin.state,hero).attack:0});
      const defeated=Object.entries(before).reduce((n,[id,count])=>n+Math.max(0,count-(defenders[id]??0)),0);
      const heroXp=hero?awardHeroBattleXp(origin.state,hero,defeated,cleared):0;
      if(record.migratedSavedCity)state.inheritedTroops=true;
      const award=cleared?bonusFor(due.level):null;
      const bonus=award==="coins"&&state.inheritedTroops?"speed60":award;
      state.defenders=defenders;state.defenderWounds=defenderWounds??{};
      pack(state.crates.refund,refund);
      pack(state.crates.loot,loot);
      if(bonus==="coins")state.crates.coins=Math.min(Number.MAX_SAFE_INTEGER,state.crates.coins+coinAward);
      else if(bonus)add(state.crates.bonus,bonus,1);
      state.lastResult={level:due.level,cleared,losses,refund,loot,bonus:bonus==="coins"?coinAward+" Star Coins":bonus?bonusLabel(bonus):null,...(hero?{hero,heroName:recruitedMayorName(progress,origin.uid,hero)??HEROES[hero].name,heroXp}:{})};
      waveReport(state,due,origin.uid===due.cityId?origin.label:"Former city",landedAt,before,state.lastResult,returned,defenders,defenderWounds);
      if(cleared){state.floor++;state.defenders=infinityGarrison(state.floor);state.defenderWounds={};}
      due.troops=returned;
    }
    if(total(due.troops)||due.hero&&origin?.uid===due.cityId&&heroStats(origin.state,due.hero))due.returnsAt=due.arrivesAt+INFINITY_TRAVEL;
    else state.waves=state.waves.filter(w=>w!==due);
  }
  if((!progress.catchingUp||!state.waves.some(w=>w.campaign===campaignKey&&w.returnsAt===undefined))&&checkpoint(state,now))changed=true;
  return changed;
}
export function dispatchInfinity(progress,state,army,campaign,clock,now,hero=""){
  const time=progress.gameNow, {active}=progress, city=active.state;
  if(hero&&(!canLeadArmy(city,hero)||progress.rivalMarches?.[active.uid]?.hero===hero||state.waves.some(w=>w.campaign===campaign&&w.cityId===active.uid&&w.hero===hero)))return false;
  const capacity=marchCapacity(city), existing=state.waves.filter(w=>w.cityId===active.uid&&w.campaign===campaign).length;
  if(!capacity||total(army)>capacity||state.waves.length>=maxWaves||existing>=perCity||
    infinityWeek(now)!==state.week||infinityWeek(soloWallTime(clock,time+INFINITY_TRAVEL))!==state.week)return false;
  const selected=Object.fromEntries(Object.entries(army).filter(([,n])=>n>0));
  if(!total(selected)||Object.entries(selected).some(([id,n])=>n>(city.troops[id]??0)))return false;
  const {foodCost,foodAllowed}=quoteMarchFood(city,selected,INFINITY_TRAVEL);
  if(!foodAllowed||!spendMarchFood(city,foodCost))return false;
  for(const [id,n] of Object.entries(selected))city.troops[id]-=n;
  state.waves.push({id:++state.serial,cityId:active.uid,campaign,week:state.week,level:state.floor,arrivesAt:time+INFINITY_TRAVEL,
    departedAt:time,travelMs:INFINITY_TRAVEL,troops:selected,...(hero?{hero}:{})});
  return true;
}
export function recallInfinity(progress,state,campaign,id){
  return recallMarch(state.waves.find(w=>w.id===id&&w.campaign===campaign),progress.gameNow);
}
export function openInfinityCrate(progress,state,id){
  const bag=state.crates;
  if(id==="coins"){
    if(bag.coins<coinAward)return null;
    bag.coins-=coinAward;
    return {coins:coinAward};
  }
  if(id==="refund"||id==="loot"){
    const city=progress.active.state,take={};
    for(const key of materials){
      const taken=Math.max(0,Math.min(bag[id][key]??0,Math.floor(MAX_STORAGE-(city.resources[key]??0))));
      if(taken){take[key]=taken;const left=bag[id][key]-taken;if(left>0)bag[id][key]=left;else delete bag[id][key];}
    }
    creditQuestResources(city,take);
    return Object.keys(take).length?{}:null;
  }
  if(!(bag.bonus[id]>0))return null;
  const inventory={...progress.shopStock,builderScripts:progress.questBook.builderScripts,medals:progress.medals};
  if(id.startsWith("medal:")?!grantMedal(inventory,id.slice(6)):!awardSoloStoreItem(inventory,id))return null;
  if(--bag.bonus[id]===0)delete bag.bonus[id];
  progress.questBook.builderScripts=inventory.builderScripts;progress.medals=inventory.medals;
  progress.shopStock={...progress.shopStock,soloItems:inventory.soloItems,dynamite:inventory.dynamite,tradeExpress:inventory.tradeExpress};
  return {};
}
export function infinityView(state,progress,campaign,now){
  const waves=state.waves.filter(w=>w.campaign===campaign).map(({id,cityId,level,arrivesAt,returnsAt,departedAt,travelMs,troops,hero})=>
    ({id,cityId,level,arrivesAt,returnsAt,departedAt,travelMs,troops,...(hero?{hero,heroName:recruitedMayorName(progress,cityId,hero)??HEROES[hero].name}:{}),cityName:progress.cities.find(c=>c.uid===cityId)?.label??"Your city"}));
  const {crates}=state;
  const describes=bag=>materials.filter(id=>bag[id]>0).map(id=>bag[id].toLocaleString("en-US")+" "+id).join(" · ");
  const rows=[
    ...["refund","loot"].filter(id=>describes(crates[id])).map(id=>({id,quantity:1,label:id==="refund"?"Infinity troop refund crate":"Infinity floor loot crate",detail:describes(crates[id])})),
    ...Object.entries(crates.bonus).filter(([,n])=>n>0).map(([id,quantity])=>({id,quantity,label:bonusLabel(id),detail:"Infinity Dungeon reward"})),
    ...(crates.coins>0?[{id:"coins",quantity:Math.floor(crates.coins/coinAward),label:coinAward+" Star Coins",detail:"Adds to your shared wallet. Verified email required."}]:[])
  ];
  const reports=(state.reports??[]).filter(row=>row.campaign===campaign&&
    (row.cityId===progress.active.uid||progress.active===progress.cities[0]&&!progress.cities.some(city=>city.uid===row.cityId)))
    .map(({id,type,at,title,detail,facts})=>({id,type,at,title,detail,facts}));
  return {floor:state.floor,defenders:state.defenders,defenderWounds:state.defenderWounds,resetAt:infinityResetAt(state.week),lastResult:state.lastResult,waves,crates:rows,reports,
    canSend:state.waves.length<maxWaves&&waves.filter(w=>w.cityId===progress.active.uid).length<perCity&&now+INFINITY_TRAVEL<infinityResetAt(state.week),
    sendReason:now+INFINITY_TRAVEL>=infinityResetAt(state.week)?"Wait for the weekly reset before sending a wave.":"All Infinity wave slots are busy. Up to four per city, 24 across your cities."};
}
