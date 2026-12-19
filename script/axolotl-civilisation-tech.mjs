import {timedJobDuration} from "./axolotl-civilisation-shop-core.mjs";
const durations = [5, 30, 180, 900, 3600, 21600, 86400, 259200, 604800, 1814400];
const costs = [1, 5, 20, 75, 250, 800, 2500, 7500, 20000, 50000];
export const TECH = Object.freeze({
  agriculture: {label:"Agriculture", description:"Farm output", resource:"food", costScale:1},
  forestry: {label:"Forestry", description:"Wood output", resource:"wood", costScale:2},
  stoneworking: {label:"Stoneworking", description:"Stone output", resource:"stone", costScale:2},
  metallurgy: {label:"Metallurgy", description:"Iron output", resource:"iron", costScale:2},
  house: {label:"House", description:"Unlocks House (+5 max pop per building)", maxLevel:1, cost:5, seconds:60},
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
export const techPointRate = state => state.buildings.school * 10 + state.workers.researchFacility * 110;
export const techUnlocked = (state, id) => TECH_IDS.includes(id) && (id === "agriculture" || (state.techLevels.agriculture >= 1
  && (id !== "house" || HOUSE_PREREQUISITES.every(parent => state.techLevels[parent] >= 1))));

export function researchQuote(state, id) {
  if (!TECH_IDS.includes(id)) return null;
  const level = state.techLevels[id] ?? 0;
  if (level >= techMaxLevel(id)) return null;
  const tech = TECH[id];
  return {cost: tech.cost ?? costs[level] * tech.costScale, seconds: tech.seconds ?? durations[level]};
}

export function canResearch(state, id) {
  const quote = researchQuote(state, id);
  return !!quote && techUnlocked(state, id) && !state.research && state.techPoints >= quote.cost * 100;
}

export function startResearch(state, id, at, boost = null) {
  if (!canResearch(state, id)) return false;
  const quote = researchQuote(state, id);
  state.techPoints -= quote.cost * 100;
  state.research = {id, finishesAt:at + timedJobDuration(boost,at,quote.seconds * 1000)};
  return true;
}

export function finishResearch(state) {
  const id = state.research.id;
  const before = baseLand(state.techLevels.landManagement);
  state.techLevels[id]++;
  state.land += baseLand(state.techLevels.landManagement) - before;
  state.research = null;
}

export function canAcquireLand(state) {
  return state.techLevels.landManagement >= 1 && state.resources.gold >= LAND_PURCHASE_GOLD && landPurchaseGain(state) > 0;
}

export function acquireLand(state) {
  if (!canAcquireLand(state)) return false;
  const gain = landPurchaseGain(state);
  state.resources.gold = Math.round((state.resources.gold - LAND_PURCHASE_GOLD) * 100) / 100;
  state.acquiredLand += gain;
  state.land += gain;
  return true;
}

export function durationLabel(seconds) {
  const units = [[86400,"d"],[3600,"h"],[60,"m"],[1,"s"]];
  const labels = [];
  for (const [divisor,suffix] of units) {
    const count = Math.floor(seconds / divisor);
    if (count) labels.push(count + suffix);
    seconds %= divisor;
  }
  return labels.slice(0,2).join(" ") || "0s";
}
