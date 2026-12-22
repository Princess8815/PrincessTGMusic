import {transferCargo,transferTroops,startCityTransfer,recallCityTransfer,restoreCityTransfers,cityTransferInvolves} from "../../script/axolotl-civilisation-city-transfers.mjs";
import {savedCityToAuthority} from "./civilisation-saved-migration.mjs";
import {readInfinity,advanceInfinity,dispatchInfinity,recallInfinity,openInfinityCrate,infinityView} from "./civilisation-infinity.mjs";
import {collectSoloMarches} from "../../script/axolotl-civilisation-march-overview.mjs";
import {createAutoDungeon,autoDungeonDue} from "../../script/axolotl-civilisation-auto-dungeon.mjs";
import {verifyFirebaseIdentity,accessToken} from "./rewards.js";
import {PLAN_CELLS,hallCells,normalizeTownPlan} from "../../script/axolotl-civilisation-planner.mjs";
import {freshCampaign} from "../../script/axolotl-civilisation-solo-campaign.mjs";
import {GATHER_IDS,serializeCivilisation,gather,resourceCap,populationLimit,grossProductionRate,buildingTeardownQuote,destroyCityBuilding,cityBuildQuote,startCityBuilding,startBuilding,startFieldUpgrade,startTraining,setTaxRate,startBuildingDowngrade} from "../../script/axolotl-civilisation-core.mjs";
import {CITY_WALL_INDEX,CITY_CATALOG,cityLevel} from "../../script/axolotl-civilisation-city-plots.mjs";
import {isField,plotQuote,setFieldProduction} from "../../script/axolotl-civilisation-fields.mjs";
import {TECH,startResearch} from "../../script/axolotl-civilisation-tech.mjs";
import {RELIEF_MAX_AMOUNT,RELIEF_RESOURCES,sendReliefAid,reliefTargets,reliefOriginMatches} from "../../script/axolotl-civilisation-relief.mjs";
import {healTroops} from "../../script/axolotl-civilisation-hospital.mjs";
import {applyCityLoyaltyAction} from "../../script/axolotl-civilisation-loyalty.mjs";
import {TROOP_BY_ID,MAX_TRAIN_BATCH,TROOP_MAX,dismissTroops} from "../../script/axolotl-civilisation-training.mjs";
import {STARTER_QUESTS,nextStarterQuest,starterQuestDescription,starterQuestResources,dailyQuests} from "../../script/axolotl-civilisation-quests.mjs";
import {AGE_TWO_QUESTS,ageTwoQuestRows,applyAgeTwoQuest,ageTwoRewardLabel} from "../../script/axolotl-civilisation-age-two-quests.mjs";
import {ITEMS} from "../../script/axolotl-civilisation-shop-core.mjs";
import {applySoloInventoryItem,soloInventoryOptions} from "../../script/axolotl-civilisation-solo-inventory.mjs";
import {grantVerifiedPurchase,verifiedCampaignKey} from "./civilisation-verified-inventory.mjs";
import {verifiedTimeZone} from "./civilisation-verified-day.mjs";
import {achievementRows} from "../../script/axolotl-civilisation-achievements.mjs";
import {addPrestige} from "../../script/axolotl-civilisation-prestige.mjs";
import {spinPrizeWheel} from "../../script/axolotl-civilisation-prize-wheel.mjs";
import {awardSoloStoreItem} from "../../script/axolotl-civilisation-portable-shop.mjs";
import {grantMedal} from "../../script/axolotl-civilisation-medals.mjs";
import {MAX_STORAGE,creditQuestResources} from "../../script/axolotl-civilisation-storage.mjs";
import {dispatchDungeon,nearestDungeonSite,DUNGEONS,startFort,dispatchResourceExpedition} from "../../script/axolotl-civilisation-expeditions.mjs";
import {BARBARIAN_TILES,DUNGEON_TILES,battleTile,worldCity,worldCoordinate} from "../../script/axolotl-civilisation-world-map.mjs";
import {verifiedMayorCommand} from "./civilisation-verified-mayors.mjs";
import {moveVerifiedCity,abandonVerifiedCity,verifiedAbandonQuote,issueVerifiedAbandonedMarch,advanceVerifiedWorld,initialVerifiedWorld,verifiedPublicWorld,issueVerifiedRivalMarch,serializeVerifiedWorld,
  verifiedValley,issueVerifiedValleyMarch,issueVerifiedAncientMarch,verifiedExpansionView,verifiedTotals,selectVerifiedCity,expandVerified,beginVerifiedSettlement} from "./civilisation-verified-world.mjs";
import {decodeSoloFile} from "../../script/axolotl-civilisation-solo-files.mjs";
import {DAILY_IDS,restoreEmpire} from "../../script/axolotl-civilisation-empire.mjs";
import {npcCityAt} from "../../script/axolotl-civilisation-npc-world.mjs";
import {soloAllianceAction} from "../../script/axolotl-civilisation-solo-ai.mjs";
import {FORTS} from "../../script/axolotl-civilisation-battle.mjs";
import {pauseSoloClock,resumeSoloClock,soloPaused} from "../../script/axolotl-civilisation-solo-clock.mjs";

import {recallMarch} from "../../script/axolotl-civilisation-march-recall.mjs";
import {HERO_IDS,HERO_ATTRIBUTES} from "../../script/axolotl-civilisation-heroes.mjs";
import {verifiedHeroView,verifiedHeroAvailable,applyVerifiedHeroCommand} from "./civilisation-verified-heroes.mjs";
import {MARKET_ORDER_CAP} from "../../script/axolotl-civilisation-marketplace.mjs";
import {orderVerifiedMarket,finishVerifiedMarketExpress,verifiedMarketView} from "./civilisation-verified-market.mjs";

const fail=(message,status)=>{throw Object.assign(new Error(message),{status});};
const bounded=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const rankActions=new Set(["verified-rank-list","verified-rank-publish","saved-rank-publish","verified-rank-remove"]);
const rankCollection="civilisationVerifiedPrestige";
const archiveActions=new Set(["verified-archive-read","verified-reset","verified-restore","verified-migration-archive","verified-migration-restore"]);
const migrationAction="verified-migrate-saved";
const validAlias=name=>typeof name==="string"&&/^[A-Za-z0-9][A-Za-z0-9 _.-]{1,22}[A-Za-z0-9]$/.test(name);
const difficulty=new Set(["peaceful","easy","normal","hard"]);
const exact=(value,keys)=>value&&typeof value==="object"&&!Array.isArray(value)&&
  Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key));
const planLayout=value=>exact(value,["hall","roads"])&&(value.hall===null||hallCells(value.hall).length>0)&&
  Array.isArray(value.roads)&&value.roads.length<=PLAN_CELLS&&value.roads.every(index=>bounded(index,0,PLAN_CELLS-1));
const resource=value=>GATHER_IDS.includes(value);
const plot=value=>value===CITY_WALL_INDEX||bounded(value,0,49);
const building=value=>typeof value==="string"&&Object.hasOwn(CITY_CATALOG,value);
const quests=STARTER_QUESTS;
const ageQuestIds=new Set(Object.values(AGE_TWO_QUESTS).flat().map(quest=>quest.id));
const troops=value=>value&&typeof value==="object"&&!Array.isArray(value)&&Object.keys(value).length<=Object.keys(TROOP_BY_ID).length&&
  Object.entries(value).every(([id,n])=>Object.hasOwn(TROOP_BY_ID,id)&&bounded(n,0,TROOP_MAX))&&Object.values(value).some(n=>n>0);
const heroId=id=>HERO_IDS.includes(id);
const expeditionSites=new Map([...DUNGEON_TILES,...BARBARIAN_TILES].map(site=>[site.id,site]));
const troopChange={id:id=>typeof id==="string"&&Object.hasOwn(TROOP_BY_ID,id),qty:n=>bounded(n,1,TROOP_MAX)};
const commandShapes={
  infinitySend:{troops},infinityRecall:{id:n=>bounded(n,1,Number.MAX_SAFE_INTEGER)},infinityOpen:{id:id=>typeof id==="string"&&/^[A-Za-z0-9:]{1,32}$/.test(id)},
  autoDungeonStart:{level:n=>bounded(n,1,DUNGEONS.length),troops},autoDungeonStop:{},
  teardown:{id:id=>building(id)||typeof id==="string"&&isField(id),index:n=>plot(n)||bounded(n,0,Number.MAX_SAFE_INTEGER),
    field:value=>typeof value==="boolean",destroy:value=>typeof value==="boolean",level:n=>bounded(n,1,Number.MAX_SAFE_INTEGER)},
  tradeExpress:{id:id=>typeof id==="string"&&/^[a-z0-9-]{1,80}$/.test(id)},
  inventoryUse:{id:id=>typeof id==="string"&&Object.hasOwn(ITEMS,id),selection:value=>typeof value==="string"&&value.length<=128},
  grantReceipt:{id:id=>typeof id==="string"&&uuid.test(id)},
  wheelSpin:{},
  rivalTile:{x:worldCoordinate,y:worldCoordinate,kind:k=>k==="scout"||k==="attack",hero:id=>id===""||heroId(id),troops},
  dailyClaim:{id:id=>DAILY_IDS.includes(id)},
  ancientAttack:{x:worldCoordinate,y:worldCoordinate,hero:id=>id===""||heroId(id),troops},
  valleyAttack:{x:worldCoordinate,y:worldCoordinate,hero:id=>id===""||heroId(id),troops},
  valleyGather:{x:worldCoordinate,y:worldCoordinate,troops},
  relief:{targetId:id=>typeof id==="string"&&/^rival-[0-9]{1,3}$/.test(id),resource:id=>RELIEF_RESOURCES.includes(id),amount:n=>bounded(n,1,RELIEF_MAX_AMOUNT)},
  heal:troopChange,dismiss:troopChange,
  levy:{resource:id=>resource(id)||id==="gold"},comfort:{},
  fieldDowngrade:{id:id=>typeof id==="string"&&isField(id),index:n=>bounded(n,0,Number.MAX_SAFE_INTEGER)},
  ageQuest:{id:id=>ageQuestIds.has(id)},
  "hire-hero":{id:heroId},"assign-hero":{id:heroId,role:role=>role==="idle"||role==="mayor"},
  "invest-hero-point":{id:heroId,attribute:attribute=>HERO_ATTRIBUTES.includes(attribute)},"reward-hero":{id:heroId},
  gather:{resource},build:{plot,id:building},downgrade:{plot,id:building},
  field:{id:id=>typeof id==="string"&&isField(id),index:n=>n===null||bounded(n,0,39)},
  research:{id:id=>typeof id==="string"&&Object.hasOwn(TECH,id)},
  train:{id:id=>typeof id==="string"&&Object.hasOwn(TROOP_BY_ID,id),qty:n=>bounded(n,1,MAX_TRAIN_BATCH),slot:n=>n==="split"||bounded(n,1,49)},
  claim:{id:id=>typeof id==="string"&&quests.some(q=>q.id===id)},
  releaseMayor:{id:id=>typeof id==="string"&&id.length<=240&&/^[a-z0-9:_@-]+$/i.test(id)},
  recruitMayor:{id:id=>typeof id==="string"&&id.length<=240&&/^[a-z0-9:_@-]+$/i.test(id)},
  abandonCity:{id:n=>Number.isSafeInteger(n)&&n>0},
  abandonedMarch:{x:worldCoordinate,y:worldCoordinate,kind:k=>k==="scout"||k==="attack",hero:id=>id===""||heroId(id),troops},
  recall:{},recallOrder:{cityId:n=>bounded(n,1,Number.MAX_SAFE_INTEGER),slot:n=>n===4||bounded(n,0,2),arrivesAt:n=>bounded(n,1,8.64e15)},dungeon:{level:n=>bounded(n,1,DUNGEONS.length),troops},
  rival:{id:id=>typeof id==="string"&&/^rival-[0-9]{1,3}$/.test(id),kind:k=>k==="scout"||k==="attack",troops},
  rivalLead:{id:id=>typeof id==="string"&&/^rival-[0-9]{1,3}$/.test(id),hero:heroId,troops},
  expedition:{id:id=>expeditionSites.has(id),hero:id=>id===""||heroId(id),troops},
  selectCity:{id:id=>bounded(id,1,Number.MAX_SAFE_INTEGER)},
  cityTransfer:{sourceId:id=>bounded(id,1,Number.MAX_SAFE_INTEGER),targetId:id=>bounded(id,1,Number.MAX_SAFE_INTEGER),cargo:c=>!!transferCargo(c),troops:t=>!!transferTroops(t)},
  cityReinforce:{sourceId:id=>bounded(id,1,Number.MAX_SAFE_INTEGER),targetId:id=>bounded(id,1,Number.MAX_SAFE_INTEGER),cargo:c=>!!transferCargo(c,{empty:true}),troops:t=>!!transferTroops(t)},
  unlockCity:{},foundCity:{x:worldCoordinate,y:worldCoordinate},
  diplomacy:{command:v=>["join","found","leave","claim","war","attack","defend"].includes(v),value:v=>typeof v==="string"&&v.length<=40},
  gates:{open:v=>typeof v==="boolean"},
  fort:{id:id=>typeof id==="string"&&Object.hasOwn(FORTS,id),qty:n=>bounded(n,1,5000)},
  tax:{rate:n=>bounded(n,0,100)},production:{resource,rate:n=>bounded(n,0,100)},pause:{},resume:{},
  marketOrder:{offerId:id=>typeof id==="string"&&/^offer-[a-z0-9]{1,10}-[0-9]{1,12}-(buy|sell)-(food|wood|stone|iron)$/.test(id),quantity:n=>bounded(n,1,MARKET_ORDER_CAP)}
};
function request(input){
  if(!input||typeof input!=="object"||Array.isArray(input))fail("Invalid campaign request.",400);
  const keys=["action",...(Object.hasOwn(input,"idToken")?["idToken"]:[])];
  if(input.action==="verified-read"&&exact(input,keys))return null;
  if(input.action===migrationAction){
    if(exact(input,[...keys,"revision","legacyRevision","timeZone"])&&bounded(input.revision,0,Number.MAX_SAFE_INTEGER-1)&&
       bounded(input.legacyRevision,1,Number.MAX_SAFE_INTEGER)&&verifiedTimeZone(input.timeZone))return null;
    fail("Invalid earlier-city migration request.",400);
  }
  if(archiveActions.has(input.action)){
    const revise=bounded(input.revision,1,Number.MAX_SAFE_INTEGER-1);
    if(["verified-archive-read","verified-migration-archive"].includes(input.action)&&exact(input,keys))return null;
    if(input.action==="verified-reset"&&revise&&exact(input,[...keys,"revision","difficulty"])&&difficulty.has(input.difficulty))return null;
    if(["verified-restore","verified-migration-restore"].includes(input.action)&&revise&&exact(input,[...keys,"revision","archiveRevision"])&&bounded(input.archiveRevision,1,Number.MAX_SAFE_INTEGER-1))return null;
    fail("Invalid save management request.",400);
  }
  if(rankActions.has(input.action)){
    if(input.action.endsWith("-rank-publish")?exact(input,[...keys,"alias"])&&validAlias(input.alias):exact(input,keys)||exact(input,[...keys,"difficulty"])&&difficulty.has(input.difficulty))return null;
    fail("Invalid leaderboard request.",400);
  }
  if(input.action==="verified-start"&&difficulty.has(input.difficulty)){
    const optional=[...(Object.hasOwn(input,"plan")?["plan"]:[]),...(Object.hasOwn(input,"timeZone")?["timeZone"]:[])];
    if(exact(input,[...keys,"difficulty",...optional])&&(!optional.includes("plan")||planLayout(input.plan))&&
      (!optional.includes("timeZone")||verifiedTimeZone(input.timeZone)))return null;
  }
  if(input.action!=="verified-command"||!exact(input,[...keys,"revision","requestId","command","args"])||
    !bounded(input.revision,1,Number.MAX_SAFE_INTEGER-1)||typeof input.requestId!=="string"||!uuid.test(input.requestId)||
    typeof input.command!=="string"||!Object.hasOwn(commandShapes,input.command))fail("Invalid or unsupported campaign command.",400);
  const args=input.args, optionalHero=(input.command==="dungeon"||input.command==="infinitySend")&&args&&Object.hasOwn(args,"hero");
  const shape={...commandShapes[input.command],...(optionalHero?{hero:id=>id===""||heroId(id)}:{})},names=Object.keys(shape);
  if(!exact(args,names)||!names.every(key=>shape[key](args[key])))fail("Invalid campaign command arguments.",400);
  return JSON.stringify([input.command,Object.fromEntries(names.map(key=>[key,args[key]]))]);
}
const nextQuest=record=>nextStarterQuest(record.claims);
function ageQuestContext(progress){
  const [capital,...cities]=progress.cities;
  const active=progress.cities.indexOf(progress.active)+1;
  const empire={...progress.questBook,active,cities:cities.map((city,i)=>({...city,id:i+2})),medals:progress.medals,cityCapacity:progress.capacity};
  return {empire,home:capital,capital:capital.state,active:progress.state,totals:verifiedTotals(progress.cities),victory:progress.victory};
}
function heroCommandContext(progress,uid){
  const cityId=progress.active.uid;
  return {state:progress.state,accountId:uid,cityId,at:progress.gameNow,
    campaign:progress,loyalty:progress.heroLoyalty[cityId]??=(Object.create(null)),rivalMarch:progress.rivalMarches[cityId]};
}
function view(record,now,progress=null,uid){
  if(!record)return {campaign:null,serverNow:now};
  const current=progress??advanceVerifiedWorld(record,now);
  const {state:shown,ai,gameNow,catchingUp}=current;
  const quest=nextQuest(record), empire={cities:current.cities.slice(1)}, capital=current.cities[0].state;
  const questData=ageQuestContext(current);
  const claims=[...(record.claims??[]),...current.questBook.claims];
  const {outgoing,returning}=collectSoloMarches(current.cities,{rivalMarches:current.rivalMarches,settlement:current.settlement,transport:current.cityTransfers,at:gameNow});
  // Only the signed-in campaign owner's own armies are included. Incoming intel is separately filtered.
  const marchSummary=({id,slot,cityId,cityName,region,kind,level,targetName,route,target,arrivesAt,returnsAt,travelMs,departedAt,troops,wounded,hero})=>({
    id,slot,cityId,cityName,region,kind,level,targetName,route,
    ...(slot===2&&target?{target:{x:target.worldX??target.x,y:target.worldY??target.y}}:{}),arrivesAt,returnsAt,travelMs,departedAt,troops,wounded,hero
  });
  return {campaign:{revision:record.revision,difficulty:record.difficulty,paused:soloPaused(record.clock),migratedSavedCity:record.migratedSavedCity===true,
    quest:quest?{id:quest.id,title:quest.title,description:starterQuestDescription(quest,shown),ready:quest.done(capital,empire)}:null,
    crossMedals:current.medals.cross??0,expansion:verifiedExpansionView(current),market:verifiedMarketView(current,current.active,gameNow),
    heroRoster:verifiedHeroView(heroCommandContext(current,uid)),mayorCaptives:current.mayorCaptives,
    victory:current.victory,autoDungeon:current.autoDungeon,cityTransfers:current.cityTransfers.orders.filter(row=>row.origin===current.active.uid||row.destination===current.active.uid),
    marches:{outgoing:outgoing.map(marchSummary),returning:returning.map(marchSummary)},
    infinity:current.infinity?infinityView(current.infinity,current,verifiedCampaignKey(record),now):undefined,
    abandoned:Object.values(current.abandoned).filter(row=>!row.captured&&row.region===current.active.region).map(({id,x,y,name,label,level,relation,kind})=>({id,x,y,name,label,level,relation,kind})),
    abandonLevel:current.ai.gameOver?0:verifiedAbandonQuote(current,current.active,gameNow)?.level??0,
    territory:{holdings:current.territory,cycleStartedAt:ai.startedAt},
    relief:{targets:reliefTargets(ai,current.active).map(({id,name,x,y})=>({id,name,x,y})),
      orders:current.relief.orders.filter(row=>reliefOriginMatches({...current.active,id:current.active.uid},row)),
      history:current.relief.history.filter(row=>reliefOriginMatches({...current.active,id:current.active.uid},row))},
    daily:current.daily,timeZone:current.timeZone,campaignId:verifiedCampaignKey(record),prizeWheel:current.prizeWheel,
    shopStock:{soloItems:current.shopStock.soloItems,soloBoostUntil:current.shopStock.soloBoostUntil,dynamite:current.shopStock.dynamite,tradeExpress:current.shopStock.tradeExpress},
    builderScripts:current.questBook.builderScripts,totals:verifiedTotals(current.cities),claims,medals:current.medals,
    achievements:achievementRows({...questData,empire:{...questData.empire,claims},roster:[{...current.cities[0],id:1},...questData.empire.cities],
      attacksWon:current.ai.events.filter(e=>e.type==="playerAttack"&&e.won).length,allied:!!current.ai.playerAlliance}),
    ageQuests:ageTwoQuestRows(ageQuestContext(current)).map(q=>({id:q.id,title:q.title,description:q.description,group:q.group,status:q.status,reward:ageTwoRewardLabel(q)})),
    gameNow,catchingUp,world:verifiedPublicWorld(shown,ai,current.rivalMarches[current.active.uid]??null,current.cities,current.active),city:serializeCivilisation(shown)},serverNow:now};
}
function parse(doc){
  if(!doc)return null;
  try{
    const row=JSON.parse(doc.fields.payload.stringValue);
    if(row.version!==1||!bounded(row.revision,1,Number.MAX_SAFE_INTEGER-1)||!difficulty.has(row.difficulty)||
       !bounded(row.updatedAt,0,8.64e15)||!row.city||!row.clock)throw Error();
    return row;
  }catch{fail("The verified campaign could not be read.",503);}
}
function allowAccount(account){
  if(!account?.updateTime||(account.fields?.status?.stringValue||"active")!=="active"||
     account.fields?.role?.stringValue==="banned")fail("An active verified account is required.",403);
}
function command(record,progress,action,args,t,now,uid){
  const {state,active}=progress;
  if(action==="resume"){
    if(!soloPaused(record.clock))return false;
    record.clock=resumeSoloClock(record.clock,now);return true;
  }
  if(action==="autoDungeonStop"){
    if(!progress.autoDungeon)return false;
    progress.autoDungeon=null;
    return true;
  }
  if(soloPaused(record.clock)||record.ai?.gameOver)return false;
  const limits={recordTiming:true,scripts:progress.questBook.builderScripts};
  const boost={boostUntil:progress.shopStock.soloBoostUntil??0};
  const withScript=(cost,apply)=>{
    if((cost??0)>progress.questBook.builderScripts||!apply())return false;
    progress.questBook.builderScripts-=cost??0;return true;
  };
  switch(action){
    case "pause":record.clock=pauseSoloClock(record.clock,now);return true;
    case "build":return withScript(cityBuildQuote(state,args.plot,args.id,limits)?.scriptCost,()=>startCityBuilding(state,args.plot,args.id,t,boost,limits));
    case "downgrade":return startBuildingDowngrade(state,args.id,args.plot,t);
    case "field":return args.index===null?startBuilding(state,args.id,t,boost,limits):withScript(plotQuote(state,args.id,args.index,limits)?.scriptCost,()=>startFieldUpgrade(state,args.id,args.index,t,boost,limits));
    case "research":{
      if(progress.cities.some(c=>c.state.research?.id===args.id))return false;
      return startResearch(state,args.id,t,boost,{pinLevel:true});
    }
    case "train":return startTraining(state,args.id,args.qty,args.slot,t);
    case "selectCity":return selectVerifiedCity(progress,args.id);
    case "cityTransfer":case "cityReinforce":{
      if(args.sourceId!==active.uid)return false;
      const target=progress.cities.find(city=>city.uid===args.targetId);
      const transfer=startCityTransfer(progress.cityTransfers,active,target,state,{...args,kind:action==="cityReinforce"?"reinforce":"transport"},t);
      if(!transfer.ok)fail(transfer.reason,409);
      return true;
    }
    case "unlockCity":{
      const result=expandVerified(progress,t);if(!result.ok)fail(result.reason,409);
      return true;
    }
    case "foundCity":{
      const result=beginVerifiedSettlement(progress,active,args,t);if(!result.allowed)fail(result.reason,409);
      return true;
    }
    case "diplomacy":{
      const {command:verb,value}=args;
      const options=verb==="found"?{name:value}:verb==="war"||verb==="attack"?{target:value}:verb==="leave"?{}:{id:value};
      const stats={...verifiedTotals(progress.cities),embassyLevel:Math.max(...progress.cities.map(city=>cityLevel(city.state,"embassy"))),
        troops:progress.cities.reduce((sum,city)=>sum+Object.values(city.state.troops).reduce((n,x)=>n+x,0),0),
        attacksWon:record.ai.events.filter(e=>e.type==="playerAttack"&&e.won).length};
      const result=soloAllianceAction(record.ai,verb,options,{now:t,stats,cities:progress.cities.map(city=>({...city,id:city.uid,name:city.label}))});
      if(!result.ok)fail(result.message,409);
      if(result.reward)addPrestige(state,result.reward);
      return true;
    }
    case "ancientAttack":case "valleyAttack":case "valleyGather":{
      if(progress.rivalMarches[active.uid]||progress.settlement?.origin===active.uid)return false;
      if(action==="valleyGather"){
        const tile=verifiedValley(progress,active,args.x,args.y,t);
        return tile?.holding?.owner===active.uid&&dispatchResourceExpedition(state,args.troops,t,tile,active,{chargeFood:true});
      }
      if(progress.rivalMarches[active.uid]||args.hero&&!verifiedHeroAvailable(heroCommandContext(progress,uid),args.hero))return false;
      const order=(action==="ancientAttack"?issueVerifiedAncientMarch:issueVerifiedValleyMarch)(progress,active,args,t);
      if(!order)return false;
      progress.rivalMarches[active.uid]=order;return true;
    }
    case "rival":case "rivalLead":case "rivalTile":{
      if(progress.rivalMarches[active.uid]||progress.settlement?.origin===active.uid)return false;
      if(args.hero&&(args.kind==="scout"||!verifiedHeroAvailable(heroCommandContext(progress,uid),args.hero)))return false;
      const site=action==="rivalTile"?npcCityAt(progress.ai,{x:args.x,y:args.y,region:active.region}):null;
      if(action==="rivalTile"&&!site)return false;
      const order=issueVerifiedRivalMarch(state,record.ai,site?.ownerId??args.id,args.kind??"attack",args.troops,t,active,args.hero??"",site);
      if(!order)return false;
      progress.rivalMarches[active.uid]=order;return true;
    }
    case "gates":{
      if(state.gatesOpen!==false?args.open:!args.open)return false;
      state.gatesOpen=args.open;return true;
    }
    case "fort":return startFort(state,args.id,args.qty,t);
    case "relief":{
      const result=sendReliefAid({...args,relief:progress.relief,ai:progress.ai,city:state,origin:{...active,id:active.uid},now:t});
      if(!result.ok)fail(result.message,409);
      return true;
    }
    case "heal":return Boolean(healTroops(state,args.id,args.qty));
    case "dismiss":return dismissTroops(state,args.id,args.qty);
    case "teardown":{
      const quote=buildingTeardownQuote(state,args.id,args.index,{field:args.field,destroy:args.destroy});
      if(!quote?.allowed||quote.level!==args.level)return false;
      if(!args.destroy)return startBuildingDowngrade(state,args.id,args.index,t,args.field);
      if(!progress.shopStock.dynamite||!destroyCityBuilding(state,args.id,args.index,args.field))return false;
      progress.shopStock.dynamite--;return true;
    }
    case "fieldDowngrade":return startBuildingDowngrade(state,args.id,args.index,t,true);
    case "levy":case "comfort":return Boolean(applyCityLoyaltyAction(state,action,t,{resource:args.resource??"gold",
      populationLimit:populationLimit(state),resourceCapacity:resourceCap(state,args.resource??"gold")}));
    case "tax":return setTaxRate(state,args.rate);
    case "production":return setFieldProduction(state,args.resource,args.rate);
    case "hire-hero":case "assign-hero":case "invest-hero-point":case "reward-hero":
      return applyVerifiedHeroCommand(heroCommandContext(progress,uid),action,args);
    case "tradeExpress":{
      const result=finishVerifiedMarketExpress(progress,active,args.id,t);
      if(!result.ok)fail(result.reason,409);
      return true;
    }
    case "marketOrder":{
      const result=orderVerifiedMarket(progress,active,args,t);
      if(!result.ok)fail(result.reason,409);
      return true;
    }
    case "inventoryUse":{
      if(args.id==="randomTp"||args.id==="advancedTp"){
        const moved=moveVerifiedCity(progress,args.id,args.selection);
        if(moved.error)fail(moved.error,409);
        return true;
      }
      const options=soloInventoryOptions(state,args.id,t);
      if(options&&!options.some(option=>String(option.key)===args.selection))fail("Choose an eligible target for that item.",409);
      const result=applySoloInventoryItem(state,progress.shopStock,args.id,args.selection,t,grossProductionRate);
      if(result.error)fail(result.error,409);
      return true;
    }
    case "wheelSpin":{
      const inventory={...progress.shopStock,builderScripts:progress.questBook.builderScripts,medals:progress.medals};
      const wheel={...progress.prizeWheel};
      if(!wheel.free&&!wheel.paid&&inventory.soloItems.wheelTicket>0){wheel.paid=1;inventory.soloItems.wheelTicket--;}
      const result=spinPrizeWheel(wheel,wheel.day,()=>globalThis.crypto.getRandomValues(new Uint32Array(1))[0]/2**32);
      if(!result)return false;
      const prize=result.reward;
      if(prize.type==="resource")creditQuestResources(state,{[prize.item]:prize.quantity});
      else if(prize.type==="medal"){if(!grantMedal(inventory,prize.item,prize.quantity))return false;}
      else if(!awardSoloStoreItem(inventory,prize.type==="builderScript"?"builderScript":prize.item))return false;
      progress.prizeWheel=result.wheel;progress.questBook.builderScripts=inventory.builderScripts;progress.medals=inventory.medals;
      progress.shopStock={...progress.shopStock,soloItems:inventory.soloItems,dynamite:inventory.dynamite,tradeExpress:inventory.tradeExpress};return true;
    }
    case "dailyClaim":{
      const hall=verifiedTotals(progress.cities).townHall, tasks=dailyQuests(hall), q=tasks.find(row=>row.id===args.id);
      if(!q||progress.daily.claims.includes(q.id)||progress.daily.counts[q.id]<q.need)return false;
      progress.daily.claims.push(q.id);addPrestige(state,q.prestige);
      if(hall>=9&&!progress.daily.scriptAwarded&&tasks.every(row=>progress.daily.claims.includes(row.id))){
        progress.daily.scriptAwarded=true;progress.questBook.builderScripts=Math.min(Number.MAX_SAFE_INTEGER,progress.questBook.builderScripts+1);
      }
      return true;
    }
    case "ageQuest":{
      const context=ageQuestContext(progress);
      if(!applyAgeTwoQuest(args.id,context))return false;
      progress.questBook.builderScripts=context.empire.builderScripts;
      return true;
    }
    case "claim":{
      const quest=nextQuest(record);
      const capital=progress.cities[0].state;
      if(!quest||quest.id!==args.id||!quest.done(capital,{cities:progress.cities.slice(1)}))return false;
      record.claims=[...(record.claims??[]),quest.id];
      progress.medals.cross=(progress.medals.cross??0)+(quest.medals??0);
      addPrestige(capital,quest.prestige);
      creditQuestResources(capital,starterQuestResources(quest,capital));
      return true;
    }
    case "abandonCity":return args.id===active.uid&&!cityTransferInvolves(progress.cityTransfers,active.uid)&&!progress.infinity?.waves.some(w=>w.cityId===active.uid)&&abandonVerifiedCity(progress,active,t);
    case "abandonedMarch":{
      if(progress.rivalMarches[active.uid]||progress.settlement?.origin===active.uid||args.hero&&!verifiedHeroAvailable(heroCommandContext(progress,uid),args.hero))return false;
      const march=issueVerifiedAbandonedMarch(progress,active,args,t);if(!march)return false;
      progress.rivalMarches[active.uid]=march;return true;
    }
    case "releaseMayor":case "recruitMayor":return verifiedMayorCommand(progress,action,args.id,t);
    case "recallOrder":{
      const origin=progress.cities.find(city=>city.uid===args.cityId);
      if(!origin)return false;
      if(args.slot===4)return recallCityTransfer(progress.cityTransfers,origin.uid,args.arrivesAt,t,origin.state);
      const march=args.slot===0?origin.state.expeditions.march:args.slot===1?progress.rivalMarches[origin.uid]:
        progress.settlement?.origin===origin.uid?progress.settlement:null;
      return march?.arrivesAt===args.arrivesAt&&recallMarch(march,t,args.slot===0?60_000:0);
    }
    case "recall":{
      if(state.expeditions.march)return recallMarch(state.expeditions.march,t,60_000);
      if(progress.rivalMarches[active.uid])return recallMarch(progress.rivalMarches[active.uid],t);
      if(progress.settlement?.origin===active.uid)return recallMarch(progress.settlement,t);
      return false;
    }
    case "autoDungeonStart":{
      if(progress.ai.gameOver)return false;
      const plan=createAutoDungeon(state,t,args);
      if(!plan)return false;
      progress.autoDungeon={...plan,origin:active.uid};
      return true;
    }
    case "dungeon":case "expedition":{
      if(progress.rivalMarches[active.uid]||progress.settlement?.origin===active.uid)return false;
      const home=worldCity(active), target=action==="expedition"?expeditionSites.get(args.id):nearestDungeonSite(state,args.level,t,home);
      if(args.hero&&!verifiedHeroAvailable(heroCommandContext(progress,uid),args.hero))return false;
      if(target?.kind==="barbarian"&&progress.cities.some(city=>{
        const route=city.state.expeditions.march?.route;
        return city.uid!==active.uid&&city.region===active.region&&battleTile(route?.toX,route?.toY)?.kind==="barbarian";
      }))return false;
      if(!target||progress.cities.some(city=>{const p=worldCity(city);return city.region===active.region&&p.x===target.x&&p.y===target.y;})||
        !dispatchDungeon(state,target.level,args.troops,t,args.hero??"",target,home,()=>true,{chargeFood:true}))return false;
      return true;
    }
    case "gather":{
      if(now-(record.gatherAt??0)<1000)fail("Gathering is limited to once per second.",429);
      if(!gather(state.resources,args.resource,resourceCap(state,args.resource)))return false;
      record.gatherAt=now;return true;
    }
  }
}
async function manageVerifiedSaves({read,commit,root,uid,input,clock}){
  const userPath="users/"+uid, path="civilisationVerified/"+uid;
  const readOnly=["verified-archive-read","verified-migration-archive"].includes(input.action);
  const previous=path+"/saves/"+(input.action.startsWith("verified-migration-")?"pre-migration":"previous");
  const infinityPath=userPath+"/civilisationInfinity/weekly";
  const [account,activeDoc,previousDoc,infinityDoc]=await Promise.all([read(userPath),read(path),read(previous),read(infinityPath)]);
  allowAccount(account);
  if(!readOnly&&infinityDoc&&readInfinity(infinityDoc,clock()).waves.length)
    fail("Wait for your Infinity Dungeon armies to return before switching campaigns.",409);
  const active=parse(activeDoc), archived=parse(previousDoc);
  if(readOnly)return {previous:archived?{revision:archived.revision,difficulty:archived.difficulty,prestige:archived.city.prestige,...(archived.migratedSavedCity?{migratedSavedCity:true}:{})}:null};
  if(active?.revision!==input.revision||["verified-restore","verified-migration-restore"].includes(input.action)&&archived?.revision!==input.archiveRevision)fail("The campaign changed. Refresh before replacing it.",409);
  const now=Math.max(active.updatedAt,clock()), priorProgress=advanceVerifiedWorld(active,now);
  if(priorProgress.catchingUp)fail("Open the campaign once to finish pending activity before replacing it.",409);
  const previousSave={...active,...serializeVerifiedWorld(priorProgress),updatedAt:now,clock:pauseSoloClock(active.clock,now)};
  delete previousSave.last;
  let next,progress;
  if(input.action==="verified-reset"){
    const fresh=freshCampaign(input.difficulty,now,active.city.city?.plan);
    progress=initialVerifiedWorld(input.difficulty,now,fresh.capital,active.timeZone);
    next={version:1,campaignId:fresh.id,difficulty:input.difficulty,timeZone:progress.timeZone,revision:active.revision+1,clock:{offset:0},updatedAt:now,...serializeVerifiedWorld(progress)};
  }else{
    next={...archived,revision:active.revision+1,updatedAt:now};
    delete next.last;
    progress=advanceVerifiedWorld(next,now);
  }
  const put=(path,save,doc)=>{
    const payload=JSON.stringify(save);
    if(new TextEncoder().encode(payload).length>750_000)fail("The verified campaign exceeded the allowed data size.",503);
    return {update:{name:root+"/"+path,fields:{payload:{stringValue:payload}}},currentDocument:doc?{updateTime:doc.updateTime}:{exists:false}};
  };
  if(!(await commit([{verify:root+"/"+userPath,currentDocument:{updateTime:account.updateTime}},put(previous,previousSave,previousDoc),put(path,next,activeDoc)])))
    fail("The campaign changed. Refresh before replacing it.",409);
  progress.infinity=readInfinity(infinityDoc,now);
  advanceInfinity(progress,progress.infinity,next,now,verifiedCampaignKey(next));
  return view(next,now,progress,uid);
}
export async function verifiedWithStorage({read,commit,root,uid,input,clock=Date.now}){
  const fingerprint=request(input);
  if(typeof uid!=="string"||!uid||uid.length>128||uid.includes("/")||/[\u0000-\u001f]/.test(uid))fail("Sign in first.",401);
  if(archiveActions.has(input.action))return manageVerifiedSaves({read,commit,root,uid,input,clock});
  if(input.action===migrationAction)return migrateSavedSolo({read,commit,root,uid,input,clock});
  const userPath="users/"+uid, path="civilisationVerified/"+uid,infinityPath=userPath+"/civilisationInfinity/weekly";
  const pre=doc=>doc?{updateTime:doc.updateTime}:{exists:false};
  for(let attempt=0;attempt<4;attempt++){
    const [account,doc,infinityDoc]=await Promise.all([read(userPath),read(path),read(infinityPath)]);
    allowAccount(account);
    const record=parse(doc), now=Math.max(record?.updatedAt??0,clock());
    let next,progress,infinityChanged=false;
    const verifies=[], infinity=readInfinity(infinityDoc,now);
    const restore=()=>{
      const nextProgress=advanceVerifiedWorld(record,now);
      nextProgress.infinity=infinity;
      infinityChanged=advanceInfinity(nextProgress,infinity,record,now,verifiedCampaignKey(record));
      return nextProgress;
    };
    if(input.action==="verified-read"||(input.action==="verified-start"&&record)){
      if(!record)return view(null,now);
      progress=restore();
      const autoChanged=autoDungeonDue(record.autoDungeon)!==autoDungeonDue(progress.autoDungeon);
      const transferChanged=JSON.stringify(restoreCityTransfers(record.cityTransfers).orders)!==JSON.stringify(progress.cityTransfers.orders);
      if(!progress.catchingUp&&!autoChanged&&!infinityChanged&&!transferChanged&&progress.ai.gameOver===!!record.ai?.gameOver)return view(record,now,progress,uid);
      next={...record,revision:record.revision+1,ai:progress.ai};
    }else if(input.action==="verified-start"){
      const fresh=freshCampaign(input.difficulty,now,input.plan?normalizeTownPlan(input.plan):undefined);
      progress=initialVerifiedWorld(input.difficulty,now,fresh.capital,input.timeZone);
      progress.infinity=infinity;
      next={version:1,campaignId:fresh.id,difficulty:input.difficulty,timeZone:progress.timeZone,revision:1,clock:{offset:0},ai:progress.ai};
    }else{
      if(!record)fail("Start a verified campaign first.",409);
      const requestId=input.requestId.toLowerCase();
      if(record.last?.id===requestId){
        if(record.last.fingerprint!==fingerprint)fail("This command ID was already used.",409);
        return view(record,now,restore(),uid);
      }
      if(input.revision!==record.revision)fail("This campaign changed in another tab. Refresh and try again.",409);
      progress=restore();
      if(progress.catchingUp)fail("Reopen the campaign to finish offline activity before issuing an order.",409);
      next={...record,revision:record.revision+1,ai:progress.ai,last:{id:requestId,fingerprint}};
      if(input.command==="grantReceipt"){
        const receiptId=input.args.id.toLowerCase(),receiptPath=userPath+"/civilisationShopReceipts/"+receiptId,receipt=await read(receiptPath);
        if(!receipt?.updateTime||!grantVerifiedPurchase(progress,record,receiptId,receipt))fail("No matching purchase receipt for this city.",409);
        verifies.push({verify:root+"/"+receiptPath,currentDocument:{updateTime:receipt.updateTime}});
      }else if(input.command==="infinitySend"||input.command==="infinityRecall"||input.command==="infinityOpen"){
        if(soloPaused(record.clock)||progress.ai.gameOver)fail("Resume your city before using Infinity Dungeon.",409);
        const {command,args}=input,campaign=verifiedCampaignKey(record);
        const applied=command==="infinitySend"?(!args.hero||verifiedHeroAvailable(heroCommandContext(progress,uid),args.hero))&&dispatchInfinity(progress,infinity,args.troops,campaign,record.clock,now,args.hero??""):
          command==="infinityRecall"?recallInfinity(progress,infinity,campaign,args.id):openInfinityCrate(progress,infinity,args.id);
        if(!applied)fail(command==="infinitySend"?"Check your troops, available commander, Rally Spot limit, rations, and open wave slots.":"That Infinity Dungeon wave or crate is not available.",409);
        infinityChanged=true;
        if(applied.coins){
          const walletPath=userPath+"/wallets/starCoins",creditPath=userPath+"/civilisationInfinityCredits/"+requestId;
          const wallet=await read(walletPath), balance=Number(wallet?.fields?.balance?.integerValue??0);
          if(!bounded(balance,0,Number.MAX_SAFE_INTEGER-applied.coins))fail("Your Star Coin wallet is unavailable.",503);
          verifies.push({update:{name:root+"/"+walletPath,fields:{currency:{stringValue:"starCoins"},balance:{integerValue:String(balance+applied.coins)}}},
            updateMask:{fieldPaths:["balance","currency"]},currentDocument:pre(wallet)},
            {update:{name:root+"/"+creditPath,fields:{coins:{integerValue:String(applied.coins)},source:{stringValue:"infinity-dungeon"},createdAt:{timestampValue:new Date(now).toISOString()}}},
              currentDocument:{exists:false}});
        }
      }else if(!command(next,progress,input.command,input.args,progress.gameNow,now,uid))fail("That command is not available in the current city.",409);
    }
    if(infinityChanged&&(infinityDoc||infinity.serial||infinity.waves.length||infinity.lastResult)){
      verifies.push({update:{name:root+"/"+infinityPath,fields:{payload:{stringValue:JSON.stringify(infinity)}}},currentDocument:pre(infinityDoc)});
    }
    next.updatedAt=now;
    Object.assign(next,serializeVerifiedWorld(progress));
    const payload=JSON.stringify(next);
    if(new TextEncoder().encode(payload).length>750_000)fail("This campaign exceeded the allowed data size.",503);
    if(await commit([
      {verify:root+"/"+userPath,currentDocument:{updateTime:account.updateTime}},...verifies,
      {update:{name:root+"/"+path,fields:{payload:{stringValue:payload}}},currentDocument:doc?{updateTime:doc.updateTime}:{exists:false}},
    ]))return view(next,now,progress,uid);
  }
  fail("The verified campaign changed. Refresh and try again.",409);
}
async function readLegacySave(read,uid){
  const path="users/"+uid+"/civilisationSoloBackups/continue", head=await read(path);
  if(!head?.updateTime)fail("Save your city to Firebase before publishing its score.",409);
  const fields=head.fields??{}, version=Number(fields.revision?.integerValue), parts=Number(fields.parts?.integerValue);
  if(fields.format?.stringValue!=="axolotl-solo-cloud-1"||!bounded(version,1,Number.MAX_SAFE_INTEGER)||!bounded(parts,1,80))fail("That Firebase save could not be read.",409);
  const paths=Array.from({length:parts},(_,i)=>path+"/parts/"+String(i).padStart(2,"0"));
  const chunks=[];
  for(let i=0;i<paths.length;i+=8)chunks.push(...await Promise.all(paths.slice(i,i+8).map(read)));
  if(chunks.some(p=>!p?.updateTime||Number(p.fields?.revision?.integerValue)!==version||typeof p.fields?.text?.stringValue!=="string"||p.fields.text.stringValue.length>125000))
    fail("The city is still saving. Refresh and try publishing again.",409);
  let save;
  try{save=decodeSoloFile(chunks.map(p=>p.fields.text.stringValue).join(""));}catch{fail("That Firebase save could not be read.",409);}
  if(save.id!==fields.campaignId?.stringValue||!save.capital)fail("That Firebase save could not be read.",409);
  return {save,version,checks:[{path,updateTime:head.updateTime},...chunks.map((p,i)=>({path:paths[i],updateTime:p.updateTime}))]};
}
async function readSavedRankCity(read,uid){
  const {save,checks}=await readLegacySave(read,uid);
  const cities=[save.capital,...restoreEmpire(save.empire,{solo:true}).cities.map(row=>row.state)];
  const {prestige}=verifiedTotals(cities.map(state=>({state})));
  return {difficulty:save.difficulty,prestige,checks};
}
async function migrateSavedSolo({read,commit,root,uid,input,clock}){
  const userPath="users/"+uid, path="civilisationVerified/"+uid, previous=path+"/saves/pre-migration", mark=path+"/saves/migration-marker", infinityPath=userPath+"/civilisationInfinity/weekly";
  const [account,doc,archive,marker,infinityDoc]=await Promise.all([read(userPath),read(path),read(previous),read(mark),read(infinityPath)]);
  allowAccount(account);
  const active=parse(doc), now=Math.max(active?.updatedAt??0,clock());
  if(marker){
    if(active?.migratedSavedCity===true&&Number(marker.fields.legacyRevision?.integerValue)===input.legacyRevision){
      const progress=advanceVerifiedWorld(active,now);
      progress.infinity=readInfinity(infinityDoc,now);
      advanceInfinity(progress,progress.infinity,active,now,verifiedCampaignKey(active));
      return view(active,now,progress,uid);
    }
    fail("This account already moved its earlier city. Use the existing campaigns without replacing either save.",409);
  }
  if((active?.revision??0)!==input.revision||archive)fail("The server campaign changed. Refresh Solo Menu and try again.",409);
  if(infinityDoc&&readInfinity(infinityDoc,now).waves.length)fail("Wait for your Infinity Dungeon armies to return before moving the earlier city.",409);
  const {save,version,checks}=await readLegacySave(read,uid);
  if(version!==input.legacyRevision)fail("The earlier city was saved again. Refresh Solo Menu and try again.",409);
  if(restoreCityTransfers(save.cityTransfers).orders.length)fail("Return your resource transports in the earlier city before moving this campaign.",409);
  const initial=savedCityToAuthority({save,now,revision:input.revision+1,timeZone:input.timeZone,campaignId:globalThis.crypto.randomUUID()});
  if(!initial)fail("That earlier campaign could not be moved intact. Its Firebase backup was not changed.",409);
  const progress=advanceVerifiedWorld(initial,now);
  if(progress.cities.length!==1+(save.empire.cities?.length??0))fail("Not every city could be preserved. The migration was canceled.",409);
  Object.assign(initial,serializeVerifiedWorld(progress));
  const put=(path,value,prior)=>{
    const payload=JSON.stringify(value);
    if(new TextEncoder().encode(payload).length>750_000)fail("The city is too large to move safely. Your original backup was not changed.",409);
    return {update:{name:root+"/"+path,fields:{payload:{stringValue:payload}}},
      currentDocument:prior?{updateTime:prior.updateTime}:{exists:false}};
  };
  const writes=[{verify:root+"/"+userPath,currentDocument:{updateTime:account.updateTime}},
    ...checks.map(row=>({verify:root+"/"+row.path,currentDocument:{updateTime:row.updateTime}})),
    {verify:root+"/"+infinityPath,currentDocument:infinityDoc?{updateTime:infinityDoc.updateTime}:{exists:false}},
    {update:{name:root+"/"+mark,fields:{legacyRevision:{integerValue:String(version)},legacyCampaign:{stringValue:save.id},serverCampaign:{stringValue:initial.campaignId}}},currentDocument:{exists:false}},
    put(path,initial,doc)];
  if(active){
    const prior={...active,clock:pauseSoloClock(active.clock,now)};
    delete prior.last;
    writes.push(put(previous,prior,null));
  }
  if(!await commit(writes))fail("A save changed during the move. Refresh and try again. No campaign was replaced.",409);
  progress.infinity=readInfinity(infinityDoc,now);
  advanceInfinity(progress,progress.infinity,initial,now,verifiedCampaignKey(initial));
  return view(initial,now,progress,uid);
}
function rankedRows(doc){
  if(!doc)return [];
  try{
    const rows=JSON.parse(doc.fields.payload.stringValue);
    if(!Array.isArray(rows)||rows.length>4000||rows.some(r=>typeof r.uid!=="string"||!validAlias(r.alias)||
      !bounded(r.prestige,1,Number.MAX_SAFE_INTEGER)||(r.source!==undefined&&r.source!=="saved")))throw Error();
    return rows;
  }catch{fail("Verified rankings are unavailable.",503);}
}
export async function verifiedRankWithStorage({read,commit,root,uid,input,clock=Date.now}){
  request(input);
  if(!rankActions.has(input?.action)||typeof uid!=="string"||!uid||uid.length>128||uid.includes("/"))fail("Invalid leaderboard request.",400);
  const profile="users/"+uid, campaign="civilisationVerified/"+uid;
  const boardFor=mode=>rankCollection+"/solo-board-"+mode;
  if(input.action==="verified-rank-list"){
    const [account,doc]=await Promise.all([read(profile),read(boardFor(input.difficulty??"normal"))]);
    allowAccount(account);
    let rank=0,last;
    return {entries:rankedRows(doc).sort((a,b)=>b.prestige-a.prestige||a.alias.localeCompare(b.alias)).slice(0,25).map(({uid:owner,alias,prestige,source},i)=>{
      if(last!==prestige){rank=i+1;last=prestige;}
      return {alias,prestige,...(source==="saved"?{source}:{}),mine:owner===uid,rank};
    })};
  }
  for(let attempt=0;attempt<4;attempt++){
    const publish=input.action==="verified-rank-publish", savedPublish=input.action==="saved-rank-publish";
    const [account,source]=await Promise.all([read(profile),publish?read(campaign):null]);
    allowAccount(account);
    const record=publish?parse(source):null;
    const inherited=record?.migratedSavedCity===true;
    if(publish&&!record)fail("Only a server-verified campaign can publish Prestige.",409);
    const saved=savedPublish?await readSavedRankCity(read,uid):null;
    const mode=record?.difficulty??saved?.difficulty??input.difficulty??"normal", board=boardFor(mode);
    const previous=await read(board);
    const rows=rankedRows(previous), updates=rows.filter(row=>row.uid!==uid);
    const writes=[{verify:root+"/"+profile,currentDocument:{updateTime:account.updateTime}}];
    let result={removed:true};
    if(publish){
      // Never read an imported save or accept a score from a request.
      // Apply elapsed server time to this revision before taking the score. A
      // finished job counts even when no further gameplay command was needed.
      const progress=advanceVerifiedWorld(record,Math.max(record.updatedAt,clock()));
      if(progress.catchingUp)fail("Open your city to finish processing offline activity before publishing.",409);
      const {prestige:score}=verifiedTotals(progress.cities);
      if(!bounded(score,1,Number.MAX_SAFE_INTEGER))fail("Earn Prestige in the verified campaign first.",409);
      if(updates.length>=4000)fail("The beta ranking board is full.",409);
      if(inherited&&rows.some(row=>row.uid===uid&&row.source!=="saved"))fail("A verified score already exists on this board. It was not replaced by your saved-city score.",409);
      updates.push({uid,alias:input.alias,prestige:score,...(inherited?{source:"saved"}:{})});
      writes.push({verify:root+"/"+campaign,currentDocument:{updateTime:source.updateTime}});
      result={published:true,prestige:score,difficulty:mode};
    }else if(savedPublish){
      if(rows.some(row=>row.uid===uid&&row.source!=="saved"))fail("Your verified score is already on this board. The saved score was not published.",409);
      if(!bounded(saved.prestige,1,Number.MAX_SAFE_INTEGER))fail("Earn Prestige and save your city first.",409);
      if(updates.length>=4000)fail("The beta ranking board is full.",409);
      updates.push({uid,alias:input.alias,prestige:saved.prestige,source:"saved"});
      writes.push(...saved.checks.map(doc=>({verify:root+"/"+doc.path,currentDocument:{updateTime:doc.updateTime}})));
      result={published:true,prestige:saved.prestige,difficulty:mode,source:"saved"};
    }else if(updates.length===rows.length)return result;
    const payload=JSON.stringify(updates);
    if(new TextEncoder().encode(payload).length>750_000)fail("The beta ranking board is full.",409);
    writes.push({update:{name:root+"/"+board,fields:{payload:{stringValue:payload}}},
                 currentDocument:previous?{updateTime:previous.updateTime}:{exists:false}});
    if(await commit(writes))return result;
  }
  fail("The score changed. Refresh and try again.",409);
}
export async function verifiedCampaignService(env,input){
  const project=env.FIREBASE_PROJECT;
  if(!["yes","staging"].includes(env.CIVILISATION_VERIFIED)||env.STORE_MODE!=="live"||!project||env.REWARD_FIREBASE_PROJECT!==project)
    fail("Server-verified campaigns are not open yet.",503);
  request(input);
  const uid=await verifyFirebaseIdentity(project,input.idToken,rankActions.has(input.action)||input.command==="infinityOpen"&&input.args?.id==="coins",false,{requireAccount:true});
  if(env.CIVILISATION_VERIFIED==="staging"&&!(env.CIVILISATION_TEST_UIDS??"").split(",").includes(uid))fail("Verified beta is not open yet.",403);
  const token=await accessToken(env,project);
  const root="projects/"+project+"/databases/(default)/documents";
  const url="https://firestore.googleapis.com/v1/"+root;
  const headers={Authorization:"Bearer "+token,"Content-Type":"application/json"};
  const read=async path=>{
    const response=await fetch(url+"/"+path.split("/").map(encodeURIComponent).join("/"),{headers});
    if(response.status===404)return null;
    if(!response.ok)fail("Verified campaign storage is unavailable.",503);
    return response.json();
  };
  const commit=async writes=>{
    const response=await fetch(url+":commit",{method:"POST",headers,body:JSON.stringify({writes})});
    if(response.ok)return true;
    const body=await response.json().catch(()=>({}));
    if([409,412].includes(response.status)||["ABORTED","FAILED_PRECONDITION","ALREADY_EXISTS"].includes(body.error?.status))return false;
    fail("Verified campaign storage is unavailable.",503);
  };
  if(rankActions.has(input.action))return verifiedRankWithStorage({read,commit,root,uid,input});
  return verifiedWithStorage({read,commit,root,uid,input});
}
