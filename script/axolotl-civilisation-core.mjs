import {soloSpeed} from "./axolotl-civilisation-solo-speed.mjs?v=1";
import {classicConstructionEnabled,classicConstructionQuote,previousClassicConstructionSeconds} from "./axolotl-civilisation-classic-construction.mjs?v=production-cap-1";
import {soloHouseCapacity,isRemovedSoloHousing,migrateSoloHousing} from "./axolotl-civilisation-solo-housing.mjs?v=1";
import {classicBuildGate} from "./axolotl-civilisation-build-requirements.mjs?v=relief-riding-1";
import {hallCells,normalizeTownPlan,PLAN_CELLS} from "./axolotl-civilisation-planner.mjs";
import {CITY_VERSION,ACADEMY_VERSION,CITY_WALL_INDEX,HOUSING_GROWTH,LEGACY_HOUSING_RESEARCH,luxuryHomes,highestCityPlot,CITY_CATALOG,STACKED_CITY,EXTRA_CITY,BARRACKS_CAP,isCityBuilding,cityLevel,cityPlot,restoreCity,nextCityPlot,firstCityPlot,finishCityPlot,cityUpgradeBonus} from "./axolotl-civilisation-city-plots.mjs?v=classic-housing-1";
import {LOYALTY_VERSION,restoreLoyalty,advanceLoyalty,targetLoyalty,restoreCityLoyalty,advanceCityLoyalty,cityTargetLoyalty} from "./axolotl-civilisation-loyalty.mjs?v=city-administration-2";
import {FIELDS_VERSION,isField,fieldLevel,restoreFieldLevels,fieldCapacity,fieldTarget,plotQuote,fieldSlotRequirement,refitFieldWorkers,fieldOutputPerWorker} from "./axolotl-civilisation-fields.mjs?v=production-cap-1";
import {HOSPITAL_VERSION,hospitalBeds,hospitalOccupied,BEDS_PER_LEVEL,hospitalQuote,restoreHospital} from "./axolotl-civilisation-hospital.mjs?v=production-cap-1";
import {PRESTIGE_VERSION,MAX_PRESTIGE,legacyPrestige,addPrestige,buildingPrestige,researchPrestige,troopPrestige,fortPrestige} from "./axolotl-civilisation-prestige.mjs";
import {FORTS} from "./axolotl-civilisation-battle.mjs?v=production-cap-1";
import {TOWN_VERSION,TOWN_HALL_MAX,FIELD_BUILDINGS,fieldsUsed,fieldsAllowed,restoreProduction,productionPercent,hallQuote,hallRequirements} from "./axolotl-civilisation-town-hall.mjs?v=field-cap-1";
import {timedJobDuration} from "./axolotl-civilisation-shop-core.mjs?v=production-cap-1";
import {TROOPS, TROOP_BY_ID, TROOP_MAX, MAX_TRAIN_BATCH, armyFoodPerSecond, armyUpkeep, barracksCount, finishTraining, startTraining as queueTroops} from './axolotl-civilisation-training.mjs?v=production-cap-1';
import {TECH, TECH_IDS, EXTENDED_TECH_IDS, techMaxLevel, TECH_POINT_LIMIT_UNITS, ACQUIRED_LAND_LIMIT, LAND_PURCHASE_GOLD, techMultiplier, baseLand, landLimit, landPurchaseGain, techPointRate, techUnlocked, researchQuote, canResearch, startResearch, finishResearch, canAcquireLand, acquireLand, durationLabel} from "./axolotl-civilisation-tech.mjs?v=production-cap-1";

import {restoreExpeditions,finishExpedition,finishReturn,finishFort,usedWallSpace,expeditionsUsed,RALLY_MAX_LEVEL} from "./axolotl-civilisation-expeditions.mjs?v=production-cap-1";
import {RESOURCE_CAP,resourceCap,capacityForStorehouses,MAX_STORAGE} from "./axolotl-civilisation-storage.mjs?v=production-cap-1";
export {RESOURCE_CAP,resourceCap,capacityForStorehouses};
export const RESOURCE_IDS = Object.freeze(["food", "wood", "stone", "iron", "gold"]);
export const GATHER_IDS = Object.freeze(RESOURCE_IDS.slice(0, 4));
export const LAND_CAP = 100;

import {restoreHeroes,mayorStat,mayorTimeFactor,awardHeroXp,mayorId,heroLevel,heroJobMillis} from "./axolotl-civilisation-heroes.mjs?v=attack-commanders-1";
const LEGACY_ECONOMY_VERSION = 5;
const ECONOMY_VERSION = 6;
const HERO_ECONOMY_VERSION = 7;
const EXPANSION_TECH = ["homeExtensions","upperStories","bigHouse","irrigation","milling","stoneDressing","oreRefining"];
const MAX_BUILDINGS = 1000;
const WORK_RATE = 110; // Hundredths of a resource per worker per second.
const GROWTH_INTERVAL = 60;
// Solo uses the Age I batch size (5% of housing), on a one-minute tick.
const CLASSIC_GROWTH_DIVISOR = 20;
export const OFFLINE_ECONOMY_LIMIT_MS = 2 * 60 * 60 * 1000;
const DEFAULT_LOSS_SEED = 0x4c92c693;
const common = {wood: 10, land: 1, seconds: 2, multiplier: 1.01};
export const BUILDINGS = Object.freeze({
  hut: Object.freeze({...common, label: "Hut", population: 1}),
  house: Object.freeze({...common, label: "House", wood: 20, resource: "stone", materials: 10, population: 5, requires: "house"}),
  bigHouse: Object.freeze({...common,label:"Big House",wood:55,resource:"stone",materials:25,seconds:30,population:10,requires:"bigHouse"}),
  hospital: Object.freeze({label:"Hospital",max:Number.MAX_SAFE_INTEGER}),
  townHall: Object.freeze({label:"Town Hall",max:TOWN_HALL_MAX}),
  workshop: Object.freeze({...common,label:"Workshop",wood:50,supplies:{stone:25,iron:15},seconds:20,max:1}),
  tavern: Object.freeze({...common,label:"Tavern",wood:30,supplies:{stone:15},seconds:15,multiplier:1.55,timeMultiplier:1.75,max:10,onePlot:true}),
  farm: Object.freeze({...common, label: "Farm", resource: "food", materials: 5}),
  woodcutter: Object.freeze({...common, label: "Woodcutter", resource: "wood", materials: 5}),
  quarry: Object.freeze({...common, label: "Quarry", resource: "stone", materials: 5}),
  ironMine: Object.freeze({...common, label: "Iron Mine", resource: "iron", materials: 5}),
  school: Object.freeze({...common, label: "School", resource: "stone", materials: 5, passive: true}),
  rallyStation: Object.freeze({...common,label:"Rally Station",wood:50,seconds:20,multiplier:2.2,timeMultiplier:2.6,
    supplies:{food:30,stone:35,iron:20,gold:15},max:RALLY_MAX_LEVEL,onePlot:true}),
  storehouse: Object.freeze({...common,label:"Storehouse",resource:"stone",materials:5,storage:true}),
  researchFacility: Object.freeze({...common, label: "Research Facility", resource: "iron", materials: 5, researcher: true}),
});
const PRODUCTION_IDS = Object.freeze(Object.keys(BUILDINGS).filter(id => BUILDINGS[id].resource && !BUILDINGS[id].population && !BUILDINGS[id].passive && !BUILDINGS[id].researcher && !BUILDINGS[id].storage));
const BUILDING_IDS = Object.freeze(Object.keys(BUILDINGS).filter(id => id !== "hut"));
export const JOB_IDS = Object.freeze([...PRODUCTION_IDS, "researchFacility"]);
const isBuilding = id => Object.hasOwn(BUILDINGS, id);
const buildingMax = (id,modern=false) => modern&&(isField(id)||BUILDINGS[id]?.population) ? Number.MAX_SAFE_INTEGER : BUILDINGS[id]?.max ?? MAX_BUILDINGS;
const clampInt = (value, max, fallback = 0) =>
  Number.isFinite(value) ? Math.max(0, Math.min(max, Math.trunc(value))) : fallback;
const hundredths = value => Math.round(value * 100);
const stock = (units,cap) => Math.max(0, Math.min(cap * 100, units)) / 100;

export function normaliseResources(saved, preserveFractions = false, cap = RESOURCE_CAP) {
  return Object.fromEntries(RESOURCE_IDS.map(id => {
    const value = saved?.[id], limit=cap;
    return [id, preserveFractions && Number.isFinite(value) ? stock(hundredths(value),limit) : clampInt(value, limit)];
  }));
}

export function gather(resources, id, cap = RESOURCE_CAP) {
  if (!GATHER_IDS.includes(id) || resources[id] >= cap) return false;
  resources[id] = stock(hundredths(resources[id]) + 100,cap);
  return true;
}

export function buildingQuote(id, owned, state = null, {skipClassic=false}={}) {
  if (!isBuilding(id)) return null;
  if(id==="townHall")return {...hallQuote(owned),...(skipClassic?null:classicConstructionQuote(state,id,owned+1))};
  if(id==="hospital")return hospitalQuote(owned);
  if(state?.economyVersion>=FIELDS_VERSION&&isField(id))return plotQuote(state,id);
  const {wood, land, seconds, multiplier, timeMultiplier, resource, materials, supplies, onePlot} = BUILDINGS[id];
  // Persist the count, never the displayed rounded price.
  const level = clampInt(owned,buildingMax(id,state?.economyVersion>=FIELDS_VERSION));
  const factor = multiplier ** level;
  const classic=skipClassic?null:classicConstructionQuote(state,id,level+1);
  if(classic)return {...classic,land:onePlot&&level>0?0:land};
  const costs = {wood: Math.round(wood * factor)};
  if (resource) costs[resource] = (costs[resource] || 0) + Math.round(materials * factor);
  for (const [key,value] of Object.entries(supplies ?? {})) costs[key] = (costs[key] ?? 0) + Math.round(value*factor);
  let duration=Math.round(seconds*(timeMultiplier ? timeMultiplier**level : factor)*10)/10;
  if(state?.economyVersion>=FIELDS_VERSION&&BUILDINGS[id].population) {
    for(const [key,n] of Object.entries(costs))costs[key]=Math.min(MAX_STORAGE,n);
    duration=Math.min(30*86400,duration);
  }
  return {costs, land:onePlot && level > 0 ? 0 : land,seconds:duration};
}

export function hutQuote(huts) {
  const {costs, seconds} = buildingQuote("hut", huts);
  return {wood: costs.wood, seconds};
}

const baseSoloHousing=state=>{
  let capacity=(state.buildings?.house??0)*soloHouseCapacity(1);
  for(const lot of Object.values(state.city?.lots??{}))if(lot.id==="house")capacity+=Math.max(0,soloHouseCapacity(lot.level)-soloHouseCapacity(1));
  return Math.min(Number.MAX_SAFE_INTEGER,capacity);
};
export const populationLimit = state => state.classicHousing?baseSoloHousing(state):state.huts * BUILDINGS.hut.population + (state.buildings?.house ?? 0) *
  (BUILDINGS.house.population + (state.techLevels?.homeExtensions ?? 0) + 2*(state.techLevels?.upperStories ?? 0))
  + (state.buildings?.bigHouse ?? 0)*BUILDINGS.bigHouse.population
  + luxuryHomes(state,"mansion")*HOUSING_GROWTH.mansion + luxuryHomes(state,"castle")*HOUSING_GROWTH.castle
  + cityUpgradeBonus(state,"mansion")*5 + cityUpgradeBonus(state,"castle")*10
  + cityUpgradeBonus(state,"hut") + cityUpgradeBonus(state,"house")*2 + cityUpgradeBonus(state,"bigHouse")*3;
export const effectivePopulationLimit = state => {
  const capacity=populationLimit(state), percent=state.loyalty?.value??(100-state.taxRate);
  return Math.floor(capacity/100)*percent+Math.floor((capacity%100)*percent/100);
};
export const owned = (state, id) => id === "hut" ? state.huts : state.buildings[id];
export const workerLimit = (state, id) => state.economyVersion>=FIELDS_VERSION && isField(id) ? fieldCapacity(state,id) : JOB_IDS.includes(id)
  ? Math.floor(owned(state, id) * (10 + owned(state, id)) / 10)+cityUpgradeBonus(state,id) : 0;
export const freePopulation = state => state.population - JOB_IDS.reduce((sum, id) => sum + state.workers[id], 0);

function trimWorkers(state) {
  let excess = -freePopulation(state);
  // First leave jobs alone if there are enough unassigned villagers.
  for (const id of [...JOB_IDS].reverse()) {
    if (excess <= 0) break;
    const cut = Math.min(excess, state.workers[id]);
    state.workers[id] -= cut;
    excess -= cut;
  }
}

function applyPopulationLoss(state, deaths, capDecline = false) {
  const unassigned = Math.min(deaths, freePopulation(state));
  state.population -= unassigned;
  for (let left = deaths - unassigned; left > 0; left--) {
    const jobs = JOB_IDS.filter(id => id !== "farm" && state.workers[id] > 0);
    if (!jobs.length && capDecline && state.workers.farm > 0) jobs.push("farm");
    if (!jobs.length) break;
    // Persist this sequence so live and offline ticks apply the same losses.
    if (jobs.length > 1) state.lossSeed = (Math.imul(state.lossSeed, 1664525) + 1013904223) >>> 0;
    const job = jobs[Math.floor(state.lossSeed / 0x100000000 * jobs.length)];
    state.workers[job]--;
    state.population--;
  }
}

const populationDirection = state => Math.sign(effectivePopulationLimit(state) - state.population);
function syncPopulationTrend(state) {
  const trend = populationDirection(state);
  if (trend !== state.populationTrend) {
    state.growthSeconds = 0;
    state.populationTrend = trend;
    return true;
  }
  return false;
}

export function startTraining(state,id,quantity,destination,now) {
  if (state.construction?.downgrade && state.construction.id==='barracks')return false;
  if (!queueTroops(state,id,quantity,destination,now,freePopulation(state))) return false;
  if(state.economyVersion>=FIELDS_VERSION)refitFieldWorkers(state);
  syncPopulationTrend(state);
  return true;
}

export function nextPopulationBatch(state) {
  const remaining = effectivePopulationLimit(state) - state.population;
  if (!remaining) return null;
  const distance = Math.abs(remaining);
  const size = Math.floor(state.classicHousing ? populationLimit(state)/CLASSIC_GROWTH_DIVISOR : distance/100);
  return {
    count: Math.sign(remaining) * Math.min(distance, Math.max(1,size)),
    seconds: GROWTH_INTERVAL - state.growthSeconds,
  };
}

export function assignWorker(state, id, direction) {
  if(state.economyVersion>=ACADEMY_VERSION&&id==="researchFacility")return false;
  if (!JOB_IDS.includes(id) || (state.economyVersion>=FIELDS_VERSION&&isField(id))) return false;
  if (direction === 1 && freePopulation(state) > 0 && state.workers[id] < workerLimit(state, id)) {
    state.workers[id]++;
    return true;
  }
  if (direction === -1 && state.workers[id] > 0) {
    state.workers[id]--;
    if(state.economyVersion>=FIELDS_VERSION)refitFieldWorkers(state);
    return true;
  }
  return false;
}

export function setTaxRate(state, rate) {
  const next = clampInt(rate, 100, state.taxRate);
  if (state.taxRate === next) return false;
  state.taxRate = next;
  syncPopulationTrend(state);
  return true;
}

export function grossProductionRate(state, resource) {
  const id = PRODUCTION_IDS.find(id => BUILDINGS[id].resource === resource);
  const tech = TECH_IDS.find(id => TECH[id].resource === resource);
  const advanced = TECH_IDS.find(id=>TECH[id].improves===resource);
  const modern=state.economyVersion>=FIELDS_VERSION;
  const workers=id&&modern?Math.min(state.workers[id],fieldTarget(state,id)):state.workers[id];
  const baseline=state.economyVersion>=ACADEMY_VERSION?({food:.15,wood:.15,stone:.08,iron:.08}[resource]??0):0;
  const produced=id&&tech ? workers*(modern?fieldOutputPerWorker(state,id)*100:WORK_RATE) *
    techMultiplier((state.techLevels[tech]??0)+(state.techLevels[advanced]??0))*(modern?1:productionPercent(state,resource)/100) : 0;
  return Math.round((baseline*100+produced)*(1+mayorStat(state,"politics")/100)*(1+(state.territoryRates?.[resource]??0)))/100*soloSpeed(state);
}
// Classic tax is collected per hour, not per second, from actual residents.
export const goldTaxPerHour = state => state.population * state.taxRate / 100*soloSpeed(state);
function resourceRateUnits(state) {
  const rates = {food: state.economyVersion>=FIELDS_VERSION ? 0 : -100 * state.population, wood: 0, stone: 0, iron: 0, gold: state.classicResources ? 0 : Math.round(state.population * state.taxRate * (1+cityLevel(state,"marketplace")*.05))};
  for (const id of PRODUCTION_IDS) {
    const resource = BUILDINGS[id].resource;
    rates[resource] += hundredths(grossProductionRate(state,resource));
  }
  return rates;
}
export const resourceRates = state => {
  const rates = Object.fromEntries(Object.entries(resourceRateUnits(state)).map(([id, rate]) => [id, rate / 100]));
  rates.food -= armyFoodPerSecond(state)*soloSpeed(state);
  if(state.classicResources)rates.gold=goldTaxPerHour(state)/3600;
  return rates;
};

export function restoreCivilisation(saved, now, {upgradeFields=false,upgradeLoyalty=false,upgradeCity=false,upgradeAcademy=false,soloLoyalty=false,sharedResearch=false,classicHousing=false,classicResources=false,fastSolo=false}={}) {
  const academy=upgradeAcademy||saved?.economyVersion===ACADEMY_VERSION;
  const plotted=academy||upgradeCity||saved?.economyVersion===CITY_VERSION;
  const loyal=plotted||upgradeLoyalty||saved?.economyVersion===LOYALTY_VERSION;
  const modern=loyal||upgradeFields||saved?.economyVersion===FIELDS_VERSION;
  const huts = clampInt(saved?.huts,buildingMax("hut",modern));
  const buildings = Object.fromEntries(BUILDING_IDS.map(id => [id,clampInt(saved?.buildings?.[id],plotted&&id==="workshop"?10:buildingMax(id,modern))]));
  const fieldLevels=restoreFieldLevels(saved?.fieldLevels,buildings);
  buildings.townHall=Math.max(1,buildings.townHall);
  const techLevels = Object.fromEntries(TECH_IDS.map(id => [id, clampInt(saved?.techLevels?.[id], techMaxLevel(id))]));
  // A prerequisite can itself be invalid in old/malformed imports. Resolve transitively.
  let unlinked;
  if(!sharedResearch)do {
    unlinked = false;
    for (const id of TECH_IDS) if (techLevels[id] && !(academy&&LEGACY_HOUSING_RESEARCH.includes(id)) && !techUnlocked({techLevels,buildings,...(plotted&&saved?.city?{city:saved.city}: {})}, id)) {
      techLevels[id] = 0;
      unlinked = true;
    }
  } while (unlinked);
  if (!academy&&!techLevels.house) buildings.house = 0;
  if (!academy&&!techLevels.bigHouse) buildings.bigHouse = 0;
  const acquiredLand = clampInt(saved?.acquiredLand, ACQUIRED_LAND_LIMIT);
  const landCap = baseLand(techLevels.landManagement) + acquiredLand;
  const researchId = saved?.research?.id, researchTime=saved?.research?.finishesAt;
  const pinned=sharedResearch&&Number.isSafeInteger(saved?.research?.targetLevel)?saved.research.targetLevel:null;
  const paid=sharedResearch&&saved?.research?.paidCosts&&typeof saved.research.paidCosts==="object"?
    Object.fromEntries(Object.entries(saved.research.paidCosts).filter(([key,n])=>RESOURCE_IDS.includes(key)&&Number.isSafeInteger(n)&&n>=0&&n<=MAX_STORAGE)):null;
  const researchState={techLevels,buildings,classicHousing,classicResources,...(sharedResearch?{economyVersion:academy?ACADEMY_VERSION:0}:{}),...(plotted&&saved?.city?{city:saved.city}: {})};
  const quote=researchQuote(researchState,researchId);
  // Both old and new jobs retain their original scheduled deadline.
  const savedResearchCeiling=quote?Math.max(quote.seconds,researchQuote(researchState,researchId,{legacyTiming:true}).seconds,researchQuote(researchState,researchId,{previousClassicTiming:true}).seconds):0;
  let research=(techUnlocked(researchState,researchId)||techUnlocked(researchState,researchId,{legacyRequirements:true}))&&quote&&Number.isSafeInteger(researchTime)&&researchTime>0&&
    (pinned===null||pinned===techLevels[researchId]+1)
    ? {id:researchId,finishesAt:Math.min(researchTime,now+savedResearchCeiling*1000),...(pinned!==null?{targetLevel:pinned,...(paid?{paidCosts:paid}:{}),...(saved?.research?.priceProfile==="classic-evony"?{priceProfile:"classic-evony"}:{})}:{})}:null;
  const lastTickAt = Number.isSafeInteger(saved?.lastTickAt) && saved.lastTickAt >= 0
    ? Math.min(saved.lastTickAt, now) : now;
  const finishesAt = saved?.construction?.finishesAt ?? saved?.pendingHut?.finishesAt;
  const building = saved?.construction?.id ?? "hut";
  const count = building === "hut" ? huts : buildings[building];
  const field=saved?.construction?.field;
  const placementState={buildings,fieldLevels,economyVersion:modern?FIELDS_VERSION:0,classicHousing,classicResources};
  const pendingQuote=modern&&field!==undefined?(Number.isSafeInteger(field)?plotQuote(placementState,building,field):null):buildingQuote(building,count,placementState);
  const previousSeconds=previousClassicConstructionSeconds(placementState,building,count+1);
  const construction = !!pendingQuote && isBuilding(building) && (!BUILDINGS[building].requires || techLevels[BUILDINGS[building].requires] > 0)
    && Number.isSafeInteger(finishesAt) && finishesAt > 0 && count < buildingMax(building,modern)
    ? {id:building,finishesAt:Math.min(finishesAt, now + Math.ceil(Math.max(pendingQuote.seconds,previousSeconds))*1000),...(modern&&field!==undefined?{field}:{})} : null;
  // The first hut preview did not reserve land. Migrate those saves once.
  const used = saved?.landCostVersion >= 2 ? 0 : huts + Number(construction?.id === "hut");
  const expeditions = restoreExpeditions(saved?.expeditions,now,loyal);
  const grandfathered=Math.max(0,fieldsUsed(buildings)+Number(FIELD_BUILDINGS.includes(construction?.id)&&construction.field===undefined)-(10+3*buildings.townHall));
  const legacyFields = saved?.economyVersion>=TOWN_VERSION ? clampInt(saved?.legacyFields,4000,grandfathered) : grandfathered;
  const savedHall=academy&&saved?.economyVersion>=CITY_VERSION?clampInt(saved?.city?.levels?.feastingHall,10):0;
  const heroes = restoreHeroes(saved?.heroes,buildings.tavern||savedHall);
  const hired=Object.keys(heroes).length;
  if(!academy&&hired>buildings.tavern)buildings.tavern=hired; // grandfather pre-city saves
  if (expeditions.march?.hero && (!heroes[expeditions.march.hero] || heroes[expeditions.march.hero].role==="mayor")) delete expeditions.march.hero;
  if(hired && !(saved?.economyVersion>=10))for(const row of Object.values(heroes)){
    row.baseLevel=heroLevel(row.xp);
    row.points={politics:0,attack:0,intelligence:0};
  }
  const city=plotted?restoreCity(saved?.economyVersion>=CITY_VERSION?saved.city:null,{huts,buildings,techLevels,perimeterWalls:academy,uncappedHouse:classicHousing}):null;
  let refunded=0;
  if(plotted){
    if(research && ["musterGrounds","garrisonNetwork"].includes(research.id)){
      refunded=researchQuote({techLevels},research.id).cost*100;
      research=null;
    }
    techLevels.musterGrounds=techLevels.garrisonNetwork=0;
  }
  const state = {
    ...(plotted?{city}:{}),
    ...(classicHousing?{classicHousing:true}:{}),
    ...(fastSolo?{fastSolo:true}:{}),
    ...(classicResources?{classicResources:true,gatesOpen:saved?.gatesOpen!==false,foodCarry:clampInt(saved?.foodCarry,35),goldCarry:clampInt(saved?.goldCarry,3599)}:{}),
    ...restoreTeardownData(saved,academy),
    fieldLevels, expeditions, heroes, hospital:restoreHospital(saved?.hospital,hospitalBeds({buildings})), legacyFields, production:restoreProduction(saved?.production),
    economyVersion: academy ? ACADEMY_VERSION : plotted ? CITY_VERSION : loyal ? LOYALTY_VERSION : modern ? FIELDS_VERSION : hired ? ([10,11,PRESTIGE_VERSION,HOSPITAL_VERSION].includes(saved?.economyVersion)?saved.economyVersion:10) : [ECONOMY_VERSION,HERO_ECONOMY_VERSION,8,TOWN_VERSION,10,11,PRESTIGE_VERSION,HOSPITAL_VERSION].includes(saved?.economyVersion) ? saved.economyVersion : LEGACY_ECONOMY_VERSION,
    landCostVersion: 2,
    resources: normaliseResources(saved?.resources ?? saved ?? (academy?{food:30,wood:50,stone:20,iron:10,gold:20}:null), saved?.economyVersion >= 3,classicResources || expeditions.hasPlunder || (academy&&saved?.keptStock===true) ? MAX_STORAGE : resourceCap({buildings,city})),
    huts, buildings,
    // Solo residents over housing capacity leave on the timer, even after reload.
    population: clampInt(saved?.population, classicHousing?Number.MAX_SAFE_INTEGER:soloLoyalty?1_000_000_000:populationLimit({huts, buildings, techLevels,city})),
    land: Math.max(0, clampInt(saved?.land, landCap, landCap) - used),
    techLevels, acquiredLand, research,
    techPoints: academy?0:Math.min(TECH_POINT_LIMIT_UNITS,clampInt(saved?.techPoints, TECH_POINT_LIMIT_UNITS)+refunded),
    construction,
    workers: {},
    taxRate: clampInt(saved?.taxRate, 100),
    ...(loyal?{loyalty:soloLoyalty?restoreCityLoyalty(saved?.loyalty,clampInt(saved?.taxRate,100),now):restoreLoyalty(saved?.loyalty,clampInt(saved?.taxRate,100)),...(soloLoyalty?{cityLoyaltyV2:true}:{})}:{}),
    growthSeconds: clampInt(saved?.growthSeconds, GROWTH_INTERVAL - 1),
    starvationCarry: modern ? 0 : clampInt(saved?.starvationCarry, 99),
    lossSeed: clampInt(saved?.lossSeed, 0xffffffff, DEFAULT_LOSS_SEED),
    lastTickAt,
    populationTrend: 0,
    troops: Object.fromEntries(TROOPS.map(({id}) => [id,clampInt(saved?.troops?.[id],TROOP_MAX)])),
    training: {},
  };
  if(plotted&&isCityBuilding(building)&&(Number.isSafeInteger(saved?.construction?.plot)||construction)){
    const index=academy&&building==="walls"?CITY_WALL_INDEX:saved?.construction?.plot??defaultCityIndex(state,building);
    const current=cityPlot(state,index);
    if(current&&(!current.id||current.id===building)&&Number.isSafeInteger(finishesAt)&&finishesAt>0){
      const quote=cityBuildQuote({...state,construction:null,classicHousing:state.classicHousing&&!isRemovedSoloHousing(building)},index,building);
      if(quote){
        // Orders paid before the new placement cap still finish at their original pace.
        let seconds=quote.reason===singletonMessage&&building==="school"?buildingQuote(building,owned(state,building),state).seconds:quote.seconds;
        seconds=Math.max(seconds,previousClassicConstructionSeconds(state,building,(current.level??0)+1));
        state.construction={id:building,plot:index,finishesAt:Math.min(finishesAt,now+Math.ceil(seconds)*1000)};
      }
    }
  }
  if(classicHousing&&state.city)migrateSoloHousing(state);
  const order=saved?.construction;
  if(academy&&order?.downgrade===true){
    state.construction=null;
    const originalId=classicHousing&&isRemovedSoloHousing(order.id)?"house":order.id;
    const target=teardownTarget(state,originalId,order.plot??order.field,order.field!==undefined);
    if(target&&target.level===order.level&&validDuration(order.duration)&&Number.isSafeInteger(order.finishesAt)&&order.finishesAt>0)
      state.construction={...teardownOrder(target),downgrade:true,level:target.level,duration:order.duration,finishesAt:Math.min(order.finishesAt,now+order.duration)};
  }else if(academy&&state.construction&&validDuration(order?.recordedMs)){
    state.construction.recordedMs=order.recordedMs;
  }
  for (let slot=1; slot<=barracksCount(state); slot++) {
    const job = saved?.training?.[slot];
    if (job && Object.hasOwn(TROOP_BY_ID,job.id) && Number.isSafeInteger(job.count) && job.count >= 1 &&
        job.count <= MAX_TRAIN_BATCH && Number.isSafeInteger(job.finishesAt) && job.finishesAt > 0) {
      state.training[slot] = {id:job.id,count:job.count,finishesAt:Math.min(job.finishesAt,
        now + TROOP_BY_ID[job.id].seconds * MAX_TRAIN_BATCH * 1000)};
    }
  }
  state.populationTrend = populationDirection(state);
  if ((saved?.populationTrend ?? state.populationTrend) !== state.populationTrend) state.growthSeconds = 0;
  for (const id of JOB_IDS) state.workers[id] = academy&&id==="researchFacility"?0:clampInt(saved?.workers?.[id], workerLimit(state, id));
  if(modern)refitFieldWorkers(state);else trimWorkers(state);
  state.prestige=Number.isSafeInteger(saved?.prestige)&&saved?.economyVersion>=PRESTIGE_VERSION ? clampInt(saved.prestige,MAX_PRESTIGE) : legacyPrestige(state,TROOPS,FORTS);
  return state;
}

export function serializeCivilisation(state) {
  if(state.economyVersion>=CITY_VERSION){
    const {housing,...city}=state.city;
    const modern=state.economyVersion>=ACADEMY_VERSION;
    if(!modern){city.base=Object.fromEntries(Object.entries(city.base).filter(([id])=>!Object.hasOwn(HOUSING_GROWTH,id)));}
    const bonus=Object.fromEntries(STACKED_CITY.filter(id=>modern||!Object.hasOwn(HOUSING_GROWTH,id)).map(id=>[id,cityUpgradeBonus(state,id)]));
    return {...state,city:{...city,...(modern?{housing}:{}),bonus}};
  }
  if(state.economyVersion>=FIELDS_VERSION)return state;
  if (state.economyVersion===HOSPITAL_VERSION||state.buildings.hospital||state.construction?.id==="hospital"||state.hospital.honor) {
    state.economyVersion=HOSPITAL_VERSION;
    const {fieldLevels,...medical}=state;
    return medical;
  }
  const {hospital,fieldLevels,...preHospital}=state;
  const {hospital:hospitalBuilding,...preHospitalBuildings}=state.buildings;
  preHospital.buildings=preHospitalBuildings;
  if(state.economyVersion>=PRESTIGE_VERSION)return preHospital;
  const {prestige,...withoutPrestige}=preHospital;
  if(state.economyVersion>=10)return withoutPrestige;
  if (state.economyVersion === TOWN_VERSION || state.legacyFields || state.buildings.townHall>1 ||
      state.buildings.workshop || ["townHall","workshop"].includes(state.construction?.id) ||
      Object.values(state.production).some(n=>n!==100)) {
    state.economyVersion=TOWN_VERSION;
    withoutPrestige.economyVersion=TOWN_VERSION;
    return withoutPrestige;
  }
  const {legacyFields,production,...oldSnapshot}=withoutPrestige;
  const {townHall,workshop,...oldBuildings}=state.buildings;
  oldSnapshot.buildings=oldBuildings;
  if (state.economyVersion === 8) return oldSnapshot;
  // Older shop workers must reject expansion saves rather than erase their new fields.
  if (state.economyVersion === HERO_ECONOMY_VERSION || state.buildings.tavern || state.buildings.bigHouse ||
      ["tavern","bigHouse"].includes(state.construction?.id) || EXPANSION_TECH.includes(state.research?.id) ||
      EXPANSION_TECH.some(id=>state.techLevels[id])) {
    state.economyVersion = HERO_ECONOMY_VERSION;
    oldSnapshot.economyVersion=HERO_ECONOMY_VERSION;
    return oldSnapshot;
  }
  const upgraded = state.economyVersion === ECONOMY_VERSION || state.buildings.storehouse > 0 || state.construction?.id === "storehouse"
    || state.buildings.rallyStation > 0 || state.construction?.id === "rallyStation" || expeditionsUsed(state)
    || EXTENDED_TECH_IDS.some(id => state.techLevels[id])
    || EXTENDED_TECH_IDS.includes(state.research?.id) || Object.keys(state.training).length || Object.values(state.troops).some(Boolean);
  if (upgraded) {
    state.economyVersion = ECONOMY_VERSION; // Never downgrade an upgraded cloud village.
    const {heroes,buildings,techLevels,...armySave} = oldSnapshot;
    const {bigHouse,tavern,...armyBuildings} = buildings;
    return {...armySave,economyVersion:ECONOMY_VERSION,buildings:armyBuildings,techLevels:Object.fromEntries(Object.entries(techLevels).filter(([id])=>!EXPANSION_TECH.includes(id)))};
  }
  const {troops,training,populationTrend,techLevels,buildings,expeditions,heroes,...legacy} = oldSnapshot;
  const {storehouse,rallyStation,bigHouse,tavern,...legacyBuildings} = buildings;
  return {...legacy,buildings:legacyBuildings,techLevels:Object.fromEntries(Object.entries(techLevels).filter(([id])=>!EXTENDED_TECH_IDS.includes(id)))};
}

// Track classic food down to 1/3600 of a unit, alongside the existing cent-based
// stock. A single Warrior's hourly upkeep must survive individual ticks and saves.
function applyClassicFood(state, producedCents, hourlyUpkeep, seconds) {
  const rate=producedCents*36-hourlyUpkeep*soloSpeed(state);
  const carry=state.foodCarry??0, current=hundredths(state.resources.food)*36+carry;
  const ceiling=resourceCap(state,"food")*3600;
  if(!rate||(rate>0&&current>=ceiling))return false;
  const next=Math.max(0,Math.min(rate<0?MAX_STORAGE*3600:ceiling,current+rate*seconds));
  if(next===current)return false;
  state.resources.food=Math.floor(next/36)/100;
  state.foodCarry=next%36;
  return true;
}

// Preserve fractions of a cent (1/3600) across ticks and saved games.
function applyClassicGold(state,seconds) {
  if(!state.population||!state.taxRate)return false;
  const current=hundredths(state.resources.gold), room=MAX_STORAGE*100-current;
  if(room<=0)return false;
  const carry=state.goldCarry??0, units=state.population*state.taxRate*seconds*soloSpeed(state)+carry;
  let whole, remainder;
  if(Number.isSafeInteger(units)){
    whole=Math.min(room,Math.floor(units/3600));remainder=units%3600;
  }else{
    const exact=BigInt(state.population)*BigInt(state.taxRate)*BigInt(seconds)*BigInt(soloSpeed(state))+BigInt(carry);
    const cents=exact/3600n;
    whole=cents>=BigInt(room)?room:Number(cents);remainder=Number(exact%3600n);
  }
  state.resources.gold=(current+whole)/100;
  state.goldCarry=whole===room?0:remainder;
  return whole>0||carry!==state.goldCarry;
}

function simulateSecond(state, upkeep) {
  let changed = (state.cityLoyaltyV2?advanceCityLoyalty:advanceLoyalty)(state.loyalty,state.taxRate);
  const rates = resourceRateUnits(state);
  if(state.classicResources){
    changed=applyClassicFood(state,rates.food,upkeep,1)||changed;
    changed=applyClassicGold(state,1)||changed;
  }
  else rates.food -= upkeep * 100*soloSpeed(state);
  for (const id of RESOURCE_IDS) {
    if ((id==="food"&&state.classicResources)||rates[id] === 0) continue;
    const current = hundredths(state.resources[id]), cap=resourceCap(state,id);
    // Raid loot may sit above normal capacity. Production pauses there; costs and upkeep can still spend it.
    const next = rates[id] > 0 && current >= cap*100 ? state.resources[id]
      : stock(current+rates[id],rates[id] < 0 ? MAX_STORAGE : cap);
    if (next !== state.resources[id]) {
      state.resources[id] = next;
      changed = true;
    }
  }
  if (state.economyVersion<FIELDS_VERSION && state.population && state.resources.food === 0) {
    const loss = state.starvationCarry + state.population;
    applyPopulationLoss(state, Math.floor(loss / 100));
    state.starvationCarry = state.population ? loss % 100 : 0;
    changed = true;
  }
  changed = syncPopulationTrend(state) || changed;
  const batch = nextPopulationBatch(state);
  if (batch) {
    if (++state.growthSeconds >= GROWTH_INTERVAL) {
      if (batch.count < 0) applyPopulationLoss(state,-batch.count,true);
      else state.population += batch.count;
      if(state.economyVersion>=FIELDS_VERSION)refitFieldWorkers(state);
      state.growthSeconds = 0;
      syncPopulationTrend(state);
    }
    changed = true;
  } else if (state.growthSeconds) {
    state.growthSeconds = 0;
    changed = true;
  }
  return changed;
}

function accrueTechPoints(state, seconds) {
  const next = Math.min(TECH_POINT_LIMIT_UNITS, state.techPoints + techPointRate(state) * seconds);
  const changed = next !== state.techPoints;
  state.techPoints = next;
  return changed;
}

// In a modern city, starvation never changes the civilian workforce. With
// settled loyalty, production and upkeep are constant until the next birth
// or decline. Stop before that boundary: its final second still runs the
// usual population and worker reassignment logic.
function steadySeconds(state,count,upkeep) {
  if (count<2 || state.economyVersion<FIELDS_VERSION) return null;
  const loyalty=state.loyalty;
  const target=state.cityLoyaltyV2?cityTargetLoyalty:targetLoyalty;
  if (loyalty&&(loyalty.seconds!==0||(!state.cityLoyaltyV2&&loyalty.grievance)||loyalty.value!==target(loyalty,state.taxRate))) return null;
  const trend=populationDirection(state);
  if (trend!==state.populationTrend || (!trend&&state.growthSeconds)) return null;
  const seconds=trend?Math.min(count,GROWTH_INTERVAL-state.growthSeconds-1):count;
  if (seconds<2) return null;
  const rates=resourceRateUnits(state);
  let changed=accrueTechPoints(state,seconds);
  if(state.classicResources){
    changed=applyClassicFood(state,rates.food,upkeep,seconds)||changed;
    changed=applyClassicGold(state,seconds)||changed;
  }
  else rates.food-=upkeep*100*soloSpeed(state);
  for (const id of RESOURCE_IDS) {
    const current=hundredths(state.resources[id]), rate=rates[id], cap=resourceCap(state,id);
    if ((id==="food"&&state.classicResources)||!rate || (rate>0 && current>=cap*100)) continue;
    const next=stock(current+rate*seconds,rate<0?MAX_STORAGE:cap);
    if (next!==state.resources[id]) {state.resources[id]=next;changed=true;}
  }
  if (trend) {state.growthSeconds+=seconds;changed=true;}
  return {seconds,changed};
}
function simulateSeconds(state, count, batchModern = false) {
  let changed = false;
  const upkeep = armyUpkeep(state);
  // Offline, a settled village or a repeating hunger/growth cycle can skip
  // identical ticks without changing stock, assignments or population.
  const seen = count > 120 ? new Map() : null;
  for (let i = 0; i < count; i++) {
    const steady=batchModern?steadySeconds(state,count-i,upkeep):null;
    if(steady){changed=steady.changed||changed;i+=steady.seconds-1;continue;}
    if (seen && seen.size < 10000) {
      const key = [state.population, state.growthSeconds, state.populationTrend, state.starvationCarry, state.lossSeed, state.foodCarry, state.goldCarry,
        state.loyalty?.value,state.loyalty?.grievance,state.loyalty?.seconds,
        ...RESOURCE_IDS.map(id => state.resources[id]), ...JOB_IDS.map(id => state.workers[id])].join(",");
      const previous = seen.get(key);
      if (previous !== undefined) {
        const cycle = i - previous;
        const repeats = Math.floor((count - i) / cycle);
        if (repeats) {
          changed = accrueTechPoints(state, repeats * cycle) || changed;
          i += repeats * cycle - 1;
          continue;
        }
      } else seen.set(key, i);
    }
    // Award this second's output before applying any deaths.
    const granted = accrueTechPoints(state, 1);
    if (!simulateSecond(state,upkeep)) {
      changed = accrueTechPoints(state, count - i - 1) || granted || changed;
      break;
    }
    changed = true;
  }
  state.lastTickAt += count * 1000;
  return changed;
}

export function advanceCivilisation(state, now, {onBattle,unlimitedOffline=false}={}) {
  let changed = false;
  const economyUntil = unlimitedOffline ? now : Math.min(now, state.lastTickAt + OFFLINE_ECONOMY_LIMIT_MS);
  const events = [["construction",state.construction],["research",state.research],[state.expeditions.march?.returnsAt ? "return":"march",state.expeditions.march && {finishesAt:state.expeditions.march.returnsAt ?? state.expeditions.march.arrivesAt}],["fort",state.expeditions.fortJob],...Object.entries(state.training)]
    .filter(([,entry])=>entry && entry.finishesAt <= now)
    .sort((a,b)=>a[1].finishesAt-b[1].finishesAt);
  while (events.length) {
    const [type,entry]=events.shift();
    simulateSeconds(state, Math.max(0, Math.floor((Math.min(entry.finishesAt, economyUntil) - state.lastTickAt) / 1000)), unlimitedOffline);
    if (type === "research") {
      const quote=researchQuote(state,entry.id);
      if(finishResearch(state)){
        awardHeroXp(state,mayorId(state),Math.min(600,5+Math.ceil((quote?.cost??Object.values(quote?.costs??{}).reduce((sum,n)=>sum+n,0))*1.5)));
        addPrestige(state,researchPrestige(state.techLevels[entry.id]));syncPopulationTrend(state);
      }
    }
    else if (type === "construction" && entry.downgrade) {
      state.construction=null;
      const target=teardownTarget(state,entry.id,entry.plot??entry.field,entry.field!==undefined);
      if(target?.level===entry.level&&!teardownBlock(state,target,target.level-1)) applyTeardown(state,target,target.level-1);
    }
    else if (type === "construction") {
      if(validDuration(entry.recordedMs)){
        const target=entry.plot!==undefined?teardownTarget(state,entry.id,entry.plot,false):null;
        const key=entry.plot!==undefined?"c:"+entry.plot+":"+((target?.level??0)+1):
          "f:"+entry.id+":"+(entry.field??owned(state,entry.id))+":"+(entry.field===undefined?1:fieldLevel(state,entry.id,entry.field)+1);
        (state.buildTimes??={})[key]=entry.recordedMs;
      }
      const plot=state.city&&isCityBuilding(entry.id)?(entry.plot??defaultCityIndex(state,entry.id)):null;
      const civic=plot!==null;
      const upgrading=entry.field!==undefined;
      const quote=civic?cityBuildQuote({...state,construction:null},plot,entry.id):upgrading?plotQuote(state,entry.id,entry.field):buildingQuote(entry.id,owned(state,entry.id),state);
      awardHeroXp(state,mayorId(state),Math.min(600,4+Math.ceil(Object.values(quote?.costs??{}).reduce((a,b)=>a+b,0)/4)));
      if(civic && quote){
        const {existed}=finishCityPlot(state,entry.id,plot);
        if(isBuilding(entry.id) && (!existed||!STACKED_CITY.includes(entry.id))){
          if(entry.id==="hut")state.huts++;else state.buildings[entry.id]++;
        }
        addPrestige(state,buildingPrestige(entry.id,cityPlot(state,plot).level));
      }else if(upgrading) {
        const next=fieldLevel(state,entry.id,entry.field)+1;
        state.fieldLevels[entry.id]={...state.fieldLevels[entry.id],[entry.field]:next};
        addPrestige(state,buildingPrestige(entry.id,next));
      }else{
        if(entry.id==="hut")state.huts++;else state.buildings[entry.id]++;
        addPrestige(state,buildingPrestige(entry.id,owned(state,entry.id)));
      }
      if(state.economyVersion>=FIELDS_VERSION)refitFieldWorkers(state);
      state.construction = null;
      syncPopulationTrend(state);
    } else if (type === "march") {
      const prior=state.expeditions.lastBattle;
      finishExpedition(state);
      if(state.expeditions.lastBattle&&state.expeditions.lastBattle!==prior)onBattle?.(state.expeditions.lastBattle,entry.finishesAt);
      const at=state.expeditions.march?.returnsAt;
      if(at && at<=now) {
        events.push(["return",{finishesAt:at}]);
        events.sort((a,b)=>a[1].finishesAt-b[1].finishesAt);
      }
    } else if (type === "return") finishReturn(state);
    else if (type === "fort") {
      const {id,count}=state.expeditions.fortJob;
      finishFort(state);
      addPrestige(state,fortPrestige(count,FORTS[id].wallLevel));
    } else {
      const {id,count}=state.training[type];
      finishTraining(state,type);
      addPrestige(state,troopPrestige(count,TROOP_BY_ID[id].barracks));
    }
    changed = true;
  }
  const elapsed = Math.max(0, Math.floor((economyUntil - state.lastTickAt) / 1000));
  changed = simulateSeconds(state, elapsed, unlimitedOffline) || changed;
  // Consume the whole absence, so repeated ticks cannot claim another window.
  if (economyUntil < now) { state.lastTickAt = now; changed = true; }
  return changed;
}

export function canBuild(state, id, quote = isBuilding(id) ? buildingQuote(id, owned(state, id),state) : null) {
  return !!quote && (!BUILDINGS[id].requires || state.techLevels[BUILDINGS[id].requires] > 0) && !state.construction && owned(state, id) < buildingMax(id,state.economyVersion>=FIELDS_VERSION)
    && (!isField(id) || !fieldSlotRequirement(state))
    && (id!=="townHall" || hallRequirements(state).length===0)
    && (state.economyVersion>=FIELDS_VERSION || !FIELD_BUILDINGS.includes(id) || fieldsUsed(state.buildings)<fieldsAllowed(state))
    && (state.economyVersion>=ACADEMY_VERSION||state.land >= quote.land) && Object.entries(quote.costs).every(([resource, cost]) => state.resources[resource] >= cost);
}
export function constructionMillis(state,quote){
  const technology=state.techLevels.construction??0;
  const factor=classicConstructionEnabled(state)?0.9**technology:1/(1+technology/10+(state.economyVersion<ACADEMY_VERSION?cityLevel(state,"feastingHall")*.03:0));
  return heroJobMillis(quote.seconds*1000*mayorTimeFactor(state,"politics")*factor/soloSpeed(state));
}
export function startBuilding(state, id, now, boost = null, limits={}) {
  if(state.city&&isCityBuilding(id))return startCityBuilding(state,defaultCityIndex(state,id),id,now,boost,limits);
  if (!isBuilding(id)) return false;
  const quote = buildingQuote(id, owned(state, id),state);
  if (!canBuild(state, id, quote)) return false;
  for (const [resource, cost] of Object.entries(quote.costs)) {
    state.resources[resource] = stock(hundredths(state.resources[resource]) - cost * 100,MAX_STORAGE);
  }
  if(state.economyVersion<ACADEMY_VERSION)state.land -= quote.land;
  if(id==="hospital")state.economyVersion=Math.max(state.economyVersion,HOSPITAL_VERSION);
  if(id==="tavern"&&owned(state,id)>0)state.economyVersion=Math.max(state.economyVersion,10);
  state.construction = constructionOrder({id},state,quote,now,boost,limits.recordTiming&&isField(id));
  return true;
}
const extraBase={
  mansion:[135,95,20,150],castle:[360,290,90,600],walls:[35,30,5,12],barracks:[25,15,5,8],forge:[45,30,15,20],stable:[50,25,10,20],marketplace:[45,25,0,18],
  feastingHall:[55,35,10,24],beaconTower:[45,45,10,25],embassy:[60,35,10,25],reliefStation:[55,40,10,24]
};
const modernRepeatBuildings=new Set(["hut","house","bigHouse","mansion","castle","barracks","storehouse"]);
const isSingletonCityBuilding=(state,id)=>state.economyVersion>=ACADEMY_VERSION?
  !modernRepeatBuildings.has(id):!STACKED_CITY.includes(id)&&id!=="barracks";
const singletonMessage="One per city. Upgrade the existing building.";
function defaultCityIndex(state,id){
  if(state.economyVersion>=ACADEMY_VERSION&&id==="walls")return CITY_WALL_INDEX;
  return isSingletonCityBuilding(state,id)?(firstCityPlot(state,id)??nextCityPlot(state)):nextCityPlot(state);
}
export function cityBuildQuote(state,index,id,{scripts=0}={}){
  if(!state.city||!isCityBuilding(id)||state.classicHousing&&isRemovedSoloHousing(id)||(state.economyVersion<ACADEMY_VERSION&&Object.hasOwn(HOUSING_GROWTH,id)))return null;
  if(state.economyVersion>=ACADEMY_VERSION&&id==="researchFacility")return {costs:{},seconds:0,allowed:false,reason:"Research now takes place at the Academy."};
  if(state.economyVersion>=ACADEMY_VERSION&&(index===CITY_WALL_INDEX)!==(id==="walls"))return null;
  const plot=cityPlot(state,index);
  if(!plot||(plot.id&&plot.id!==id))return null;
  const plan=state.city.plan;
  if(!plot.id && plan && (plan.roads.includes(index-1)||hallCells(plan.hall).includes(index-1)))
    return {costs:{},seconds:0,allowed:false,reason:"This tile is reserved in your city layout."};
  const level=plot.level??0, stacking=STACKED_CITY.includes(id), barrack=id==="barracks";
  const singleton=isSingletonCityBuilding(state,id);
  const cap=state.classicHousing&&id==="house"?Number.MAX_SAFE_INTEGER:CITY_CATALOG[id].cap;
  if(!level && singleton&&firstCityPlot(state,id)!==null)return {costs:{},seconds:0,allowed:false,alreadyBuilt:true,reason:singletonMessage};
  if(level>=cap)return {costs:{},seconds:0,allowed:false,reason:"Maximum level reached"};
  if(!level&&barrack){
    const modern=state.economyVersion>=ACADEMY_VERSION;
    if(modern?(index<1||index>PLAN_CELLS||barracksCount(state)>=PLAN_CELLS):barracksCount(state)>=BARRACKS_CAP)
      return {costs:{},seconds:0,allowed:false,reason:modern?"Choose an open city plot.":"10 Barracks already built."};
  }
  let quote;
  if(Object.hasOwn(extraBase,id)){
    const [wood,stone,iron,seconds]=extraBase[id], scale=1.65**level;
    quote={costs:{wood:Math.round(wood*scale),stone:Math.round(stone*scale),...(iron?{iron:Math.round(iron*scale)}:{})},seconds:Math.round(seconds*scale),land:level?0:1};
  }else if(state.economyVersion>=ACADEMY_VERSION&&!level&&["house","bigHouse"].includes(id)){
    const seed=buildingQuote(id,owned(state,id),state,{skipClassic:true});
    quote={...seed,seconds:id==="house"?Math.max(15,seed.seconds):Math.max(60,seed.seconds)};
  }else if(stacking&&level){
    const seed=buildingQuote(id,0,state,{skipClassic:true}),scale=1.6**level;
    const unlimited=state.classicHousing&&id==="house";
    const scaled=n=>unlimited?Math.min(MAX_STORAGE,Math.round(n*scale)):Math.round(n*scale);
    const time=Math.round(seed.seconds*scale*10)/10;
    quote={costs:Object.fromEntries(Object.entries(seed.costs).map(([k,v])=>[k,scaled(v)])),seconds:unlimited?Math.min(30*86400,time):time,land:0};
  }else{
    quote=buildingQuote(id,stacking?owned(state,id):level,state,{skipClassic:true});
    if(!quote)return null;
    if(level)quote={...quote,land:0};
    if(id==="workshop"&&level>0){
      const scale=1.55**level;
      quote={costs:{wood:Math.round(50*scale),stone:Math.round(25*scale),iron:Math.round(15*scale)},seconds:Math.round(20*scale),land:0};
    }
  }
  const classicQuote=classicConstructionQuote(state,id,level+1);
  if(classicQuote)quote={...quote,...classicQuote};
  const modernAcademy=state.economyVersion>=ACADEMY_VERSION;
  const requirement=modernAcademy?null:BUILDINGS[id]?.requires;
  const town=state.buildings.townHall;
  const housingGate=state.classicHousing||!modernAcademy||level?"":id==="house"&&highestCityPlot(state,"hut")<1?"Build a Hut first.":id==="bigHouse"&&(town<2||highestCityPlot(state,"house")<2)?"Requires Town Hall 2 and House 2.":id==="mansion"&&(town<3||highestCityPlot(state,"bigHouse")<2)?"Requires Town Hall 3 and Big House 2.":id==="castle"&&(town<5||highestCityPlot(state,"mansion")<3||cityLevel(state,"walls")<3)?"Requires Town Hall 5, Mansion 3 and Walls 3.":"";
  const classic=classicBuildGate(state,id,level+1,scripts);
  const missing=id==="townHall"&&!modernAcademy?hallRequirements(state).join(", "):id==="stable"&&!cityLevel(state,"forge")?"Build a Forge first.":
    !modernAcademy&&id==="reliefStation"&&!cityLevel(state,"embassy")?"Build an Embassy first.":
    requirement&&!(state.techLevels[requirement]>0)?"Research "+TECH[requirement].label+" first.":"";
  if(modernAcademy)quote={...quote,land:0};
  const shortages=Object.entries(quote.costs).flatMap(([key,n])=>{
    const remaining=n-state.resources[key];
    return remaining>0?[Math.round(remaining*100)/100+" more "+key]:[];
  });
  const requirements=[
    housingGate,
    missing?/[.!?]$/.test(missing)?missing:missing+".":"",
    classic.missing.length?"Requires "+classic.missing.join(" and ")+".":"",
    state.land<quote.land?"Need "+(quote.land-state.land)+" more land.":"",
    shortages.length?"Need "+shortages.join(", ")+".":"",
    state.construction?"Finish the current construction first.":"",
  ].filter(Boolean);
  const reason=state.construction?"Finish the current construction first.":housingGate||missing||(classic.missing.length?"Requires "+classic.missing.join(" and ")+".":"")|| (state.land<quote.land?"Not enough land.":
    shortages.length?"Not enough resources.":"");
  return {...quote,allowed:!reason,reason,requirements,scriptCost:classic.scriptCost};
}
export function startCityBuilding(state,index,id,now,boost=null,limits={}){
  const quote=cityBuildQuote(state,index,id,limits);
  if(!quote?.allowed)return false;
  for(const [key,n] of Object.entries(quote.costs))state.resources[key]=(hundredths(state.resources[key])-n*100)/100;
  state.land-=quote.land;
  state.construction=constructionOrder({id,plot:index},state,quote,now,boost,limits.recordTiming);
  return true;
}
export function townPlanOccupied(state){
  return Array.from({length:PLAN_CELLS},(_,i)=>i).filter(i=>{
    const plot=cityPlot(state,i+1);return plot?.id||plot?.pending;
  });
}
export function setTownPlan(state,raw){
  if(!state.city)return false;
  const plan=normalizeTownPlan(raw);
  const occupied=new Set(townPlanOccupied(state));
  if([...hallCells(plan.hall),...plan.roads].some(i=>occupied.has(i)))return false;
  const current=normalizeTownPlan(state.city.plan);
  if(current.hall===plan.hall&&current.roads.join()===plan.roads.join())return true;
  state.city.plan=plan;
  return true;
}
// Only the selected, completed, explicitly placed Hut may be removed here.
export function removePlacedHut(state,index){
  const tile=state.city?.lots?.[index];
  if(!Number.isSafeInteger(index)||index<1||tile?.id!=="hut"||state.huts<1||state.construction?.plot===index)return false;
  const baseCount=Object.values(state.city.base).reduce((sum,n)=>sum+n,0);
  if(index<baseCount)return false;
  const {[index]:removed,...lots}=state.city.lots;
  state.city.lots=lots;
  state.huts--;
  state.population=Math.min(state.population,populationLimit(state));
  trimWorkers(state);
  refitFieldWorkers(state);
  syncPopulationTrend(state);
  return true;
}
export const startHut = (state, now) => startBuilding(state, "hut", now);

export function canUpgradeField(state,id,index,quote=plotQuote(state,id,index)){
  return state.economyVersion>=FIELDS_VERSION&&!!quote&&!state.construction&&fieldLevel(state,id,index)>0&&fieldLevel(state,id,index)<Number.MAX_SAFE_INTEGER&&
    !quote.requirements?.length&&Object.entries(quote.costs).every(([key,n])=>state.resources[key]>=n);
}
export function startFieldUpgrade(state,id,index,now,boost=null,limits={}){
  const quote=plotQuote(state,id,index,limits);
  if(!canUpgradeField(state,id,index,quote))return false;
  for(const [key,n] of Object.entries(quote.costs))state.resources[key]=(hundredths(state.resources[key])-n*100)/100;
  state.construction=constructionOrder({id,field:index},state,quote,now,boost,limits.recordTiming);
  return true;
}

const validDuration=n=>Number.isSafeInteger(n)&&n>=0&&n<=32*86400000;
function constructionOrder(target,state,quote,now,boost,record){
  const duration=timedJobDuration(boost,now,constructionMillis(state,quote));
  return {...target,finishesAt:now+duration,...(record&&validDuration(duration)?{recordedMs:duration}:{})};
}
function restoreTeardownData(saved,enabled){
  if(!enabled)return {};
  const source=saved?.buildTimes;
  const entries=source&&typeof source==="object"&&!Array.isArray(source)?Object.entries(source).filter(([key,n])=>
    /^(?:c:\d{1,7}|f:(?:farm|woodcutter|quarry|ironMine):\d{1,9}):[1-9]\d{0,15}$/.test(key)&&validDuration(n)):[];
  return {...(entries.length?{buildTimes:Object.fromEntries(entries)}:{}),...(saved?.keptStock===true?{keptStock:true}:{})};
}
function teardownTarget(state,id,index,field){
  if(state.economyVersion<ACADEMY_VERSION||!state.city)return null;
  const plot=field?null:cityPlot(state,index);
  const level=field?fieldLevel(state,id,index):(plot?.id===id?plot.level:0);
  if(!Number.isSafeInteger(level)||level<1)return null;
  return {id,index,field,level,slot:plot?.slot};
}
const teardownOrder=t=>({id:t.id,...(t.field?{field:t.index}:{plot:t.index})});
const baseLots=state=>Object.values(state.city.base).reduce((sum,count)=>sum+count,0);
function teardownBlock(state,target,next){
  const {id,index,field}=target;
  if(id==="townHall"&&next<1)return "The Town Hall must stay at level 1 or higher.";
  if(!field&&next===0&&index<baseLots(state)&&baseLots(state)>10000)return "This inherited plot cannot be cleared.";
  if(id==="school"&&state.research)return "Finish the active research first.";
  if(id==="barracks"&&Object.keys(state.training).length)return "Finish active troop training first.";
  if(id==="hospital"&&hospitalOccupied(state)>next*BEDS_PER_LEVEL)return "Heal wounded troops before reducing hospital capacity.";
  if(id==="feastingHall"&&Object.keys(state.heroes??{}).length>next)return "Make room for your hired heroes first.";
  if(id==="walls"&&(state.expeditions.fortJob||usedWallSpace(state)>550*next**2||
      Object.entries(state.expeditions.forts).some(([key,n])=>n>0&&FORTS[key]?.wallLevel>next)))
    return "These fortifications need the current Walls level.";
  return "";
}
function reducePlot(state,{id,index,field,level,slot},next){
  const city=state.city;
  if(field){
    const levels={...state.fieldLevels[id]};
    delete levels[index];
    if(next>1)levels[index]=next;
    if(!next){
      for(const [key,n] of Object.entries(levels)){
        const at=Number(key);if(at>index){delete levels[key];levels[at-1]=n;}
      }
      state.buildings[id]--;
    }
    state.fieldLevels={...state.fieldLevels,[id]:levels};
    return;
  }
  if(id==="walls"){city.levels.walls=next;return;}
  if(!next){
    if(index<baseLots(state)){
      const lots={...city.lots}, count=baseLots(state);
      for(let i=0;i<count;i++){
        const plot=cityPlot(state,i);
        if(plot?.id)lots[i]={id:plot.id,level:STACKED_CITY.includes(plot.id)?plot.level:1,...(plot.slot?{slot:plot.slot}:{})};
      }
      city.lots=lots;city.base={};
    }
    const lots={...city.lots};delete lots[index];
    if(id==="barracks"){
      city.barracks.splice(slot-1,1);
      for(const key of Object.keys(lots)){
        const lot=lots[key];if(lot.id==="barracks"&&lot.slot>slot)lots[key]={...lot,slot:lot.slot-1};
      }
    }
    city.lots=lots;
    if(Object.hasOwn(HOUSING_GROWTH,id))city.housing[id]--;
    else if(id==="hut")state.huts--;
    else if(Object.hasOwn(state.buildings,id))state.buildings[id]--;
    if(EXTRA_CITY.includes(id))city.levels[id]=0;
  }else if(id==="barracks")city.barracks[slot-1]=next;
  else if(STACKED_CITY.includes(id))city.lots={...city.lots,[index]:{id,level:next}};
  else if(EXTRA_CITY.includes(id))city.levels[id]=next;
  else state.buildings[id]=next;
}
function applyTeardown(state,target,next){
  reducePlot(state,target,next);
  if(state.buildTimes){
    const {id,index,field}=target;
    const times={};
    for(const [key,ms] of Object.entries(state.buildTimes)){
      const [group,a,b,c]=key.split(":");
      if(field&&group==="f"&&id===a){
        if(+b===index&&+c>next)continue;
        if(!next&&+b>index){times["f:"+id+":"+(+b-1)+":"+c]=ms;continue;}
      }else if(!field&&group==="c"&&+a===index&&+b>next)continue;
      times[key]=ms;
    }
    state.buildTimes=times;
  }
  if(target.id==="storehouse"&&Object.entries(state.resources).some(([id,n])=>n>resourceCap(state,id)))state.keptStock=true;
  refitFieldWorkers(state);
  syncPopulationTrend(state);
}
export function buildingTeardownQuote(state,id,index,{field=false,destroy=false}={}){
  const target=teardownTarget(state,id,index,field);
  if(!target)return null;
  const next=destroy?0:target.level-1;
  const reason=state.construction?"Finish the current construction first.":teardownBlock(state,target,next);
  const key=field?"f:"+id+":"+index+":"+target.level:"c:"+index+":"+target.level;
  let duration=state.buildTimes?.[key];
  if(!destroy&&!reason&&!validDuration(duration)){
    const previous={...state,buildings:{...state.buildings},city:{...state.city,housing:{...state.city.housing},levels:{...state.city.levels},barracks:[...state.city.barracks]}};
    reducePlot(previous,target,next);
    const build=field?(next?plotQuote(previous,id,index):buildingQuote(id,owned(previous,id),previous)):cityBuildQuote(previous,index,id);
    duration=build?.seconds===0||!build?1000:constructionMillis(previous,build);
  }
  return {...target,next,reason,allowed:!reason,duration:destroy?0:Math.ceil((duration??0)/2)};
}
export function startBuildingDowngrade(state,id,index,now,field=false){
  const quote=buildingTeardownQuote(state,id,index,{field});
  if(!quote?.allowed)return false;
  state.construction={...teardownOrder(quote),downgrade:true,level:quote.level,duration:quote.duration,finishesAt:now+quote.duration};
  return true;
}
// Solo's caller owns inventory; it uses one item only after this validated removal succeeds.
export function destroyCityBuilding(state,id,index,field=false){
  const quote=buildingTeardownQuote(state,id,index,{field,destroy:true});
  if(!quote?.allowed)return false;
  applyTeardown(state,quote,0);
  return true;
}
