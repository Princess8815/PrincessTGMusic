import {soloSpeed,soloMarchMillis} from "./axolotl-civilisation-solo-speed.mjs?v=1";
import {marchRefreshDue} from "./axolotl-civilisation-march-clock.mjs?v=production-cap-1";
import {createCompletionRefreshGate} from "./axolotl-civilisation-completion-clock.mjs?v=1";
import {mountInfinityDungeon} from "./axolotl-civilisation-infinity-ui.mjs?v=dungeon-hero-1";
import {mountCityTransfer} from "./axolotl-civilisation-city-transfer-ui.mjs?v=dungeon-hero-1";
import {mountRallyMarches} from "./axolotl-civilisation-rally-ui.mjs?v=dungeon-hero-1";
import {restoreCivilisation,cityBuildQuote,buildingTeardownQuote,constructionMillis,canBuild,canUpgradeField,freePopulation,populationLimit,effectivePopulationLimit,nextPopulationBatch,resourceCap,resourceRates,goldTaxPerHour} from "./axolotl-civilisation-core.mjs?v=dungeon-hero-1";
import {mountFacilityControls} from "./axolotl-civilisation-facility-controls.mjs?v=1";
import {CITY_CATALOG,cityPlot} from "./axolotl-civilisation-city-plots.mjs";
import {TECH,canResearch,durationLabel,techRequirements,researchRequirementLabel,researchQuote,researchMillis,techUnlocked} from "./axolotl-civilisation-tech.mjs?v=production-cap-1";
import {worldCity,worldDistance} from "./axolotl-civilisation-world-map.mjs?v=production-cap-1";
import {cityResourceTotal,cityResourceRate} from "./axolotl-civilisation-resource-display.mjs";
import {mountTownPlanner} from "./axolotl-civilisation-planner-ui.mjs?v=facility-page-1";
import {mountPlotInspector} from "./axolotl-civilisation-plot-inspector.mjs?v=production-cap-1";
import {soloHouseCapacity} from "./axolotl-civilisation-solo-housing.mjs";
import {mountFields} from "./axolotl-civilisation-fields-ui.mjs?v=production-cap-1";
import {mountCityQueues,dungeonQueueMarch,selectedCityShipments} from "./axolotl-civilisation-queues.mjs?v=dungeon-hero-1";
import {mountHomeArmy} from "./axolotl-civilisation-home-army.mjs?v=production-cap-1";
import {mountExpeditions} from "./axolotl-civilisation-expeditions-ui.mjs?v=dungeon-hero-1";
import {ANCIENT_CITIES,ancientCity} from "./axolotl-civilisation-ancient.mjs";
import {territoryKey,territoryTile,territoryBonuses} from "./axolotl-civilisation-territory.mjs?v=production-cap-1";
import {marchCapacity,resourceExpeditionQuote} from "./axolotl-civilisation-expeditions.mjs?v=dungeon-hero-1";
import {quoteMarchFood} from "./axolotl-civilisation-march-food.mjs?v=production-cap-1";
import {TROOP_BY_ID,troopStats} from "./axolotl-civilisation-training.mjs?v=production-cap-1";
import {memorySoloStorage} from "./axolotl-civilisation-firebase-session.mjs?v=dungeon-hero-1";
import {mountVerifiedRankings} from "./axolotl-civilisation-verified-rankings.mjs?v=city-privacy-1";
import {buildExtraTrees,mountResearchTree,mountResearchPrerequisites} from "./axolotl-civilisation-tree.mjs?v=production-cap-1";
import {reliefSpeed,RELIEF_MAX_AMOUNT} from "./axolotl-civilisation-relief.mjs?v=production-cap-1";
import {cityLevel} from "./axolotl-civilisation-city-plots.mjs";
import {cityLoyaltyQuote,cityTargetLoyalty,cityMaximumLoyalty,LOYALTY_INTERVAL} from "./axolotl-civilisation-loyalty.mjs";
import {FORTS} from "./axolotl-civilisation-battle.mjs?v=production-cap-1";
import {fortQuote,wallLevel,wallSpace,usedWallSpace,wallDurability} from "./axolotl-civilisation-expeditions.mjs?v=dungeon-hero-1";
import {mountPrizeWheel} from "./axolotl-civilisation-wheel-ui.mjs";
import {WHEEL_PRIZES} from "./axolotl-civilisation-prize-wheel.mjs?v=production-cap-1";
import {mountSoloInventory,soloInventoryOptions} from "./axolotl-civilisation-solo-inventory.mjs?v=production-cap-1";
import {mountPortableCampaignItem} from "./axolotl-civilisation-portable-shop.mjs?v=production-cap-1";
import {ITEMS,SOLO_STORE_ITEMS} from "./axolotl-civilisation-shop-core.mjs?v=production-cap-1";
import {mountHospital} from "./axolotl-civilisation-hospital-ui.mjs?v=production-cap-1";
import {mountSoloAlliance} from "./axolotl-civilisation-solo-diplomacy.mjs?v=alliance-rank-1";
import {mountTavern} from "./axolotl-civilisation-heroes-ui.mjs?v=facility-page-1";
import {mountMilitary} from "./axolotl-civilisation-military.mjs?v=production-cap-1";
import {mountEmpireUi} from "./axolotl-civilisation-empire-ui.mjs?v=dungeon-hero-1";
import {settlementQuote} from "./axolotl-civilisation-settlement.mjs?v=dungeon-hero-1";
import {mountMarketplace} from "./axolotl-civilisation-marketplace-ui.mjs?v=production-cap-1";
import {MARKET_ORDER_CAP} from "./axolotl-civilisation-marketplace.mjs?v=production-cap-1";
import {mountCampaignStandings} from "./axolotl-civilisation-campaign-standings.mjs";

import {mountCivilisationAttackAlert} from "./axolotl-civilisation-attack-alert.mjs?v=1";
import {renderMayorCaptives} from "./axolotl-civilisation-mayors.mjs?v=production-cap-1";

import {fieldsAllowed,fieldsUsed,hallRequirements,townHallLevel,TOWN_HALL_MAX} from "./axolotl-civilisation-town-hall.mjs";
import {timedJobDuration} from "./axolotl-civilisation-shop-core.mjs?v=production-cap-1";
const text=(node,value)=>{if(node&&node.textContent!==value)node.textContent=value;};
const options={upgradeAcademy:true,soloLoyalty:true,sharedResearch:true,classicHousing:true,classicResources:true,fastSolo:true};
const mounted=new WeakSet();

/** Uses the original city markup, but never runs the local simulation or snapshot-save code.
 * This entry is injected by the isolated browser fixture until menu parity is complete. */
export function mountAuthoritativeCity(root,{session,user,realNow=Date.now,monotonicNow=realNow===Date.now?()=>performance.now():realNow}){
  if(mounted.has(root)||!session?.snapshot?.campaign)throw Error("An authoritative city must be loaded before mounting.");
  mounted.add(root);
  const get=selector=>root.querySelector(selector);
  const rank=mountVerifiedRankings(root,{canPublish:true}), standings=mountCampaignStandings(root), queues=mountCityQueues(root),homeArmy=mountHomeArmy(root);
  rank.connect(user);
  text(get("[data-verified-rankings] > p"),"Publish verified Prestige earned across your cities on your campaign's difficulty board.");
  const status=get("[data-solo-account-status]");

  let current=null,state=null,received=0,lastRefresh=-Infinity,serverReading=0,busy=false,closed=false,pendingBuild=null;
  const limits=()=>({scripts:current?.builderScripts??0,recordTiming:true});
  const gameControls=get("[data-mobile-game-toggle]");
  gameControls?.addEventListener("click",()=>gameControls.setAttribute("aria-expanded",String(gameControls.getAttribute("aria-expanded")!=="true")));
  const now=()=>current.gameNow+(current.paused||current.catchingUp?0:Math.max(0,Math.floor(monotonicNow()-received)));
  function apply(response){
    if(!response.campaign)throw Error("No verified city was returned.");
    current=response.campaign;received=monotonicNow();serverReading=response.serverNow??realNow();
    text(get("[data-quest-daily]")?.parentElement.querySelector("h2 + p"),"Resets at midnight ("+(current.timeZone??"UTC")+"). Your highest Town Hall determines how many tasks you get. At Town Hall 9 or higher, claim every daily task for one Builder’s Script.");
    state=restoreCivilisation(current.city,current.gameNow,options);
    state.territoryRates=territoryBonuses(current.territory?.holdings,current.expansion?.active);
    rank.setCampaign(current);
    if(current.migratedSavedCity)text(get("[data-verified-rankings] > p"),"This city now runs on the server. Its public score is labeled Saved city because the campaign began in an older save.");
    const rankPublish=get("[data-rank-publish]");
    if(current.migratedSavedCity&&rankPublish)text(rankPublish,"Publish saved-city score");
  }
  const blocked=()=>closed||busy||session.awaitingConfirmation||current.paused||current.catchingUp||current.world?.gameOver;
  const completionGate=createCompletionRefreshGate();
  const completionStatus=()=>completionGate.inspect(state,current?.expansion?.active,now(),monotonicNow(),
    {paused:current.paused,catchingUp:current.catchingUp,gameOver:current.world?.gameOver});
  const growthDeadline=batch=>state.lastTickAt+batch.seconds*1000;
  const loyaltyDeadline=()=>state.loyalty&&state.loyalty.value!==cityTargetLoyalty(state.loyalty,state.taxRate)
    ?state.lastTickAt+(LOYALTY_INTERVAL-state.loyalty.seconds)*1000:null;
  function growthDue(time){const batch=nextPopulationBatch(state),loyalty=loyaltyDeadline();return (!!batch&&growthDeadline(batch)<=time)||(loyalty!==null&&loyalty<=time);}
  async function exchange(operation){
    if(busy||closed)return false;
    const {due}=completionStatus();completionGate.begin(due);
    busy=true;lastRefresh=monotonicNow();render();
    try{
      const response=await operation();
      if(closed)return false;
      if(!response.ok){
        text(status,response.message);
        if(response.code==="refresh"){
          const fresh=await session.read();
          if(fresh.ok&&fresh.campaign)apply(fresh);
          else rank.setCampaign(null);
        }else if(response.code==="account-changed"){rank.connect(null);rank.setCampaign(null);root.hidden=true;closed=true;}
        return false;
      }
      apply(response);text(status,"Saved to Firebase.");return true;
    }catch{
      if(!closed)text(status,"Couldn't refresh your verified city. Try again.");
      return false;
    }finally{
      completionGate.finish(due,monotonicNow());busy=false;
      if(!session.awaitingConfirmation)pendingBuild=null;
      if(!closed)render();
    }
  }
  function order(command,args){
    if(blocked())return false;
    if(command==="build"||command==="field")pendingBuild={id:args.id};
    void exchange(()=>session.command(command,args));
    return true;
  }
  const prison=get("[data-mayor-prison]"), prisonBody=get("[data-mayor-prison-body]"), prisonButton=get("[data-open-mayor-prison]");
  const prisonStatus=get("[data-mayor-prison-status]");
  if(prisonButton&&prison){prisonButton.hidden=false;prisonButton.addEventListener("click",()=>{if(!blocked()&&!prison.open){prison.showModal();render();}});}
  const custodyAction=(command,id)=>{if(blocked())return;void exchange(()=>session.command(command,{id})).then(ok=>text(prisonStatus,ok?(command==="recruitMayor"?"Recruitment started.":"Mayor released."):(status?.textContent??"The order could not be completed.")));};
  const candidates=()=>current?.heroRoster?.candidates??[], ownedHero=id=>current?.heroRoster?.heroes.find(row=>row.id===id);
  const tavern=mountTavern(root,{recruitChoices:()=>candidates().map(row=>row.id),candidate:id=>candidates().find(row=>row.id===id),
    hire:id=>order("hire-hero",{id}),assign:(id,role)=>order("assign-hero",{id,role}),
    invest:(id,attribute)=>order("invest-hero-point",{id,attribute}),reward:id=>order("reward-hero",{id}),
    displayHeroName:id=>ownedHero(id)?.name,loyalty:id=>ownedHero(id)?.reward,away:id=>ownedHero(id)?.away});
  const hospital=mountHospital(root,{heal:(id,qty)=>order("heal",{id,qty})});
  const military=mountMilitary(root,{state:()=>state,free:()=>freePopulation(state),busy:blocked,train:(id,qty,slot)=>order("train",{id,qty,slot:slot==="split"?slot:Number(slot)}),
    dismiss:(id,qty)=>order("dismiss",{id,qty})});
  const availableMarket=()=>current?.market??{level:0,orders:[],offers:[]};
  const market=mountMarketplace(get("#marketplace-panel"),{quote:({offerId,quantity})=>{
    const {offers,orders,level}=availableMarket(), offer=offers.find(row=>row.id===offerId);
    if(!offer||!Number.isSafeInteger(quantity)||quantity<1||quantity>Math.min(offer.stock,MARKET_ORDER_CAP))return {ok:false,reason:"Choose a valid amount and current offer."};
    if(orders.length>=level)return {ok:false,reason:"All shipment slots are in use."};
    const gold=offer.unitCents*quantity/100;
    if(offer.side==="buy"?state.resources.gold<gold:state.resources[offer.resource]<quantity)return {ok:false,reason:"Not enough resources for this trade."};
    return {ok:true,gold};
  },place:args=>blocked()?false:exchange(()=>session.command("marketOrder",args)),
    express:id=>blocked()?false:exchange(()=>session.command("tradeExpress",{id}))});
  buildExtraTrees(root,TECH,techRequirements);
  mountResearchPrerequisites(root,()=>state);
  const researchTrees=[...root.querySelectorAll("[data-tech-viewport]")].map(viewport=>mountResearchTree(viewport.parentElement));
  const researchButtons=[...root.querySelectorAll("[data-tech]")];
  for(const button of researchButtons)button.addEventListener("click",()=>{if(button.getAttribute("aria-disabled")!=="true")order("research",{id:button.dataset.tech});});
  let facilityControls;
  function open(id){
    const key={townHall:"management",school:"tech",walls:"defenses",workshop:"defenses",rallyStation:"rally",barracks:"military",
      hospital:"military",reliefStation:"relief",storehouse:"storage",tavern:"tavern",feastingHall:"tavern",marketplace:"marketplace"}[id];
    const dialog=key&&get("#"+key+"-panel");
    if(!dialog?.showModal)return false;
    if(id==="marketplace"){market.open();render();return true;}
    if(id==="tavern"||id==="feastingHall")tavern.setMode(id==="feastingHall"?"hall":"inn");
    if(!dialog.open)dialog.showModal();
    facilityControls?.select(id);render();
    return true;
  }
  const teardown=get("[data-building-teardown]");
  let teardownTarget=null;
  function openTeardown(id,index,field,source){
    if(!state||!teardown)return;
    const q=buildingTeardownQuote(state,id,index,{field});if(!q)return;
    teardownTarget={id,index,field,level:q.level,source};
    text(get("[data-teardown-title]"),CITY_CATALOG[id]?.label??id);
    teardown.showModal();refreshTeardown();
  }
  function refreshTeardown(){
    if(!teardown?.open||!teardownTarget)return;
    const {id,index,field,level}=teardownTarget;
    const down=buildingTeardownQuote(state,id,index,{field}),destroy=buildingTeardownQuote(state,id,index,{field,destroy:true});
    text(get("[data-teardown-details]"),"Level "+level+" → "+(level-1)+". Destroy removes the whole building and consumes one Dynamite.");
    const dynamite=get("[data-destroy-building]");dynamite.hidden=false;dynamite.disabled=blocked()||!destroy?.allowed||!current.shopStock.dynamite;
    get("[data-start-downgrade]").disabled=blocked()||!down?.allowed||down.level!==level;
    text(get("[data-teardown-note]"),down?.reason??"");
  }
  for(const [selector,destroy] of [["[data-start-downgrade]",false],["[data-destroy-building]",true]])get(selector)?.addEventListener("click",async()=>{
    if(blocked()||!teardownTarget)return;
    const {source,...args}=teardownTarget;
    if(await exchange(()=>session.command("teardown",{...args,destroy}))){teardown.close();if(source?.open)source.close();teardownTarget=null;}
    else text(get("[data-teardown-note]"),status?.textContent??"");
  });
  const buildDuration=q=>Math.ceil(timedJobDuration({boostUntil:current?.shopStock?.soloBoostUntil},now(),constructionMillis(state,q))/1000);
  const plot=mountPlotInspector(root,{catalog:CITY_CATALOG,getPlot:i=>cityPlot(state,i),
    getHousing:()=>({capacityForLevel:soloHouseCapacity}),
    quote:(i,id)=>{
      const q=cityBuildQuote(state,i,id,limits());
      if(!q)return q;
      const seconds=buildDuration(q);
      return {...q,allowed:q.allowed&&!blocked(),seconds,instant:seconds===0};
    },
    build:(i,id)=>order("build",{plot:i,id}),open,
    teardown:(id,i,source)=>openTeardown(id,i,false,source)});
  facilityControls=mountFacilityControls(root,{open,quote:(i,id)=>{const q=cityBuildQuote(state,i,id,limits());return q&&{...q,seconds:buildDuration(q),allowed:q.allowed&&!blocked()};},upgrade:(i,id)=>order("build",{plot:i,id}),teardown:(id,i,source)=>openTeardown(id,i,false,source)});
  const grid=mountTownPlanner(get("[data-city-grid]"),{read:()=>state.city.plan,getPlot:cityPlot,onBuild:i=>plot.open(i),onOpen:open,directFacilities:true});
  const fields=mountFields(root,{scripts:()=>limits().scripts,
    canBuild:id=>!blocked()&&canBuild(state,id),canUpgrade:(id,i)=>!blocked()&&canUpgradeField(state,id,i),
    duration:q=>{const seconds=buildDuration(q);return seconds?durationLabel(seconds):"Instant";},
    place:id=>order("field",{id,index:null}),upgrade:(id,index)=>order("field",{id,index}),teardown:(id,index,source)=>openTeardown(id,index,true,source)});

  const activePlace=()=>current?.expansion?.cities.find(city=>city.uid===current.expansion.active);
  const ownRival=()=>current?.world?.rivalMarch?.origin===activePlace()?.uid?current.world.rivalMarch:null;
  const ownSettlement=()=>current?.expansion?.settlement?.origin===activePlace()?.uid?current.expansion.settlement:null;
  const recallable=()=>state?.expeditions?.march??ownRival()??ownSettlement();
  const canSend=()=>!blocked()&&!recallable();
  const rivals=()=>[...(current?.world?.npcSites??[]),...(current?.abandoned??[]),...(activePlace()?.region===1?ANCIENT_CITIES.filter(site=>!current.expansion.cities.some(city=>city.ancient===site.id)):[])];
  const valleyFor=(x,y,place=activePlace(),t=current?.gameNow)=>{
    if(!place||!current?.territory||rivals().some(r=>r.x===x&&r.y===y)||current.expansion.cities.some(city=>{const p=worldCity(city);return city.region===place.region&&p.x===x&&p.y===y;}))return null;
    const {holdings,cycleStartedAt}=current.territory,key=territoryKey(place.region,x,y),holding=holdings[key];
    const tile=territoryTile(x,y,place,{now:t,holding,cycleStartedAt,seed:"verified:"+cycleStartedAt});
    return tile?{...tile,troops:undefined,holding,controlled:holding?.owner===place.uid}:null;
  };
  const rallyQuote=(site,troops)=>{
    const marker=rivals().find(row=>row.id===site?.id&&row.x===site.x&&row.y===site.y);
    const valley=site?.kind==="resource"&&!marker?valleyFor(site.x,site.y):null;
    if((!marker&&!valley?.resource)||marker?.relation==="ally"||valley?.holding?.owner||!state)return null;
    const units=Object.entries(troops).filter(([,n])=>n>0);
    const quantity=units.reduce((sum,[,n])=>sum+n,0);
    if(!quantity||quantity>marchCapacity(state)||units.some(([id,n])=>!TROOP_BY_ID[id]||!Number.isSafeInteger(n)||n>state.troops[id]))return null;
    const from=worldCity(activePlace()),speed=Math.min(...units.map(([id])=>troopStats(state,TROOP_BY_ID[id]).speed));
    const travelMs=soloMarchMillis(state,Math.max(1000,Math.ceil(worldDistance(from,marker??valley)*2400/speed)*1000));
    return {kind:valley?"territory":ancientCity(marker?.id)?"ancient":marker?.kind==="abandoned-city"?"abandoned":"rival",travelMs,...quoteMarchFood(state,troops,travelMs),quantity,from};
  };
  const reports=memorySoloStorage();
  const incoming=()=>current.world.incoming.map(row=>({...row,attackerName:row.from,cityName:row.city,
    troops:row.troopCounts??{},support:{},region:activePlace()?.region??1}));
  const infinityOrders=()=>current?.infinity?.waves?.map(w=>({...w,id:"infinity-"+w.id,infinityId:w.id,name:"Infinity Dungeon · Floor "+w.level,kind:"infinity",slot:3}))??[];
  const marchOverview=()=>{
    const infinity=infinityOrders();
    return {outgoing:[...(current?.marches?.outgoing??[]),...infinity.filter(w=>!w.returnsAt)].sort((a,b)=>a.arrivesAt-b.arrivesAt),
      returning:[...(current?.marches?.returning??[]),...infinity.filter(w=>w.returnsAt)].sort((a,b)=>a.returnsAt-b.returnsAt),incoming:incoming()};
  };
  const settlementPreview=tile=>{
    if(!state||!activePlace()||!current.expansion.unlock)return null;
    return settlementQuote({state,empire:{cityCapacity:current.expansion.unlock.capacity,cities:current.expansion.cities.slice(1),medals:current.medals},
      totals:current.totals,roster:current.expansion.cities,place:activePlace(),target:tile,chargeFood:true,busy:!canSend()});
  };
  const operations=mountExpeditions(root,{cityTile:activePlace,ownedCities:()=>current?.expansion?.cities??[],
    ownCityShipment:(site,kind)=>{const target=current?.expansion?.cities.find(row=>{const p=worldCity(row);return p.x===site.x&&p.y===site.y&&row.uid!==activePlace()?.uid&&row.region===activePlace()?.region;});if(target)cityTransfer.open(target.uid,kind);},
    rivalCities:rivals,rivalQuote:rallyQuote,canSend,chargeMarchFood:true,heroAway:id=>!ownedHero(id)||ownedHero(id).away,heroName:id=>ownedHero(id)?.name,
    autoDungeon:{
      read:()=>current?.autoDungeon??null,
      start:(level,troops)=>!blocked()&&exchange(()=>session.command("autoDungeonStart",{level,troops})),
      stop:()=>!busy&&!closed&&!session.awaitingConfirmation&&exchange(()=>session.command("autoDungeonStop",{})),
      canConfigure:()=>!busy&&!closed&&!session.awaitingConfirmation&&!current?.catchingUp&&!current?.world?.gameOver,
      isPaused:()=>!!current?.paused,
      originName:id=>current?.expansion?.cities.find(city=>String(city.uid)===String(id))?.label,
    },
    loadoutScope:user?.uid?"account:"+user.uid:undefined,
    send:(_level,troops,hero,site)=>canSend()&&!!site&&!blocked()&&exchange(()=>session.command("expedition",{id:site.id,hero:hero??"",troops})),
    valleyFor,valleyStamp:()=>JSON.stringify(current?.territory??null),
    gatherResource:(site,troops)=>canSend()&&valleyFor(site.x,site.y)?.controlled&&order("valleyGather",{x:site.x,y:site.y,troops}),
    quoteResource:(site,troops)=>valleyFor(site.x,site.y)?.controlled?resourceExpeditionQuote(state,troops,site,activePlace(),{chargeFood:true}):null,
    fightRival:(site,troops,hero)=>{
      if(!canSend())return false;
      const quote=rallyQuote(site,troops);if(!quote)return false;
      return quote.kind==="ancient"?order("ancientAttack",{x:site.x,y:site.y,hero:hero??"",troops}):quote.kind==="territory"?order("valleyAttack",{x:site.x,y:site.y,hero:hero??"",troops}):
        order(quote.kind==="abandoned"?"abandonedMarch":"rivalTile",{x:site.x,y:site.y,kind:"attack",hero:hero??"",troops});
    },
    quoteScout:(site,n)=>{const q=rallyQuote(site,{scout:n});return ["rival","abandoned"].includes(q?.kind)&&{...q,allowed:q.foodAllowed,maxQty:Math.min(marchCapacity(state),state.troops.scout)};},
    sendScout:(site,n)=>{const kind=rallyQuote(site,{scout:n})?.kind;return canSend()&&["rival","abandoned"].includes(kind)&&order(kind==="abandoned"?"abandonedMarch":"rivalTile",{x:site.x,y:site.y,kind:"scout",hero:"",troops:{scout:n}});},
    quoteSettlement:settlementPreview,sendSettlement:tile=>canSend()&&settlementPreview(tile)?.allowed&&order("foundCity",{x:tile.x,y:tile.y}),
    allMarches:marchOverview,
    reportsStorage:()=>reports,reportsKey:()=>String(activePlace()?.uid??1),
    soloReports:()=>({incoming:incoming(),events:current.world.reports,extraAttacks:current.infinity?.reports,cityId:activePlace()?.uid,difficulty:current.difficulty,rivalMarch:ownRival()??ownSettlement()})});
  let tutorialState="new";
  const empire=mountEmpireUi(root,{
    cycle:step=>{const rows=current.expansion.cities, i=rows.findIndex(row=>row.uid===current.expansion.active);
      const next=rows[(rows.length+i+step)%rows.length];if(next?.uid)void exchange(async()=>{
        const response=await session.command("selectCity",{id:next.uid});if(response.ok)operations.resetCity();return response;
      });},
    found:()=>operations.setView("map"),unlock:()=>order("unlockCity",{}),
    claim:(id,daily)=>order(daily?"dailyClaim":"claim",{id}),claimAgeTwo:id=>order("ageQuest",{id}),
    tutorial:next=>{tutorialState=next;render();},open:target=>{
      operations.setView("city");
      if(target==="fields")get("#resources-tab")?.click();else if(target==="hall")open("townHall");
    }});
  const alliance=mountSoloAlliance(root,{
    state:()=>({playerAlliance:current.world.playerAlliance,gameOver:current.world.gameOver,rivals:current.world.rivals,
      ...current.world.alliancePanel,incoming:incoming()}),
    stats:()=>({...current.totals,embassyLevel:state.city.levels.embassy??0,
      troops:Object.values(state.troops).reduce((a,b)=>a+b,0),attacksWon:current.world.alliancePanel.attacksWon}),
    cities:()=>current.expansion.cities.map(city=>({id:city.uid,name:city.label})),
    action:async(command,args)=>{
      if(blocked())return {ok:false,message:"Finish the current order first."};
      const ok=await exchange(()=>session.command("diplomacy",{command,value:args.name??args.target??args.id??""}));
      return {ok,message:ok?"Order confirmed.":status?.textContent??"The server did not accept the order."};
    }});
  const cityTransfer=mountCityTransfer(root,{
    read:()=>({state,origin:activePlace(),cities:current?.expansion?.cities??[],orders:current?.cityTransfers??[],now:now(),blocked:blocked()}),
    send:async ({kind,...args})=>{
      const reinforce=kind==="reinforce",ok=!blocked()&&await exchange(()=>session.command(reinforce?"cityReinforce":"cityTransfer",args));
      return {ok,message:ok?(reinforce?"Reinforcements sent. The troops will remain at the destination.":"Transport sent. The troops will return after delivery."):status?.textContent??"The server did not accept the shipment."};
    },recall:async row=>({ok:!blocked()&&await exchange(()=>session.command("recallOrder",{cityId:row.origin,slot:4,arrivesAt:row.arrivesAt}))}),
  });
  const reliefDialog=get("#relief-panel"),reliefForm=get("[data-relief-aid]");
  const reliefChoice=get("[data-relief-target]"),reliefResource=get("[data-relief-resource]"),reliefAmount=get("[data-relief-quantity]");
  let targetKey="",orderKey="";
  function renderRelief(t){
    if(!reliefDialog?.open)return;
    const {targets,orders}=current.relief, keys=targets.map(target=>target.id).join(",");
    if(keys!==targetKey||reliefChoice.options.length!==targets.length){
      const before=reliefChoice.value;reliefChoice.replaceChildren(...targets.map(target=>new Option(target.name,target.id)));
      if(targets.some(target=>target.id===before))reliefChoice.value=before;targetKey=keys;
    }
    const resource=reliefResource.value,amount=Number(reliefAmount.value);
    const allowed=targets.some(target=>target.id===reliefChoice.value)&&orders.length<5&&Number.isSafeInteger(amount)&&amount>0&&
      amount<=RELIEF_MAX_AMOUNT&&state.resources[resource]>=amount;
    get("[data-relief-send]").disabled=blocked()||!allowed;
    text(get("[data-relief-summary]"),"Convoys travel at "+reliefSpeed(cityLevel(state,"reliefStation"))+"× normal speed.");
    text(get("[data-relief-preview]"),!targets.length?"No eligible NPC alliance members in this region.":!allowed?"Check the amount, supplies, and active convoys.":"Send supplies to the selected NPC ally.");
    const lines=orders.map(row=>row.targetName+" · "+row.amount+" "+row.resource+" · "+(row.refundPending?"Refund pending":durationLabel(Math.max(0,Math.ceil((row.arrivesAt-t)/1000)))));
    if(lines.join("|")!==orderKey){orderKey=lines.join("|");get("[data-relief-orders]").replaceChildren(...lines.map(line=>{const li=root.ownerDocument.createElement("li");li.textContent=line;return li;}));}
  }
  reliefForm?.addEventListener("input",()=>renderRelief(now()));
  reliefForm?.addEventListener("submit",async event=>{
    event.preventDefault();if(get("[data-relief-send]").disabled)return;
    const ok=await exchange(()=>session.command("relief",{targetId:reliefChoice.value,resource:reliefResource.value,amount:Number(reliefAmount.value)}));
    text(get("[data-relief-status]"),ok?"Aid convoy confirmed.":status?.textContent??"Aid was not sent.");
  });
  const rally=mountRallyMarches(get("#rally-panel"),{
    recall:({cityId,slot,arrivesAt,infinityId})=>!blocked()&&exchange(()=>infinityId?session.command("infinityRecall",{id:infinityId}):session.command("recallOrder",{cityId,slot,arrivesAt})),
    refresh:()=>exchange(()=>session.awaitingConfirmation?session.retry():session.read()),
  });

  for(const group of root.querySelectorAll("[data-civ-tabs]")){
    const tabs=[...group.querySelectorAll('[role="tab"]')];
    const select=(selected,focus=false)=>{
      for(const tab of tabs){
        tab.setAttribute("aria-selected",String(tab===selected));tab.tabIndex=tab===selected?0:-1;
        const panel=get("#"+tab.getAttribute("aria-controls"));if(panel)panel.hidden=tab!==selected;
      }
      if(focus)selected.focus();render();
    };
    for(const [i,tab] of tabs.entries()){
      tab.addEventListener("click",()=>select(tab));
      tab.addEventListener("keydown",event=>{
        const n=event.key==="Home"?0:event.key==="End"?tabs.length-1:event.key==="ArrowLeft"?(i+tabs.length-1)%tabs.length:event.key==="ArrowRight"?(i+1)%tabs.length:null;
        if(n!==null){event.preventDefault();select(tabs[n],true);}
      });
    }
  }
  for(const button of root.querySelectorAll("[data-build=townHall]"))button.addEventListener("click",()=>order("build",{plot:0,id:"townHall"}));
  for(const range of root.querySelectorAll("[data-production-limit]"))range.addEventListener("change",()=>order("production",{resource:range.dataset.productionLimit,rate:Number(range.value)}));
  const gates=get("[data-open-city-gates]");
  if(get("[data-city-gates]"))get("[data-city-gates]").hidden=false;
  gates?.addEventListener("change",()=>order("gates",{open:gates.checked}));
  const fort=get("[data-fort-form]"),fortType=fort?.querySelector("[data-fort-type]"),fortQty=fort?.querySelector("[data-fort-quantity]");
  const fortRoster=get("[data-fort-roster]"), fortRows=new Map();
  if(fortType)for(const [id,info] of Object.entries(FORTS)){
    fortType.add(new Option(info.label,id));
    const item=root.ownerDocument.createElement("li");fortRoster?.append(item);fortRows.set(id,item);
  }
  fort?.addEventListener("input",()=>render());
  fortType?.addEventListener("change",render);
  fortQty?.addEventListener("input",render);
  fort?.addEventListener("submit",event=>{event.preventDefault();if(state&&!fortQuote(state,fortType.value,Number(fortQty.value)).error)order("fort",{id:fortType.value,qty:Number(fortQty.value)});});
  const levy=get("[data-levy]"), comfort=get("[data-comfort]"), levyChoice=get("[data-levy-resource]");
  const loyaltyOptions=()=>({resource:levyChoice?.value??"gold",populationLimit:populationLimit(state),resourceCapacity:resourceCap(state,levyChoice?.value??"gold")});
  if(get("[data-hall-loyalty-actions]"))get("[data-hall-loyalty-actions]").hidden=false;
  levyChoice?.addEventListener("change",()=>render());
  levy?.addEventListener("click",()=>order("levy",{resource:levyChoice.value}));
  comfort?.addEventListener("click",()=>order("comfort",{}));
  const tax=get("#civ-tax"),taxOutput=get('[data-village="tax"]');
  let taxDraft=null,taxPending=false;
  const paintTax=rate=>{if(tax)tax.value=String(rate);text(taxOutput,rate+"%");};
  tax?.addEventListener("input",()=>{
    if(blocked())return;
    taxDraft=Number(tax.value);paintTax(taxDraft);
  });
  tax?.addEventListener("change",()=>{
    const rate=Number(tax.value);taxDraft=null;
    if(blocked()||rate===state.taxRate){render();return;}
    taxDraft=rate;taxPending=true;
    void exchange(()=>session.command("tax",{rate})).finally(()=>{
      taxPending=false;taxDraft=null;render();
    });
  });
  tax?.addEventListener("blur",()=>{if(!taxPending){taxDraft=null;render();}});
  const shop=get("[data-solo-shop]"), shopIcon=get(".civ-cart-link"), shopRows=get("[data-portable-shop-items]"),shopStatus=get("[data-portable-shop-status]");
  const inventory=mountSoloInventory(root,{openCrate:async id=>{
    if(blocked())return {error:"Wait for your city to finish saving first."};
    if(id==="coins"&&!user?.emailVerified)return {error:"Verify your email before opening Star Coin rewards."};
    return await exchange(()=>session.command("infinityOpen",{id}))?{message:"Infinity reward opened."}:{error:status?.textContent??"Couldn't open this reward."};
  },options:id=>soloInventoryOptions(state,id,now()),use:async(id,selection)=>{
    if(blocked())return {error:"Confirm your last order first."};
    const ok=await exchange(()=>session.command("inventoryUse",{id,selection}));
    return ok?{message:"Item applied."}:{error:status?.textContent??"Could not use the item."};
  }});
  const purchases=shopRows?SOLO_STORE_ITEMS.map(item=>{
    const button=root.ownerDocument.createElement("button");button.type="button";button.className="ptg-theme-exempt";shopRows.append(button);
    const control=mountPortableCampaignItem(button,{item,campaignId:()=>current?.campaignId,
      grant:receipt=>exchange(()=>session.command("grantReceipt",{id:receipt.id})),status:shopStatus,
      onBalance:balance=>text(get("[data-portable-balance]"),"Star Coins: "+balance.toLocaleString("en-US")),
      canBuy:()=>Boolean(current?.campaignId&&!blocked())});
    if(user?.emailVerified)control.connect(user);return control;
  }):[];
  shopIcon?.addEventListener("click",event=>{if(shop){event.preventDefault();if(!shop.open)shop.showModal();render();}});
  const infinity=mountInfinityDungeon(get("[data-civ-view-panel=dungeon]"),{
    send:(troops,hero)=>!blocked()&&exchange(()=>session.command("infinitySend",{troops,hero:hero??""})),
    openInventory:()=>{inventory.open();render();}
  });
  get("[data-open-solo-items]")?.addEventListener("click",()=>{shop?.close();inventory.open();render();});
  const wheelDialog=get("[data-prize-wheel]");
  const wheel=wheelDialog?mountPrizeWheel(wheelDialog,{spin:async()=>{
    if(blocked())return false;
    const ok=await exchange(()=>session.command("wheelSpin",{}));
    const prize=ok&&WHEEL_PRIZES.find(row=>row.id===current.prizeWheel.last?.prize);
    return prize?{prizeId:prize.id,label:prize.label}:false;
  },openShop:()=>{wheelDialog.close();if(!shop?.open)shop?.showModal();}}):null;
  get("[data-open-prize-wheel]")?.addEventListener("click",()=>{if(!blocked()){wheel?.open();render();}});
  const pause=get("[data-solo-pause]"), resume=get("[data-solo-resume]"), pauseDialog=get("[data-solo-pause-dialog]");
  pause?.addEventListener("click",()=>order("pause",{}));
  pauseDialog?.addEventListener("cancel",event=>{if(current.paused)event.preventDefault();});
  resume?.addEventListener("click",()=>void exchange(()=>session.awaitingConfirmation?session.retry():session.command("resume",{})));
  const pauseSave=get("[data-paused-save]");
  if(pauseSave){text(pauseSave,"Refresh from Firebase");pauseSave.addEventListener("click",()=>void exchange(()=>session.awaitingConfirmation?session.retry():session.read()));}
  const refreshButton=get("[data-solo-account-save]");
  if(refreshButton){
    refreshButton.hidden=false;
    refreshButton.addEventListener("click",()=>void exchange(()=>session.awaitingConfirmation?session.retry():session.read()));
  }
  const noLegacy=["#civ-save","#civ-load-cloud","[data-legacy-solo-options]","[data-solo-file-save]"];
  for(const selector of noLegacy)for(const control of root.querySelectorAll(selector))control.hidden=true;

  const sound=mountCivilisationAttackAlert(root,{scope:()=>current?.campaignId,paused:()=>current?.paused||current?.world?.gameOver||closed,now});
  const soundButton=get("[data-civ-attack-alert]");if(soundButton)soundButton.hidden=false;
  const abandon=get("[data-solo-abandon]");
  abandon?.addEventListener("click",()=>{
    if(blocked()||!current.abandonLevel||!confirm("Abandon "+activePlace().label+"? The city and its resources will be lost. This tile becomes a level "+current.abandonLevel+" Barbarian city."+(current.expansion.cities.length===1?" This is your last city and will end the campaign.":"")))return;
    if(order("abandonCity",{id:activePlace().uid}))get("#management-panel")?.close();
  });

  function render(){
    if(!state||closed)return;
    if(prison?.open)renderMayorCaptives(prisonBody,current,{now:now(),onRelease:row=>custodyAction("releaseMayor",row.id),onRecruit:row=>custodyAction("recruitMayor",row.id)});
    const t=now(), rates=resourceRates(state), active=current.expansion?.cities.find(city=>city.uid===current.expansion.active);
    const totals=current.totals??state;
    if(active){const p=worldCity(active);text(get("[data-city]"),"World tile "+p.x+", "+p.y);}
    for(const element of root.querySelectorAll("[data-resource]")){
      const id=element.dataset.resource, total=cityResourceTotal(state.resources[id],resourceCap(state,id));
      text(element,total.text);element.title=total.exact;
      const output=get('[data-rate="'+id+'"]'), n=id==="gold"?goldTaxPerHour(state)/3600:rates[id];
      if(output){text(output,cityResourceRate(n));output.dataset.sign=n>0?"positive":n<0?"negative":"neutral";}
    }
    text(get('[data-village="prestige"]'),"Prestige "+totals.prestige.toLocaleString("en-US"));
    const capacity=populationLimit(state),populationTarget=effectivePopulationLimit(state);
    text(get('[data-village="population"]'),state.population+" / "+capacity);
    const popOutput=get('[data-village="population"]');
    if(popOutput)popOutput.title="Residents / housing capacity; current loyalty population target: "+populationTarget;
    const growth=get('[data-village="growth"]'), batch=nextPopulationBatch(state);
    if(growth){
      const remaining=batch?Math.ceil((growthDeadline(batch)-t)/1000):0;
      text(growth,(batch?(batch.count>0?"Arriving +":"Leaving -")+Math.abs(batch.count)+
        (remaining>0?" in "+durationLabel(remaining):" · Updating"):"Stable")+(populationTarget!==capacity?" | Target "+populationTarget:""));
      growth.dataset.sign=!batch?"neutral":batch.count>0?"positive":"negative";
    }
    text(get('[data-village="free"]'),String(freePopulation(state)));
    const lv=townHallLevel(state), hall=cityBuildQuote(state,0,"townHall",limits()), hallTime=get("[data-town-build-time]");
    const pendingHall=state.construction?.id==="townHall"?state.construction:null, fieldUsed=fieldsUsed(state.buildings), fieldCap=fieldsAllowed(state);
    text(get("[data-town-hall-level]"),"Level "+lv+" / "+TOWN_HALL_MAX);
    for(const count of root.querySelectorAll("[data-field-count]"))text(count,fieldUsed+" / "+fieldCap+" plots used"+(fieldUsed>fieldCap?" (existing fields kept)":""));
    text(get("[data-builder-scripts]"),"Builder's Scripts: "+current.builderScripts);
    const required=hallRequirements(state,current.builderScripts);
    text(get("[data-town-next]"),lv>=TOWN_HALL_MAX?"Maximum level":required.length?"Requires "+required.join(" and ")+".":"Next level: +3 resource plots.");
    for(const b of root.querySelectorAll("[data-build=townHall]")){
      text(b,lv>=TOWN_HALL_MAX?"Town Hall · Max level":"Upgrade Town Hall to "+(lv+1));
      b.disabled=blocked()||!hall?.allowed;
      b.setAttribute("aria-disabled",String(b.disabled));
    }
    if(hallTime){
      hallTime.hidden=!pendingHall&&!(lv<TOWN_HALL_MAX&&hall);
      if(pendingHall)text(hallTime,pendingHall.finishesAt<=t?"Confirming completion with Firebase.":(pendingHall.downgrade?"Downgrade":"Upgrade")+" finishes in "+durationLabel(Math.ceil((pendingHall.finishesAt-t)/1000),4)+".");
      else if(hall&&!hallTime.hidden){
        const seconds=Math.ceil(timedJobDuration({boostUntil:current.shopStock.soloBoostUntil},t,constructionMillis(state,hall))/1000);
        text(hallTime,"Upgrade: "+Object.entries(hall.costs).map(([id,n])=>n.toLocaleString("en-US")+" "+id).join(" · ")+" · "+(seconds?durationLabel(seconds,4):"Instant")+".");
      }
    }
    if(tax){
      if(blocked()&&!taxPending)taxDraft=null;
      paintTax(taxDraft??state.taxRate);tax.disabled=blocked();
    }
    if(state.loyalty){
      const target=cityTargetLoyalty(state.loyalty,state.taxRate),deadline=loyaltyDeadline();
      text(get('[data-village="loyalty"]'),state.loyalty.value+"%");
      text(get('[data-village="grievance"]'),String(state.loyalty.grievance));
      const remaining=deadline===null?null:Math.ceil((deadline-t)/1000);
      text(get('[data-village="loyalty-target"]'),"Max "+cityMaximumLoyalty(state.loyalty)+"% | Tax target "+target+"%."+
        (remaining===null?"":remaining<=0?" Confirming loyalty.":" Next "+(target>state.loyalty.value?"+1":"-1")+" in "+durationLabel(remaining)+".")+
        " Population target: "+populationTarget+" / "+capacity+" housing.");
    }
    for(const range of root.querySelectorAll("[data-production-limit]")){
      const id=range.dataset.productionLimit;
      if(range!==range.ownerDocument.activeElement)range.value=String(state.production[id]);
      range.disabled=blocked();
    }
    if(refreshButton){refreshButton.disabled=busy;text(refreshButton,session.awaitingConfirmation?"Confirm last order":"Refresh from Firebase");}
    if(pause){pause.hidden=!!current.world.gameOver;pause.disabled=blocked();pause.setAttribute("aria-pressed",String(current.paused));}
    if(pauseDialog){
      if(current.paused&&!pauseDialog.open)pauseDialog.showModal();
      else if(!current.paused&&pauseDialog.open)pauseDialog.close();
      text(get("[data-paused-status]"),status?.textContent??"");
      text(get("[data-paused-truce]"),current.world.protected?"Beginner truce is active.":"");
      if(resume)resume.disabled=busy;
      if(pauseSave)pauseSave.disabled=busy;
    }
    tavern.render(state,blocked(),t);military.render(t);hospital.render(state,blocked());
    if(gates){gates.disabled=blocked();gates.checked=state.gatesOpen!==false;}
    if(fort){
      const quote=fortQuote(state,fortType.value,Number(fortQty.value));
      const button=fort.querySelector("[data-build-fort]");
      button.disabled=blocked()||!!quote.error;
      button.title=quote.error??"";
      const summary=quote.costs?[...Object.entries(quote.costs).map(([id,value])=>value.toLocaleString("en-US")+" "+id),quote.space.toLocaleString("en-US")+" wall space",durationLabel(quote.seconds)].join(" · "):"";
      text(get("[data-fort-quote]"),summary);
      const job=state.expeditions.fortJob;
      const numeral=n=>n.toLocaleString("en-US");
      text(get("[data-wall-status]"),"Wall level "+wallLevel(state)+"/10 · "+numeral(usedWallSpace(state))+" / "+numeral(wallSpace(state))+" space · "+numeral(wallDurability(state))+" durability");
      text(get("[data-fort-note]"),job?"Building "+job.count+" × "+FORTS[job.id].label+" · "+durationLabel(Math.max(0,Math.ceil((job.finishesAt-t)/1000)))+" left":quote.error??"");
      for(const [id,row] of fortRows)text(row,FORTS[id].label+": "+numeral(state.expeditions.forts[id]??0)+" · "+FORTS[id].space+" space each");
    }
    for(const [button,kind] of [[levy,"levy"],[comfort,"comfort"]])if(button){
      const q=cityLoyaltyQuote(state,kind,t,loyaltyOptions());button.disabled=blocked()||!q.allowed;button.title=q.reason;
    }
    const marketState=availableMarket();market.render({level:marketState.level,slots:marketState.level,shipments:marketState.orders,offers:marketState.offers,
      now:t,stock:state.resources,cap:MARKET_ORDER_CAP,expressItems:current.shopStock.tradeExpress,blocked:blocked()});
    for(const button of researchButtons){
      const id=button.dataset.tech,info=TECH[id],quote=researchQuote(state,id);
      const active=state.research?.id===id, buildAllowed=techUnlocked(state,id);
      button.setAttribute("aria-disabled",String(blocked()||!canResearch(state,id)));
      button.dataset.inProgress=String(active);
      text(get("[data-tech-label="+id+"]"),info.label);
      text(get("[data-tech-rank="+id+"]"),String(state.techLevels[id]??0));
      const seconds=quote?Math.ceil(timedJobDuration({boostUntil:current.shopStock.soloBoostUntil},t,researchMillis(state,quote))/1000):0;
      const detail=active?(state.research.finishesAt<=t?"Confirming completion with Firebase.":durationLabel(Math.ceil((state.research.finishesAt-t)/1000))+" left"):
        !buildAllowed?"Requires "+researchRequirementLabel(state,id):!quote?"Max level":
        Object.entries(quote.costs??{}).map(([key,amount])=>amount.toLocaleString("en-US")+" "+key).join(" · ")+" · "+(seconds?durationLabel(seconds):"Instant");
      text(get("[data-tech-info="+id+"]"),info.description+" · "+detail);
    }
    for(const tree of researchTrees)tree.update();
    if(current.expansion?.cities.length){
      const source=current.expansion, index=source.cities.findIndex(row=>row.uid===source.active)+1;
      const projected={cities:source.cities.slice(1),active:index,cityCapacity:source.unlock.capacity,medals:current.medals,
        claims:current.claims,builderScripts:current.builderScripts,tutorial:tutorialState,daily:current.daily};
      empire.render({empire:projected,capital:state,totals,busy:blocked(),serverStarter:current.quest,serverOnly:true,
        expansion:{empire:projected,serverQuests:current.ageQuests,badges:current.achievements}});
    }
    rank.render(totals);standings.render(totals.prestige,current.world?.rivals??[]);homeArmy.render(state);
    grid.update(state,t);facilityControls.render(state,t,blocked());plot.refresh();fields.render(state,t,blocked());refreshTeardown();
    const shipments=selectedCityShipments({orders:current.cityTransfers??[]},active?.uid,current.expansion?.cities??[],t,{awaitServer:true});
    const march=dungeonQueueMarch(recallable()??shipments[0],current.infinity?.waves,active?.uid,t,{awaitServer:true});
    text(get("[data-rally-status]"),"Level "+cityLevel(state,"rallyStation")+"/10 · "+marchCapacity(state).toLocaleString("en-US")+" troops per march");
    if(get("#rally-panel")?.open)rally.render({marches:marchOverview(),now:t,blocked:blocked(),refreshing:busy,retry:session.awaitingConfirmation,awaitServer:true});
    const threats=incoming();
    queues.render(state,t,{march,shipments,incoming:threats,dungeonIncoming:threats.filter(order=>order.cityId===active?.uid),
      dungeonMarch:march,awaitServer:true,pendingBuild:pendingBuild&&{...pendingBuild,retry:!busy&&session.awaitingConfirmation}});
    sound.observe(current.world.incoming);operations.render(state,t);alliance.render();renderRelief(t);cityTransfer.render();
    if(abandon){abandon.hidden=!current.abandonLevel;abandon.disabled=blocked();text(abandon,"Abandon City (level "+current.abandonLevel+" Plains)");}
    const defeat=get("[data-solo-defeat]");if(current.world.gameOver&&defeat&&!defeat.open)defeat.showModal();
    if(current.victory)text(get("[data-solo-objective]"),"Solo campaign won");
    inventory.render(current.shopStock.soloItems,blocked(),current.infinity?.crates);
    infinity.render({state,heroChoices:(current.heroRoster?.heroes??[]).filter(h=>!h.away&&h.stats.role!=="mayor"),infinity:current.infinity?{...current.infinity,migratedSavedCity:current.migratedSavedCity}:null,now:t,realNow:serverReading+Math.max(0,Math.floor(monotonicNow()-received)),blocked:blocked()});
    if(shop?.open)for(const control of purchases)control.refresh();
    wheel?.render({prizes:WHEEL_PRIZES,tickets:current.prizeWheel.paid+(current.shopStock.soloItems.wheelTicket??0),freeAvailable:current.prizeWheel.free,
      price:ITEMS.wheelTicket.price,lastPrize:WHEEL_PRIZES.find(row=>row.id===current.prizeWheel.last?.prize)?.label,blocked:blocked()});
  }
  apply(session.snapshot);render();
  lastRefresh=monotonicNow();
  const document=root.ownerDocument;
  function refreshForVisibility(){
    if(!document.hidden&&!busy&&!closed&&!session.awaitingConfirmation&&monotonicNow()-lastRefresh>=2_000)
      void exchange(()=>session.read());
  }
  document.addEventListener("visibilitychange",refreshForVisibility);
  const paint=setInterval(()=>{
    if(document.hidden||closed)return;
    render();
    const time=now(), elapsed=monotonicNow()-lastRefresh;
    if(!busy&&!session.awaitingConfirmation&&(completionStatus().ready||marchRefreshDue(marchOverview(),time,elapsed,current)||
      (!current.paused&&!current.catchingUp&&!current.world?.gameOver&&elapsed>=2_000&&growthDue(time))))
      void exchange(()=>session.read());
  },500);
  return {refresh:()=>exchange(()=>session.read()),close(){closed=true;clearInterval(paint);document.removeEventListener("visibilitychange",refreshForVisibility);sound.destroy();cityTransfer.destroy();rank.connect(null);session.close();}};
}
