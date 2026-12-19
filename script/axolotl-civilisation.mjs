import {mountShop} from "./axolotl-civilisation-shop-ui.mjs?v=speedups-1";
import {firestoreWalletReader} from "./axolotl-civilisation-wallet.mjs";
import {timedJobDuration} from "./axolotl-civilisation-shop-core.mjs";
import {mountResearchTree} from "./axolotl-civilisation-tree.mjs?v=speedups-1";
import {TECH, techMaxLevel, techMultiplier, landLimit, landPurchaseGain, techPointRate, techUnlocked, researchQuote, canResearch, startResearch, canAcquireLand, acquireLand, durationLabel, LAND_PURCHASE_GOLD} from "./axolotl-civilisation-tech.mjs?v=3";
import {createVillageSaves, firestoreVillageStore, SAVE_KEY} from "./axolotl-civilisation-saves.mjs?v=4";
import {mountMilitary} from "./axolotl-civilisation-military.mjs";
import {mountController} from "./axolotl-civilisation-controller.mjs?v=5";

import {RESOURCE_CAP, BUILDINGS, owned, restoreCivilisation, advanceCivilisation, grossProductionRate, resourceRates, freePopulation, populationLimit, nextPopulationBatch, buildingQuote, canBuild, gather, startBuilding, assignWorker, workerLimit, setTaxRate} from "./axolotl-civilisation-core.mjs";
export * from "./axolotl-civilisation-core.mjs";

export function mountCivilisation(root, getStorage = () => globalThis.localStorage, now = Date.now) {
  let saved;
  try { saved = JSON.parse(getStorage().getItem(SAVE_KEY)); } catch { /* Fresh or private session. */ }
  let state = restoreCivilisation(saved, now());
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
