import {mountShop} from "./axolotl-civilisation-shop-ui.mjs?v=speedups-1";
import {firestoreWalletReader} from "./axolotl-civilisation-wallet.mjs";
import {timedJobDuration} from "./axolotl-civilisation-shop-core.mjs";
import {mountResearchTree} from "./axolotl-civilisation-tree.mjs?v=speedups-1";
import {TECH, TECH_IDS, techMaxLevel, TECH_POINT_LIMIT_UNITS, ACQUIRED_LAND_LIMIT, LAND_PURCHASE_GOLD, techMultiplier, baseLand, landLimit, landPurchaseGain, techPointRate, techUnlocked, researchQuote, canResearch, startResearch, finishResearch, canAcquireLand, acquireLand, durationLabel} from "./axolotl-civilisation-tech.mjs?v=3";
import {createVillageSaves, firestoreVillageStore, SAVE_KEY} from "./axolotl-civilisation-saves.mjs?v=4";
import {mountMilitary} from "./axolotl-civilisation-military.mjs";
import {mountController} from "./axolotl-civilisation-controller.mjs?v=5";

export const RESOURCE_CAP = 100;
export const RESOURCE_IDS = Object.freeze(["food", "wood", "stone", "iron", "gold"]);
export const GATHER_IDS = Object.freeze(RESOURCE_IDS.slice(0, 4));
export const LAND_CAP = 100;

const ECONOMY_VERSION = 5;
const MAX_BUILDINGS = 1000;
const WORK_RATE = 110; // Hundredths of a resource per worker per second.
const GROWTH_INTERVAL = 60;
export const OFFLINE_ECONOMY_LIMIT_MS = 2 * 60 * 60 * 1000;
const DEFAULT_LOSS_SEED = 0x4c92c693;
const common = {wood: 10, land: 1, seconds: 2, multiplier: 1.01};
export const BUILDINGS = Object.freeze({
  hut: Object.freeze({...common, label: "Hut", population: 1}),
  house: Object.freeze({...common, label: "House", wood: 20, resource: "stone", materials: 10, population: 5, requires: "house"}),
  farm: Object.freeze({...common, label: "Farm", resource: "food", materials: 5}),
  woodcutter: Object.freeze({...common, label: "Woodcutter", resource: "wood", materials: 5}),
  quarry: Object.freeze({...common, label: "Quarry", resource: "stone", materials: 5}),
  ironMine: Object.freeze({...common, label: "Iron Mine", resource: "iron", materials: 5}),
  school: Object.freeze({...common, label: "School", resource: "stone", materials: 5, passive: true}),
  researchFacility: Object.freeze({...common, label: "Research Facility", resource: "iron", materials: 5, researcher: true}),
});
const PRODUCTION_IDS = Object.freeze(Object.keys(BUILDINGS).filter(id => BUILDINGS[id].resource && !BUILDINGS[id].population && !BUILDINGS[id].passive && !BUILDINGS[id].researcher));
const BUILDING_IDS = Object.freeze(Object.keys(BUILDINGS).filter(id => id !== "hut"));
export const JOB_IDS = Object.freeze([...PRODUCTION_IDS, "researchFacility"]);
const isBuilding = id => Object.hasOwn(BUILDINGS, id);
const clampInt = (value, max, fallback = 0) =>
  Number.isFinite(value) ? Math.max(0, Math.min(max, Math.trunc(value))) : fallback;
const hundredths = value => Math.round(value * 100);
const stock = units => Math.max(0, Math.min(RESOURCE_CAP * 100, units)) / 100;

export function normaliseResources(saved, preserveFractions = false) {
  return Object.fromEntries(RESOURCE_IDS.map(id => {
    const value = saved?.[id];
    return [id, preserveFractions && Number.isFinite(value) ? stock(hundredths(value)) : clampInt(value, RESOURCE_CAP)];
  }));
}

export function gather(resources, id) {
  if (!GATHER_IDS.includes(id) || resources[id] >= RESOURCE_CAP) return false;
  resources[id] = stock(hundredths(resources[id]) + 100);
  return true;
}

export function buildingQuote(id, owned) {
  if (!isBuilding(id)) return null;
  const {wood, land, seconds, multiplier, resource, materials} = BUILDINGS[id];
  // Persist the count, never the displayed rounded price.
  const factor = multiplier ** clampInt(owned, MAX_BUILDINGS);
  const costs = {wood: Math.round(wood * factor)};
  if (resource) costs[resource] = (costs[resource] || 0) + Math.round(materials * factor);
  return {costs, land, seconds: Math.round(seconds * factor * 10) / 10};
}

export function hutQuote(huts) {
  const {costs, seconds} = buildingQuote("hut", huts);
  return {wood: costs.wood, seconds};
}

export const populationLimit = state => state.huts * BUILDINGS.hut.population + (state.buildings?.house ?? 0) * BUILDINGS.house.population;
export const effectivePopulationLimit = state => Math.floor(populationLimit(state) * (100 - state.taxRate) / 100);
const owned = (state, id) => id === "hut" ? state.huts : state.buildings[id];
export const workerLimit = (state, id) => JOB_IDS.includes(id)
  ? Math.floor(owned(state, id) * (10 + owned(state, id)) / 10) : 0;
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

function applyStarvationLoss(state, deaths) {
  const unassigned = Math.min(deaths, freePopulation(state));
  state.population -= unassigned;
  for (let left = deaths - unassigned; left > 0; left--) {
    const jobs = JOB_IDS.filter(id => id !== "farm" && state.workers[id] > 0);
    if (!jobs.length) break;
    // Persist this sequence so live and offline ticks apply the same losses.
    if (jobs.length > 1) state.lossSeed = (Math.imul(state.lossSeed, 1664525) + 1013904223) >>> 0;
    const job = jobs[Math.floor(state.lossSeed / 0x100000000 * jobs.length)];
    state.workers[job]--;
    state.population--;
  }
}

export function nextPopulationBatch(state) {
  const remaining = effectivePopulationLimit(state) - state.population;
  return remaining <= 0 ? null : {
    count: Math.min(remaining, Math.max(1, Math.floor(remaining / 100))),
    seconds: GROWTH_INTERVAL - state.growthSeconds,
  };
}

export function assignWorker(state, id, direction) {
  if (!JOB_IDS.includes(id)) return false;
  if (direction === 1 && freePopulation(state) > 0 && state.workers[id] < workerLimit(state, id)) {
    state.workers[id]++;
    return true;
  }
  if (direction === -1 && state.workers[id] > 0) {
    state.workers[id]--;
    return true;
  }
  return false;
}

export function setTaxRate(state, rate) {
  const next = clampInt(rate, 100, state.taxRate);
  if (state.taxRate === next) return false;
  state.taxRate = next;
  if (state.population >= effectivePopulationLimit(state)) state.growthSeconds = 0;
  return true;
}

export function grossProductionRate(state, resource) {
  const id = PRODUCTION_IDS.find(id => BUILDINGS[id].resource === resource);
  const tech = TECH_IDS.find(id => TECH[id].resource === resource);
  return id && tech ? Math.round(state.workers[id] * WORK_RATE * techMultiplier(state.techLevels[tech])) / 100 : 0;
}
function resourceRateUnits(state) {
  const rates = {food: -100 * state.population, wood: 0, stone: 0, iron: 0, gold: state.population * state.taxRate};
  for (const id of PRODUCTION_IDS) {
    const resource = BUILDINGS[id].resource;
    rates[resource] += hundredths(grossProductionRate(state,resource));
  }
  return rates;
}
export const resourceRates = state => Object.fromEntries(Object.entries(resourceRateUnits(state)).map(([id, rate]) => [id, rate / 100]));

export function restoreCivilisation(saved, now) {
  const huts = clampInt(saved?.huts, MAX_BUILDINGS);
  const buildings = Object.fromEntries(BUILDING_IDS.map(id => [id, clampInt(saved?.buildings?.[id], MAX_BUILDINGS)]));
  const techLevels = Object.fromEntries(TECH_IDS.map(id => [id, clampInt(saved?.techLevels?.[id], techMaxLevel(id))]));
  if (!techLevels.agriculture) for (const id of TECH_IDS.slice(1)) techLevels[id] = 0;
  if (!techUnlocked({techLevels}, "house")) techLevels.house = 0;
  if (!techLevels.house) buildings.house = 0;
  const acquiredLand = clampInt(saved?.acquiredLand, ACQUIRED_LAND_LIMIT);
  const landCap = baseLand(techLevels.landManagement) + acquiredLand;
  const researchId = saved?.research?.id;
  const researchTime = saved?.research?.finishesAt;
  const research = techUnlocked({techLevels}, researchId) && researchQuote({techLevels},researchId)
    && Number.isSafeInteger(researchTime) && researchTime > 0
    ? {id:researchId, finishesAt:Math.min(researchTime, now + researchQuote({techLevels},researchId).seconds * 1000)} : null;
  const lastTickAt = Number.isSafeInteger(saved?.lastTickAt) && saved.lastTickAt >= 0
    ? Math.min(saved.lastTickAt, now) : now;
  const finishesAt = saved?.construction?.finishesAt ?? saved?.pendingHut?.finishesAt;
  const building = saved?.construction?.id ?? "hut";
  const count = building === "hut" ? huts : buildings[building];
  const construction = isBuilding(building) && (!BUILDINGS[building].requires || techLevels[BUILDINGS[building].requires] > 0)
    && Number.isSafeInteger(finishesAt) && finishesAt > 0 && count < MAX_BUILDINGS
    ? {id: building, finishesAt: Math.min(finishesAt, now + Math.ceil(buildingQuote(building, count).seconds) * 1000)} : null;
  // The first hut preview did not reserve land. Migrate those saves once.
  const used = saved?.landCostVersion >= 2 ? 0 : huts + Number(construction?.id === "hut");
  const state = {
    economyVersion: ECONOMY_VERSION,
    landCostVersion: 2,
    resources: normaliseResources(saved?.resources ?? saved, saved?.economyVersion >= 3),
    huts, buildings,
    population: clampInt(saved?.population, populationLimit({huts, buildings})),
    land: Math.max(0, clampInt(saved?.land, landCap, landCap) - used),
    techLevels, acquiredLand, research,
    techPoints: clampInt(saved?.techPoints, TECH_POINT_LIMIT_UNITS),
    construction,
    workers: {},
    taxRate: clampInt(saved?.taxRate, 100),
    growthSeconds: clampInt(saved?.growthSeconds, GROWTH_INTERVAL - 1),
    starvationCarry: clampInt(saved?.starvationCarry, 99),
    lossSeed: clampInt(saved?.lossSeed, 0xffffffff, DEFAULT_LOSS_SEED),
    lastTickAt,
  };
  for (const id of JOB_IDS) state.workers[id] = clampInt(saved?.workers?.[id], workerLimit(state, id));
  trimWorkers(state);
  return state;
}

function simulateSecond(state) {
  let changed = false;
  const rates = resourceRateUnits(state);
  for (const id of RESOURCE_IDS) {
    if (rates[id] === 0) continue;
    const next = stock(hundredths(state.resources[id]) + rates[id]);
    if (next !== state.resources[id]) {
      state.resources[id] = next;
      changed = true;
    }
  }
  if (state.population && state.resources.food === 0) {
    const loss = state.starvationCarry + state.population;
    applyStarvationLoss(state, Math.floor(loss / 100));
    state.starvationCarry = state.population ? loss % 100 : 0;
    changed = true;
  }
  const batch = nextPopulationBatch(state);
  if (batch) {
    if (++state.growthSeconds >= GROWTH_INTERVAL) {
      state.population += batch.count;
      state.growthSeconds = 0;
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

function simulateSeconds(state, count) {
  let changed = false;
  // Offline, a settled village or a repeating hunger/growth cycle can skip
  // identical ticks without changing stock, assignments or population.
  const seen = count > 120 ? new Map() : null;
  for (let i = 0; i < count; i++) {
    if (seen && seen.size < 10000) {
      const key = [state.population, state.growthSeconds, state.starvationCarry, state.lossSeed,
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
    if (!simulateSecond(state)) {
      changed = accrueTechPoints(state, count - i - 1) || granted || changed;
      break;
    }
    changed = true;
  }
  state.lastTickAt += count * 1000;
  return changed;
}

export function advanceCivilisation(state, now) {
  let changed = false;
  const economyUntil = Math.min(now, state.lastTickAt + OFFLINE_ECONOMY_LIMIT_MS);
  const events = [["construction",state.construction],["research",state.research]]
    .filter(([,entry])=>entry && entry.finishesAt <= now)
    .sort((a,b)=>a[1].finishesAt-b[1].finishesAt);
  for (const [type,entry] of events) {
    simulateSeconds(state, Math.max(0, Math.floor((Math.min(entry.finishesAt, economyUntil) - state.lastTickAt) / 1000)));
    if (type === "research") finishResearch(state);
    else {
      if (entry.id === "hut") state.huts++;
      else state.buildings[entry.id]++;
      state.construction = null;
    }
    changed = true;
  }
  const elapsed = Math.max(0, Math.floor((economyUntil - state.lastTickAt) / 1000));
  changed = simulateSeconds(state, elapsed) || changed;
  // Consume the whole absence, so repeated ticks cannot claim another window.
  if (economyUntil < now) { state.lastTickAt = now; changed = true; }
  return changed;
}

export function canBuild(state, id, quote = isBuilding(id) ? buildingQuote(id, owned(state, id)) : null) {
  return !!quote && (!BUILDINGS[id].requires || state.techLevels[BUILDINGS[id].requires] > 0) && !state.construction && owned(state, id) < MAX_BUILDINGS
    && state.land >= quote.land && Object.entries(quote.costs).every(([resource, cost]) => state.resources[resource] >= cost);
}
export function startBuilding(state, id, now, boost = null) {
  if (!isBuilding(id)) return false;
  const quote = buildingQuote(id, owned(state, id));
  if (!canBuild(state, id, quote)) return false;
  for (const [resource, cost] of Object.entries(quote.costs)) {
    state.resources[resource] = stock(hundredths(state.resources[resource]) - cost * 100);
  }
  state.land -= quote.land;
  state.construction = {id, finishesAt: now + timedJobDuration(boost,now,Math.round(quote.seconds * 1000))};
  return true;
}
export const startHut = (state, now) => startBuilding(state, "hut", now);

export function mountCivilisation(root, getStorage = () => globalThis.localStorage, now = Date.now) {
  let saved;
  try { saved = JSON.parse(getStorage().getItem(SAVE_KEY)); } catch { /* Fresh or private session. */ }
  let state = restoreCivilisation(saved, now());
  let buildWake = null, buildDeadline = null;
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
  const tax = root.querySelector?.("#civ-tax");
  const saveButton = root.querySelector?.("#civ-save");
  const loadButton = root.querySelector?.("#civ-load-cloud");
  const saveStatus = root.querySelector?.("#civ-save-status");
  const tabGroups = [...root.querySelectorAll("[data-civ-tabs]")].filter(group => group.querySelectorAll);
  const techButtons = byData("[data-tech]", "tech");
  const techInfo = byData("[data-tech-info]", "techInfo");
  const techLabel = byData("[data-tech-label]", "techLabel");
  const landButton = root.querySelector?.("#civ-acquire-land");
  const tree = mountResearchTree(root);
  mountMilitary(root);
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
  const saves = createVillageSaves({
    storage:getStorage,
    apply(raw) {
      state = restoreCivilisation(raw, now());
      render(now());
    },
    snapshot() {
      advanceCivilisation(state, now());
      return JSON.parse(JSON.stringify(state));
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
  shop = mountShop(root,{now,state:()=>state,saves,grossRate:grossProductionRate});
  saveButton?.addEventListener("click", () => void saves.saveNow());
  loadButton?.addEventListener("click", () => void saves.loadCloud());
  if (saveButton || root.querySelector?.("[data-shop-items]")) {
    const cdn = "https://www.gstatic.com/firebasejs/13.2.0/";
    Promise.all([import("./firebase.js"), import(cdn + "firebase-auth.js"), import(cdn + "firebase-firestore.js")])
      .then(([{app,auth,db,usingLocalFirebaseEmulators}, {onAuthStateChanged}, sdk]) => {
        const store = firestoreVillageStore(sdk, db);
        onAuthStateChanged(auth, user => {
          shop.connect(user,auth,usingLocalFirebaseEmulators,firestoreWalletReader(sdk,db));
          void saves.select(user && !user.isAnonymous ? {
            uid:user.uid, scope:app.options.projectId + (usingLocalFirebaseEmulators ? "-preview" : ""), store,
          } : {});
        });
      }).catch(() => { text(saveStatus, "Account connection unavailable. Save Game saves on this device."); });
  }
  function render(time) {
    const perSecond = resourceRates(state);
    for (const [id, output] of counters) {
      const count = state.resources[id], rate = perSecond[id];
      text(output, displayNum(count) + " / " + RESOURCE_CAP);
      disable(buttons.get(id), saves.isLoading() || count >= RESOURCE_CAP);
      const rateField = rates.get(id);
      if (rateField) {
        text(rateField, (rate > 0 ? "+" : "") + displayNum(rate) + "/s");
        rateField.dataset.sign = rate > 0 ? "positive" : rate < 0 ? "negative" : "neutral";
      }
    }
    const free = freePopulation(state);
    text(fields.get("population"), state.population + " / " + populationLimit(state));
    const batch = nextPopulationBatch(state);
    text(fields.get("growth"), batch ? "Next +" + batch.count + " in " + batch.seconds + "s" : "No growth");
    text(fields.get("free"), String(free));
    text(fields.get("land"), state.land + " / " + landLimit(state));
    text(fields.get("tech-points"), displayNum(state.techPoints / 100));
    shop?.render();
    const tpRate = techPointRate(state) / 100;
    text(fields.get("tech-rate"), (tpRate > 0 ? "+" : "") + displayNum(tpRate) + "/s");
    for (const [id, button] of techButtons) {
      const info = TECH[id];
      const level = state.techLevels[id];
      const quote = researchQuote(state, id);
      text(techLabel.get(id), info.label + " " + level + "/" + techMaxLevel(id));
      const active = state.research?.id === id;
      button.dataset.inProgress = String(active);
      button.dataset.locked = String(!techUnlocked(state,id));
      const effect = id === "house" ? info.description : info.description + " +10% per level (compounding); currently ×" + techMultiplier(level).toFixed(2);
      const status = active ? durationLabel(Math.ceil((state.research.finishesAt - time) / 1000)) + " left"
        : !techUnlocked(state,id) ? (id === "house" ? "Requires Forestry 1, Stoneworking 1 and Metallurgy 1" : "Requires Agriculture 1")
        : quote ? quote.cost.toLocaleString("en-US") + " TP · " + durationLabel(Math.ceil(timedJobDuration(shop?.meta(),time,quote.seconds * 1000)/1000)) : id === "house" ? "Researched" : "Max level";
      text(techInfo.get(id), effect + " · " + status + (active?" · Select to use a speedup.":""));
      button.setAttribute("aria-disabled", String(saves.isLoading() || (!active && !canResearch(state,id))));
    }
    tree.update();
    if (landButton) {
      text(landButton, state.techLevels.landManagement ? "Acquire +" + landPurchaseGain(state) + " Land · " + LAND_PURCHASE_GOLD + " Gold" : "Acquire Land · Requires Land Management 1");
      landButton.setAttribute("aria-disabled",String(saves.isLoading() || !canAcquireLand(state)));
    }
    text(fields.get("tax"), state.taxRate + "%");
    if (tax && Number(tax.value) !== state.taxRate) tax.value = state.taxRate;
    disable(tax, saves.isLoading());
    const pending = state.construction;
    if (pending?.finishesAt !== buildDeadline) {
      clearTimeout(buildWake);
      buildDeadline = pending?.finishesAt;
      if (pending) buildWake = setTimeout(tick, Math.max(1, buildDeadline - time));
    }
    const countdown = pending ? Math.ceil(Math.max(0, pending.finishesAt - time) / 1000) : 0;
    text(fields.get("building"), pending ? "Building " + BUILDINGS[pending.id].label + ": " + countdown + "s left"
      : state.population && !state.resources.food ? "Out of food. Your village is starving." : "");
    for (const [id, button] of builds) {
      if (id === "house") button.closest(".civ-build-slot").hidden = !state.techLevels.house;
      const quote = buildingQuote(id, owned(state, id));
      text(quotes.get(id), [...Object.entries(quote.costs).map(([resource, cost]) => cost + " " + resource), quote.land + " Land"].join(" · "));
      text(buildInfo.get(id), (timedJobDuration(shop?.meta(),time,quote.seconds*1000)/1000).toFixed(2).replace(/0$/,"") + "s build · " + owned(state, id) + " owned");
      text(button, BUILDINGS[id].label + (pending?.id === id ? " · " + countdown + "s" : ""));
      const disabled = String(saves.isLoading() || (pending?.id!==id && !canBuild(state, id, quote)));
      if (button.getAttribute("aria-disabled") !== disabled) button.setAttribute("aria-disabled", disabled);
    }
    for (const [id, field] of workerFields) text(field, state.workers[id] + " / " + workerLimit(state, id));
    for (const button of jobs) {
      const id = button.dataset.workerJob;
      disable(button, saves.isLoading() || (button.dataset.direction === "1"
        ? !free || state.workers[id] >= workerLimit(state, id) : !state.workers[id]));
    }
  }
  function tick() {
    const time = now();
    if (!saves.isLoading() && !saves.isShopBusy() && advanceCivilisation(state, time)) saves.cache(state);
    render(time);
  }
  function action(fn) {
    if (saves.isLoading() || saves.isShopBusy()) return;
    const time = now();
    const advanced = advanceCivilisation(state, time);
    const applied = fn(time);
    if (advanced || applied) saves.cache(state, applied);
    render(time);
  }
  for (const [id, button] of buttons) button.addEventListener("click", () => action(() => gather(state.resources, id)));
  for (const [id, button] of techButtons) button.addEventListener("click", () => {
    if(state.research?.id===id && state.research.finishesAt>now())shop.openSpeedups("research",state.research,TECH[id].label);
    else action(time => startResearch(state,id,time,shop?.meta()));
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
      } else action(time => startBuilding(state,id,time,shop?.meta()));
    });
  }
  for (const button of jobs) button.addEventListener("click", () => action(() => assignWorker(state, button.dataset.workerJob, Number(button.dataset.direction))));
  tax?.addEventListener("input", () => action(() => setTaxRate(state, Number(tax.value))));
  tick();
  return tick;
}
const root = globalThis.document?.getElementById("civilisation");
if (root && new URLSearchParams(globalThis.location.search).get("server") !== "solo") {
  globalThis.location.replace("axolotl-civilisation.html");
} else if (root) {
  const tick = mountCivilisation(root);
  mountController(root);
  if(root.querySelector("[data-civ-radio]"))void import("./axolotl-civilisation-radio.mjs?v=1").then(m=>m.mountCityRadio(root)).catch(console.error);
  setInterval(tick, 200);
  // Returning via browser Back must rehydrate the purchase or relocated city.
  globalThis.addEventListener("pageshow", event => { if(event.persisted) globalThis.location.reload(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
}
