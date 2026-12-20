import {classicResearchSeconds} from "./axolotl-civilisation-classic-research.mjs?v=academy-timing-1";
import {ACADEMY_VERSION,LEGACY_HOUSING_RESEARCH,cityUpgradeBonus} from "./axolotl-civilisation-city-plots.mjs";
import {timedJobDuration} from "./axolotl-civilisation-shop-core.mjs";
import {mayorTimeFactor,heroJobMillis} from "./axolotl-civilisation-heroes.mjs";
const durations = [5, 30, 180, 900, 3600, 21600, 86400, 259200, 604800, 1814400];
const costs = [1, 5, 20, 75, 250, 800, 2500, 7500, 20000, 50000];
export const TECH = Object.freeze({
  agriculture: {label:"Agriculture", description:"Farm output", resource:"food", costScale:1},
  forestry: {label:"Forestry", description:"Wood output", resource:"wood", costScale:2},
  stoneworking: {label:"Stoneworking", description:"Stone output", resource:"stone", costScale:2},
  metallurgy: {label:"Metallurgy", description:"Iron output", resource:"iron", costScale:2},
  house: {label:"House", description:"Unlocks House (+5 max pop per building)", maxLevel:1, cost:5, seconds:60},
  homeExtensions: {label:"Home Extensions", description:"+1 max population per House", maxLevel:1, cost:20, seconds:120, requires:{house:1}},
  upperStories: {label:"Upper Stories", description:"+2 more max population per House", maxLevel:1, cost:45, seconds:300, requires:{homeExtensions:1}},
  bigHouse: {label:"Big House", description:"Unlocks Big House (+10 max pop, 1 land, 30s base build time)", maxLevel:1, cost:90, seconds:600, requires:{upperStories:1}},
  irrigation: {label:"Irrigation", description:"Farm output", improves:"food", costScale:8, requires:{agriculture:3}},
  milling: {label:"Timber Milling", description:"Wood output", improves:"wood", costScale:8, requires:{forestry:3}},
  stoneDressing: {label:"Stone Dressing", description:"Stone output", improves:"stone", costScale:8, requires:{stoneworking:3}},
  oreRefining: {label:"Ore Refining", description:"Iron output", improves:"iron", costScale:8, requires:{metallurgy:3}},
  stockpile: {academy:6, label:"Stockpile", description:"Protects another 10% of stored resources per level when raids are enabled", costScale:2, requires:{forestry:3}},
  construction: {academy:5, label:"Construction", description:"Buildings finish faster: +10% construction speed per level", costScale:2, requires:{forestry:5,metalCasting:2}},
  musterGrounds: {label:"Muster Grounds", description:"Raises barracks level by 1 and unlocks higher-tier troops", costScale:1, tree:"military"},
  garrisonNetwork: {label:"Garrison Network", description:"Adds one independent troop training queue per level", costScale:1, tree:"military", requires:{musterGrounds:1}},
  militaryScience: {academy:1, label:"Military Science", description:"Cuts training time by 10% per level (compounding)", costScale:1, tree:"military"},
  militaryTradition: {academy:2, label:"Military Tradition", description:"Adds 5% troop attack per level", costScale:2, tree:"military", requires:{militaryScience:1}},
  ironWorking: {academy:3, label:"Iron Working", description:"Adds 5% troop defense per level", costScale:2, tree:"military"},
  archery: {academy:4, label:"Archery", description:"Adds 5% ranged attack distance per level", costScale:2, tree:"military", requires:{militaryScience:4}},
  horsebackRiding: {academy:5, label:"Horseback Riding", description:"Adds 5% mounted and siege movement speed per level", costScale:2, tree:"military", requires:{militaryScience:5}},
  compass: {academy:4, label:"Compass", description:"Adds 10% infantry movement speed per level", costScale:2, tree:"military", requires:{militaryScience:3}},
  medicine: {academy:6, label:"Medicine", description:"Adds 5% troop HP per level", costScale:2, tree:"military", requires:{logistics:3}},
  fortifications: {label:"Fortification", description:"Reinforces the city wall and opens slots for stronger defenses", costScale:2, tree:"military", requires:{stoneworking:1}},
  machinery: {academy:9, label:"Machinery", description:"Improves fortification repairs when battles are enabled", costScale:3, tree:"military", requires:{metalCasting:4}},
  engineering: {academy:8, label:"Engineering", description:"Strengthens walls when battles are enabled", costScale:3, tree:"military", requires:{construction:3}},
  metalCasting: {academy:3, label:"Metal Casting", description:"Unlocks advanced troops and reduces siege and transporter training time", costScale:2, tree:"military"},
  informatics: {academy:3, label:"Informatics", description:"Unlocks Scouts and improves reconnaissance when battles are enabled", costScale:1, tree:"military"},
  privateering: {academy:10, label:"Privateering", description:"Improves plunder when battles are enabled", costScale:3, tree:"military", requires:{informatics:5,militaryScience:8}},
  logistics: {academy:4, label:"Logistics", description:"Adds 10% troop carrying capacity per level", costScale:2, tree:"military"},
  landManagement: {label:"Land Management", description:"Base land and land gained", costScale:2},
});
export const TECH_IDS = Object.freeze(Object.keys(TECH));
export const TECH_MAX_LEVEL = durations.length;
export const techMaxLevel = id => TECH[id]?.maxLevel ?? TECH_MAX_LEVEL;
export const HOUSE_PREREQUISITES = Object.freeze(["forestry","stoneworking","metallurgy"]);
export const TECH_POINT_LIMIT_UNITS = 1_000_000_000;
export const ACQUIRED_LAND_LIMIT = 1_000_000;
export const LAND_PURCHASE_GOLD = 20;
export const techMultiplier = level => 1.1 ** level;
export const baseLand = level => Math.floor(100 * techMultiplier(level) + 1e-9);
export const landLimit = state => baseLand(state.techLevels.landManagement) + state.acquiredLand;
export const landPurchaseGain = state => Math.min(ACQUIRED_LAND_LIMIT - state.acquiredLand,
  Math.floor(10 * techMultiplier(state.techLevels.landManagement) + 1e-9));
export const techPointRate = state => state.economyVersion>=ACADEMY_VERSION?0:(state.buildings.school+cityUpgradeBonus(state,"school")) * 10 + state.workers.researchFacility * 110;
export const EXTENDED_TECH_IDS = Object.freeze(TECH_IDS.filter(id =>
  !["agriculture","forestry","stoneworking","metallurgy","house","landManagement"].includes(id)));
export const techRequirements = id => {
  const tech = Object.hasOwn(TECH,id) ? TECH[id] : null;
  if (!tech) return {};
  if (id === "house") return Object.fromEntries(HOUSE_PREREQUISITES.map(parent => [parent,1]));
  if (tech.requires) return tech.requires;
  return tech.tree === "military" || id === "agriculture" ? {} : {agriculture:1};
};
export const academyLevel=state=>(state.buildings?.school??0)+cityUpgradeBonus(state,"school");
export const techUnlocked = (state,id) => Object.hasOwn(TECH,id)
  && ((state.economyVersion??0)<ACADEMY_VERSION || (!LEGACY_HOUSING_RESEARCH.includes(id)&&id!=="landManagement"))
  && (!state.city || !["musterGrounds","garrisonNetwork"].includes(id))
  && ((state.economyVersion??0)<ACADEMY_VERSION || academyLevel(state)>=1)
  && (!TECH[id].academy || academyLevel(state) >= TECH[id].academy)
  && Object.entries(techRequirements(id)).every(([parent,level]) => (state.techLevels[parent] ?? 0) >= level);
export const researchRequirementLabel = (state,id) => [
  ...(Math.max(state.economyVersion>=ACADEMY_VERSION?1:0,TECH[id].academy??0) > academyLevel(state) ? ["Academy Level "+Math.max(1,TECH[id].academy??0)] : []),
  ...Object.entries(techRequirements(id)).filter(([parent,level]) => (state.techLevels[parent] ?? 0) < level)
    .map(([parent,level]) => TECH[parent].label + " " + level),
].join(", ");

export function researchQuote(state, id, {legacyTiming=false}={}) {
  if (!TECH_IDS.includes(id)) return null;
  const level = state.techLevels[id] ?? 0;
  if (level >= techMaxLevel(id)) return null;
  const tech = TECH[id];
  const cost=tech.cost ?? costs[level] * tech.costScale;
  const classic=state.economyVersion>=ACADEMY_VERSION&&state.classicHousing===true&&state.classicResources===true&&!legacyTiming;
  const seconds=(classic?classicResearchSeconds(id,level+1):null)??tech.seconds??durations[level];
  if(state.economyVersion>=ACADEMY_VERSION){
    const secondary=tech.tree==="military"?"iron":tech.resource??"stone";
    return {costs:{gold:Math.max(5,Math.ceil(cost*.6)),wood:Math.max(5,Math.ceil(cost*.85))+(secondary==="wood"?Math.ceil(cost*.45):0),...(secondary!=="wood"?{[secondary]:Math.max(3,Math.ceil(cost*.45))}:{})},seconds};
  }
  return {cost,seconds};
}

export function canResearch(state, id) {
  const quote = researchQuote(state, id);
  return !!quote && techUnlocked(state, id) && !state.research && (quote.costs?Object.entries(quote.costs).every(([k,n])=>state.resources[k]>=n):state.techPoints >= quote.cost * 100);
}

export const researchMillis = (state,quote) => heroJobMillis(quote.seconds * 1000 * mayorTimeFactor(state,"intelligence"));

export function startResearch(state, id, at, boost = null, {pinLevel=false}={}) {
  if (!canResearch(state, id)) return false;
  const quote = researchQuote(state, id);
  if(quote.costs)for(const [k,n] of Object.entries(quote.costs))state.resources[k]=(Math.round(state.resources[k]*100)-n*100)/100;
  else state.techPoints -= quote.cost * 100;
  state.research = {id, finishesAt:at + timedJobDuration(boost,at,researchMillis(state,quote)),
    ...(pinLevel?{targetLevel:(state.techLevels[id]??0)+1,...(quote.costs?{paidCosts:{...quote.costs}}:{})}:{})};
  return true;
}

export function finishResearch(state) {
  const order=state.research, id=order.id, last=state.techLevels[id]??0;
  const target=Number.isSafeInteger(order.targetLevel)?order.targetLevel:last+1;
  state.research=null;
  if(target!==last+1||target>techMaxLevel(id))return false;
  const before=baseLand(state.techLevels.landManagement);
  state.techLevels[id]=target;
  state.land+=baseLand(state.techLevels.landManagement)-before;
  return true;
}

export function canAcquireLand(state) {
  return state.techLevels.landManagement >= 1 && state.resources.gold >= LAND_PURCHASE_GOLD && landPurchaseGain(state) > 0;
}

export function acquireLand(state) {
  if (!canAcquireLand(state)) return false;
  const gain = landPurchaseGain(state);
  state.resources.gold = Math.round((state.resources.gold - LAND_PURCHASE_GOLD) * 100) / 100;
  grantLand(state,gain);
  return true;
}

export function grantLand(state,amount) {
  const gain = Math.min(ACQUIRED_LAND_LIMIT-state.acquiredLand,Math.max(0,Math.floor(amount)));
  state.acquiredLand += gain;
  state.land += gain;
  return gain;
}

export function durationLabel(seconds, unitLimit=2) {
  const units = [[86400,"d"],[3600,"h"],[60,"m"],[1,"s"]];
  const labels = [];
  for (const [divisor,suffix] of units) {
    const count = Math.floor(seconds / divisor);
    if (count) labels.push(count + suffix);
    seconds %= divisor;
  }
  return labels.slice(0,unitLimit).join(" ") || "0s";
}
