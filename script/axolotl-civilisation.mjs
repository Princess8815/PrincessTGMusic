import {soloSpeed,soloMarchMillis} from "./axolotl-civilisation-solo-speed.mjs?v=1";
import {mountCityTransfer} from "./axolotl-civilisation-city-transfer-ui.mjs?v=dungeon-hero-1";
import {restoreCityTransfers,advanceCityTransfers,nextCityTransfer,startCityTransfer,recallCityTransfer,cityTransferInvolves} from "./axolotl-civilisation-city-transfers.mjs?v=dungeon-hero-1";
import {mountRallyMarches} from "./axolotl-civilisation-rally-ui.mjs?v=dungeon-hero-1";
import {routeReportLocations} from "./axolotl-civilisation-reports.mjs?v=production-cap-1";
import {createAutoDungeon,advanceAutoDungeon,autoDungeonDue} from "./axolotl-civilisation-auto-dungeon.mjs?v=dungeon-hero-1";
import {soloHouseCapacity,isRemovedSoloHousing} from "./axolotl-civilisation-solo-housing.mjs?v=1";
import {migrateSharedResearch,mergeSharedResearch,applySharedResearch,sharedResearchBlock} from "./axolotl-civilisation-shared-research.mjs?v=production-cap-1";
import {recallMarch} from "./axolotl-civilisation-march-recall.mjs";
import {collectSoloMarches} from "./axolotl-civilisation-march-overview.mjs?v=dungeon-hero-1";
import {quoteMarchFood,spendMarchFood} from "./axolotl-civilisation-march-food.mjs?v=production-cap-1";
import {heroLoyalty,heroLoyaltyRewardQuote,rewardHeroLoyalty,resolveHeroLoyaltyBattle,recordHeroLoyaltyRecruit} from "./axolotl-civilisation-hero-loyalty.mjs?v=1";
import {captureCityMayor,mayorCaptureSummary,renderMayorCaptives,releaseMayor,scheduleMayorRecruitment,advanceMayorCaptives,rescueMayors,returnRescuedHeroes,recruitCapturedMayor,restoreCapturedHero,recruitedMayorName,isMayorHeld} from "./axolotl-civilisation-mayors.mjs?v=production-cap-1";
import {resolveScouting} from "./axolotl-civilisation-scouting.mjs?v=production-cap-1";
import {mountCivilisationAttackAlert} from "./axolotl-civilisation-attack-alert.mjs?v=1";
import {firestoreSoloBackup,soloCloudBinding,bindSoloCloud,canUseSoloCloud,soloCloudHost,SOLO_NEW_BACKUP} from "./axolotl-civilisation-solo-cloud.mjs?v=dungeon-hero-1";
import {mountCivilisationPresence} from "./axolotl-civilisation-presence.mjs?v=player-count-2";
import {soloGameTime,soloPaused,pauseSoloClock,resumeSoloClock,soloWallTime} from "./axolotl-civilisation-solo-clock.mjs?v=normal-protection-1";
import {SOLO_DIFFICULTIES,restoreSoloAi,soloProtectionActive,breaksSoloTruce,endSoloProtection,advanceSoloAi,soloAllianceAction,soloRivalDefense,soloRivalAttack,soloRivalRelation,loseRivalScouts,recordSoloScoutReport,adjustSoloRivalHonor} from "./axolotl-civilisation-solo-ai.mjs?v=production-cap-1";
import {SOLO_CONTINUE,SOLO_TITLE,currentCampaign,freshCampaign,repairFreshSoloPlan} from "./axolotl-civilisation-solo-campaign.mjs?v=dungeon-hero-1";
import {writeSoloContinue,saveSoloFile} from "./axolotl-civilisation-solo-files.mjs?v=dungeon-hero-1";
import {ANCIENT_CITIES,ANCIENT_CAPITAL,ancientCity,ancientDefense,ancientAssault} from "./axolotl-civilisation-ancient.mjs";
import {npcCities,npcCityAt,forgetNpcSite} from "./axolotl-civilisation-npc-world.mjs?v=production-cap-1";
import {abandonedCity,abandonedDefense,abandonedAssault,restoreAbandonedRecord} from "./axolotl-civilisation-abandoned.mjs?v=production-cap-1";
import {territoryTile,territoryKey,restoreTerritoryHoldings,territoryBonuses,TERRITORY_LEVEL_PERIOD_MS} from "./axolotl-civilisation-territory.mjs?v=production-cap-1";
import {settlementQuote,settlementSite,reserveSettlement,refundSettlement,stockFoundedCity} from "./axolotl-civilisation-settlement.mjs?v=dungeon-hero-1";
import {mountSoloAlliance} from "./axolotl-civilisation-solo-diplomacy.mjs?v=alliance-rank-1";
import {attackReportHasIntel,resolveDungeonBattle} from "./axolotl-civilisation-battle.mjs?v=production-cap-1";
import {applyCityRaidGrievance,cityMaximumLoyalty,cityTargetLoyalty,cityLoyaltyQuote,applyCityLoyaltyAction,LOYALTY_INTERVAL} from "./axolotl-civilisation-loyalty.mjs?v=city-administration-2";
import {admitWounded,splitCasualties,recoveryPercent,honorDelta} from "./axolotl-civilisation-hospital.mjs?v=production-cap-1";
import {restoreEmpire,cityRoster,citySlot,addEmpireCity,empireTotals,observeMedals,recordDaily,localDay} from "./axolotl-civilisation-empire.mjs?v=production-cap-1";
import {grantMedal,medalName} from "./axolotl-civilisation-medals.mjs?v=1";
import {soloCityCapacity,soloExpansionQuote,unlockSoloCitySlot} from "./axolotl-civilisation-expansion.mjs?v=production-cap-1";
import {mountEmpireUi} from "./axolotl-civilisation-empire-ui.mjs?v=dungeon-hero-1";
import {applyAgeTwoQuest,isDungeonQuest,recordDungeonClears} from "./axolotl-civilisation-age-two-quests.mjs?v=dungeon-hero-1";
import {MAX_STORAGE,creditQuestResources} from "./axolotl-civilisation-storage.mjs?v=production-cap-1";
import {achievementRows} from "./axolotl-civilisation-achievements.mjs?v=production-cap-1";
import {starterQuestResources,nextStarterQuest,dailyQuests,watchQuestEvents,questEvents} from "./axolotl-civilisation-quests.mjs?v=production-cap-1";
import {addPrestige} from "./axolotl-civilisation-prestige.mjs";
import {worldCity,worldDistance,terrainAt,legacyTerrainAt,legacyResourceTile,WORLD_SIZE} from "./axolotl-civilisation-world-map.mjs?v=production-cap-1";
import {cityWorldId,worldPointForCityId,parseMapCoordinates} from "./axolotl-civilisation-world-navigation.mjs?v=production-cap-1";
import {conquestCheck,conquestSlot,inheritBarbarianCity} from "./axolotl-civilisation-conquest.mjs?v=dungeon-hero-1";
import {battleTile} from "./axolotl-civilisation-world-map.mjs?v=production-cap-1";
import {BUILDER_SCRIPT} from "./axolotl-civilisation-build-requirements.mjs";
import {FIELD_INFO,plotQuote} from "./axolotl-civilisation-fields.mjs?v=production-cap-1";
import {cityResourceTotal,cityResourceRate} from "./axolotl-civilisation-resource-display.mjs?v=1";
import {mountCityQueues,selectedCityShipments} from "./axolotl-civilisation-queues.mjs?v=dungeon-hero-1";
import {mountHomeArmy} from "./axolotl-civilisation-home-army.mjs?v=production-cap-1";
import {mountFields} from "./axolotl-civilisation-fields-ui.mjs?v=production-cap-1";
import {setFieldProduction} from "./axolotl-civilisation-fields.mjs?v=production-cap-1";
import {healTroops} from "./axolotl-civilisation-hospital.mjs?v=production-cap-1";
import {mountHospital} from "./axolotl-civilisation-hospital-ui.mjs?v=production-cap-1";
import {mountCampaignStandings} from "./axolotl-civilisation-campaign-standings.mjs?v=1";
import {mountVerifiedRankings} from "./axolotl-civilisation-verified-rankings.mjs?v=city-privacy-1";

import {createCitySprite,cityTier} from "./axolotl-civilisation-city-art.mjs";
import {investHeroPoint,innLevel} from "./axolotl-civilisation-heroes.mjs";
import {TOWN_HALL_MAX,townHallLevel,fieldsUsed,fieldsAllowed,hallRequirements,productionPercent} from "./axolotl-civilisation-town-hall.mjs?v=field-cap-1";
import {mountTavern} from "./axolotl-civilisation-heroes-ui.mjs?v=facility-page-1";
import {hireHero, innRecruitChoices,assignHero,heroCapacity,mayorId,mayorStat,canLeadArmy,heroStats,awardHeroBattleXp,HEROES} from "./axolotl-civilisation-heroes.mjs?v=attack-commanders-1";
import {mountShop} from "./axolotl-civilisation-shop-ui.mjs?v=production-cap-1";
import {applyPortableCampaignReceipt,mountPortableCampaignItem,normalizePortableCampaignReceipts,awardSoloStoreItem,SOLO_STORE_ITEMS} from "./axolotl-civilisation-portable-shop.mjs?v=production-cap-1";
import {mountSoloInventory,soloInventoryOptions,applySoloInventoryItem} from "./axolotl-civilisation-solo-inventory.mjs?v=production-cap-1";
import {ITEMS} from "./axolotl-civilisation-shop-core.mjs?v=production-cap-1";
import {MARKET_ORDER_CAP,restoreMarketplace,marketplaceOffers,marketplaceLevel,quoteMarketplaceOrder,placeMarketplaceOrder,finishMarketplaceOrders,finishMarketplaceOrderNow} from "./axolotl-civilisation-marketplace.mjs?v=production-cap-1";
import {mountMarketplace} from "./axolotl-civilisation-marketplace-ui.mjs?v=production-cap-1";
import {restorePrizeWheel,spinPrizeWheel,WHEEL_PRIZES,WHEEL_PAID_CAP} from "./axolotl-civilisation-prize-wheel.mjs?v=production-cap-1";
import {mountPrizeWheel} from "./axolotl-civilisation-wheel-ui.mjs?v=solo-star-catalog-1";
import {normalizeRelief,reliefOriginMatches,reliefSpeed,reliefTargets,quoteReliefAid,sendReliefAid,advanceReliefAid} from "./axolotl-civilisation-relief.mjs?v=production-cap-1";
import {firestoreWalletReader} from "./axolotl-civilisation-wallet.mjs";
import {timedJobDuration} from "./axolotl-civilisation-shop-core.mjs?v=production-cap-1";
import {mountResearchTree,buildExtraTrees,mountResearchPrerequisites} from "./axolotl-civilisation-tree.mjs?v=production-cap-1";
import {TECH, techRequirements, researchRequirementLabel, techMaxLevel, techMultiplier, landLimit, landPurchaseGain, techPointRate, techUnlocked, researchQuote, researchMillis, canResearch, startResearch, canAcquireLand, acquireLand, durationLabel, LAND_PURCHASE_GOLD} from "./axolotl-civilisation-tech.mjs?v=production-cap-1";
import {createVillageSaves, firestoreVillageStore, SAVE_KEY} from "./axolotl-civilisation-saves.mjs?v=production-cap-1";
import {armyUpkeep,upkeepLabel,TROOPS,TROOP_BY_ID,TROOP_MAX,troopStats,dismissTroops} from "./axolotl-civilisation-training.mjs?v=production-cap-1";
import {mountMilitary} from "./axolotl-civilisation-military.mjs?v=production-cap-1";
import {mountExpeditions} from "./axolotl-civilisation-expeditions-ui.mjs?v=dungeon-hero-1";
import {FORTS} from "./axolotl-civilisation-battle.mjs?v=production-cap-1";
import {lootCapacity,splitLoot,marchCapacity,MARCH_MS,barbarianCityStatus,restoreExpeditions,dispatchDungeon,nearestDungeonSite,dispatchResourceExpedition,resourceExpeditionQuote,startFort,fortQuote,usedWallSpace,wallSpace,wallDurability,wallLevel} from "./axolotl-civilisation-expeditions.mjs?v=dungeon-hero-1";
import {mountController} from "./axolotl-civilisation-controller.mjs?v=dungeon-hero-1";

import {CITY_CATALOG,cityPlot,firstCityPlot,cityLevel} from "./axolotl-civilisation-city-plots.mjs?v=market-wheel-1";
import {mountFacilityControls} from "./axolotl-civilisation-facility-controls.mjs?v=1";
import {mountTownPlanner} from "./axolotl-civilisation-planner-ui.mjs?v=facility-page-1";
import {mountPlotInspector} from "./axolotl-civilisation-plot-inspector.mjs?v=production-cap-1";
import {targetLoyalty} from "./axolotl-civilisation-loyalty.mjs?v=city-administration-2";
import {setTownPlan,startCityBuilding,cityBuildQuote,resourceCap, capacityForStorehouses, BUILDINGS, owned, restoreCivilisation, advanceCivilisation, grossProductionRate, resourceRates, goldTaxPerHour, freePopulation, populationLimit, effectivePopulationLimit, nextPopulationBatch, buildingQuote, canBuild, gather, startBuilding, assignWorker, workerLimit, setTaxRate, serializeCivilisation, startTraining, constructionMillis, startFieldUpgrade, canUpgradeField,buildingTeardownQuote,startBuildingDowngrade,destroyCityBuilding} from "./axolotl-civilisation-core.mjs?v=dungeon-hero-1";
export * from "./axolotl-civilisation-core.mjs?v=dungeon-hero-1";
import {NORMAL_SOLO_AUTHORITY,resolveNormalSolo} from "./axolotl-civilisation-rank-cutover.mjs?v=normal-prestige-1";
import {useFirebaseSolo,firebaseSoloAccess,firebaseSoloUser,firebaseSoloSession,memorySoloStorage} from "./axolotl-civilisation-firebase-session.mjs?v=dungeon-hero-1";

export function mountCivilisation(root, getStorage = () => globalThis.localStorage, realNow = Date.now, accountSession = null) {
  let saved;
  try { saved = JSON.parse(getStorage().getItem(SAVE_KEY+":fresh-solo")??getStorage().getItem(SAVE_KEY)); } catch { /* Fresh or private session. */ }
  const fileMode=!!root.hasAttribute?.("data-solo-campaign");
  let campaign=null;
  if(fileMode){
    if(accountSession)campaign=structuredClone(accountSession.loaded.snapshot);
    else{
      try{const storage=getStorage();campaign=repairFreshSoloPlan(storage,currentCampaign(storage));}catch{}
      campaign??=freshCampaign("normal",realNow());
    }
    campaign.id??=globalThis.crypto?.randomUUID?.()??("solo-"+realNow());
    migrateSharedResearch(campaign);
    saved=campaign.capital;
  }
  const wallNow=()=>fileMode?Math.max(realNow(),campaign.savedAt,campaign.clock?.pausedAt??0):realNow();
  const now=()=>soloGameTime(campaign?.clock,wallNow());
  const paused=()=>soloPaused(campaign?.clock);
  const eventDate=gameAt=>soloWallTime(campaign?.clock,gameAt);
  let state = restoreCivilisation(saved, now(),{upgradeAcademy:true,soloLoyalty:fileMode,sharedResearch:fileMode,classicHousing:fileMode,classicResources:fileMode,fastSolo:fileMode});
  let buildWake = null, buildDeadline = null;
  for (const toggle of root.querySelectorAll("[data-resource-toggle]")) {
    const panel=root.querySelector("#"+toggle.getAttribute("aria-controls"));
    if(!panel)continue;
    const key="ptg:civilisation:resource-panel:"+toggle.dataset.resourceToggle;
    const setExpanded=expanded=>{
      panel.hidden=!expanded;
      toggle.setAttribute("aria-expanded",String(expanded));
    };
    try {setExpanded(getStorage().getItem(key)!=="closed");} catch {setExpanded(true);}
    toggle.addEventListener("click",()=>{
      const expanded=panel.hidden;
      setExpanded(expanded);
      try {getStorage().setItem(key,expanded?"open":"closed");} catch { /* No storage. */ }
    });
  }
  const byData = (selector, key) => new Map([...root.querySelectorAll(selector)]
    .filter(el => el.dataset[key]).map(el => [el.dataset[key], el]));
  const buttons = byData("[data-gather]", "gather");
  const counters = byData("[data-resource]", "resource");
  const rates = byData("[data-rate]", "rate");
  const fields = byData("[data-village]", "village");
  const builds = byData("[data-build]", "build");
  const quotes = byData("[data-quote]", "quote");
  const buildInfo = byData("[data-build-info]", "buildInfo");
  const workerFields = byData("[data-workers]", "workers");
  const jobs = [...root.querySelectorAll("[data-worker-job]")].filter(el => el.dataset.workerJob);
  const productionSliders=byData("[data-production-limit]","productionLimit");
  const productionValues=byData("[data-production-value]","productionValue");
  const fieldCounts=[...root.querySelectorAll("[data-field-count]")];
  const townArt=root.querySelector("[data-town-art]");
  const townLevel=root.querySelector("[data-town-hall-level]"), townNext=root.querySelector("[data-town-next]");
  const tax = root.querySelector?.("#civ-tax");
  const hallLoyalty=root.querySelector("[data-hall-loyalty-actions]");
  const levyResource=hallLoyalty?.querySelector("[data-levy-resource]");
  const levyButton=hallLoyalty?.querySelector("[data-levy]");
  const comfortButton=hallLoyalty?.querySelector("[data-comfort]");
  const loyaltyNote=hallLoyalty?.querySelector("[data-hall-loyalty-status]");
  const loyaltyOptions=()=>({resource:levyResource?.value,populationLimit:populationLimit(state),resourceCapacity:resourceCap(state,levyResource?.value??"gold")});
  if(hallLoyalty)hallLoyalty.hidden=!fileMode;
  const performLoyalty=kind=>action(at=>fileMode&&Boolean(applyCityLoyaltyAction(state,kind,at,loyaltyOptions())));
  levyResource?.addEventListener("change",()=>render(now()));
  levyButton?.addEventListener("click",()=>performLoyalty("levy"));
  comfortButton?.addEventListener("click",()=>performLoyalty("comfort"));
  const saveButton = root.querySelector?.("#civ-save");
  const loadButton = root.querySelector?.("#civ-load-cloud");
  const saveStatus = root.querySelector?.("#civ-save-status");
  const tabGroups = [...root.querySelectorAll("[data-civ-tabs]")].filter(group => group.querySelectorAll);
  buildExtraTrees(root,TECH,techRequirements);
  const techRank = byData("[data-tech-rank]", "techRank");
  const techButtons = byData("[data-tech]", "tech");
  const techInfo = byData("[data-tech-info]", "techInfo");
  const techLabel = byData("[data-tech-label]", "techLabel");
  const storageSummary = root.querySelector("#storage-panel [data-storage-summary]");
  const landButton = root.querySelector?.("#civ-acquire-land");
  mountResearchPrerequisites(root,()=>state);
  const trees = [...root.querySelectorAll("[data-tech-viewport]")].map(viewport=>mountResearchTree(viewport.parentElement));
  const recruitScope=()=>saves.deviceKey()+":city:"+realm.active;
  const recruitChoices=time=>innRecruitChoices(state,time,recruitScope(),id=>isMayorHeld(campaign,cityId(currentPlace()),id));
  const awayOnAttack=id=>!!id&&ownRivalMarch()?.hero===id;
  const tavern = mountTavern(root,{
    away:awayOnAttack,
    displayHeroName:id=>fileMode?recruitedMayorName(campaign,cityId(currentPlace()),id):null,
    recruitScope,recruitChoices:fileMode?recruitChoices:null,
    hire:id=>action(time=>{
      const place=cityId(currentPlace());
      if(fileMode&&!recruitChoices(time).includes(id))return false;
      const hired=hireHero(state,id,recruitScope(),{rotating:fileMode});
      if(hired&&fileMode)recordHeroLoyaltyRecruit(loyaltyRecords(place,true),id);
      return hired;
    }),
    loyalty:id=>fileMode?heroLoyaltyRewardQuote(state,loyaltyRecords(cityId(currentPlace())),id,now(),{away:awayOnAttack(id)}):null,
    reward:id=>action(at=>fileMode&&rewardHeroLoyalty(state,loyaltyRecords(cityId(currentPlace()),true),id,at,{away:awayOnAttack(id)}).allowed),
    assign:(id,role)=>action(()=>!awayOnAttack(id)&&assignHero(state,id,role)),
    invest:(id,attribute)=>action(()=>!awayOnAttack(id)&&investHeroPoint(state,id,attribute)),
  });
  const hospital=mountHospital(root,{heal:(id,n)=>action(()=>healTroops(state,id,n))});
  const military = mountMilitary(root,{
    dismiss:fileMode?(id,quantity)=>action(()=>dismissTroops(state,id,quantity)):null,
    state:()=>state, free:()=>freePopulation(state), busy:()=>saves.isLoading() || saves.isShopBusy(),
    train:(id,qty,target)=>action(time=>{
      const before=state.troops[id], started=startTraining(state,id,qty,target,time);
      if(started&&fileMode&&state.troops[id]>before)recordDaily(realm,{train:1},eventDate(time));
      return started;
    }),
  });
  const text = (el, value) => { if (el && el.textContent !== value) el.textContent = value; };
  const disable = (el, disabled) => { if (el && el.disabled !== disabled) el.disabled = disabled; };
  const displayNum = value => value.toLocaleString("en-US", {maximumFractionDigits: 2});
  function setTab(tabs, active, focus = false) {
    for (const tab of tabs) {
      const selected = active === tab;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    for (const tab of tabs) {
      const panel = root.querySelector("#" + tab.getAttribute("aria-controls"));
      if (panel) panel.hidden = tab !== active;
    }
    if (focus) active.focus();
  }
  for (const group of tabGroups) {
    const tabs = [...group.querySelectorAll('[role="tab"]')];
    for (const [index, tab] of tabs.entries()) {
      tab.addEventListener("click", () => setTab(tabs, tab));
    tab.addEventListener("keydown", event => {
      const delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1
        : delta ? (index + delta + tabs.length) % tabs.length : null;
      if (next === null) return;
      event.preventDefault();
      setTab(tabs, tabs[next], true);
      });
    }
  }
  let shop;

  let realmKey=null, realm=restoreEmpire(campaign?.empire,{solo:fileMode}), capitalRaw=saved, empireNotice="";
  const soloReportPrefix=campaign?"ptg:civilisation:reports:"+encodeURIComponent(campaign.id+":city:"):"";
  if(campaign?.reports){try{
    const storage=getStorage();
    for(const [key,value] of Object.entries(campaign.reports))if(key.startsWith(soloReportPrefix))storage.setItem(key,JSON.stringify(value));
  }catch{}}
  const priorCities=fileMode?[campaign.capital,...realm.cities.map(city=>city.state)]:[];
  if(fileMode)recordDungeonClears(realm,...priorCities);
  const hasLaunchedAttack=fileMode&&Object.values(campaign.rivalMarches??{}).some(march=>breaksSoloTruce(march?.kind));
  let ai=fileMode?restoreSoloAi(campaign.ai,campaign.difficulty,now(),{
    hasLaunchedAttack,hasReachedTownHall:priorCities.some(city=>city&&townHallLevel(city)>=5),
  }):null;
  if(ai&&campaign.gameOver)ai.gameOver=true;
  if(fileMode){
    if(campaign.settlement&&!Number.isSafeInteger(campaign.empire?.cityCapacity))campaign.settlement.legacyExpansion=true;
    const oldMap=campaign.worldVersion!==2;
    campaign.territory=restoreTerritoryHoldings(campaign.territory,{legacy:oldMap});
    if(oldMap&&campaign.settlement?.destination&&legacyTerrainAt(campaign.settlement.destination.worldX,campaign.settlement.destination.worldY)==="plains")
      campaign.settlement.destination.legacyTerrain=true;
    campaign.worldVersion=2;
    campaign.marketplaces=Object.fromEntries(Object.entries(campaign.marketplaces??{}).filter(([id])=>/^\d{1,16}$/.test(id))
      .map(([id,market])=>[id,restoreMarketplace(market,{cityKey:campaign.id+":"+id,now:0})]));
    campaign.marketReports=Object.fromEntries(Object.entries(campaign.marketReports??{}).filter(([id,items])=>/^\d{1,16}$/.test(id)&&Array.isArray(items)).map(([id,items])=>[id,items.slice(-50)]));
    campaign.prizeWheel=restorePrizeWheel(campaign.prizeWheel,localDay(wallNow()));
    campaign.reliefAid=normalizeRelief(campaign.reliefAid);
    campaign.cityTransfers=restoreCityTransfers(campaign.cityTransfers);
    campaign.abandoned=Object.fromEntries(Object.entries(campaign.abandoned??{}).flatMap(([key,row])=>{
      const record=restoreAbandonedRecord(row,now());return record?.id===key?[[key,record]]:[];
    }));
  }
  let fileHandle=null, fileBusy=false, lastLocalSave=-Infinity;
  let allianceUi=null;
  const modeText=()=>ai?SOLO_DIFFICULTIES[ai.difficulty].name:"";
  const defeat=root.querySelector("[data-solo-defeat]"), victory=root.querySelector("[data-solo-victory]");
  let victoryShown=!!campaign?.victory;
  const soloAlerts=()=>ai?.incoming??[];
  const empireEnabled=!!root.querySelector('[data-civ-view-panel="quests"]');
  const pack=s=>JSON.parse(JSON.stringify(serializeCivilisation(s)));
  const packNewCity=s=>{if(fileMode)applySharedResearch(s,campaign.sharedResearch);return pack(s);};
  const shopHome=()=>campaign?.home??shop?.meta()?.city??{x:16,y:16};
  const roster=()=>cityRoster(realm,shopHome());
  const currentPlace=()=>roster()[realm.active-1]??roster()[0];
  const mapCities=()=>roster().filter(city=>city.region===currentPlace().region).map(city=>({...city,level:city.ancient?ancientCity(city.ancient)?.level:townHallLevel(city.id===realm.active?state:city.state??capitalRaw)}));
  const isOwnCityTile=tile=>mapCities().some(city=>{const place=worldCity(city);return place.x===tile?.x&&place.y===tile?.y;});
  const totals=()=>empireTotals(realm,state,capitalRaw);
  const busy=()=>paused()||leavingCloud||firebaseSession?.blocked||firebaseSession?.failed||saves.isLoading()||saves.isShopBusy();
  const catchingUp=()=>!!ai&&now()-ai.updatedAt>15000;
  const cityId=cityWorldId;
  const lostSites=region=>(ai?.events??[]).filter(e=>e.type==="lost").flatMap(e=>{
    const point=worldPointForCityId(e.cityId);return point?.region===region?[{...e,...point}]:[];
  });
  let territoryRevision=0;
  function valleyFor(x,y,place=currentPlace(),time=now()){
    if(!ai||npcCityAt(ai,{region:place.region,x,y}))return null;
    const key=territoryKey(place.region,x,y), holding=campaign.territory[key];
    const profile=territoryTile(x,y,place,{now:time,cycleStartedAt:ai.startedAt,holding,seed:campaign.id});
    return profile?{...profile,holding,controlled:holding?.owner===cityId(place)}:null;
  }
  function updateValleyRates(city=state,place=currentPlace()){
    if(ai)city.territoryRates=territoryBonuses(campaign.territory,cityId(place));
    return city;
  }
  function valleyStamp(time){
    if(!ai)return "";
    return territoryRevision+":"+Math.floor((time-ai.startedAt)/TERRITORY_LEVEL_PERIOD_MS)+":"+
      Object.values(campaign.territory).filter(h=>h.owner===null).map(h=>Math.floor((time-h.vacatedAt)/TERRITORY_LEVEL_PERIOD_MS)).join(",");
  }
  const aiCities=()=>roster().map(city=>({...city,id:cityId(city),name:city.label,state:city.id===realm.active?state:city.id===1?capitalRaw:city.state}));
  const aiStats=()=>{
    const cities=aiCities(), stats=totals();
    return {...stats,embassyLevel:Math.max(0,...cities.map(c=>cityLevel(c.state??{},"embassy"))),cityCount:cities.length,troops:cities.reduce((sum,c)=>sum+Object.values(c.state?.troops??{}).reduce((n,x)=>n+x,0),0),
      attacksWon:campaign?.attacksWon??0};
  };
  function campaignSnapshot(view=realm){
    const capital=view.active===1?pack(state):capitalRaw;
    const empire=view.active>1?{...view,cities:view.cities.map(c=>c.id===view.active?{...c,state:pack(state)}:c)}:view;
    const reports={...campaign.reports};
    try{
      const bag=getStorage();
      for(let i=0;i<bag.length;i++){
        const key=bag.key(i);if(key?.startsWith(soloReportPrefix)){const raw=JSON.parse(bag.getItem(key));if(raw)reports[key]=raw;}
      }
    }catch{}
    return {...campaign,capital,empire,ai,reports,difficulty:ai.difficulty,gameOver:!!ai.gameOver,savedAt:wallNow()};
  }
  let switchingSoloTab=false, soloCloudOwner=null, soloCloudStore=null, soloCloudBusy=false;
  const accountSave=root.querySelector("[data-solo-account-save]");
  const accountStatus=root.querySelector("[data-solo-account-status]");
  let cloudSavedAt=0, cloudBlocked=false, leavingCloud=false, cloudTimer=null;
  const firebaseSession=accountSession?firebaseSoloSession({...accountSession,onStatus:status=>{
    const labels={dirty:"Changes waiting to save to Firebase.",saving:"Saving to Firebase…",saved:"Saved to Firebase.",retry:"Firebase save failed. Keep this tab open and use Save to Firebase to retry.",conflict:"Another session or account change blocked saving. No Firebase save was overwritten."};
    text(accountStatus,labels[status]);text(root.querySelector("[data-paused-status]"),labels[status]);text(root.querySelector("[data-solo-defeat-status]"),labels[status]);
  }}):null;
  function queueFirebase(view,immediate){
    if(!firebaseSession.queue(structuredClone(campaignSnapshot(view))))return false;
    if(immediate){clearTimeout(cloudTimer);cloudTimer=setTimeout(()=>void firebaseSession.save(),300);}
    return true;
  }
  async function saveSoloAccount(interactive=false,initialize=false){
    if(firebaseSession){
      clearTimeout(cloudTimer);
      if(interactive&&!firebaseSession.pending&&!queueFirebase(realm,false))return false;
      return firebaseSession.save();
    }
    const owner=soloCloudOwner, store=soloCloudStore;
    if(!owner||!store||soloCloudBusy||switchingSoloTab||!campaign?.id)return false;
    let rev=soloCloudBinding(globalThis.sessionStorage,owner.uid,campaign.id);
    if(!interactive&&!initialize&&(rev===null||cloudBlocked||wallNow()-cloudSavedAt<60_000||lastLocalSave<=cloudSavedAt))return false;
    soloCloudBusy=true;accountSave.disabled=true;
    if(interactive)text(accountStatus,"Saving to Firebase…");
    try{
      if(interactive||initialize){
        const current=await store.head(owner.uid);
        if(owner!==soloCloudOwner||switchingSoloTab)return false;
        if(current&&initialize){
          text(accountStatus,"An account save already exists. Use Save to Firebase to replace it, or continue it from Solo Menu.");
          return false;
        }
        if(current&&current.revision!==rev&&!globalThis.confirm("Replace the Firebase backup with this browser’s current city? You can continue the existing Firebase backup from Solo Menu instead.")){
          text(accountStatus,"Firebase backup unchanged.");return false;
        }
        rev=current?.revision??0;
      }
      if(rev===null)return false;
      const snapshot=campaignSnapshot();
      const saved=await store.save(owner.uid,snapshot,rev);
      if(owner!==soloCloudOwner||switchingSoloTab)return false;
      bindSoloCloud(globalThis.sessionStorage,owner.uid,campaign.id,saved.revision);
      cloudSavedAt=snapshot.savedAt;cloudBlocked=false;
      text(accountStatus,"Saved to Firebase. Continue on another device from Solo Menu.");
      return true;
    }catch(e){
      if(owner===soloCloudOwner){
        if(e?.code==="solo-cloud-conflict")cloudBlocked=true;
        text(accountStatus,cloudBlocked?"A newer Firebase save exists. No backup was overwritten.":"Firebase unavailable. Your browser copy is unchanged.");
      }
      return false;
    }finally{soloCloudBusy=false;accountSave.disabled=!soloCloudOwner;}
  }
  const truceEndedInAnotherTab=latest=>soloProtectionActive(ai)&&
    ["townHall","attack"].includes(latest?.ai?.protectionEndedBy)&&Number.isSafeInteger(latest?.ai?.protectionEndedAt);
  const shopReceiptIds=value=>normalizePortableCampaignReceipts(value?.portableShopReceipts??value?.builderScriptReceipts);
  const hasNewShopReceipts=(current,next)=>{
    const ids=new Set(shopReceiptIds(current));
    return shopReceiptIds(next).some(id=>!ids.has(id));
  };
  function retainCampaign(force=false,view=realm){
    if(switchingSoloTab)return false;
    const time=wallNow();
    if(!force&&time-lastLocalSave<(firebaseSession?30_000:3000))return true;
    if(firebaseSession){
      if(!queueFirebase(view,force))return false;
      lastLocalSave=time;return true;
    }
    try{
      const storage=getStorage(), latest=JSON.parse(storage.getItem(SOLO_CONTINUE)??"null");
      const newDungeonClaim=Array.isArray(latest?.empire?.claims)&&
        latest.empire.claims.some(id=>isDungeonQuest(id)&&!realm.claims.includes(id));
      // Never autosave over a paid receipt, a truce ending, or a dungeon reward from another tab.
      if(latest?.id===campaign.id&&(hasNewShopReceipts(view,latest.empire)||truceEndedInAnotherTab(latest)||newDungeonClaim||(latest.prizeWheel?.sequence??0)>(campaign.prizeWheel?.sequence??0))){
        switchingSoloTab=true;globalThis.location.reload();return false;
      }
      if(latest?.id&&latest.id!==campaign.id){switchingSoloTab=true;globalThis.location.reload();return false;}
      writeSoloContinue(storage,SOLO_CONTINUE,campaignSnapshot(view));lastLocalSave=time;return true;
    }
    catch{empireNotice="This browser couldn't keep Continue. Use Save Game to keep a file.";return false;}
  }
  function loyaltyRecords(id,create=false){
    if(!campaign)return {};
    const key=String(id);
    if(!create)return campaign.heroLoyalty?.[key]??{};
    return ((campaign.heroLoyalty??={})[key]??={});
  }
  const ownedParty=place=>({kind:"player",id:cityId(place),name:place.label});
  const npcParty=(id,name,barbarian=false)=>({kind:barbarian?"barbarian":"rival",id,name});
  function updatePrisonCity(id,at,apply){
    const place=roster().find(slot=>String(cityId(slot))===String(id));
    if(!place)return null;
    const city=place.id===realm.active?state:restoreCivilisation(place.id===1?capitalRaw:place.state,at,{upgradeAcademy:true,soloLoyalty:fileMode,sharedResearch:fileMode,classicHousing:fileMode,classicResources:fileMode,fastSolo:fileMode});
    const changed=apply(city,place);
    if(changed&&place.id!==realm.active){if(place.id===1)capitalRaw=pack(city);else realm.cities[place.id-2].state=pack(city);}
    return changed;
  }
  function returnCaptiveHero(row){
    const capital=roster()[0], at=now();
    if(updatePrisonCity(row.defender.id,at,city=>restoreCapturedHero(row,city)))return true;
    const next=capital?cityId(capital):null;
    if(!next||!updatePrisonCity(next,at,city=>restoreCapturedHero(row,city)))return false;
    const source=loyaltyRecords(row.defender.id)[row.mayor.id];
    if(source)loyaltyRecords(next,true)[row.mayor.id]={...source};
    return true;
  }
  function resolveCityMayors(attacker,defender,won,attackingSurvivors,defendingSurvivors,wallRemaining,at,kind="attack",defenderState=null){
    if(!fileMode||!won)return {detail:"",facts:[]};
    const info={mode:"solo",kind,won,attackingSurvivors,defendingSurvivors,wallRemaining,at,attacker,defender,defenderState};
    const rescued=rescueMayors(campaign,{...info,kind:"attack",returnHero:returnCaptiveHero});
    const officer=defenderState?mayorId(defenderState):null;
    const captive=captureCityMayor(campaign,{...info,loyalty:officer?heroLoyalty(loyaltyRecords(defender.id),officer):undefined});
    const notes=[...rescued,...(captive?[captive]:[])].map(mayorCaptureSummary);
    return {detail:notes.join(" "),facts:notes.map(value=>({label:"Mayor",value}))};
  }
  function processMayorTransfers(at){
    if(!campaign.mayorCaptives?.some(row=>row.status==="recruiting"&&row.recruitAt<=at||row.returnPending))return false;
    const recruited=advanceMayorCaptives(campaign,at,row=>updatePrisonCity(row.attacker.id,at,city=>
      recruitCapturedMayor(row,city,row.attacker.id,{heroAllowed:id=>!isMayorHeld(campaign,row.attacker.id,id)})));
    const returned=returnRescuedHeroes(campaign,returnCaptiveHero);
    if(recruited.length){
      for(const row of recruited)recordHeroLoyaltyRecruit(loyaltyRecords(row.recruited.cityId,true),row.recruited.heroId,{captured:true});
      empireNotice=recruited.map(mayorCaptureSummary).join(" ");
    }
    return recruited.length>0||returned>0;
  }
  let scoutCasualties=false;
  function resolveNpcScout(order,target){
    const slot=roster().find(c=>String(cityId(c))===String(target.id));
    if(!slot)return null;
    const city=slot.id===realm.active?state:restoreCivilisation(slot.id===1?capitalRaw:slot.state,order.arrivesAt,{upgradeAcademy:true,soloLoyalty:fileMode,sharedResearch:fileMode,classicHousing:fileMode,classicResources:fileMode,fastSolo:fileMode});
    if(slot.id===realm.active)advanceCity(order.arrivesAt);
    else advanceCivilisation(updateValleyRates(city,slot),order.arrivesAt,{unlimitedOffline:true});
    const rival=ai.rivals.find(row=>row.id===order.attacker);
    const result=resolveScouting({attackers:order.troops,defenders:city.troops,
      attackerInformatics:Math.min(10,Math.floor((rival?.tier??1)/2)),classic:true,gatesOpen:city.gatesOpen!==false,
      details:{wallHp:wallDurability(city),forts:city.expeditions.forts,tech:city.techLevels},
      attackerTech:rival?soloRivalDefense(ai,rival.id,{at:order.arrivesAt})?.tech:{},defenderTech:city.techLevels,defenderHeroAttack:mayorStat(city,"attack")});
    if(!result)return null;
    if(result.defenderLosses>0){
      city.troops.scout=result.defenderSurvivors;scoutCasualties=true;
      if(slot.id!==realm.active){if(slot.id===1)capitalRaw=pack(city);else realm.cities[slot.id-2].state=pack(city);}
    }
    const defense=result.defenseReport;
    return {enemyLosses:defense.eliminated,enemyWiped:result.attackerSurvivors===0,
      intel:result.attackReport.intel,wallLevel:wallLevel(city),
      facts:[{label:"Enemy Scouts sent",value:displayNum(defense.sent)},
        {label:"Enemy Scouts eliminated",value:displayNum(defense.eliminated)},
        {label:"Enemy Scouts escaped",value:displayNum(result.attackerSurvivors)},
        {label:"Your Scout losses",value:displayNum(defense.lost)}]};
  }
  const battleLosses=(before,after)=>Object.fromEntries(Object.entries(before??{}).flatMap(([id,count])=>{
    const lost=Math.max(0,count-(after?.[id]??0));return lost?[[id,lost]]:[];
  }));
  const defeatedCount=(before,battle)=>Object.values(battleLosses(before,battle.defenders)).reduce((n,count)=>n+count,0);
  const armyFact=roster=>Object.entries(roster??{}).filter(([id,n])=>n>0&&TROOP_BY_ID[id]).map(([id,n])=>
    TROOP_BY_ID[id].name+" "+displayNum(n)).join(", ")||"None";
  function attackIntelFacts(before,battle,own){
    return [{label:"Your losses",value:armyFact(battleLosses(own,battle.attackers))},
      ...(attackReportHasIntel(before,battle.defenders)?[
        {label:"Defenders at start",value:armyFact(before)},
        {label:"Defenders remaining",value:armyFact(battle.defenders)}
      ]:[{label:"Enemy intelligence",value:"Withheld: fewer than 10% of defending troops defeated."}])];
  }
  function resolveNpcRaid(order,target){
    const slot=roster().find(c=>cityId(c)===target.id);
    if(!slot)return {won:false};
    const city=slot.id===realm.active?state:restoreCivilisation(slot.id===1?capitalRaw:slot.state,order.arrivesAt,{upgradeAcademy:true,soloLoyalty:fileMode,sharedResearch:fileMode,classicHousing:fileMode,classicResources:fileMode,fastSolo:fileMode});
    if(slot.id===realm.active)advanceCity(order.arrivesAt);else advanceCivilisation(updateValleyRates(city,slot),order.arrivesAt,{unlimitedOffline:true});
    const support=order.support??{}, home={...city.troops};
    const gatesOpen=city.gatesOpen!==false;
    const defenders=Object.fromEntries(Object.entries(home).map(([id,n])=>[id,gatesOpen?n+(support[id]??0):0]));
    const battle=resolveDungeonBattle({attackers:order.troops,defenders,defenderTech:city.techLevels,wallHp:wallDurability(city),forts:city.expeditions.forts,
      classic:true,defenseWallLevel:wallLevel(city),defenderHeroAttack:mayorStat(city,"attack")});
    city.expeditions.forts=battle.forts;
    const lost={};
    for(const [id,n] of Object.entries(home)){
      const survivors=battle.defenders[id]??0;
      const own=gatesOpen?Math.min(n,Math.ceil(survivors*n/Math.max(1,defenders[id]))):n;
      city.troops[id]=own;if(n>own)lost[id]=n-own;
    }
    if(city.hospital)admitWounded(city,splitCasualties(city,lost,recoveryPercent({defending:true})).wounded);
    let loot=0;
    const lootByResource={food:0,wood:0,stone:0,iron:0,gold:0};
    if(battle.won){
      const carry=lootCapacity({techLevels:{}},battle.attackers);
      // Settle to hundredths once, retaining the existing Solo difficulty's raid share.
      const raidStock=Object.fromEntries(["food","wood","stone","iron","gold"].map(id=>[id,Math.floor(Math.round(city.resources[id]*100)*12/100)]));
      const cargo=splitLoot(raidStock,carry*100);
      if(city.loyalty)applyCityRaidGrievance(city.loyalty);
      const officer=mayorId(city);
      if(officer)resolveHeroLoyaltyBattle(loyaltyRecords(target.id,true),officer,{won:false,at:order.arrivesAt});
      for(const resource of ["wood","stone","iron","gold","food"]){
        const amount=(cargo[resource]??0)/100;
        city.resources[resource]=Math.round((city.resources[resource]-amount)*100)/100;loot+=amount;
        lootByResource[resource]=amount;
      }
    }
    adjustSoloRivalHonor(ai,order.attacker,honorDelta({pvp:true,won:battle.won,lost:battleLosses(order.troops,battle.attackers),defeated:lost}));
    const captured=resolveCityMayors(npcParty(order.attacker,order.attackerName),ownedParty(slot),battle.won,
      battle.attackers,battle.defenders,battle.wallHp,order.arrivesAt,order.kind,city);
    if(slot.id!==realm.active){if(slot.id===1)capitalRaw=pack(city);else realm.cities[slot.id-2].state=pack(city);}
    return {won:battle.won,lost,loot,lootByResource,rounds:battle.rounds,...captured,
      facts:[{label:"Enemy troops sent",value:armyFact(order.troops)},
        {label:"Enemy casualties",value:armyFact(battleLosses(order.troops,battle.attackers))},...(captured.facts??[])]};
  }
  function loseSoloCity(id,order){
    const owned=roster(), lost=owned.find(c=>cityId(c)===id);if(!lost)return;
    if(lost.ancient&&campaign.ancients)delete campaign.ancients[lost.ancient];
    for(const [key,holding] of Object.entries(campaign.territory))if(holding.owner===id){campaign.territory[key]={...holding,owner:null,vacatedAt:order?.arrivesAt??now()};territoryRevision++;}
    if(owned.length===1){ai.gameOver=true;return;}
    const previous=realm.active, remaining=owned.filter(c=>c.id!==lost.id);
    const snapshot=pack(state);
    const field=c=>c.id===previous?snapshot:c.id===1?capitalRaw:c.state;
    const nextCapital=remaining[0];capitalRaw=field(nextCapital);
    if(lost.id===1)campaign.home={x:nextCapital.x,y:nextCapital.y,region:nextCapital.region,...(nextCapital.worldX!=null?{worldX:nextCapital.worldX,worldY:nextCapital.worldY,npc:nextCapital.npc,ancient:nextCapital.ancient,settlement:nextCapital.settlement,plainLevel:nextCapital.plainLevel}:{})};
    const seen={};remaining.forEach((c,i)=>{if(realm.seen[c.id])seen[i+1]=realm.seen[c.id];});
    const active=Math.max(1,remaining.findIndex(c=>c.id===previous)+1);
    realm={...realm,active,seen,cities:remaining.slice(1).map((c,i)=>({...c,id:i+2,label:"City "+(i+2),state:field(c)}))};
    state=restoreCivilisation(active===1?capitalRaw:realm.cities[active-2].state,now(),{upgradeAcademy:true,soloLoyalty:fileMode,sharedResearch:fileMode,classicHousing:fileMode,classicResources:fileMode,fastSolo:fileMode});
    updateValleyRates();
    hall.resetCity?.();
  }
  function rivalPlaces(){
    if(!ai)return [];
    const currentRegion=currentPlace().region;
    return [
      ...Object.values(campaign.abandoned).filter(row=>row.region===currentRegion&&!row.captured&&!npcCityAt(ai,row)).map(row=>({...row,tier:row.level,relation:"barbarian"})),
      ...npcCities(ai,currentRegion).map(site=>({...site,relation:soloRivalRelation(ai,ai.rivals.find(r=>r.id===site.ownerId))})),
      ...(currentRegion===1?ANCIENT_CITIES.filter(s=>!npcCityAt(ai,{...s,region:1})).map(s=>({...s,tier:s.level})):[]),
      ...lostSites(currentRegion).filter(e=>!npcCityAt(ai,e)&&!Object.values(campaign.abandoned).some(a=>!a.captured&&a.region===e.region&&a.x===e.x&&a.y===e.y)).map(e=>({
        id:"occupied-"+e.cityId,name:e.attackerName+" Outpost",relation:soloRivalRelation(ai,ai.rivals.find(r=>r.name===e.attackerName)),
        tier:townHallLevel(state),prestige:ai.rivals.find(r=>r.name===e.attackerName)?.prestige??0,
        honor:ai.rivals.find(r=>r.name===e.attackerName)?.honor??0,x:e.x,y:e.y,
      })),
    ];
  }
  const occupiedPlaces=()=>[...roster(),...rivalPlaces().map(r=>({...r,kind:"rival-city",region:currentPlace().region}))];
  const ownSettlement=()=>campaign?.settlement?.origin===cityId(currentPlace())?campaign.settlement:null;
  function quoteSettlement(target){
    if(!ai||ai.gameOver)return null;
    return settlementQuote({state,empire:realm,totals:totals(),roster:occupiedPlaces(),place:currentPlace(),target,
      busy:busy()||catchingUp()||!!ownRivalMarch()||!!campaign.settlement,chargeFood:true});
  }
  function sendSettlement(target){
    return action(time=>{
      const q=quoteSettlement(target);
      if(!reserveSettlement(state,q))return false;
      const s=q.settlement;
      campaign.settlement={origin:cityId(currentPlace()),destination:s,kind:"settlement",name:"Plains settlement",level:1,
        troops:q.troops,foodSpent:q.foodCost,suppliesVersion:q.suppliesVersion,travelMs:q.travelMs,route:{fromX:q.from.x,fromY:q.from.y,toX:s.worldX,toY:s.worldY},arrivesAt:time+q.travelMs};
      empireNotice="250 Workers are marching to establish a city.";
      return true;
    });
  }
  function runSettlement(time){
    const order=campaign.settlement;
    if(!order||!Number.isSafeInteger(order.arrivesAt)||(order.returnsAt??order.arrivesAt)>time)return false;
    campaign.settlement=null;
    const origin=roster().find(c=>cityId(c)===order.origin);
    if(!origin){empireNotice="The settling party was lost when its home city fell.";return true;}
    if(order.recalledAt!==undefined){
      returnSettlers(origin,order,time);
      empireNotice="Recalled Workers and unused supplies are back home.";return true;
    }
    const target=order.destination, at=order.arrivesAt;
    const rivalTiles=[
      ...npcCities(ai,origin.region),
      ...(origin.region===1?ANCIENT_CITIES.map(r=>({...r,kind:"rival-city",region:1})):[]),
      ...lostSites(origin.region).map(e=>({
        kind:"rival-city",region:origin.region,x:e.x,y:e.y,
      })),
    ];
    for(const row of Object.values(campaign.abandoned))if(row.region===origin.region&&!row.captured)rivalTiles.push({...row,kind:"rival-city"});
    const site=settlementSite({roster:[...roster(),...rivalTiles],place:origin,target});
    if(site)site.plainLevel=target.legacyTerrain?(target.plainLevel??legacyResourceTile(site.worldX,site.worldY,origin)?.level??1):(valleyFor(site.worldX,site.worldY,origin,at)?.level??1);
    const fresh=restoreCivilisation(null,at,{upgradeAcademy:true,soloLoyalty:fileMode,sharedResearch:fileMode,classicHousing:fileMode,classicResources:fileMode,fastSolo:fileMode}), existing=cityState();
    stockFoundedCity(fresh,order.suppliesVersion);
    setTownPlan(fresh,existing.city?.plan?.hall!=null?existing.city.plan:{hall:3,roads:[]});
    const next=restoreEmpire(realm);
    // Complete a pre-update in-flight order under its original medal rules.
    const legacySlot=order.legacyExpansion===true&&next.cities.length+1===next.cityCapacity&&next.cityCapacity<12;
    if(legacySlot)delete next.cityCapacity;
    const newCity=site&&addEmpireCity(next,packNewCity(fresh),totals(),shopHome(),site);
    if(legacySlot)next.cityCapacity=soloCityCapacity(next);
    if(newCity){
      next.active=realm.active;realm=next;
      empireNotice=newCity.label+" founded on the Plains at "+site.worldX+", "+site.worldY+".";
    }else{
      returnSettlers(origin,order,time);
      empireNotice="The city site became unavailable. Workers and unused supplies were returned.";
    }
    return true;
  }
  function returnSettlers(origin,order,time){
    const city=origin.id===realm.active?state:restoreCivilisation(origin.id===1?capitalRaw:origin.state,time,{upgradeAcademy:true,soloLoyalty:fileMode,sharedResearch:fileMode,classicHousing:fileMode,classicResources:fileMode,fastSolo:fileMode});
    refundSettlement(city,order.foodSpent,order.suppliesVersion);
    if(origin.id!==realm.active){if(origin.id===1)capitalRaw=pack(city);else realm.cities[origin.id-2].state=pack(city);}
  }
  const ownRivalMarch=()=>campaign?.rivalMarches?.[cityId(currentPlace())];
  function rivalQuote(tile,troops){
    if(!ai||ai.gameOver||state.expeditions.march||ownRivalMarch()||ownSettlement())return null;
    const marker=rivalPlaces().find(r=>r.x===tile?.x&&r.y===tile?.y);
    const valley=tile?.kind==="resource"&&!marker?valleyFor(tile.x,tile.y):null;
    const target=marker?.id===tile?.id?marker:valley;
    if(!target||isOwnCityTile(tile))return null;
    if(valley&&(!valley.resource||valley.holding?.owner))return null;
    if(!valley&&!target.ownerId&&!ancientCity(target.id)&&!campaign.abandoned[target.id])return null;
    const units=TROOPS.filter(t=>troops[t.id]>0);
    if(!units.length||units.some(t=>!Number.isSafeInteger(troops[t.id])||troops[t.id]>(state.troops[t.id]??0)))return null;
    const quantity=units.reduce((n,t)=>n+troops[t.id],0);
    if(quantity>marchCapacity(state))return null;
    const origin=worldCity(currentPlace()), speed=Math.min(...units.map(t=>troopStats(state,t).speed));
    const travelMs=soloMarchMillis(state,Math.max(1000,Math.ceil(worldDistance(origin,tile)*2400/speed)*1000));
    return {travelMs,...quoteMarchFood(state,troops,travelMs),from:origin,quantity,kind:valley?"territory":ancientCity(tile.id)?"ancient":campaign.abandoned[tile.id]?"abandoned":"rival"};
  }
  function scoutTarget(tile,origin=currentPlace()){
    if(!tile?.id||roster().some(c=>c.region===origin.region&&worldCity(c).x===tile.x&&worldCity(c).y===tile.y))return null;
    const owner=npcCityAt(ai,{region:origin.region,x:tile.x,y:tile.y});
    if(owner)return owner.id===tile.id?{...owner,scoutKind:"rival"}:null;
    const barbarian=battleTile(tile.x,tile.y);
    if(barbarian?.kind==="barbarian"&&barbarian.id===tile.id)return {...barbarian,scoutKind:"barbarian"};
    const abandoned=campaign.abandoned?.[tile.id];
    if(abandoned&&!abandoned.captured&&abandoned.region===origin.region&&abandoned.x===tile.x&&abandoned.y===tile.y)
      return {...abandoned,scoutKind:"abandoned"};
    const valley=valleyFor(tile.x,tile.y,origin);
    if(valley&&!valley.holding?.owner&&tile.id==="r"+tile.x+"-"+tile.y)return {...valley,id:tile.id,scoutKind:"valley"};
    if(origin.region!==1)return null;
    const historic=ancientCity(tile.id);
    if(historic&&historic.x===tile.x&&historic.y===tile.y)return {...historic,scoutKind:"ancient"};
    return null;
  }
  function quoteScout(site,quantity){
    const target=scoutTarget(site), requirements=[], from=worldCity(currentPlace());
    const maxQty=Math.min(state.troops.scout??0,marchCapacity(state));
    if(!target)requirements.push("Choose an enemy city or an unoccupied valley.");
    if(busy()||catchingUp()||state.expeditions.march||ownRivalMarch()||ownSettlement())requirements.push("Finish the active order first.");
    if(!marchCapacity(state))requirements.push("Build a Rally Spot first.");
    if(!maxQty)requirements.push("Train Scouts before sending a mission.");
    else if(!Number.isSafeInteger(quantity)||quantity<1||quantity>maxQty)requirements.push("Choose between 1 and "+displayNum(maxQty)+" Scouts.");
    const speed=troopStats(state,TROOP_BY_ID.scout).speed;
    const travelMs=target?soloMarchMillis(state,Math.max(1000,Math.ceil(worldDistance(from,target)*2400/speed)*1000)):0;
    const food=Number.isSafeInteger(quantity)&&quantity>0&&quantity<=maxQty&&travelMs?quoteMarchFood(state,{scout:quantity},travelMs):{};
    if(food.foodAllowed===false)requirements.push("Need "+displayNum(food.foodShort)+" more Food for the trip.");
    return {allowed:!requirements.length,maxQty,travelMs,...food,requirements,reason:requirements[0]??"",target,from};
  }
  function sendScout(site,quantity){
    return action(at=>{
      const quote=quoteScout(site,quantity);
      if(!quote.allowed||!spendMarchFood(state,quote.foodCost??0))return false;
      const {target,from,travelMs}=quote;
      state.troops.scout-=quantity;
      (campaign.rivalMarches??={})[cityId(currentPlace())]={kind:"scout",target:target.id,name:site.label??target.name??"City",
        troops:{scout:quantity},level:site.level??target.level??1,route:{fromX:from.x,fromY:from.y,toX:target.x,toY:target.y},
        arrivesAt:at+travelMs,travelMs};
      return true;
    });
  }
  function scoutMission(march,origin,at){
    const target=scoutTarget({id:march.target,x:march.route.toX,y:march.route.toY},origin);
    const home=origin.id===realm.active?state:restoreCivilisation(origin.id===1?capitalRaw:origin.state,at,{upgradeAcademy:true,soloLoyalty:fileMode,sharedResearch:fileMode,classicHousing:fileMode,classicResources:fileMode,fastSolo:fileMode});
    let garrison=null;
    if(target?.scoutKind==="valley")garrison={troops:target.troops};
    if(target?.scoutKind==="rival")garrison=soloRivalDefense(ai,target.ownerId,{at});
    if(target?.scoutKind==="ancient")garrison=ancientDefense(target,campaign.ancients?.[target.id],at);
    if(target?.scoutKind==="abandoned")garrison=abandonedDefense(campaign.abandoned[target.id],at);
    if(target?.scoutKind==="barbarian")garrison=barbarianCityStatus(home,target,at);
    const result=garrison?resolveScouting({attackers:march.troops,defenders:garrison.troops,
      attackerInformatics:home.techLevels.informatics,attackerTech:home.techLevels,defenderTech:garrison.tech,
      classic:true,valleyLevel:target.scoutKind==="valley"?target.level:0,details:garrison}):null;
    const targetName=march.name||"the city", facts=[];
    if(!result){
      recordSoloScoutReport(ai,"scoutAttack",{at,cityId:cityId(origin),...routeReportLocations(march.route,origin.region),targetId:march.target,message:"Scouts could not reach "+targetName+". They are returning."});
      return march.troops;
    }
    if(result.defenderLosses&&target.scoutKind==="rival")loseRivalScouts(ai,target.ownerId,result.defenderLosses,at);
    if(result.defenderLosses&&target.scoutKind==="ancient"){
      (campaign.ancients??={})[target.id]={...garrison,troops:{...garrison.troops,scout:result.defenderSurvivors},updatedAt:at};
    }
    // Age I Barbarian profiles have no Scout garrisons. Existing abandoned cities inherit those rosters.
    const {attackReport}=result;
    facts.push({label:"Scouts sent",value:displayNum(attackReport.sent)},{label:"Your Scouts lost",value:displayNum(attackReport.lost)},
      {label:"Your Scouts returning",value:displayNum(attackReport.survived)});
    if(attackReport.intel){
      facts.push({label:"Informatics",value:"Level "+attackReport.intel.level});
      for(const unit of attackReport.intel.troops){
        const value=unit.count!==undefined?displayNum(unit.count):unit.band?unit.band+(unit.band==="Giga"?" (10,000+)":" ("+displayNum(unit.min)+"–"+displayNum(unit.max)+")"):"Present";
        facts.push({label:TROOP_BY_ID[unit.id]?.name??unit.id,value});
      }
      if(!attackReport.intel.troops.length)facts.push({label:"Garrison",value:"No troops detected"});
      if(attackReport.intel.wallHp)facts.push({label:"Wall durability",value:displayNum(attackReport.intel.wallHp)});
      if(attackReport.intel.fortifications?.length)facts.push({label:"Wall fortifications",value:attackReport.intel.fortifications.map(unit=>
        (FORTS[unit.id]?.label??unit.id)+": "+(unit.band??displayNum(unit.count))).join(", ")});
      if(Object.keys(attackReport.intel.research??{}).length)facts.push({label:"Defender research",value:Object.entries(attackReport.intel.research)
        .map(([id,n])=>(TECH[id]?.label??id)+" "+n).join(", ")});
    }
    const message=attackReport.disclosed?"Scouts surveyed "+targetName+".":"Scouts found no usable intel at "+targetName+".";
    recordSoloScoutReport(ai,"scoutAttack",{at,cityId:cityId(origin),...routeReportLocations(march.route,origin.region),targetId:target.id,message,won:attackReport.disclosed,facts});
    return result.attackerSurvivors?{scout:result.attackerSurvivors}:{};
  }
  const advanceProtectionOnAttack=()=>endSoloProtection(ai,"attack",now());
  const confirmProtectionAttack=()=>!soloProtectionActive(ai)||globalThis.confirm?.("Launching this attack ends your beginner truce for this campaign. Send the army?")===true;
  function startRivalMarch(tile,troops,hero=""){
    return action(time=>{
      if(hero&&(!canLeadArmy(state,hero)||isMayorHeld(campaign,cityId(currentPlace()),hero)))return false;
      const q=rivalQuote(tile,troops);if(!q?.foodAllowed||(breaksSoloTruce(q.kind)&&!confirmProtectionAttack())||!spendMarchFood(state,q.foodCost))return false;
      const sent=Object.fromEntries(TROOPS.filter(t=>troops[t.id]>0).map(t=>[t.id,troops[t.id]]));
      for(const [id,count] of Object.entries(sent))state.troops[id]-=count;
      const id=cityId(currentPlace());
      campaign.rivalMarches??={};
      campaign.rivalMarches[id]={target:tile.id,name:tile.label,kind:q.kind,troops:sent,level:tile.level,...(hero?{hero}:{}),
        route:{fromX:q.from.x,fromY:q.from.y,toX:tile.x,toY:tile.y},arrivesAt:time+q.travelMs,travelMs:q.travelMs};
      if(breaksSoloTruce(q.kind))advanceProtectionOnAttack();
      return true;
    });
  }
  function assaultAncient(site,march,origin,at,heroAttack){
    campaign.ancients??={};
    const saved=campaign.ancients[site.id], info=ancientDefense(site,saved,at);
    if(info.captured||roster().some(city=>city.ancient===site.id))return {attackers:march.troops,won:false,message:site.name+" is already yours."};
    const battle=resolveDungeonBattle({attackers:march.troops,heroAttack,defenders:info.troops,wallHp:info.wallHp,forts:info.forts,defenderTech:info.tech,defenderStackLimit:20_000_000,classic:true,defenseWallLevel:site.level});
    const capture=resolveCityMayors(ownedParty(origin),npcParty(site.id,site.name),battle.won,battle.attackers,battle.defenders,battle.wallHp,at);
    const desired=ancientAssault(site,saved,{...battle,allowCapture:!campaign.settlement},at);
    let conquered=null;
    if(desired.captured){
      const plan=cityState().city?.plan;
      const level=10, building={townHall:level,storehouse:4,rallyStation:level,workshop:1,school:1,farm:1,woodcutter:1,quarry:1,ironMine:1};
      const captured=restoreCivilisation({economyVersion:17,buildings:building,city:{base:{townHall:1,storehouse:4,rallyStation:1,workshop:1,school:1},levels:{walls:10}},
        fieldLevels:{farm:{0:site.level},woodcutter:{1:site.level},quarry:{2:site.level},ironMine:{3:site.level}},lastTickAt:at},at,{upgradeAcademy:true,soloLoyalty:fileMode,sharedResearch:fileMode,classicHousing:fileMode,classicResources:fileMode,fastSolo:fileMode});
      if(plan?.hall!=null)setTownPlan(captured,plan);
      const next=restoreEmpire(realm);
      conquered=addEmpireCity(next,packNewCity(captured),totals(),shopHome(),{ancient:site.id,x:Math.floor(site.x/5),y:Math.floor(site.y/5),worldX:site.x,worldY:site.y,region:1});
      if(conquered){next.active=realm.active;realm=next;}
    }
    const outcome=desired.captured&&!conquered?ancientAssault(site,saved,{...battle,allowCapture:false},at):desired;
    campaign.ancients[site.id]=outcome;
    const message=conquered?"Conquered "+site.name+(site.objective?" at (0, 0). Solo campaign won.":"."):
      outcome.unclaimed?site.name+" is breached. "+(campaign.settlement?"A settlement has reserved the next city slot.":conquestSlot(realm,totals()).reason):
      battle.won?site.name+" defeated. Loyalty: "+outcome.loyalty+"%.":site.name+" repelled the assault. Garrison and wall damage persist.";
    if(conquered&&site.objective)campaign.victory??={at};
    ai.events.push({id:String(++ai.serial),type:"playerAttack",at,cityId:cityId(origin),...routeReportLocations(march.route,origin.region),message,attackTarget:"ancient",won:battle.won,
      detail:capture.detail||"",facts:[...attackIntelFacts(info.troops,battle,march.troops),...(capture.facts??[])]});
    if(ai.events.length>72)ai.events.shift();
    return {...battle,message,defeatedCount:defeatedCount(info.troops,battle)};
  }
  function plainAtCity(place,time=now()){
    if(!ai||place.ancient||place.npc)return 0;
    const tile=worldCity(place);
    if(terrainAt(tile.x,tile.y)!=="plains"&&(!place.settlement||legacyTerrainAt(tile.x,tile.y)!=="plains"))return 0;
    return place.plainLevel??territoryTile(tile.x,tile.y,{region:place.region,worldX:(tile.x+1)%WORLD_SIZE,worldY:tile.y},{
      now:time,cycleStartedAt:ai.startedAt,seed:campaign.id
    })?.level??1;
  }
  function abandonPlace(){
    if(!ai||ai.gameOver||paused()||catchingUp())return;
    const place=currentPlace(), level=plainAtCity(place);
    if(cityTransferInvolves(campaign.cityTransfers,cityId(place))){empireNotice="Wait for the active resource transport before abandoning this city.";render(now());return;}
    if(!level)return;
    const {x,y}=worldCity(place), record=abandonedCity({region:place.region,worldX:x,worldY:y,plainLevel:level},{now:now()});
    if(!record)return;
    if(!globalThis.confirm("Abandon "+place.label+"? Its buildings, troops, and resources will be lost. This tile becomes a level "+level+" Barbarian city."+(roster().length===1?" This is your last city and will end the campaign.":"")))return;
    root.querySelector("#management-panel")?.close();
    campaign.abandoned[record.id]=record;
    loseSoloCity(cityId(place),{arrivesAt:now()});
    if(ai.gameOver)ai.incoming=[];
    empireNotice="A level "+level+" Barbarian city now occupies "+x+", "+y+".";
    retainCampaign(true);render(now());
  }
  function assaultAbandoned(record,march,origin,at,heroAttack){
    const info=abandonedDefense(record,at);
    if(!info||info.captured)return {attackers:march.troops,won:false,message:"That Barbarian city is already owned."};
    const battle=resolveDungeonBattle({attackers:march.troops,heroAttack,defenders:info.troops,wallHp:info.wallHp,forts:info.forts,defenderTech:info.tech,classic:true,defenseWallLevel:record.level});
    const capture=resolveCityMayors(ownedParty(origin),npcParty(record.id,record.name??"Barbarian city",true),
      battle.won,battle.attackers,battle.defenders,battle.wallHp,at);
    const desired=abandonedAssault(record,{...battle,allowCapture:!campaign.settlement},at);
    let captured=null;
    if(desired.captured){
      const inherited=inheritBarbarianCity({allowed:true,tile:{...record,kind:"barbarian"},status:{stock:{}}},at);
      const next=restoreEmpire(realm);
      if(inherited)captured=addEmpireCity(next,packNewCity(inherited.state),totals(),shopHome(),{
        x:Math.floor(record.x/5),y:Math.floor(record.y/5),worldX:record.x,worldY:record.y,region:record.region,settlement:true,plainLevel:record.level,
      });
      if(captured){next.active=realm.active;realm=next;forgetNpcSite(ai,record);}
    }
    const outcome=desired.captured&&!captured?abandonedAssault(record,{...battle,allowCapture:false},at):desired;
    campaign.abandoned[record.id]=outcome;
    const message=captured?"Conquered level "+record.level+" Barbarian city at "+record.x+", "+record.y+".":
      outcome.unclaimed?"Barbarian city breached. "+(campaign.settlement?"A settlement has reserved the next city slot.":conquestSlot(realm,totals()).reason):
      battle.won?"Won at the Barbarian city. Loyalty: "+outcome.loyalty+"%.":"The Barbarian city repelled the assault.";
    ai.events.push({id:String(++ai.serial),type:"playerAttack",at,cityId:cityId(origin),...routeReportLocations(march.route,origin.region),message,attackTarget:"abandoned",won:battle.won,detail:"Barbarian city at "+record.x+", "+record.y+"."+(capture.detail?" "+capture.detail:""),facts:[...attackIntelFacts(info.troops,battle,march.troops),...(capture.facts??[])]});
    if(ai.events.length>72)ai.events.shift();
    return {...battle,message,defeatedCount:defeatedCount(info.troops,battle)};
  }
  function assaultValley(march,origin,at,heroAttack){
    const tile=valleyFor(march.route?.toX,march.route?.toY,origin,at);
    if(!tile?.resource||tile.holding?.owner||roster().some(c=>c.region===origin.region&&worldCity(c).x===tile.x&&worldCity(c).y===tile.y))
      return {attackers:march.troops,won:false,message:"That valley is no longer available. Your army is returning."};
    const battle=resolveDungeonBattle({attackers:march.troops,heroAttack,defenders:tile.troops,classic:true});
    let message=tile.label+" level "+tile.level+" repelled your army.";
    if(battle.won){
      const village=origin.id===realm.active?state:restoreCivilisation(origin.id===1?capitalRaw:origin.state,at,{upgradeAcademy:true,soloLoyalty:fileMode,sharedResearch:fileMode,classicHousing:fileMode,classicResources:fileMode,fastSolo:fileMode});
      if(origin.id!==realm.active){
        advanceCivilisation(updateValleyRates(village,origin),at,{unlimitedOffline:true});
        if(origin.id===1)capitalRaw=pack(village);else origin.state=pack(village);
      }
      campaign.territory[tile.key]={region:origin.region,x:tile.x,y:tile.y,level:tile.level,terrain:tile.type,owner:cityId(origin),acquiredAt:at};
      territoryRevision++;
      if(origin.id===realm.active)updateValleyRates();
      message=origin.label+" conquered "+tile.label+" level "+tile.level+". +"+tile.level+"% gross "+tile.resource+" production.";
    }
    ai.events.push({id:String(++ai.serial),type:"playerAttack",at,cityId:cityId(origin),...routeReportLocations(march.route,origin.region),message,attackTarget:"territory",won:battle.won,detail:"Valley at "+tile.x+", "+tile.y+".",facts:attackIntelFacts(tile.troops,battle,march.troops)});
    if(ai.events.length>72)ai.events.shift();
    return {...battle,message,defeatedCount:defeatedCount(tile.troops,battle)};
  }
  function runRivalMarches(time){
    let changed=false;
    for(const [id,march] of Object.entries(campaign.rivalMarches??{})){
      if(!march||(!["territory","scout"].includes(march.kind)&&!campaign.abandoned[march.target]&&!(/^(?:rival-\d+|npc-city-\d+-\d+-\d+)$/.test(march.target??""))&&!ancientCity(march.target))||!Number.isSafeInteger(march.arrivesAt)||!Number.isSafeInteger(march.travelMs)||march.travelMs<1000){
        delete campaign.rivalMarches[id];changed=true;continue;
      }
      const slot=roster().find(c=>String(cityId(c))===id);
      if(!slot){delete campaign.rivalMarches[id];changed=true;continue;}
      const home=slot.id===realm.active?state:null;
      if(!march.returnsAt&&march.arrivesAt<=time){
        const at=march.arrivesAt, ancient=ancientCity(march.target);
        let battle, message;
        if(march.kind==="scout"){
          march.troops=scoutMission(march,slot,at);changed=true;
          if(!march.troops.scout){delete campaign.rivalMarches[id];continue;}
          march.returnsAt=at+march.travelMs;
        }else{
        const armyCity=()=>home??restoreCivilisation(slot.id===1?capitalRaw:realm.cities[slot.id-2]?.state,at,{upgradeAcademy:true,soloLoyalty:true,sharedResearch:true,classicHousing:true,classicResources:true,fastSolo:true});
        const stats=march.hero?heroStats(armyCity(),march.hero):null;
        const heroAttack=stats?.role==="idle"?stats.attack:0;
        if(march.kind==="territory"){battle=assaultValley(march,slot,at,heroAttack);message=battle.message;}
        else if(march.kind==="abandoned"&&campaign.abandoned[march.target]){battle=assaultAbandoned(campaign.abandoned[march.target],march,slot,at,heroAttack);message=battle.message;}
        else if(ancient){battle=assaultAncient(ancient,march,slot,at,heroAttack);message=battle.message;}
        else{
          const site=npcCityAt(ai,{region:slot.region,x:march.route?.toX,y:march.route?.toY});
          if(!site||site.id!==march.target){
            march.returnsAt=at+march.travelMs;changed=true;
            empireNotice="That city changed hands. Your army is returning.";continue;
          }
          const rivalId=site.ownerId;
          const info=soloRivalDefense(ai,rivalId,{at,reinforce:true})??{}, garrison=info.troops??{};
          const defenders=Object.fromEntries(TROOPS.map(t=>[t.id,(garrison[t.id]??0)+(info.support?.[t.id]??0)]));
          const origin=home??restoreCivilisation(slot.id===1?capitalRaw:slot.state,at,{upgradeAcademy:true,soloLoyalty:true,sharedResearch:true,classicHousing:true,classicResources:true,fastSolo:true});
          battle=resolveDungeonBattle({attackers:march.troops,defenders,heroAttack,attackerTech:origin.techLevels,defenderTech:info.tech??{},wallHp:info.wallHp??0,classic:true});
          battle.defeatedCount=defeatedCount(defenders,battle);
          const survivors=Object.fromEntries(TROOPS.map(({id:key})=>[key,
            Math.min(garrison[key]??0,Math.ceil((battle.defenders[key]??0)*(garrison[key]??0)/Math.max(1,defenders[key])))]));
          adjustSoloRivalHonor(ai,rivalId,honorDelta({pvp:true,won:!battle.won,defending:true,lost:battleLosses(garrison,survivors),defeated:battleLosses(march.troops,battle.attackers)}));
          const capture=resolveCityMayors(ownedParty(slot),npcParty(rivalId,march.name),battle.won,battle.attackers,battle.defenders,battle.wallHp,at);
          const outcome=soloRivalAttack(ai,rivalId,{cityId:Number(id),cityName:slot.label,now:at,won:battle.won,defendersRemaining:survivors,attackersRemaining:battle.attackers});
          const event=ai.events.findLast(e=>e.type==="playerAttack"&&e.cityId===Number(id)&&e.at===at);
          if(event){
            Object.assign(event,routeReportLocations(march.route,slot.region));
            const intel=attackReportHasIntel(defenders,battle.defenders);
            event.facts=attackIntelFacts(defenders,battle,march.troops);
            if(intel&&info.supportName)event.detail=(event.detail?event.detail+" ":"")+info.supportName+" sent allied reinforcements.";
            if(capture.detail){event.detail=(event.detail?event.detail+" ":"")+capture.detail;event.facts.push(...(capture.facts??[]));}
          }
          message=outcome?.message;
        }
        if(stats?.role==="idle"&&battle.defeatedCount!==undefined){
          const city=armyCity(),xp=awardHeroBattleXp(city,march.hero,battle.defeatedCount,battle.won);
          if(xp&&!home){if(slot.id===1)capitalRaw=pack(city);else realm.cities[slot.id-2].state=pack(city);}
          const event=ai.events.findLast(e=>e.type==="playerAttack"&&e.cityId===Number(id)&&e.at===at);
          if(event?.facts)event.facts.push({label:"Commander",value:(recruitedMayorName(campaign,Number(id),march.hero)??HEROES[march.hero].name)+(xp?" (+"+displayNum(xp)+" XP)":"")});
        }
        march.troops=battle.attackers;march.returnsAt=at+march.travelMs;
        if(battle.won)campaign.attacksWon=Math.min(Number.MAX_SAFE_INTEGER,(campaign.attacksWon??0)+1);
        if(message)empireNotice=message;
        changed=true;
        }
      }
      if(march.returnsAt&&march.returnsAt<=time){
        const city=home??restoreCivilisation(slot.id===1?capitalRaw:slot.state,time,{upgradeAcademy:true,soloLoyalty:fileMode,sharedResearch:fileMode,classicHousing:fileMode,classicResources:fileMode,fastSolo:fileMode});
        if(!home)advanceCivilisation(updateValleyRates(city,slot),time,{unlimitedOffline:true});
        for(const t of TROOPS){
          const n=march.troops?.[t.id];
          if(Number.isSafeInteger(n)&&n>0)city.troops[t.id]=Math.min(TROOP_MAX,city.troops[t.id]+n);
        }
        if(!home){if(slot.id===1)capitalRaw=pack(city);else realm.cities[slot.id-2].state=pack(city);}
        delete campaign.rivalMarches[id];changed=true;
      }
    }
    return changed;
  }
  function hallProtectionDeadline(){
    if(!soloProtectionActive(ai))return Infinity;
    let deadline=Infinity;
    for(const city of aiCities()){
      const cityState=city.state;
      const level=townHallLevel(cityState);
      if(level>=5)return ai.updatedAt;
      const pending=cityState?.construction;
      if(level===4&&pending?.id==="townHall"&&!pending.downgrade&&Number.isSafeInteger(pending.finishesAt))
        deadline=Math.min(deadline,pending.finishesAt);
    }
    return deadline;
  }
  function soloResearchSites(otherOnly=false){
    if(!fileMode)return [];
    return roster().filter(city=>!otherOnly||city.id!==realm.active).map(city=>{
      const raw=city.id===realm.active?state:city.id===1?capitalRaw:city.state;
      return {city,raw,order:raw?.research};
    }).filter(row=>row.order);
  }
  function researchElsewhere(id,otherOrders=soloResearchSites(true)){
    return sharedResearchBlock(id,otherOrders.map(({order,city})=>({...order,cityName:city.label})));
  }
  function publishSharedResearch(){
    const states=[state,...roster().filter(city=>city.id!==realm.active).map(city=>city.id===1?capitalRaw:city.state)];
    const before=campaign.sharedResearch;
    const earned=mergeSharedResearch(before,states);
    let changed=JSON.stringify(before)!==JSON.stringify(earned);
    campaign.sharedResearch=earned;
    for(const wallet of states)if(wallet)changed=applySharedResearch(wallet,earned)||changed;
    if(changed){priorCapital=null;capitalView=null;}
    return changed;
  }
  function otherCityMarches(){
    return roster().filter(city=>city.id!==realm.active).map(city=>{
      const raw=city.id===1?capitalRaw:city.state, march=raw?.expeditions?.march;
      return {city,raw,at:march?.returnsAt??march?.arrivesAt};
    }).filter(row=>Number.isSafeInteger(row.at));
  }
  function runOtherCityMarches(time,researchBoundary=false){
    let changed=false;
    const work=researchBoundary?roster().filter(city=>city.id!==realm.active).map(city=>({city,raw:city.id===1?capitalRaw:city.state,at:time})):otherCityMarches();
    for(const {city:place,raw,at} of work){
      if(at>time)continue;
      const city=restoreCivilisation(raw,time,{upgradeAcademy:true,soloLoyalty:true,sharedResearch:true,classicHousing:true,classicResources:true,fastSolo:true});
      updateValleyRates(city,place);
      const before=watchQuestEvents(city);
      const saveCity=()=>{
        if(place.id===1)capitalRaw=pack(city);else realm.cities[place.id-2].state=pack(city);
      };
      syncSieges(time,city,place,false);
      const advanced=advanceCivilisation(city,time,{unlimitedOffline:true,onBattle:(report,at)=>{
        saveCity();
        automaticConquest(report,at,city,place);
      }});
      saveCity();
      if(city.expeditions.lastBattle?.at!==before.battle)syncSieges(time,city,place,false);
      const medal=observeMedals(realm,city,time,place.id);
      if(medal.found||medal.builderScripts)empireNotice="Found: "+[...medal.tiers.map(tier=>medalName(tier)),...(medal.builderScripts?[BUILDER_SCRIPT]:[])].join(", ")+".";
      if(city.expeditions.lastBattle?.at!==before.battle&&city.expeditions.lastBattle?.won&&city.expeditions.lastBattle.rounds)
        campaign.attacksWon=Math.min(Number.MAX_SAFE_INTEGER,(campaign.attacksWon??0)+1);
      const dayChanged=recordDaily(realm,questEvents(before,city,time),eventDate(time));
      const dungeonChanged=recordDungeonClears(realm,city);
      changed=advanced||medal.changed||dayChanged||dungeonChanged||changed;
    }
    return changed;
  }
  const marketAt=place=>{
    const id=String(cityId(place));
    return campaign.marketplaces[id]??restoreMarketplace(null,{cityKey:campaign.id+":"+id,now:0});
  };
  const marketDeadlines=()=>Object.values(campaign.marketplaces).flatMap(market=>market.orders.map(order=>order.arrivesAt));
  function addMarketReports(place,orders){
    const id=String(cityId(place)), history=campaign.marketReports[id]??[];
    const next=orders.map(order=>({id:"trade:"+order.id,type:"trade",at:order.completedAt,
      title:(order.side==="buy"?"Purchase delivered":"Sale delivered")+" · "+order.merchant,
      detail:displayNum(order.quantity)+" "+order.resource+" · "+displayNum(order.gold)+" Gold",
      facts:[{label:"Delivered",value:displayNum(order.deliveryAmount)+" "+order.deliveryResource},
        {label:"City",value:place.label}]}));
    campaign.marketReports[id]=[...history,...next].slice(-50);
  }
  function commitMarket(place,market,draft,progress=realm){
    const id=String(cityId(place)),oldState=state,old=campaign.marketplaces[id],oldReports=campaign.marketReports[id];
    campaign.marketplaces[id]=market;state=draft;
    if(!retainCampaign(true,progress)){
      state=oldState;
      if(old)campaign.marketplaces[id]=old;else delete campaign.marketplaces[id];
      if(oldReports)campaign.marketReports[id]=oldReports;else delete campaign.marketReports[id];
      return false;
    }
    realm=progress;
    return true;
  }
  function runMarketDeliveries(time){
    let changed=false;
    for(const place of roster()){
      const market=campaign.marketplaces[String(cityId(place))];
      if(!market?.orders.some(order=>order.arrivesAt<=time))continue;
      updatePrisonCity(cityId(place),time,city=>{
        if(place.id!==realm.active)advanceCivilisation(updateValleyRates(city,place),time,{unlimitedOffline:true});
        const deliveries=finishMarketplaceOrders(market,city,time);
        if(!deliveries.length)return false;
        addMarketReports(place,deliveries);changed=true;return true;
      });
    }
    return changed;
  }
  function runRelief(time){
    if(!campaign.reliefAid.orders.length)return false;
    const ownCities=roster(), drafts=new Map();
    const findOrigin=order=>ownCities.find(place=>reliefOriginMatches(place,order));
    const resolved=advanceReliefAid({relief:campaign.reliefAid,ai,now:time,getCity:(_id,order)=>{
      const origin=findOrigin(order);
      if(!origin)return null;
      if(origin.id===realm.active)return state;
      if(drafts.has(origin.id))return drafts.get(origin.id);
      const city=restoreCivilisation(origin.id===1?capitalRaw:origin.state,time,
        {upgradeAcademy:true,soloLoyalty:true,sharedResearch:true,classicHousing:true,classicResources:true,fastSolo:true});
      advanceCivilisation(updateValleyRates(city,origin),time,{unlimitedOffline:true});
      drafts.set(origin.id,city);return city;
    }});
    for(const [index,city] of drafts){if(index===1)capitalRaw=pack(city);else realm.cities[index-2].state=pack(city);}
    for(const order of resolved){
      const origin=findOrigin(order);
      if(!origin)continue;
      const key=String(cityId(origin)),items=campaign.marketReports[key]??[];
      campaign.marketReports[key]=[...items,{id:"relief:"+order.id,type:"trade",at:order.at,
        title:order.status==="delivered"?"Aid delivered to "+order.targetName:"Relief supplies returned",
        detail:displayNum(order.amount)+" "+order.resource+" · "+(order.status==="delivered"?"NPC ally":"Alliance changed"),
        facts:[{label:"Origin",value:origin.label}]}].slice(-50);
    }
    return resolved.length>0;
  }
  function runCityTransfers(time){
    if(!campaign?.cityTransfers?.orders.length)return false;
    const places=roster(),drafts=new Map();
    const changed=advanceCityTransfers(campaign.cityTransfers,time,(id,when)=>{
      const place=places.find(row=>cityId(row)===id);if(!place)return null;
      if(place.id===realm.active)return state;
      if(drafts.has(place.id))return drafts.get(place.id);
      const city=restoreCivilisation(place.id===1?capitalRaw:place.state,when,
        {upgradeAcademy:true,soloLoyalty:true,sharedResearch:true,classicHousing:true,classicResources:true,fastSolo:true});
      advanceCivilisation(updateValleyRates(city,place),when,{unlimitedOffline:true});
      drafts.set(place.id,city);return city;
    },id=>places.some(place=>cityId(place)===id));
    if(changed)for(const [id,city] of drafts){if(id===1)capitalRaw=pack(city);else realm.cities[id-2].state=pack(city);}
    return changed;
  }
  const npcTerritory={
    wallTime:eventDate,
    playerSite(city,at){const point=worldCity(city);return {...point,region:city.region,level:city.ancient?ancientCity(city.ancient)?.level:townHallLevel(city.state),name:city.name,plainLevel:plainAtCity(city,at)};},
    blocked(){
      const cities=roster();
      const active=cities.flatMap(city=>{const raw=city.id===realm.active?state:city.id===1?capitalRaw:city.state;
        const route=(campaign.rivalMarches?.[cityId(city)]??raw?.expeditions?.march)?.route;
        return route?[{region:city.region,x:route.toX,y:route.toY}]:[];});
      const settlement=campaign.settlement?.destination;
      return [...cities.map(c=>({...worldCity(c),region:c.region})),...active,
        ...Object.values(campaign.territory).filter(h=>h.owner!=null),
        ...(settlement?[{region:settlement.region,x:settlement.worldX,y:settlement.worldY}]:[])];
    },
    barbarians:()=>Object.values(campaign.abandoned).filter(a=>!a.captured),
    plainLevel:(site,at)=>territoryTile(site.x,site.y,{region:site.region,worldX:(site.x+1)%WORLD_SIZE,worldY:site.y},{now:at,cycleStartedAt:ai.startedAt,seed:campaign.id})?.level??0,
    abandon(site,at){
      const record=abandonedCity({...site,worldX:site.x,worldY:site.y},{now:at});
      if(!record)return false;
      campaign.abandoned[record.id]=record;return true;
    }
  };
  function legacyAutoDungeonBlocked(place,city){
    const id=cityId(place);
    return !!(city.expeditions.march||campaign.rivalMarches?.[id]||campaign.settlement?.origin===id);
  }
  function runAutoDungeon(time){
    const plan=campaign?.autoDungeon;
    if(!plan||autoDungeonDue(plan)>time)return false;
    const place=roster().find(city=>cityId(city)===plan.origin);
    if(!place){delete campaign.autoDungeon;return true;}
    let changed=false;
    updatePrisonCity(plan.origin,time,city=>{
      if(place.id!==realm.active)advanceCivilisation(updateValleyRates(city,place),time,{unlimitedOffline:true});
      const site=level=>{
        const tile=nearestDungeonSite(city,level,time,place);
        return tile&&!npcCityAt(ai,{region:place.region,x:tile.x,y:tile.y})&&!roster().some(owned=>{
          const occupied=worldCity(owned);
          return owned.region===place.region&&occupied.x===tile.x&&occupied.y===tile.y;
        })?tile:null;
      };
      const next=advanceAutoDungeon(plan,city,time,{
        busy:legacyAutoDungeonBlocked(place,city),
        ready:!!site(plan.level),
        launch:(level,troops)=>{
          const tile=site(level);
          return !!tile&&dispatchDungeon(city,level,troops,time,"",tile,place,undefined,{chargeFood:true});
        },
      });
      if(next===plan)return false;
      campaign.autoDungeon={...next,origin:plan.origin};changed=true;
      return true;
    });
    return changed;
  }
  function stopLegacyAutoDungeon(){
    if(!campaign?.autoDungeon||switchingSoloTab||leavingCloud||firebaseSession?.blocked||firebaseSession?.failed||saves.isLoading()||saves.isShopBusy())return false;
    const old=campaign.autoDungeon;delete campaign.autoDungeon;
    if(!retainCampaign(true)){campaign.autoDungeon=old;return false;}
    render(now());return true;
  }
  function runSolo(time){
    if(!ai||ai.gameOver||paused())return false;
    const researchTimes=soloResearchSites().map(({order})=>order.finishesAt).filter(Number.isSafeInteger);
    const due=[autoDungeonDue(campaign.autoDungeon),nextCityTransfer(campaign.cityTransfers,ai.updatedAt),...researchTimes,...marketDeadlines(),...campaign.reliefAid.orders.filter(o=>!o.refundPending).map(o=>o.arrivesAt),(campaign.settlement?.returnsAt??campaign.settlement?.arrivesAt),...otherCityMarches().map(row=>row.at),...Object.values(campaign.rivalMarches??{}).map(row=>row?.returnsAt??row?.arrivesAt),
      ...(campaign.mayorCaptives??[]).filter(row=>row.status==="recruiting").map(row=>row.recruitAt)]
      .filter(at=>Number.isSafeInteger(at)&&at>ai.updatedAt);
    const hallDeadline=hallProtectionDeadline();
    const unlockedBefore=hallDeadline<=ai.updatedAt&&endSoloProtection(ai,"townHall",ai.updatedAt);
    const horizon=Math.min(time,...due,hallDeadline<=ai.updatedAt?Infinity:hallDeadline);
    const wasCatchingUp=catchingUp();
    scoutCasualties=false;
    const scoutsBefore=ai.scouts.map(order=>order.id).join(), npcRevision=ai.npcWorld?.revision??0;
    const events=advanceSoloAi(ai,horizon,{cities:aiCities(),stats:aiStats(),resolveRaid:resolveNpcRaid,resolveScout:resolveNpcScout,territory:npcTerritory,loseCity:(id,order)=>ai.difficulty==="easy"?false:loseSoloCity(id,order)});
    if(events?.length)empireNotice=events.at(-1).message??empireNotice;
    if(ai.gameOver){retainCampaign(true);return true;}
    const deliveredAt=Math.min(time,ai.updatedAt);
    const sharedBoundary=researchTimes.some(at=>at<=deliveredAt);
    const knownCityCount=realm.cities.length;
    const advanced=advanceCity(deliveredAt);
    const backgroundMarches=runOtherCityMarches(deliveredAt,sharedBoundary);
    const learned=sharedBoundary?publishSharedResearch():false;
    const marches=runRivalMarches(deliveredAt), settled=runSettlement(deliveredAt), transferred=processMayorTransfers(deliveredAt), traded=runMarketDeliveries(deliveredAt), relieved=runRelief(deliveredAt);
    const automaticDungeon=runAutoDungeon(deliveredAt), cityTransferChanged=runCityTransfers(deliveredAt);
    const newCityKnowledge=knownCityCount!==realm.cities.length||settled?publishSharedResearch():false;
    const unprotected=hallDeadline<=deliveredAt&&endSoloProtection(ai,"townHall",hallDeadline);
    if(npcRevision!==(ai.npcWorld?.revision??0)||scoutsBefore!==ai.scouts.map(order=>order.id).join()||automaticDungeon||relieved||traded||cityTransferChanged||learned||newCityKnowledge||unlockedBefore||unprotected||marches||backgroundMarches||settled||transferred||scoutCasualties||events?.length||wasCatchingUp&&!catchingUp())retainCampaign(true);
    return advanced||automaticDungeon||relieved||traded||cityTransferChanged||learned||newCityKnowledge||marches||backgroundMarches||settled||transferred||scoutCasualties||unlockedBefore||unprotected||!!events?.length;
  }
  function advanceForOrder(time){
    if(!fileMode)return advanceCity(time);
    let changed=runSolo(time);
    for(let i=0;i<21&&ai.updatedAt<time&&!ai.gameOver;i++)changed=runSolo(time)||changed;
    return changed;
  }
  async function saveCampaign(){
    if(firebaseSession){await saveSoloAccount(true);return;}
    if(fileBusy)return;
    const snapshot=campaignSnapshot();
    const report=value=>{text(saveStatus,value);text(root.querySelector("[data-solo-defeat-status]"),value);text(root.querySelector("[data-paused-status]"),value);};
    fileBusy=true;
    try{
      const result=await saveSoloFile(snapshot,{handle:fileHandle??undefined});
      if(result.method==="cancelled")return;
      fileHandle=result.handle??null;
      const cached=retainCampaign(true);
      report((result.method==="file"?"Saved ":"Downloaded ")+result.filename+(cached?".":". Continue couldn't be updated in this browser."));
    }catch(error){report(error.message||"The game file couldn't be saved.");}
    finally{fileBusy=false;}
  }
  function writeRealm(value=realm){
    if(fileMode)return retainCampaign(true,value);
    if(!realmKey)return false;
    try{getStorage().setItem(realmKey,JSON.stringify(value));return true;}
    catch{empireNotice="This browser couldn't save the city changes.";return false;}
  }
  function alignRealm(rawCapital){
    capitalRaw=rawCapital;
    if(fileMode){realmKey=SOLO_CONTINUE+":"+campaign.id;return;}
    if(!empireEnabled)return;
    const key=saves.deviceKey()+":empire";
    if(realmKey!==key){
      realmKey=key;empireNotice="";
      try{realm=restoreEmpire(JSON.parse(getStorage().getItem(key)));}catch{realm=restoreEmpire();}
    }
  }
  // The quest panel only needs a read-only view of inactive capital stats.
  let priorCapital, capitalView;
  const cityState=()=>{
    if(realm.active===1)return state;
    if(priorCapital!==capitalRaw||!capitalView){priorCapital=capitalRaw;capitalView=restoreCivilisation(capitalRaw,now(),{upgradeAcademy:true,soloLoyalty:fileMode,sharedResearch:fileMode,classicHousing:fileMode,classicResources:fileMode,fastSolo:fileMode});}
    return capitalView;
  };
  function cacheCity(played=false){
    if(fileMode)return retainCampaign(played);
    if(realm.active===1)return saves.cache(state,played);
    realm.cities[realm.active-2].state=pack(state);
    return writeRealm();
  }
  function syncSieges(time,city=state,place=currentPlace(),persist=true){
    if(!empireEnabled||!realmKey)return;
    const region=place.region, current=city.expeditions.barbarians??{}, known=realm.sieges[region]??{};
    const latest={...known};
    for(const [id,row] of Object.entries(current)){
      const marker=item=>Math.max(item?.loyaltyAt??0,item?.defenseAt??0,item?.reserveAt??0);
      if(!known[id]||(row.loyaltyAt??0)>(known[id].loyaltyAt??0)||
        (!(row.loyaltyAt||known[id].loyaltyAt)&&marker(row)>marker(known[id])))latest[id]=row;
    }
    if(!Object.keys(latest).length)return;
    const safe=restoreExpeditions({barbarians:latest},time,true).barbarians??{};
    const currentText=JSON.stringify(current), safeText=JSON.stringify(safe);
    if(currentText!==safeText)city.expeditions.barbarians=safe;
    if(JSON.stringify(known)!==safeText){realm.sieges[region]=safe;if(persist)writeRealm();}
  }
  function advanceCity(time){
    if(!empireEnabled)return advanceCivilisation(state,time);
    const pending=state.construction;
    const before=watchQuestEvents(state), advanced=advanceCivilisation(state,time,{onBattle:automaticConquest,unlimitedOffline:fileMode});
    if(townHallLevel(state)>=5)endSoloProtection(ai,"townHall",pending?.id==="townHall"?Math.min(time,pending.finishesAt):time);
    if(empireEnabled){
      // The reports are generated by actual completed game orders, including after reload.
      if(state.expeditions.lastBattle?.at!==before.battle)syncSieges(time);
      const medal=observeMedals(realm,state,time);
      if(medal.found||medal.builderScripts)empireNotice="Found: "+[...medal.tiers.map(tier=>medalName(tier)),...(medal.builderScripts?[BUILDER_SCRIPT]:[])].join(", ")+".";
      if(fileMode&&state.expeditions.lastBattle?.at!==before.battle&&state.expeditions.lastBattle?.won&&state.expeditions.lastBattle.rounds)
        campaign.attacksWon=Math.min(Number.MAX_SAFE_INTEGER,(campaign.attacksWon??0)+1);
      const dayChanged=recordDaily(realm,questEvents(before,state,time),eventDate(time));
      const dungeonChanged=fileMode&&recordDungeonClears(realm,state);
      if(medal.changed||dayChanged||dungeonChanged)writeRealm();
    }
    return advanced;
  }
  function showCity(id,proposed=realm){
    if(id===realm.active&&proposed===realm)return false;
    const time=now();
    if(realm.active===1){capitalRaw=pack(state);if(!fileMode)saves.cache(capitalRaw);}
    else{
      const snapshot=pack(state);
      realm.cities[realm.active-2].state=snapshot;
      proposed.cities[realm.active-2].state=snapshot;
    }
    proposed.sieges=realm.sieges;
    proposed.active=id;
    if(!fileMode&&!writeRealm(proposed)){proposed.active=realm.active;render(time);return false;}
    realm=proposed;
    state=restoreCivilisation(id===1?capitalRaw:realm.cities[id-2].state,time,{upgradeAcademy:true,soloLoyalty:fileMode,sharedResearch:fileMode,classicHousing:fileMode,classicResources:fileMode,fastSolo:fileMode});
    if(fileMode)retainCampaign(true);
    updateValleyRates();
    syncSieges(time);
    if(advanceCity(time))cacheCity();
    hall.resetCity?.();
    hall.setView("city",true);
    render(time);
    return true;
  }
  function cycleCity(delta){
    if(busy()||root.querySelector("dialog[open]"))return;
    if(advanceForOrder(now()))cacheCity();
    const count=realm.cities.length+1;
    if(count>1)showCity(((realm.active-1+delta+count)%count)+1,restoreEmpire(realm));
  }
  function unlockExpansion(){
    if(!fileMode||busy()||ai?.gameOver||catchingUp()||switchingSoloTab)return false;
    const initial=soloExpansionQuote(realm,totals());
    if(!initial.allowed||!globalThis.confirm(initial.reason))return false;
    return action(()=>{
      const next=restoreEmpire(realm);
      if(soloExpansionQuote(next,totals()).next!==initial.next)return false;
      const result=unlockSoloCitySlot(next,totals());
      if(!result.ok||!writeRealm(next))return false;
      realm=next;
      empireNotice=result.reason;
      return true;
    });
  }
  function foundCity(){
    if(busy()||ai?.gameOver||root.querySelector("dialog[open]"))return;
    if(fileMode){if(!citySlot(realm,totals()).available)return;hall.setView("map",true);empireNotice="Choose a vacant Plains tile, then send 250 Workers and 10,000 of each resource. The new city keeps 5,000 of each.";render(now());return;}
    if(advanceCity(now()))cacheCity();
    const score=totals();
    if(!citySlot(realm,score).available)return;
    const next=restoreEmpire(realm), fresh=restoreCivilisation(null,now(),{upgradeAcademy:true,soloLoyalty:fileMode,sharedResearch:fileMode,classicHousing:fileMode,classicResources:fileMode,fastSolo:fileMode});
    const capital=cityState();
    setTownPlan(fresh,capital.city?.plan?.hall!=null?capital.city.plan:{hall:3,roads:[]});
    const city=addEmpireCity(next,packNewCity(fresh),score,shopHome());
    if(city&&showCity(city.id,next)){empireNotice="City "+city.id+" founded on this device.";render(now());}
  }
  function automaticConquest(report,time,originState=state,origin=currentPlace()){
    if(fileMode&&report?.hero&&report.won===false)
      resolveHeroLoyaltyBattle(loyaltyRecords(cityId(origin),true),report.hero,{won:false,at:time});
    const marker=battleTile(report?.route?.toX,report?.route?.toY);
    if(ai&&marker?.kind==="barbarian"&&report.won){
      const output=resolveCityMayors(ownedParty(origin),npcParty(marker.id,"Barbarian city level "+marker.level,true),
        report.won,report.returned,report.enemyAfter,report.wallAfter,time);
      if(output.detail){
        ai.events.push({id:String(++ai.serial),type:"playerAttack",at:time,cityId:cityId(origin),message:"Mayor report: Barbarian city",
          detail:output.detail,facts:output.facts,won:true});
        if(ai.events.length>72)ai.events.shift();
      }
    }
    const outcome=conquestCheck({state:originState,empire:realm,totals:totals(),roster:roster(),place:origin,report,time});
    if(!outcome)return;
    if(campaign?.settlement){empireNotice="The current settlement has reserved the next city slot.";return;}
    if(!outcome.allowed){empireNotice="Loyalty reached 0%. "+outcome.reason;return;}
    const inherited=inheritBarbarianCity(outcome,time), proposed=restoreEmpire(realm);
    if(!inherited)return;
    const city=addEmpireCity(proposed,packNewCity(inherited.state),totals(),shopHome(),{...inherited.site,region:origin.region});
    if(!city)return;
    // Keep the player in the attacking city; the surviving army and its raid cargo can return normally.
    proposed.active=realm.active;
    if(!writeRealm(proposed))return;
    realm=proposed;
    empireNotice="Barbarian City level "+outcome.tile.level+" conquered automatically. It is now City "+city.id+".";
  }
  const permitLimits=()=>({scripts:realm.builderScripts,recordTiming:fileMode});
  function useBuilderScript(cost,run){
    if(!cost)return run();
    if(realm.builderScripts<cost)return false;
    const before=realm, next={...realm,builderScripts:realm.builderScripts-cost};
    if(fileMode){
      // Persist the construction order and script debit together.
      const original=state;
      state=structuredClone(state);
      if(!run()||!retainCampaign(true,next)){state=original;return false;}
      realm=next;
      return true;
    }
    if(!writeRealm(next))return false;
    realm=next;
    const ok=run();
    if(!ok){realm=before;writeRealm(before);}
    return ok;
  }
  function beginCityOrder(plot,id,time){
    const limits=permitLimits(), q=cityBuildQuote(state,plot,id,limits);
    if(!q?.allowed)return false;
    return useBuilderScript(q.scriptCost,()=>startCityBuilding(state,plot,id,time,shop?.meta(),limits));
  }
  function beginFieldUpgrade(id,index,time){
    const limits=permitLimits(), q=plotQuote(state,id,index,limits);
    if(!canUpgradeField(state,id,index,q))return false;
    return useBuilderScript(q.scriptCost,()=>startFieldUpgrade(state,id,index,time,shop?.meta(),limits));
  }
  function claimQuest(id,daily){
    if(busy())return;
    const time=now();
    advanceForOrder(time);
    const capital=cityState(), progress=restoreEmpire(realm);
    const quest=daily?dailyQuests(totals().townHall).find(q=>q.id===id):nextStarterQuest(realm.claims);
    if(!quest||quest.id!==id||
      (daily?(progress.daily.claims.includes(id)||progress.daily.counts[id]<quest.need):!quest.done(capital,progress)))return;
    if(daily)progress.daily.claims.push(id);else progress.claims.push(id);
    const hall=totals().townHall;
    const scriptEarned=daily&&hall>=9&&!progress.daily.scriptAwarded&&dailyQuests(hall).every(q=>progress.daily.claims.includes(q.id));
    if(scriptEarned){progress.daily.scriptAwarded=true;progress.builderScripts++;}

    if(quest.medals)grantMedal(progress,quest.medalTier,quest.medals);
    if(!writeRealm(progress)){render(time);return;}
    realm=progress;
    const rewarded=daily?state:capital;
    addPrestige(rewarded,quest.prestige);
    creditQuestResources(rewarded,starterQuestResources(quest,rewarded));
    if(rewarded!==state){capitalRaw=pack(rewarded);saves.cache(capitalRaw,true);}
    else cacheCity(true);
    empireNotice=scriptEarned?"Daily tasks complete. You earned a "+BUILDER_SCRIPT+".":"Quest reward claimed.";
    render(time);
  }
  const questExpansion=(progress=realm,active=state,capital=cityState())=>({
    empire:progress,active,capital,totals:totals(),roster:roster(),home:shopHome(),
    attacksWon:campaign?.attacksWon,victory:campaign?.victory,allied:!!ai?.playerAlliance,
  });
  function recordAchievements(context){
    const previous=context.empire.achievements??[];
    context.badges=achievementRows(context);
    const earned=context.badges.filter(row=>row.earned&&!previous.includes(row.id)).map(row=>row.id);
    if(earned.length){
      context.empire.achievements=[...previous,...earned];
      retainCampaign(true);
    }
  }
  function claimAgeTwo(id){
    const locks=globalThis.navigator?.locks;
    if(fileMode&&isDungeonQuest(id)&&locks?.request){
      void locks.request("ptg:civ:dungeon-rewards:"+campaign.id,()=>claimAgeTwoNow(id)).catch(()=>{
        empireNotice="Could not claim the medal. Please try again.";render(now());
      });return;
    }
    return claimAgeTwoNow(id);
  }
  function claimAgeTwoNow(id){
    if(!fileMode||busy()||ai?.gameOver||catchingUp()||switchingSoloTab)return;
    const time=now();advanceForOrder(time);
    if(ai?.gameOver||catchingUp())return;
    const progress=restoreEmpire(realm), draft=structuredClone(state);
    const q=applyAgeTwoQuest(id,questExpansion(progress,draft,realm.active===1?draft:cityState()));
    if(!q)return;
    const before=state, pendingName=q.group==="donations"?"Donation sent: ":"Reward claimed: ";
    state=draft;
    if(!retainCampaign(true,progress)){state=before;render(time);return;}
    realm=progress;
    empireNotice=pendingName+q.title+".";
    render(time);
  }
  function openQuest(target){
    if(target==="found"){root.ownerDocument.querySelector("[data-empire-found]")?.focus();return;}
    if(realm.active!==1){if(advanceForOrder(now()))cacheCity();if(!showCity(1,restoreEmpire(realm)))return;}
    hall.setView("city",true);
    root.querySelector(target==="fields"?"#resources-tab":"#city-grid-tab")?.click();
    if(target==="hall")openCityBuilding("townHall",0);
    if(target==="barracks"&&freePopulation(state)===0){openCityBuilding("townHall",0);return;}
    if(target==="academy"||target==="barracks"){
      const id=target==="academy"?"school":"barracks", plot=firstCityPlot(state,id);
      if(plot!==null)openCityBuilding(id,plot);
    }
  }
  let facilityControls;
  const openCityBuilding=(id,plot)=>{
    const names={townHall:"management",barracks:"military",hospital:"military",tavern:"tavern",feastingHall:"tavern",
      walls:"defenses",rallyStation:"rally",workshop:"defenses",school:"tech",storehouse:"storage",marketplace:"marketplace",reliefStation:"relief"};
    if(id==="marketplace"&&fileMode){marketUI.open();renderMarket(now());return true;}
    if(!fileMode&&(id==="reliefStation"||id==="marketplace"))return false;
    const name=names[id];
    if(!name)return false;
    if(name==="tavern"){tavern.setMode(id==="feastingHall"?"hall":"inn");tavern.render(state,busy(),now());}
    const dialog=root.querySelector("#"+name+"-panel");
    if(dialog&&!dialog.open)dialog.showModal?.();
    facilityControls?.select(id);facilityControls?.render(state,now(),busy());
    if(id==="reliefStation")renderRelief(now());
    if(id==="rallyStation")renderRally(now());
    if(id==="barracks")military.selectQueue?.(cityPlot(state,plot)?.slot);
    if(id==="hospital")root.querySelector("[data-hospital-summary]")?.scrollIntoView?.({block:"nearest"});
    return Boolean(dialog);
  };
  const marketUI=mountMarketplace(root.querySelector("#marketplace-panel"),{
    quote:request=>quoteMarketplaceOrder(marketAt(currentPlace()),state,request,now()),
    place:request=>action(time=>{
      const place=currentPlace(),market=structuredClone(marketAt(place)),draft=structuredClone(state);
      const result=placeMarketplaceOrder(market,draft,request,time);
      return result.ok&&commitMarket(place,market,draft);
    }),
    express:id=>action(time=>{
      if(!(realm.tradeExpress>0))return false;
      const place=currentPlace(),market=structuredClone(marketAt(place)),draft=structuredClone(state);
      const result=finishMarketplaceOrderNow(market,draft,id,time);
      if(!result.ok)return false;
      const previous=campaign.marketReports[String(cityId(place))];
      addMarketReports(place,[result.order]);
      const progress={...realm,tradeExpress:realm.tradeExpress-1};
      if(commitMarket(place,market,draft,progress))return true;
      if(previous)campaign.marketReports[String(cityId(place))]=previous;else delete campaign.marketReports[String(cityId(place))];
      return false;
    }),
  });
  function renderMarket(time){
    if(!fileMode||!root.querySelector("#marketplace-panel")?.open)return;
    const market=marketAt(currentPlace()),level=marketplaceLevel(state);
    marketUI.render({level,slots:level,offers:marketplaceOffers(market,time),shipments:market.orders,
      stock:state.resources,cap:MARKET_ORDER_CAP,now:time,expressItems:realm.tradeExpress??0,blocked:busy()||catchingUp()});
  }
  const reliefDialog=root.querySelector("#relief-panel"),reliefForm=reliefDialog?.querySelector("[data-relief-aid]");
  const reliefPick=reliefDialog?.querySelector("[data-relief-target]"), reliefResource=reliefDialog?.querySelector("[data-relief-resource]"),
    reliefAmount=reliefDialog?.querySelector("[data-relief-quantity]"), reliefSend=reliefDialog?.querySelector("[data-relief-send]");
  const reliefStatus=reliefDialog?.querySelector("[data-relief-status]");
  let reliefTargetsKey="",reliefRowsKey="";
  const reliefRequest=(time,relief=campaign.reliefAid,city=state)=>({relief,ai,city,origin:currentPlace(),
    targetId:reliefPick.value,resource:reliefResource.value,amount:Number(reliefAmount.value),now:time});
  function renderRelief(time){
    if(!fileMode||!reliefDialog?.open)return;
    const origin=currentPlace(), targets=reliefTargets(ai,origin);
    const key=targets.map(ally=>ally.id+":"+ally.name).join(";");
    if(key!==reliefTargetsKey||!reliefPick.options.length){
      const chosen=reliefPick.value;
      reliefPick.replaceChildren(...targets.map(ally=>new Option(ally.name,ally.id)));
      if(targets.some(ally=>ally.id===chosen))reliefPick.value=chosen;
      reliefTargetsKey=key;
    }
    const speed=reliefSpeed(cityLevel(state,"reliefStation")),quote=quoteReliefAid(reliefRequest(time));
    text(reliefDialog.querySelector("[data-relief-summary]"),"Outgoing aid travels at "+speed+"× normal speed. Only current NPC alliance members can receive supplies.");
    text(reliefDialog.querySelector("[data-relief-preview]"),quote.ok?
      "Arrival in "+durationLabel(Math.ceil(quote.travelMs/1000))+" · improves your ally’s readiness.":quote.message);
    reliefSend.disabled=busy()||catchingUp()||!quote.ok;
    const list=reliefDialog.querySelector("[data-relief-orders]"),orders=campaign.reliefAid.orders.filter(row=>reliefOriginMatches(origin,row));
    const rows=orders.map(row=>row.targetName+" · "+displayNum(row.amount)+" "+row.resource+" · "+
      (row.refundPending?"Refund pending":durationLabel(Math.max(0,Math.ceil((row.arrivesAt-time)/1000)))));
    const rowsKey=rows.join(";");
    if(rowsKey!==reliefRowsKey){reliefRowsKey=rowsKey;list.replaceChildren(...rows.map(label=>{
      const li=root.ownerDocument.createElement("li");li.textContent=label;return li;
    }));}
  }
  reliefForm?.addEventListener("input",()=>{text(reliefStatus,"");renderRelief(now());});
  reliefForm?.addEventListener("submit",event=>{
    event.preventDefault();
    if(!fileMode||reliefSend.disabled)return;
    if(action(time=>{
      const draft=structuredClone(state), aid=structuredClone(campaign.reliefAid), result=sendReliefAid(reliefRequest(time,aid,draft));
      if(!result.ok){text(reliefStatus,result.message);return false;}
      const before=state,old=campaign.reliefAid;
      state=draft;campaign.reliefAid=aid;
      if(!retainCampaign(true)){state=before;campaign.reliefAid=old;return false;}
      text(reliefStatus,result.message);return true;
    }))renderRelief(now());
  });
  const soloShop=root.querySelector("[data-solo-shop]"), teardownDialog=root.querySelector("[data-building-teardown]");
  const soloCart=root.querySelector(".civ-cart-link");
  const downgradeButton=teardownDialog?.querySelector("[data-start-downgrade]"), destroyButton=teardownDialog?.querySelector("[data-destroy-building]");
  const stock=()=>realm.dynamite??0;
  const wheelDialog=root.querySelector("[data-prize-wheel]");
  const openLocalShop=()=>{wheelDialog?.close();if(soloShop&&!soloShop.open)soloShop.showModal();refreshTeardown();};
  function finishWheelSpin(){
    if(!fileMode||busy()||ai.gameOver||catchingUp()||switchingSoloTab)return false;
    const time=now();advanceForOrder(time);
    if(ai.gameOver||catchingUp())return false;
    const before=state, oldWheel=campaign.prizeWheel, draft=structuredClone(state), next=restoreEmpire(realm);
    const latest=currentCampaign(getStorage());
    if(latest?.id===campaign.id&&(latest.prizeWheel?.sequence??0)>(oldWheel?.sequence??0)){
      switchingSoloTab=true;globalThis.location.reload();return false;
    }
    const day=localDay(wallNow()), available=restorePrizeWheel(oldWheel,day);
    const useInventory=!available.free&&!available.paid&&(next.soloItems?.wheelTicket??0)>0;
    if(useInventory){available.paid=1;next.soloItems.wheelTicket--;}
    const outcome=spinPrizeWheel(available,day);
    if(!outcome)return false;
    const reward=outcome.reward;
    if(reward.type==="resource")creditQuestResources(draft,{[reward.item]:reward.quantity});
    else if(reward.type==="medal"&&!grantMedal(next,reward.item,reward.quantity))return false;
    else if(reward.type==="builderScript"&&!awardSoloStoreItem(next,"builderScript"))return false;
    else if(reward.type==="storeItem"&&!awardSoloStoreItem(next,reward.item))return false;
    state=draft;campaign.prizeWheel=outcome.wheel;
    if(!retainCampaign(true,next)){state=before;campaign.prizeWheel=oldWheel;return false;}
    realm=next;render(now());
    return {prizeId:reward.id,label:reward.label};
  }
  function spinLocalWheel(){
    const locks=globalThis.navigator?.locks;
    return locks?.request?locks.request("ptg:civ:prize-wheel:"+campaign.id,finishWheelSpin):finishWheelSpin();
  }
  const prizeUI=wheelDialog?mountPrizeWheel(wheelDialog,{spin:spinLocalWheel,openShop:openLocalShop}):{open(){},render(){}};
  function renderWheel(){
    if(!fileMode)return;
    const wheel=restorePrizeWheel(campaign.prizeWheel,localDay(wallNow()));
    prizeUI.render({prizes:WHEEL_PRIZES,tickets:wheel.paid+(realm.soloItems?.wheelTicket??0),freeAvailable:wheel.free,
      price:ITEMS.wheelTicket.price,lastPrize:WHEEL_PRIZES.find(p=>p.id===wheel.last?.prize)?.label,
      blocked:busy()||catchingUp()||ai.gameOver});
  }
  root.querySelector("[data-open-prize-wheel]")?.addEventListener("click",()=>{
    if(!fileMode||busy())return;
    soloShop?.close();renderWheel();prizeUI.open();
  });
  let teardownSelection=null;
  function refreshTeardown(){
    if(soloShop?.open){
      text(soloShop.querySelector("[data-dynamite-stock]"),"Dynamite: "+displayNum(stock()));
    }
    if(!teardownDialog?.open||!teardownSelection)return;
    const {id,index,field,level}=teardownSelection;
    const quote=buildingTeardownQuote(state,id,index,{field});
    if(!quote||quote.level!==level){teardownDialog.close();return;}
    const destroy=buildingTeardownQuote(state,id,index,{field,destroy:true});
    text(downgradeButton,quote.next?"Downgrade to Level "+quote.next:"Downgrade and clear plot");
    downgradeButton.disabled=busy()||!quote.allowed;
    destroyButton.hidden=!stock()||id==="townHall";
    destroyButton.disabled=busy()||!destroy?.allowed;
    const duration=quote.duration?new Intl.NumberFormat("en-US",{maximumFractionDigits:3}).format(quote.duration/1000)+"s":"Instant";
    text(teardownDialog.querySelector("[data-teardown-details]"),
      (quote.allowed?"One level down: "+duration+". ":quote.reason+" ")+
      (!destroyButton.hidden?"Destroy clears every level instantly. ":"")+"No resources are refunded.");
    text(teardownDialog.querySelector("[data-teardown-note]"),!destroyButton.hidden&&!destroy?.allowed&&quote.allowed?destroy.reason:"");
  }
  const hallDowngrade=root.querySelector("[data-hall-downgrade]");
  hallDowngrade?.addEventListener("click",()=>openTeardown("townHall",0,false,hallDowngrade.closest("dialog")));
  function openTeardown(id,index,field,source){
    if(!fileMode||!teardownDialog)return;
    const quote=buildingTeardownQuote(state,id,index,{field});
    if(!quote)return;
    teardownSelection={id,index,field,level:quote.level,source};
    text(teardownDialog.querySelector("[data-teardown-title]"),FIELD_INFO[id]?.label??CITY_CATALOG[id]?.label??id);
    teardownDialog.showModal();
    refreshTeardown();
  }
  function submitTeardown(destroy){
    if(!teardownSelection)return;
    const {id,index,field,level,source}=teardownSelection;
    if(action(time=>{
      const q=buildingTeardownQuote(state,id,index,{field,destroy});
      if(!q?.allowed||q.level!==level)return false;
      if(!destroy)return startBuildingDowngrade(state,id,index,time,field);
      if(!stock()||!destroyCityBuilding(state,id,index,field))return false;
      realm.dynamite=stock()-1;return true;
    })){
      if(teardownDialog.open)teardownDialog.close();
      if(source?.open)source.close();
    }
  }
  downgradeButton?.addEventListener("click",()=>submitTeardown(false));
  destroyButton?.addEventListener("click",()=>submitTeardown(true));
  if(fileMode&&soloShop&&soloCart){
    soloCart.setAttribute("aria-label","Solo Item Shop");soloCart.title="Solo Item Shop";
    soloCart.setAttribute("aria-haspopup","dialog");
    soloCart.addEventListener("click",event=>{event.preventDefault();openLocalShop();});
    for(const link of root.querySelectorAll('a[href^="axolotl-civilisation-shop.html"]'))if(link!==soloCart)
      link.addEventListener("click",event=>{event.preventDefault();link.closest("dialog")?.close();openLocalShop();});
  }

  const plotInspector=mountPlotInspector(root,{
    catalog:fileMode?Object.fromEntries(Object.entries(CITY_CATALOG).filter(([id])=>!isRemovedSoloHousing(id))):CITY_CATALOG,
    getHousing:()=>({population:state.population,base:populationLimit(state),capacityForLevel:fileMode?soloHouseCapacity:null,
      loyalty:state.loyalty?.value??100-state.taxRate,research:(state.techLevels.homeExtensions??0)+2*(state.techLevels.upperStories??0)}),
    getPlot:plot=>cityPlot(state,plot),
    quote:(plot,id)=>{
      const q=cityBuildQuote(state,plot,id,permitLimits());
      if(!q)return q;
      const unavailable=saves.isLoading()?"Wait for your city to finish loading.":saves.isShopBusy()?"Wait for the current shop action to finish.":"";
      const seconds=Math.ceil(timedJobDuration(shop?.meta(),now(),constructionMillis(state,q))/1000);
      return {...q,seconds,instant:q.seconds>0&&!seconds,
        allowed:q.allowed&&!unavailable,requirements:[unavailable,...(q.requirements??[q.reason])].filter(Boolean)};
    },
    build:(plot,id)=>action(time=>beginCityOrder(plot,id,time)),
    open:openCityBuilding,
    teardown:fileMode?(id,index,source)=>openTeardown(id,index,false,source):null,
    speedup:plot=>{
      const job=state.construction;
      if(job?.plot===plot&&!job.downgrade&&job.finishesAt>now())shop.openSpeedups("construction",job,CITY_CATALOG[job.id].label);
    },
  });
  facilityControls=mountFacilityControls(root,{open:openCityBuilding,quote:(plot,id)=>{const q=cityBuildQuote(state,plot,id,permitLimits());return q&&{...q,seconds:Math.ceil(timedJobDuration(shop?.meta(),now(),constructionMillis(state,q))/1000),allowed:q.allowed&&!busy()};},upgrade:(plot,id)=>action(time=>beginCityOrder(plot,id,time)),teardown:fileMode?(id,index,source)=>openTeardown(id,index,false,source):null,speedup:plot=>{const job=state.construction;if(job?.plot===plot&&!job.downgrade&&job.finishesAt>now())shop.openSpeedups("construction",job,CITY_CATALOG[job.id].label);}});
  const cityQueues=mountCityQueues(root), homeArmy=mountHomeArmy(root);
  const gameControls=root.querySelector("[data-mobile-game-toggle]");
  gameControls?.addEventListener("click",()=>gameControls.setAttribute("aria-expanded",String(gameControls.getAttribute("aria-expanded")!=="true")));
  const starterTab=root.ownerDocument?.querySelector?.("[data-civ-view=quests]");
  const starterCueKey=campaign?"ptg:civ:starter-tab:"+campaign.id:"";
  let visitedStarterTab=false;
  if(starterCueKey)try{visitedStarterTab=globalThis.sessionStorage?.getItem(starterCueKey)==="1";}catch{}
  const rallyDialog=root.querySelector("#rally-panel");
  const transportPlaces=()=>roster().map(place=>({...place,uid:cityId(place)}));
  const recallableMarch=()=>state.expeditions?.march??ownRivalMarch()??ownSettlement();
  function recallLocalTransport(id,arrival,time){
    if(!fileMode)return false;
    const prior=campaign.cityTransfers, draft=structuredClone(prior);
    const place=roster().find(row=>cityId(row)===id);if(!place)return false;
    const active=realm.active===place.id, old=active?state:place.id===1?capitalRaw:realm.cities[place.id-2].state;
    const next=active?structuredClone(state):restoreCivilisation(old,time,{upgradeAcademy:true,soloLoyalty:true,sharedResearch:true,classicHousing:true,classicResources:true,fastSolo:true});
    if(!active)advanceCivilisation(updateValleyRates(next,place),time,{unlimitedOffline:true});
    if(!recallCityTransfer(draft,id,arrival,time,next))return false;
    const set=value=>{if(active)state=value;else if(place.id===1)capitalRaw=value;else realm.cities[place.id-2].state=value;};
    set(active?next:pack(next));campaign.cityTransfers=draft;
    if(!retainCampaign(true)){set(old);campaign.cityTransfers=prior;return false;}
    return true;
  }
  const cityTransfer=fileMode?mountCityTransfer(root,{
    read:()=>({state,origin:{...currentPlace(),uid:cityId(currentPlace())},cities:transportPlaces(),orders:campaign.cityTransfers.orders,
      now:now(),blocked:busy()||catchingUp()||ai?.gameOver}),
    send:args=>{
      let reason;
      const ok=action(time=>{
        const places=transportPlaces(),origin=places.find(place=>place.uid===cityId(currentPlace()));
        if(origin?.uid!==args.sourceId)return false;
        const oldTransport=campaign.cityTransfers, draft=structuredClone(oldTransport), before=state,next=structuredClone(state);
        const transfer=startCityTransfer(draft,origin,places.find(place=>place.uid===args.targetId),next,args,time);
        if(!transfer.ok){reason=transfer.reason;return false;}
        campaign.cityTransfers=draft;state=next;
        if(!retainCampaign(true)){campaign.cityTransfers=oldTransport;state=before;reason="Could not save your transport.";return false;}
        return true;
      });return {ok,message:ok?(args.kind==="reinforce"?"Reinforcements sent. The troops will remain at the destination.":"Transport sent. The troops will return after delivery."):reason??"This city cannot send a shipment right now."};
    },recall:row=>({ok:action(time=>recallLocalTransport(row.origin,row.arrivesAt,time))}),
  }):null;
  const armyCity=place=>place.id===realm.active?state:place.id===1?capitalRaw:place.state;
  const marchOverview=()=>collectSoloMarches(roster().map(city=>({...city,state:armyCity(city)})),{
    rivalMarches:campaign?.rivalMarches,settlement:campaign?.settlement,transport:campaign?.cityTransfers,incoming:ai?.incoming,rivals:ai?.rivals,at:Math.min(now(),ai?.updatedAt??now())
  });
  const rally=mountRallyMarches(rallyDialog,{refresh:()=>tick(),recall:row=>action(time=>{
    const from=roster().find(place=>cityId(place)===row.cityId);
    if(!from)return false;
    if(row.slot===4)return recallLocalTransport(row.cityId,row.arrivesAt,time);
    const city=armyCity(from);
    const march=row.slot===0?city?.expeditions?.march:row.slot===1?campaign?.rivalMarches?.[row.cityId]:
      campaign?.settlement?.origin===row.cityId?campaign.settlement:null;
    if(march?.arrivesAt!==row.arrivesAt||!recallMarch(march,time,row.slot===0?MARCH_MS:0))return false;
    empireNotice="March recalled. Your troops are turning back.";return true;
  })});
  function renderRally(time){
    if(!rallyDialog?.open)return;
    text(root.querySelector("[data-rally-status]"),"Level "+owned(state,"rallyStation")+"/10 · "+displayNum(marchCapacity(state))+" troops per march");
    rally.render({marches:marchOverview(),now:time,blocked:busy()||catchingUp()||ai?.gameOver});
  }
  const sharedResearchNote=root.querySelector("[data-shared-research-note]");if(sharedResearchNote)sharedResearchNote.hidden=!fileMode;
  const cityGrid=mountTownPlanner(root.querySelector("[data-city-grid]"),{
    read:()=>state.city?.plan,
    getPlot:cityPlot,
    onBuild:plot=>plotInspector.open(plot),
    onOpen:openCityBuilding,directFacilities:fileMode,
  });
  const fieldUI=mountFields(root,{
    scripts:()=>realm.builderScripts,
    teardown:fileMode?(id,index,source)=>openTeardown(id,index,true,source):null,
    canBuild:id=>canBuild(state,id),canUpgrade:(id,index)=>canUpgradeField(state,id,index,plotQuote(state,id,index,permitLimits())),
    duration:(quote,time)=>{const seconds=Math.ceil(timedJobDuration(shop?.meta(),time,constructionMillis(state,quote))/1000);return seconds?durationLabel(seconds):"Instant";},
    place:id=>{const job=state.construction;if(job?.id===id&&job.field===undefined&&job.finishesAt>now())shop.openSpeedups("construction",job,BUILDINGS[id].label);else return action(time=>startBuilding(state,id,time,shop?.meta(),permitLimits()));},
    upgrade:(id,index)=>{const job=state.construction;if(job?.id===id&&job.field===index&&job.finishesAt>now())shop.openSpeedups("construction",job,BUILDINGS[id].label+" field #"+(index+1));else action(time=>beginFieldUpgrade(id,index,time));},
  });
  const prestige=mountVerifiedRankings(root,{savedCity:!!accountSession&&fileMode});
  const campaignRanks=mountCampaignStandings(root);
  const hall = root.querySelector("[data-civ-view-panel=city]") ? mountExpeditions(root,{
    reportsStorage:firebaseSession?getStorage:undefined,
    loadoutScope:accountSession?.uid?"account:"+accountSession.uid:undefined,
    autoDungeon:fileMode?{
      read:()=>campaign?.autoDungeon??null,
      start:(level,troops)=>action(time=>{
        if(legacyAutoDungeonBlocked(currentPlace(),state))return false;
        const plan=createAutoDungeon(state,time,{level,troops});
        if(!plan)return false;
        const old=campaign.autoDungeon;
        campaign.autoDungeon={...plan,origin:cityId(currentPlace())};
        if(!retainCampaign(true)){if(old)campaign.autoDungeon=old;else delete campaign.autoDungeon;return false;}
        return true;
      }),
      stop:stopLegacyAutoDungeon,
      canConfigure:()=>!switchingSoloTab&&!leavingCloud&&!firebaseSession?.blocked&&!firebaseSession?.failed&&!saves.isLoading()&&!saves.isShopBusy()&&!catchingUp()&&!ai?.gameOver,
      isPaused:paused,
      originName:id=>roster().find(place=>String(cityId(place))===String(id))?.label,
    }:null,
    send:(level,troops,hero,target)=>!ownRivalMarch()&&!ownSettlement()&&!isOwnCityTile(target)&&!npcCityAt(ai,{region:currentPlace().region,x:target?.x,y:target?.y})&&action(time=>{
      if(battleTile(target?.x,target?.y)?.kind==="barbarian"){
        const states=[realm.active!==1?capitalRaw:null,...realm.cities.filter(c=>c.id!==realm.active&&c.region===currentPlace().region).map(c=>c.state)];
        if(states.some(s=>{const route=s?.expeditions?.march?.route;return battleTile(route?.toX,route?.toY)?.kind==="barbarian";})){
          empireNotice="Return to the city with your active barbarian raid before sending another.";return false;
        }
        syncSieges(time);
      }
      return dispatchDungeon(state,level,troops,time,hero,target,currentPlace(),undefined,{chargeFood:fileMode});
    }),
    conquestSlot:()=>conquestSlot(realm,totals()),
    gatherResource:(tile,troops)=>(!ai||valleyFor(tile.x,tile.y)?.controlled)&&!ownRivalMarch()&&!ownSettlement()&&!isOwnCityTile(tile)&&action(time=>dispatchResourceExpedition(state,troops,time,tile,currentPlace(),{chargeFood:fileMode})),
    quoteResource:(tile,troops)=>ai&&!valleyFor(tile.x,tile.y)?.controlled||ownRivalMarch()||ownSettlement()||isOwnCityTile(tile)?null:resourceExpeditionQuote(state,troops,tile,currentPlace(),{chargeFood:fileMode}),
    ownedCities:mapCities,
    ownCityShipment:fileMode?(site,kind)=>{const target=transportPlaces().find(row=>{const p=worldCity(row);return p.x===site.x&&p.y===site.y&&row.uid!==cityId(currentPlace())&&row.region===currentPlace().region;});if(target)cityTransfer?.open(target.uid,kind);}:null,
    eventDate,
    reportsKey:()=>fileMode?campaign.id+":city:"+cityId(currentPlace()):saves.deviceKey()+":city:"+realm.active,
    allMarches:ai?marchOverview:null,
    soloReports:()=>ai?{incoming:ai.incoming,events:ai.events,cityId:cityId(currentPlace()),difficulty:ai.difficulty,rivalMarch:ownRivalMarch()??ownSettlement(),marketReports:campaign.marketReports[String(cityId(currentPlace()))]??[]}:null,
    fightRival:startRivalMarch,rivalQuote,heroAway:awayOnAttack,heroName:id=>fileMode?recruitedMayorName(campaign,cityId(currentPlace()),id):null,quoteScout:fileMode?quoteScout:null,sendScout:fileMode?sendScout:null,
    rivalCities:rivalPlaces,
    scoutAncient:id=>ai?ancientDefense(id,campaign.ancients?.[id],now()):null,
    scoutAbandoned:id=>campaign?.abandoned?.[id]?abandonedDefense(campaign.abandoned[id],now()):null,
    valleyFor, valleyStamp,
    quoteSettlement,sendSettlement,chargeMarchFood:fileMode,
    canSend:()=>!saves.isLoading() && !saves.isShopBusy()&&!ownRivalMarch()&&!ownSettlement()&&!catchingUp(),
    marchBlocker:()=>catchingUp()?"Waiting for offline activity to catch up.":"",
    onView:view=>{
      const header=root.querySelector(".civ-city-heading");if(header)header.inert=view!=="city";
      if(view==="quests"&&!visitedStarterTab){
        visitedStarterTab=true;starterTab?.removeAttribute("data-starter-quest-cue");starterTab?.removeAttribute("title");
        if(starterCueKey)try{globalThis.sessionStorage?.setItem(starterCueKey,"1");}catch{}
      }
    },
    cityTile:()=>currentPlace(),
  }) : {render() {}};
  const gatesToggle=root.querySelector("[data-open-city-gates]");
  const gatesControl=root.querySelector("[data-city-gates]");
  if(gatesControl)gatesControl.hidden=!fileMode;
  gatesToggle?.addEventListener("change",()=>action(()=>{
    if(!fileMode||state.gatesOpen===gatesToggle.checked)return false;
    state.gatesOpen=gatesToggle.checked;
    return true;
  }));
  const fortForm = root.querySelector("[data-fort-form]");
  const defenseType = fortForm?.querySelector("[data-fort-type]");
  const defenseQty = fortForm?.querySelector("[data-fort-quantity]");
  const defenseButton = fortForm?.querySelector("[data-build-fort]");
  const defenseList = root.querySelector("[data-fort-roster]");
  if (fortForm) {
    for(const [id,item] of Object.entries(FORTS)) {
      const option=root.ownerDocument.createElement("option"), status=root.ownerDocument.createElement("li");
      option.value=id;option.textContent=item.label;defenseType.append(option);
      status.dataset.fortId=id;defenseList.append(status);
    }
    fortForm.addEventListener("submit",event=>{
      event.preventDefault();action(time=>startFort(state,defenseType.value,Number(defenseQty.value),time));
    });
    defenseType.addEventListener("change",()=>render(now()));
    defenseQty.addEventListener("input",()=>render(now()));
  }
  const saves = createVillageSaves({
    storage:getStorage,
    apply(raw) {
      alignRealm(raw);
      state = restoreCivilisation(realm.active===1?raw:realm.cities[realm.active-2].state, now(),{upgradeAcademy:true,soloLoyalty:fileMode,sharedResearch:fileMode,classicHousing:fileMode,classicResources:fileMode,fastSolo:fileMode});
      syncSieges(now());
      render(now());
    },
    snapshot() {
      if(realm.active!==1)return capitalRaw??pack(restoreCivilisation(null,now(),{upgradeAcademy:true,soloLoyalty:fileMode,sharedResearch:fileMode,classicHousing:fileMode,classicResources:fileMode,fastSolo:fileMode}));
      advanceCity(now());
      return pack(state);
    },
    notify({message, saving, loading, conflict}) {
      text(saveStatus, message);
      if (saveButton) saveButton.disabled = saving || loading || conflict;
      if (loadButton) {
        loadButton.hidden = !conflict;
        loadButton.disabled = saving || loading;
      }
      render(now());
    },
  });
  alignRealm(saved);
  if(realm.active!==1)state=restoreCivilisation(realm.cities[realm.active-2].state,now(),{upgradeAcademy:true,soloLoyalty:fileMode,sharedResearch:fileMode,classicHousing:fileMode,classicResources:fileMode,fastSolo:fileMode});
  updateValleyRates();
  const empireUI=mountEmpireUi(root,{cycle:cycleCity,found:foundCity,unlock:unlockExpansion,claim:claimQuest,claimAgeTwo,open:openQuest,tutorial:status=>{
    if(paused())return;
    const progress=restoreEmpire(realm);progress.tutorial=status;
    if(writeRealm(progress))realm=progress;
    render(now());
  }});
  const cityShopSaves={...saves,isLoading:()=>realm.active!==1||saves.isLoading(),shopPurchase:run=>{
    if(realm.active!==1)throw Error("Star Coin purchases are available in City 1.");
    return saves.shopPurchase(run);
  }};
  function useSoloItem(id,choice){
    if(busy()||ai?.gameOver||catchingUp()||switchingSoloTab)return {error:"Finish loading or resume the game first."};
    const time=now();advanceForOrder(time);
    const before=state, previousHome=campaign.home, draft=structuredClone(state), next=restoreEmpire(realm);
    let result;
    if(id==="randomTp"||id==="advancedTp"){
      if(!(next.soloItems?.[id]>0))return {error:"You don’t own that teleport."};
      const place=currentPlace(), currentId=cityId(place);
      if(cityTransferInvolves(campaign.cityTransfers,currentId))return {error:"Wait for the active resource transport before moving this city."};
      if(place.ancient||place.npc||draft.expeditions?.march||campaign.settlement||Object.keys(campaign.rivalMarches??{}).length||
        (ai.incoming??[]).some(order=>order.cityId===currentId)||Object.values(campaign.territory??{}).some(holding=>holding.owner===currentId)||
        campaign.marketplaces?.[currentId]?.orders?.length||campaign.heroLoyalty?.[currentId]||campaign.mayorCaptives?.some(c=>c.attacker?.id===currentId||c.defender?.id===currentId))
        return {error:"Move an ordinary city without active marches, valleys, trades, or prisoner ties."};
      const occupied=[...roster(),...npcCities(ai,place.region),...Object.values(campaign.abandoned??{}).filter(site=>!site.captured).map(site=>({...site,kind:"rival-city",worldX:site.x,worldY:site.y}))];
      const quote=target=>settlementSite({roster:occupied,place,target});
      let destination;
      if(id==="advancedTp"){const point=parseMapCoordinates(choice);if(point)destination=quote(point);}
      else{
        const offset=Math.floor(Math.random()*WORLD_SIZE**2);
        for(let i=0;i<WORLD_SIZE**2&&!destination;i++){const p=(i+offset)%(WORLD_SIZE**2);destination=quote({x:p%WORLD_SIZE,y:Math.floor(p/WORLD_SIZE)});}
      }
      if(!destination)return {error:"Choose an empty Plains tile that no city occupies."};
      if(next.active===1)campaign.home=destination;else Object.assign(next.cities[next.active-2],destination);
      next.soloItems[id]--;result={message:"City moved to "+destination.worldX+", "+destination.worldY+"."};
    }else result=applySoloInventoryItem(draft,next,id,choice,time,grossProductionRate);
    if(result.error)return result;
    state=draft;
    if(!retainCampaign(true,next)){state=before;campaign.home=previousHome;return {error:"Could not save the item use. The item was not used."};}
    realm=next;updateValleyRates();advanceForOrder(time);cacheCity(true);render(time);return result;
  }
  if(fileMode){
    const inventory=mountSoloInventory(root,{use:useSoloItem,options:id=>soloInventoryOptions(state,id,now())});
    root.querySelector("[data-open-solo-items]")?.addEventListener("click",()=>{soloShop?.close();inventory.open();});
    root.querySelector("[data-army-inventory-open]")?.addEventListener("click",()=>inventory.render(realm.soloItems,busy()));
    shop={meta:()=>({boostUntil:realm.soloBoostUntil??0}),render:()=>inventory.render(realm.soloItems,busy()),busy:()=>false,
      openSpeedups:()=>{inventory.open();inventory.render(realm.soloItems,busy());}};
  }else shop = mountShop(root,{now,state:()=>state,saves:cityShopSaves,canSpend:()=>realm.active===1,grossRate:grossProductionRate});
  saveButton?.addEventListener("click", () => {
    if(fileMode){void saveCampaign();return;}
    if(realm.active===1){void saves.saveNow();return;}
    advanceCity(now());
    text(saveStatus,cacheCity(true)?"Saved on this device.":"This browser blocked the device save.");
    render(now());
  });
  loadButton?.addEventListener("click", () => void saves.loadCloud());
  const prison=root.querySelector("[data-mayor-prison]"), prisonBody=root.querySelector("[data-mayor-prison-body]");
  const prisonButton=root.querySelector("[data-open-mayor-prison]");
  if(prisonButton&&prison){
    prisonButton.hidden=!fileMode;
    prisonButton.addEventListener("click",()=>{if(!paused()&&!prison.open){prison.showModal();render(now());}});
  }
  function redrawPrison(time){
    if(!prison?.open)return;
    const status=prison.querySelector("[data-mayor-prison-status]");
    renderMayorCaptives(prisonBody,campaign, {now:time,onRelease:row=>action(at=>{
      const released=releaseMayor(campaign,row.id,at);
      if(released)text(status,mayorCaptureSummary(released));
      return Boolean(released);
    }),onRecruit:row=>action(at=>{
      const slot=roster().find(place=>String(cityId(place))===row.attacker.id);
      const target=slot?.id===realm.active?state:slot?.id===1?capitalRaw:slot?.state;
      if(!target||!(target.buildings?.tavern>0)||Object.keys(target.heroes??{}).length>=heroCapacity(target)){
        text(status,"The holding city needs an Inn and an open Feasting Hall slot.");return false;
      }
      const scheduled=scheduleMayorRecruitment(campaign,row.id,at);
      if(scheduled)text(status,"Recruitment started. You can still release the mayor before it completes.");
      return Boolean(scheduled);
    })});
  }
  const pauseButton=root.querySelector("[data-solo-pause]"), pauseDialog=root.querySelector("[data-solo-pause-dialog]");
  const attackAlert=fileMode?mountCivilisationAttackAlert(root,{scope:()=>campaign.id,paused:()=>paused()||ai.gameOver||switchingSoloTab,now}):null;
  const attackToggle=root.querySelector("[data-civ-attack-alert]");
  if(attackToggle)attackToggle.hidden=!attackAlert;
  function updatePauseUi(){
    if(!fileMode)return;
    if(pauseButton){
      pauseButton.hidden=!!ai.gameOver;
      pauseButton.disabled=busy()||catchingUp();
      pauseButton.setAttribute("aria-pressed",String(paused()));
    }
    if(!pauseDialog)return;
    if(paused()&&!ai.gameOver){
      if(!pauseDialog.open)pauseDialog.showModal();
      text(pauseDialog.querySelector("[data-paused-truce]"),soloProtectionActive(ai)?
        "Beginner truce stays active while paused. It ends at Town Hall 5 or when you launch an attack.":"");
    }else if(pauseDialog.open)pauseDialog.close();
  }
  if(fileMode){
    pauseDialog?.addEventListener("cancel",event=>event.preventDefault());
    root.ownerDocument.addEventListener("keydown",event=>{
      if(pauseDialog?.open&&event.key==="Escape"){event.preventDefault();event.stopImmediatePropagation();}
    },true);
    pauseButton?.addEventListener("click",()=>{
      if(busy()||ai.gameOver||switchingSoloTab)return;
      const realAt=wallNow(), gameAt=soloGameTime(campaign.clock,realAt);
      // Finish only events already due when the player clicks Pause.
      for(let passes=0;passes<12&&ai.updatedAt<gameAt&&!ai.gameOver;passes++)runSolo(gameAt);
      if(ai.gameOver||ai.updatedAt<gameAt){render(now());return;}
      const before=campaign.clock;
      campaign.clock=pauseSoloClock(before,realAt);
      if(!retainCampaign(true)){campaign.clock=before;text(saveStatus,"Pause couldn't be saved.");}
      render(now());
    });
    pauseDialog?.querySelector("[data-solo-resume]")?.addEventListener("click",()=>{
      if(!paused()||switchingSoloTab)return;
      const before=campaign.clock, realAt=wallNow();
      campaign.clock=resumeSoloClock(before,realAt);
      if(!retainCampaign(true)){
        campaign.clock=before;
        text(pauseDialog.querySelector("[data-paused-status]"),"Resume couldn't be saved. Your game is still paused.");
      }else{
        text(pauseDialog.querySelector("[data-paused-status]"),"");updatePauseUi();pauseButton?.focus();
      }
      render(now());
    });
    pauseDialog?.querySelector("[data-paused-save]")?.addEventListener("click",()=>void saveCampaign());
    globalThis.addEventListener?.("storage",event=>{
      if(event.key!==SOLO_CONTINUE||!event.newValue)return;
      try{
        const latest=JSON.parse(event.newValue);
        if(latest.id===campaign.id&&!truceEndedInAnotherTab(latest)&&!hasNewShopReceipts(realm,latest.empire)&&JSON.stringify(latest.clock??null)===JSON.stringify(campaign.clock??null))return;
        switchingSoloTab=true;globalThis.location.reload();
      }catch{}
    });
    root.querySelector("[data-solo-abandon]")?.addEventListener("click",abandonPlace);
    root.querySelector("[data-solo-save-final]")?.addEventListener("click",()=>void saveCampaign());
    defeat?.addEventListener("cancel",event=>event.preventDefault());
    allianceUi=mountSoloAlliance(root,{state:()=>ai,stats:aiStats,cities:aiCities,action:(kind,args)=>{
      if(paused())return {ok:false,message:"Resume Solo before issuing orders."};
      if(firebaseSession&&(firebaseSession.blocked||firebaseSession.failed||leavingCloud))return {ok:false,message:"Restore the Firebase connection before issuing orders."};
      if(ai.gameOver)return {ok:false,message:"This campaign has ended."};
      if(kind==="attack"&&!confirmProtectionAttack())return {ok:false,message:"Attack cancelled. Beginner truce is still active."};
      advanceForOrder(now());
      const result=soloAllianceAction(ai,kind,args,{now:now(),stats:aiStats(),cities:aiCities()});
      if(result.ok){if(kind==="attack")advanceProtectionOnAttack();if(result.reward)addPrestige(state,result.reward);retainCampaign(true);render(now());}
      return result;
    }});
    if(!firebaseSession)globalThis.addEventListener?.("pagehide",()=>retainCampaign(true));
    text(root.querySelector("[data-solo-mode]"),modeText());
  }
  root.querySelector("[data-reset-solo]")?.addEventListener("click",()=>{
    if(globalThis.confirm("Start a fresh Solo city on this device? Your old city is backed up. Your cloud city, RPG, and Star Coins will not change."))saves.startFreshSolo();
  });
  root.querySelector("[data-restore-solo]")?.addEventListener("click",()=>saves.restorePreviousSolo());
  const cdn = "https://www.gstatic.com/firebasejs/13.2.0/";
  const campaignShop=root.querySelector("[data-portable-shop-items]");
  const portableButtons=[];
  if(fileMode&&campaignShop){
    const doc=root.ownerDocument, status=soloShop.querySelector("[data-portable-shop-status]"),
      balance=soloShop.querySelector("[data-portable-balance]");
    const showBalance=n=>text(balance,"Wallet: "+displayNum(n)+" Star Coins");
    for(const id of SOLO_STORE_ITEMS){
      const item=ITEMS[id], card=doc.createElement("article"), name=doc.createElement("strong"), description=doc.createElement("p"), button=doc.createElement("button");
      name.textContent=item.name;description.textContent=item.description;button.type="button";button.className="ptg-theme-exempt";
      button.dataset.portableItem=id;
      card.append(name,description,button);campaignShop.append(card);
      let control;
      control=mountPortableCampaignItem(button,{
        item:id,campaignId:()=>campaign.id,
        canBuy:()=>!paused()&&!firebaseSession?.blocked&&!firebaseSession?.failed&&!leavingCloud&&!ai.gameOver&&!switchingSoloTab&&!portableButtons.some(other=>other!==control&&other.busy())&&(id!=="wheelTicket"||(realm.soloItems?.wheelTicket??0)+(campaign.prizeWheel?.paid??0)<WHEEL_PAID_CAP),
        status,onBalance:showBalance,grant:async receipt=>{
          if(switchingSoloTab||receipt.campaignId!==campaign.id)return false;
          const next=restoreEmpire(realm);
          if(!applyPortableCampaignReceipt(campaign.id,next,receipt)||!retainCampaign(true,next))return false;
          realm=next;render(now());return !firebaseSession||await saveSoloAccount(true);
        },
      });
      portableButtons.push(control);
    }
    let account=null;
    Promise.all([import("./firebase.js"),import(cdn+"firebase-auth.js"),import(cdn+"firebase-firestore.js")])
      .then(([{auth,db,usingLocalFirebaseEmulators},{onIdTokenChanged},sdk])=>{
        onIdTokenChanged(auth,user=>{
          const verified=!usingLocalFirebaseEmulators&&user?.emailVerified&&!user?.isAnonymous?user:null;account=verified;
          for(const control of portableButtons)control.connect(verified);
          text(balance,verified?"Checking Star Coin balance…":"Sign in with a verified account to use Star Coins.");
          if(verified)void firestoreWalletReader(sdk,db)(verified.uid)
            .then(n=>{if(account===verified)showBalance(n);})
            .catch(()=>{if(account===verified)text(balance,"Star Coin balance unavailable.");});
        });
      }).catch(()=>text(status,"Account connection unavailable."));
  }
  if(firebaseSession){
    prestige.connect(accountSession.user);
    root.querySelector("#civ-save").hidden=true;
    accountSave.hidden=false;accountSave.addEventListener("click",()=>void saveSoloAccount(true));
    for(const button of root.querySelectorAll("[data-paused-save],[data-solo-save-final]"))text(button,"Save to Firebase");
    text(saveStatus,"This campaign only saves and loads through Firebase.");
    text(accountStatus,"Loaded from Firebase. Autosave is on.");
    text(root.querySelector("[data-solo-defeat-copy]"),"Your last city fell. Manage your Firebase campaigns from the Server List.");
    globalThis.setInterval(()=>{if(!firebaseSession.failed)void saveSoloAccount();},15_000);
    document.addEventListener("visibilitychange",()=>{if(document.hidden&&firebaseSession.pending)void saveSoloAccount();});
    globalThis.addEventListener("beforeunload",event=>{if(firebaseSession.pending){event.preventDefault();event.returnValue="";}});
    for(const link of root.querySelectorAll(".civ-back-server"))link.addEventListener("click",async event=>{
      if(!firebaseSession.pending)return;
      event.preventDefault();if(leavingCloud)return;leavingCloud=true;
      if(await saveSoloAccount())globalThis.location.assign(link.href);else leavingCloud=false;
    });
  }else if(fileMode&&accountSave&&soloCloudHost(location.hostname)){
    accountSave.addEventListener("click",()=>void saveSoloAccount(true));
    Promise.all([import("./firebase.js"),import(cdn+"firebase-auth.js"),import(cdn+"firebase-firestore.js")])
      .then(([{auth,db,usingLocalFirebaseEmulators},{onIdTokenChanged},sdk])=>{
        if(usingLocalFirebaseEmulators)return;
        onIdTokenChanged(auth,user=>{
          prestige.connect(user);
          const next=canUseSoloCloud(user)?user:null;
          if(next?.uid===soloCloudOwner?.uid)return;
          soloCloudOwner=next;soloCloudStore=next?firestoreSoloBackup(sdk,db):null;
          accountSave.hidden=!next;accountSave.disabled=soloCloudBusy||!next;cloudBlocked=false;
          cloudSavedAt=wallNow();
          text(accountStatus,next&&soloCloudBinding(globalThis.sessionStorage,next.uid,campaign.id)?"Firebase autosave on for this game.":"");
          if(next)try{
            if(globalThis.sessionStorage.getItem(SOLO_NEW_BACKUP)===campaign.id){
              globalThis.sessionStorage.removeItem(SOLO_NEW_BACKUP);
              void saveSoloAccount(false,true);
            }
          }catch{}
        });
      }).catch(()=>{});
    globalThis.setInterval(()=>void saveSoloAccount(),15_000);
  }
  // Preview tabs aren’t real players. The Worker still enforces verified identity and owner access.
  let playerPresence=null;
  if(fileMode&&["princesstg-creations.com","www.princesstg-creations.com","princesstgcreations.pages.dev"].includes(globalThis.location?.hostname)){
    const presence=playerPresence=mountCivilisationPresence(root,{isPlaying:()=>!ai.gameOver&&!paused()&&!switchingSoloTab});
    Promise.all([import("./firebase.js"),import(cdn+"firebase-auth.js")])
      .then(([{auth,usingLocalFirebaseEmulators},{onIdTokenChanged}])=>{
        if(!usingLocalFirebaseEmulators)onIdTokenChanged(auth,user=>{
          presence.connect(user);
          if(firebaseSession)prestige.connect(accountSession.accountMatches()?user:null);
        });
      }).catch(()=>{});
  }
  if (!fileMode && (saveButton || root.querySelector?.("[data-shop-items]"))) {
    Promise.all([import("./firebase.js"), import(cdn + "firebase-auth.js"), import(cdn + "firebase-firestore.js")])
      .then(([{app,auth,db,usingLocalFirebaseEmulators}, {onAuthStateChanged}, sdk]) => {
        const store = firestoreVillageStore(sdk, db);
        onAuthStateChanged(auth, user => {
          prestige.connect(user);
          shop.connect(user,auth,usingLocalFirebaseEmulators,firestoreWalletReader(sdk,db));
          void saves.select(user && !user.isAnonymous ? {
            uid:user.uid, scope:app.options.projectId + (usingLocalFirebaseEmulators ? "-preview" : ""), store,
          } : {});
        });
      }).catch(() => { text(saveStatus, "Account connection unavailable. Save Game saves on this device."); });
  }
  function render(time) {
    playerPresence?.activityChanged();
    if(starterTab&&fileMode){
      const cue=!visitedStarterTab&&Boolean(nextStarterQuest(realm.claims));
      if(starterTab.hasAttribute("data-starter-quest-cue")!==cue){
        starterTab.toggleAttribute("data-starter-quest-cue",cue);
        if(cue)starterTab.title="Starter quests are available";else starterTab.removeAttribute("title");
      }
    }
    cityGrid.update(state,time);facilityControls.render(state,time,busy());
    const shipments=selectedCityShipments(campaign?.cityTransfers,cityId(currentPlace()),transportPlaces(),time);
    const rallyMarch=recallableMarch()??shipments[0];
    const threats=ai?.incoming.length?marchOverview().incoming:[];
    const selectedCity=cityId(currentPlace());
    cityQueues.render(state,time,{march:rallyMarch,shipments,incoming:threats,
      dungeonIncoming:threats.filter(order=>order.cityId===selectedCity)});
    renderRally(time);
    cityTransfer?.render();
    plotInspector.refresh();
    renderMarket(time);
    renderRelief(time);
    if(wheelDialog?.open)renderWheel();
    if(soloShop?.open)for(const control of portableButtons)control.refresh();
    const restoreSolo=root.querySelector("[data-restore-solo]");
    if(restoreSolo)restoreSolo.hidden=fileMode||!saves.isFreshSolo();
    if(fileMode){
      const truce=root.querySelector("[data-solo-truce]");
      if(truce){
        truce.hidden=!soloProtectionActive(ai);
        if(!truce.hidden)text(truce,"Beginner truce: until Town Hall 5 or your first qualifying attack. Dungeons and Barbarian cities are exempt.");
      }
      text(root.querySelector("[data-solo-objective]"),campaign.victory?"Solo campaign won":"Solo goal: conquer ("+ANCIENT_CAPITAL.x+", "+ANCIENT_CAPITAL.y+")");
      if(campaign.victory&&!victoryShown&&!root.querySelector("dialog[open]")){victoryShown=true;victory?.showModal();}
      const reset=root.querySelector("[data-legacy-solo-options]");if(reset)reset.hidden=true;
      const abandon=root.querySelector("[data-solo-abandon]");
      if(abandon){const level=plainAtCity(currentPlace());abandon.hidden=!level;abandon.disabled=!!ai.gameOver||catchingUp();text(abandon,"Abandon City (level "+level+" Plains)");}
      const report=root.ownerDocument.querySelector("[data-civ-view=reports]");if(report)report.dataset.soloAlert=String(!!soloAlerts().length);
      updatePauseUi();
      redrawPrison(time);
      attackAlert?.observe(ai.incoming);
      allianceUi?.render();
      if(ai.gameOver&&!defeat?.open)defeat?.showModal();
    }
    hall.render(state,time);
    if(empireEnabled){
      const expansion=fileMode?questExpansion():null;
      if(expansion)recordAchievements(expansion);
      empireUI.render({empire:realm,capital:cityState(),totals:totals(),busy:busy(),message:empireNotice,expansion});
    }
    prestige.render(state);homeArmy.render(state);
    if(fileMode&&!root.querySelector("[data-prestige-panel]")?.hidden)campaignRanks.render(totals().prestige,ai?.rivals??[]);
    text(fields.get("prestige"),"Prestige "+displayNum(state.prestige));
    tavern.render(state,busy()||catchingUp(),time);
    text(root.querySelector("[data-house-effect]"),"+"+(5 + state.techLevels.homeExtensions + 2*state.techLevels.upperStories)+" max pop");
    if(gatesToggle){gatesToggle.checked=state.gatesOpen!==false;gatesToggle.disabled=busy();}
    if(fortForm) {
      const quote=fortQuote(state,defenseType.value,Number(defenseQty.value));
      const pending=state.expeditions.fortJob;
      const level=wallLevel(state);
      text(root.querySelector("[data-wall-status]"), "Wall level "+level+"/10 · "+displayNum(usedWallSpace(state))+" / "+displayNum(wallSpace(state))+" space · "+displayNum(wallDurability(state))+" durability");
      text(root.querySelector("[data-fort-quote]"),quote.costs ? Object.entries(quote.costs).map(([id,amount])=>displayNum(amount)+" "+id).join(" · ")+" · "+displayNum(quote.space)+" wall space · "+durationLabel(quote.seconds) : "");
      text(root.querySelector("[data-fort-note]"),pending ? "Building "+pending.count+" × "+FORTS[pending.id].label+" · "+durationLabel(Math.max(0,Math.ceil((pending.finishesAt-time)/1000)))+" left" : quote.error ?? "");
      disable(defenseButton,!!quote.error || saves.isLoading() || saves.isShopBusy());
      for(const label of defenseList.children){const id=label.dataset.fortId;text(label,FORTS[id].label+": "+displayNum(state.expeditions.forts[id])+" · "+FORTS[id].space+" space each");}
    }
    const perSecond = resourceRates(state);
    if (storageSummary) {
      const cap=resourceCap(state), next=capacityForStorehouses(owned(state,"storehouse")+1);
      text(storageSummary,state.classicResources?"Each Warehouse level increases Food, Wood, Stone and Iron capacity by 10%. Gold is not limited by Warehouse capacity.":displayNum(cap)+" capacity per resource"+(next>cap?" · Next: "+displayNum(next):""));
    }
    for (const [id, output] of counters) {
      const count = state.resources[id], rate = perSecond[id], cap=resourceCap(state,id);
      const total=cityResourceTotal(count,cap);
      text(output,total.text);
      if(output.title!==total.exact)output.title=total.exact;
      output.closest("dd")?.toggleAttribute("data-wide-total",total.wide);
      disable(buttons.get(id), saves.isLoading() || count >= cap);
      const rateField = rates.get(id);
      if (rateField) {
        const precise = rate !== 0 && Math.abs(rate) < .01 ? rate.toFixed(5) : displayNum(rate);
        const hourlyGold=state.classicResources&&id==="gold"?goldTaxPerHour(state):null;
        text(rateField,hourlyGold===null?cityResourceRate(rate):(hourlyGold>0?"+":"")+displayNum(hourlyGold)+"/h");
        const detail=hourlyGold!==null?"Hourly taxes: current population × tax rate":"Net rate: "+(rate>0?"+":"")+precise+"/s"+(id==="food"?" (includes "+displayNum(armyUpkeep(state))+" "+upkeepLabel(state)+" in army upkeep)":"");
        if(rateField.title!==detail)rateField.title=detail;
        rateField.dataset.sign = rate > 0 ? "positive" : rate < 0 ? "negative" : "neutral";
      }
    }
    const free = freePopulation(state);
    const popCap=fields.get("population");
    const residentTotal=cityResourceTotal(state.population,populationLimit(state));
    text(popCap,residentTotal.text);
    if(popCap){popCap.title="Residents / housing capacity: "+residentTotal.exact+(fileMode?"; current loyalty population target: "+effectivePopulationLimit(state):"");popCap.closest("dd")?.toggleAttribute("data-wide-total",residentTotal.wide);}

    const batch = nextPopulationBatch(state);
    const trend = fields.get("growth");
    text(trend, (batch ? (batch.count > 0 ? "Arriving +" : "Leaving −") + Math.abs(batch.count) + " in " + durationLabel(batch.seconds) : "Stable")+(fileMode&&effectivePopulationLimit(state)!==populationLimit(state)?" | Target "+effectivePopulationLimit(state):""));
    if (trend) {
      trend.dataset.sign = !batch ? "neutral" : batch.count > 0 ? "positive" : "negative";
    }
    military.render(time);
    fieldUI.render(state,time,saves.isLoading()||saves.isShopBusy());
    refreshTeardown();
    if(hallDowngrade)hallDowngrade.hidden=!fileMode||state.buildings.townHall<=1;
    hospital.render(state,saves.isLoading()||saves.isShopBusy());
    text(fields.get("free"), String(free));
    text(fields.get("land"), state.land + " / " + landLimit(state));
    text(fields.get("tech-points"), displayNum(state.techPoints / 100));
    shop?.render();
    if(empireEnabled){
      const place=currentPlace(), cart=root.querySelector(".civ-cart-link");
      if(cart)cart.hidden=!fileMode&&realm.active!==1;
      const inventory=root.querySelector("[data-army-inventory-open]");
      if(inventory)inventory.hidden=!fileMode&&realm.active!==1;
      const position=worldCity(place);
      text(root.querySelector("[data-city]"),"World tile "+position.x+", "+position.y+(place.region>1?" · Region "+place.region:""));
    }
    const tpRate = techPointRate(state) / 100;
    text(fields.get("tech-rate"), (tpRate > 0 ? "+" : "") + displayNum(tpRate) + "/s");
    const otherOrders=soloResearchSites(true);
    for (const [id, button] of techButtons) {
      const info = TECH[id];
      const level = state.techLevels[id];
      const quote = researchQuote(state, id);
      text(techLabel.get(id), info.label + " " + level + "/" + techMaxLevel(id));
      text(techRank.get(id), level + "/" + techMaxLevel(id));
      const active = state.research?.id === id, elsewhere=researchElsewhere(id,otherOrders);
      button.dataset.inProgress = String(active);
      button.dataset.locked = String(Boolean(elsewhere)||!techUnlocked(state,id));
      const effect = (info.maxLevel === 1 || info.tree || ["construction","stockpile"].includes(id)) ? info.description : info.description + " +10% per level (compounding); currently ×" + techMultiplier(level).toFixed(2);
      const status = active ? durationLabel(Math.ceil((state.research.finishesAt - time) / 1000)) + " left"
        : elsewhere?"Researching Level "+(elsewhere.targetLevel??level+1)+" in "+elsewhere.cityName
        : !techUnlocked(state,id) ? "Requires " + researchRequirementLabel(state,id)
        : quote ? (quote.costs?Object.entries(quote.costs).map(([key,n])=>displayNum(n)+" "+key).join(", "):displayNum(quote.cost)) + " · " + (researchMillis(state,quote)===0?"Instant":durationLabel(Math.ceil(timedJobDuration(shop?.meta(),time,researchMillis(state,quote))/1000))) : id === "house" ? "Researched" : "Max level";
      text(techInfo.get(id), effect + " · " + status + (active?" · Select to use a speedup.":""));
      button.setAttribute("aria-disabled", String(saves.isLoading() || (!active && (Boolean(elsewhere)||!canResearch(state,id)))));
    }
    for (const tree of trees) tree.update();
    if (landButton) {
      text(landButton, state.techLevels.landManagement ? "Acquire +" + landPurchaseGain(state) + " Land · " + LAND_PURCHASE_GOLD + " Gold" : "Acquire Land · Requires Land Management 1");
      landButton.setAttribute("aria-disabled",String(saves.isLoading() || !canAcquireLand(state)));
    }
    const hallLevel=townHallLevel(state), required=hallRequirements(state,realm.builderScripts), used=fieldsUsed(state.buildings), capacity=fieldsAllowed(state);
    text(townLevel,"Level "+hallLevel+" / "+TOWN_HALL_MAX);
    if(townArt&&Number(townArt.dataset.tier)!==cityTier(hallLevel)){
      townArt.dataset.tier=cityTier(hallLevel);
      townArt.replaceChildren(createCitySprite(root.ownerDocument,hallLevel));
    }
    for (const field of fieldCounts) text(field,used+" / "+capacity+" plots used"+(used>capacity?" (existing fields kept)":"")+
      (used>=capacity && hallLevel<TOWN_HALL_MAX?" | Upgrade Town Hall to unlock more plots.":""));
    text(root.querySelector("[data-builder-scripts]"),"Builder’s Scripts: "+displayNum(realm.builderScripts));
    const hallBuildTime=root.querySelector("[data-town-build-time]");
    if(hallBuildTime){
      const pending=state.construction?.id==="townHall"?state.construction:null;
      const hallQuote=hallLevel<TOWN_HALL_MAX?cityBuildQuote(state,0,"townHall",permitLimits()):null;
      hallBuildTime.hidden=!pending&&!hallQuote;
      if(pending)text(hallBuildTime,(pending.downgrade?"Downgrade":"Upgrade")+" finishes in "+durationLabel(Math.max(0,Math.ceil((pending.finishesAt-time)/1000)),4)+".");
      else if(hallQuote){
        const seconds=Math.ceil(timedJobDuration(shop?.meta(),time,constructionMillis(state,hallQuote))/1000);
        text(hallBuildTime,"Upgrade: "+Object.entries(hallQuote.costs).map(([id,n])=>n.toLocaleString("en-US")+" "+id).join(" · ")+" · "+(seconds?durationLabel(seconds,4):"Instant")+".");
      }
    }
    text(townNext,required.length?(hallLevel===TOWN_HALL_MAX?required[0]:"Requires "+required.join(" and ")+"."):
      "Next level: +3 resource plots.");
    for(const [id,input] of productionSliders) {
      const percent=productionPercent(state,id);
      if(Number(input.value)!==percent)input.value=percent;
      text(productionValues.get(id),percent+"%");
      disable(input,saves.isLoading()||saves.isShopBusy());
    }
    const territorySummary=root.querySelector("[data-solo-territory-bonuses]");
    if(territorySummary){
      const gains=Object.entries(state.territoryRates??{}).filter(([,rate])=>rate>0).map(([material,rate])=>"+"+Math.round(rate*100)+"% "+material);
      territorySummary.hidden=!gains.length;
      text(territorySummary,gains.length?"Valley bonuses: "+gains.join(" · "):"");
    }
    text(fields.get("tax"), state.taxRate + "%");
    if(state.loyalty){
      const target=(fileMode?cityTargetLoyalty:targetLoyalty)(state.loyalty,state.taxRate);
      text(fields.get("loyalty"), state.loyalty.value+"%");
      text(fields.get("grievance"), String(state.loyalty.grievance));
      text(fields.get("loyalty-target"),(fileMode?"Max "+cityMaximumLoyalty(state.loyalty)+"% · ":"")+"Tax target "+target+"%."+
        (fileMode?(state.loyalty.value===target?"":" Next "+(target>state.loyalty.value?"+1":"-1")+" in "+durationLabel(LOYALTY_INTERVAL-state.loyalty.seconds)+".")+
          " Population target: "+effectivePopulationLimit(state)+" / "+populationLimit(state)+" housing.":""));
    }
    if(fileMode&&levyButton&&comfortButton&&hallLoyalty.closest("dialog")?.open){
      const levy=cityLoyaltyQuote(state,"levy",time,loyaltyOptions()), comfort=cityLoyaltyQuote(state,"comfort",time,loyaltyOptions());
      levyButton.disabled=busy()||!levy.allowed;comfortButton.disabled=busy()||!comfort.allowed;
      levyButton.title=levy.reason;comfortButton.title=comfort.reason;
      text(levyButton,"Levy"+(levy.quantity?" "+displayNum(levy.quantity)+" "+levy.resource:"")+" (−15 Loyalty)");
      text(comfortButton,"Comforting"+(comfort.costFood?" ("+displayNum(comfort.costFood)+" Food)":""));
      const note=levy.waitSeconds||comfort.waitSeconds?"Next Town Hall action in "+Math.max(levy.waitSeconds,comfort.waitSeconds)+"s.":
        [levy.reason,comfort.reason].filter(Boolean).join(" ");
      text(loyaltyNote,note);
    }
    if (tax && Number(tax.value) !== state.taxRate) tax.value = state.taxRate;
    disable(tax, saves.isLoading());
    const pending = state.construction;
    if (pending?.finishesAt !== buildDeadline) {
      clearTimeout(buildWake);
      buildDeadline = pending?.finishesAt;
      if (pending) buildWake = setTimeout(tick, Math.max(1, buildDeadline - time));
    }
    const countdown = pending ? Math.ceil(Math.max(0, pending.finishesAt - time) / 1000) : 0;
    text(fields.get("building"), pending ? "Building " + (CITY_CATALOG[pending.id]?.label??BUILDINGS[pending.id]?.label??pending.id) + ": " + durationLabel(countdown,4) + " left"
      : !state.resources.food && armyUpkeep(state)>0 ? "Out of food for troop upkeep." : "");
    for (const [id, button] of builds) {
      if (BUILDINGS[id].requires) button.closest(".civ-build-slot").hidden = !state.techLevels[BUILDINGS[id].requires];
      const quote = buildingQuote(id, owned(state, id),state);
      text(quotes.get(id), [...Object.entries(quote.costs).map(([resource, cost]) => cost + " " + resource), quote.land + " Land"].join(" · "));
      text(buildInfo.get(id), durationLabel(Math.ceil(timedJobDuration(shop?.meta(),time,constructionMillis(state,quote))/1000),4) + " build · " + owned(state, id) + " owned");
      const label=id==="townHall" ? (hallLevel===TOWN_HALL_MAX?"Town Hall · Max level":"Upgrade Town Hall to "+(hallLevel+1)) :
        id==="workshop" ? (state.buildings.workshop?"Workshop built":"Build Workshop") :
        id==="hospital"&&state.buildings.hospital ? "Upgrade Hospital to "+displayNum(state.buildings.hospital+1) :
        id==="tavern"&&innLevel(state) ? (innLevel(state)===10?"Inn · Max level":"Upgrade Inn to "+(innLevel(state)+1)) : BUILDINGS[id].label;
      text(button,label + (pending?.id === id ? " · " + durationLabel(countdown,4) : ""));
      if(id==="townHall") {
        button.dataset.buildAction=String(pending?.id!==id);
        text(buildInfo.get(id),hallLevel===TOWN_HALL_MAX?"Maximum level":durationLabel(Math.ceil(timedJobDuration(shop?.meta(),time,constructionMillis(state,quote))/1000))+" build time");
        if(hallLevel===TOWN_HALL_MAX)text(quotes.get(id),"No further upgrades");
      }
      const disabled = String(saves.isLoading() || (pending?.id!==id && !(id==="townHall"?cityBuildQuote(state,0,id,permitLimits())?.allowed:canBuild(state, id, quote))));
      if (button.getAttribute("aria-disabled") !== disabled) button.setAttribute("aria-disabled", disabled);
    }
    for (const [id, field] of workerFields) text(field, state.workers[id] + " / " + workerLimit(state, id));
    for (const button of jobs) {
      const id = button.dataset.workerJob;
      disable(button, saves.isLoading() || (button.dataset.direction === "1"
        ? !free || state.workers[id] >= workerLimit(state, id) : !state.workers[id]));
    }
  }
  function tick({paint=true}={}) {
    const time = now();
    if (!switchingSoloTab&&!busy()&&!ai?.gameOver){const changed=fileMode?runSolo(time):advanceCity(time);if(changed||fileMode)cacheCity();}
    if(paint)render(time);
  }
  function action(fn) {
    if (switchingSoloTab || busy() || ai?.gameOver || catchingUp()) return false;
    const time = now();
    const advanced = advanceForOrder(time);
    if(ai&&(ai.gameOver||ai.updatedAt<time))return false;
    const applied = fn(time);
    if(applied)advanceForOrder(time);
    if (advanced || applied) cacheCity(applied);
    render(time);
    return applied;
  }
  for (const [id, button] of buttons) button.addEventListener("click", () => action(() => gather(state.resources, id, resourceCap(state,id))));
  for (const [id, button] of techButtons) button.addEventListener("click", () => {
    if(state.research?.id===id && state.research.finishesAt>now())shop.openSpeedups("research",state.research,TECH[id].label);
    else action(time => !researchElsewhere(id)&&startResearch(state,id,time,shop?.meta(),{pinLevel:fileMode}));
  });
  landButton?.addEventListener("click", () => action(() => acquireLand(state)));
  for (const [id, button] of builds) {
    const slot = button.closest(".civ-build-slot");
    button.addEventListener("pointerenter", () => slot.removeAttribute("data-tooltip-dismissed"));
    button.addEventListener("pointerdown", () => slot.setAttribute("data-pointer-focus", ""));
    button.addEventListener("focus", () => slot.removeAttribute("data-tooltip-dismissed"));
    button.addEventListener("blur", () => slot.removeAttribute("data-pointer-focus"));
    button.addEventListener("keydown", event => {
      slot.removeAttribute("data-pointer-focus");
      if (event.key === "Escape") slot.setAttribute("data-tooltip-dismissed", "");
    });
    button.addEventListener("click", () => {
      if(state.construction?.id===id && state.construction.finishesAt>now()){
        slot.setAttribute("data-tooltip-dismissed","");
        shop.openSpeedups("construction",state.construction,BUILDINGS[id].label);
      } else if(id==="townHall")action(time=>beginCityOrder(0,id,time));
      else action(time => startBuilding(state,id,time,shop?.meta()));
    });
  }
  for (const button of jobs) button.addEventListener("click", () => action(() => assignWorker(state, button.dataset.workerJob, Number(button.dataset.direction))));
  for(const [id,input] of productionSliders)input.addEventListener("input",()=>action(()=>setFieldProduction(state,id,Number(input.value))));
  tax?.addEventListener("input", () => action(() => setTaxRate(state, Number(tax.value))));
  if(!paused())syncSieges(now());
  tick();
  return tick;
}
const cityRadioMounts=new WeakMap();
const root = globalThis.document?.getElementById("civilisation");
if (root && new URLSearchParams(globalThis.location.search).get("server") !== "solo") {
  globalThis.location.replace("axolotl-civilisation.html");
} else if(root?.hasAttribute("data-solo-campaign")&&useFirebaseSolo(globalThis.location.hostname)){
  void openFirebaseGame(root);
} else if (root?.hasAttribute("data-solo-campaign")&&!currentCampaign(globalThis.localStorage)) {
  globalThis.location.replace(SOLO_TITLE);
} else if (root) {
  startCivilisationUI(root);
}
// Both the locally stored/legacy campaign and the verified Solo campaign use
// the same optional radio. Do not let a media module failure prevent city play.
function startCityRadio(root){
  const icon=root.querySelector("[data-civ-radio]"),panel=root.querySelector("#civ-radio-panel");
  if(!icon||!panel||cityRadioMounts.has(root))return;
  let pending=false,queued=false,disposed=false,radio=null;
  const mount=()=>{
    if(pending||radio||disposed)return;
    pending=true;
    void import("./axolotl-civilisation-radio.mjs?v=streaming-date-metadata-1").then(m=>{
      if(disposed)return;
      radio=m.mountCityRadio(root);
      icon.removeEventListener("click",earlyOpen);
      if(queued)radio.open();
    }).catch(error=>{
      console.error("City radio could not mount",error);
      if(queued)panel.querySelector("[data-radio-status]").textContent="Radio could not load. Close and reopen to try again.";
    }).finally(()=>{pending=false;});
  };
  function earlyOpen(){
    queued=!queued;panel.hidden=!queued;icon.setAttribute("aria-expanded",String(queued));
    if(queued){panel.querySelector("[data-radio-status]").textContent="Opening radio…";mount();}
  }
  icon.addEventListener("click",earlyOpen);
  cityRadioMounts.set(root,{close(){disposed=true;icon.removeEventListener("click",earlyOpen);radio?.destroy();panel.hidden=true;icon.setAttribute("aria-expanded","false");}});
  mount();
}
function stopCityRadio(root){cityRadioMounts.get(root)?.close();cityRadioMounts.delete(root);}
function startCivilisationUI(root,accountSession){
  const tick = accountSession?mountCivilisation(root,()=>accountSession.memory,Date.now,accountSession):mountCivilisation(root);
  mountController(root);
  const route=new URL(globalThis.location.href);
  if(route.searchParams.get("shop")==="1"){
    route.searchParams.delete("shop");history.replaceState(history.state,"",route);
    root.querySelector(".civ-cart-link")?.click();
  }
  startCityRadio(root);
  const phone=globalThis.matchMedia?.("(max-width: 850px) and (pointer: coarse)");
  let cadence;
  const setCadence=()=>{clearInterval(cadence);cadence=setInterval(()=>tick({paint:!document.hidden}),phone?.matches?1000:200);};
  setCadence();phone?.addEventListener?.("change",setCadence);
  // Returning via browser Back must rehydrate the purchase or relocated city.
  if(!accountSession)globalThis.addEventListener("pageshow", event => { if(event.persisted) globalThis.location.reload(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
}

async function openFirebaseGame(root){
  root.hidden=true;
  const panel=document.querySelector("[data-firebase-solo-gate]"),status=panel.querySelector("[data-firebase-solo-message]");
  panel.hidden=false;
  status.textContent="Loading your Solo campaign from Firebase…";
  panel.querySelector("button").addEventListener("click",()=>globalThis.location.reload());
  try{
    const cdn="https://www.gstatic.com/firebasejs/13.2.0/";
    const [{auth,db,usingLocalFirebaseEmulators},{onIdTokenChanged},sdk]=await Promise.all([
      import("./firebase.js"),import(cdn+"firebase-auth.js"),import(cdn+"firebase-firestore.js")
    ]);
    if(usingLocalFirebaseEmulators)throw Error("Live Firebase is required for this game.");
    let working=false,playedUid=null,authoritativeView=null;
    onIdTokenChanged(auth,async owner=>{
      if(playedUid){
        const unchanged=firebaseSoloUser(owner)&&owner.uid===playedUid;
        root.hidden=!unchanged;panel.hidden=unchanged;
        if(!unchanged){authoritativeView?.close();stopCityRadio(root);}
        if(!unchanged)status.textContent="The Firebase account changed. Return to Solo Menu to load that account’s game.";
        return;
      }
      if(working)return;
      if(!firebaseSoloUser(owner)){status.textContent="Sign in to load your Firebase game. No local game was started.";return;}
      working=true;
      try{
        const access=firebaseSoloAccess(sdk,db,auth);
        let authority=null;
        if(NORMAL_SOLO_AUTHORITY){
          const {verifiedSoloSession}=await import("./axolotl-civilisation-verified-session.mjs?v=dungeon-hero-1");
          authority=verifiedSoloSession({currentUser:()=>auth.currentUser});
        }
        const opened=await resolveNormalSolo({authority,loadLegacy:()=>access.load(owner.uid),forceLegacy:new URLSearchParams(location.search).has("legacy")});
        if(auth.currentUser?.uid!==owner.uid){authority?.close();throw Error("The Firebase account changed.");}
        if(opened.kind==="authority"){
          const {mountAuthoritativeCity}=await import("./axolotl-civilisation-authoritative-city.mjs?v=dungeon-hero-1-facilities-1");
          if(auth.currentUser?.uid!==owner.uid){authority?.close();throw Error("The Firebase account changed.");}
          root.hidden=false;panel.hidden=true;
          authoritativeView=mountAuthoritativeCity(root,{session:opened.session,user:owner});
          mountController(root);startCityRadio(root);playedUid=owner.uid;return;
        }
        authority?.close();
        const loaded=opened.saved;
        if(!loaded){status.textContent="This account doesn’t have a Firebase campaign yet. Return to Solo Menu to move an existing game or start a new one.";return;}
        const memory=memorySoloStorage();
        root.hidden=false;panel.hidden=true;
        startCivilisationUI(root,{loaded,user:owner,uid:owner.uid,store:access.store,accountMatches:()=>auth.currentUser?.uid===owner.uid&&firebaseSoloUser(auth.currentUser),memory});
        playedUid=owner.uid;
      }catch(error){
        root.hidden=true;panel.hidden=false;
        status.textContent=(error?.message||"Could not load from Firebase.")+" No new game was started.";
      }finally{working=false;}
    });
  }catch(error){status.textContent=(error?.message||"Could not connect to Firebase.")+" No new game was started.";}
}
