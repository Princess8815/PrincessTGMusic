export const RESOURCE_CAP = 100;
export const RESOURCE_IDS = Object.freeze(["food", "wood", "stone", "iron", "gold"]);
export const GATHER_IDS = Object.freeze(RESOURCE_IDS.slice(0, 4));
const SAVE_KEY = "ptg:axolotl-civilisation:resources:v1";

export function normaliseResources(saved) {
  return Object.fromEntries(RESOURCE_IDS.map(id => {
    const value = saved?.[id];
    return [id, Number.isFinite(value) ? Math.max(0, Math.min(RESOURCE_CAP, Math.trunc(value))) : 0];
  }));
}

export function gather(resources, id) {
  if (!GATHER_IDS.includes(id) || resources[id] >= RESOURCE_CAP) return false;
  resources[id] += 1;
  return true;
}

export const LAND_CAP = 100;
export const BUILDINGS = Object.freeze({
  hut: Object.freeze({wood: 10, land: 1, seconds: 2, population: 1, multiplier: 1.01}),
});
const MAX_BUILDINGS = 1000;
const LAND_COST_VERSION = 2;
const clampInt = (value, max, fallback = 0) =>
  Number.isFinite(value) ? Math.max(0, Math.min(max, Math.trunc(value))) : fallback;

export function hutQuote(huts) {
  const {wood, seconds, multiplier} = BUILDINGS.hut;
  const factor = multiplier ** clampInt(huts, MAX_BUILDINGS);
  // Persist the exponent, never the displayed rounded price.
  return {wood: Math.round(wood * factor), seconds: Math.round(seconds * factor)};
}

export function populationLimit(state) {
  return state.huts * BUILDINGS.hut.population;
}

export function restoreCivilisation(saved, now) {
  const huts = clampInt(saved?.huts, MAX_BUILDINGS);
  const lastTickAt = Number.isSafeInteger(saved?.lastTickAt) && saved.lastTickAt >= 0
    ? Math.min(saved.lastTickAt, now) : now;
  const finishesAt = saved?.pendingHut?.finishesAt;
  const pendingHut = Number.isSafeInteger(finishesAt) && finishesAt > 0 && huts < MAX_BUILDINGS
    ? {finishesAt: Math.min(finishesAt, now + hutQuote(huts).seconds * 1000)} : null;
  // Huts placed in the previous preview already occupy their plot. Deduct it
  // once on migration, including a hut whose timer is still running.
  const used = saved?.landCostVersion === LAND_COST_VERSION ? 0 : (huts + Number(!!pendingHut)) * BUILDINGS.hut.land;
  return {
    landCostVersion: LAND_COST_VERSION,
    resources: normaliseResources(saved?.resources ?? saved),
    huts,
    population: clampInt(saved?.population, huts * BUILDINGS.hut.population),
    land: Math.max(0, clampInt(saved?.land, LAND_CAP, LAND_CAP) - used),
    pendingHut,
    starvationCarry: clampInt(saved?.starvationCarry, 99),
    lastTickAt,
  };
}

export function advanceCivilisation(state, now) {
  let changed = false;
  const elapsed = Math.max(0, Math.floor((now - state.lastTickAt) / 1000));
  if (elapsed) {
    state.lastTickAt += elapsed * 1000;
    if (state.population) {
      const food = state.resources.food;
      const untilEmpty = Math.ceil(food / state.population);
      state.resources.food = Math.max(0, food - elapsed * state.population);
      // Include the tick that reaches zero; progress toward the 1% loss is
      // retained across ticks so small villages don't lose a whole resident at once.
      let hungry = Math.max(0, elapsed - Math.max(0, untilEmpty - 1));
      while (hungry && state.population) {
        // Jump to the next death instead of replaying every offline second.
        const step = Math.min(hungry, Math.ceil((100 - state.starvationCarry) / state.population));
        const loss = state.starvationCarry + step * state.population;
        state.population = Math.max(0, state.population - Math.floor(loss / 100));
        state.starvationCarry = state.population ? loss % 100 : 0;
        hungry -= step;
      }
      changed = true;
    }
  }
  if (state.pendingHut && now >= state.pendingHut.finishesAt) {
    state.huts += 1;
    state.pendingHut = null;
    changed = true;
  }
  return changed;
}

export function startHut(state, now) {
  if (state.pendingHut) return false;
  const {wood, seconds} = hutQuote(state.huts);
  const land = BUILDINGS.hut.land;
  if (state.resources.wood < wood || state.land < land) return false;
  state.resources.wood -= wood;
  state.land -= land;
  state.pendingHut = {finishesAt: now + seconds * 1000};
  return true;
}

export function mountCivilisation(root, getStorage = () => globalThis.localStorage, now = Date.now) {
  let saved;
  try { saved = JSON.parse(getStorage().getItem(SAVE_KEY)); } catch { /* Fresh or private session. */ }
  const state = restoreCivilisation(saved, now());
  const buttons = new Map([...root.querySelectorAll("[data-gather]")].map(button => [button.dataset.gather, button]));
  const counters = [...root.querySelectorAll("[data-resource]")];
  const fields = new Map([...root.querySelectorAll("[data-village]")].map(output => [output.dataset.village, output]));
  const build = root.querySelector?.('[data-build="hut"]');
  const text = (el, value) => { if (el && el.textContent !== value) el.textContent = value; };
  function save() {
    try { getStorage().setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* Play still works in memory. */ }
  }
  function render(time) {
    for (const output of counters) {
      const id = output.dataset.resource, count = state.resources[id], button = buttons.get(id);
      text(output, count + " / " + RESOURCE_CAP);
      if (button) button.disabled = count >= RESOURCE_CAP;
    }
    const quote = hutQuote(state.huts);
    text(fields.get("population"), state.population + " / " + populationLimit(state));
    text(fields.get("land"), state.land + " / " + LAND_CAP);
    text(fields.get("quote"), quote.wood + " wood · " + BUILDINGS.hut.land + " Land");
    const pending = state.pendingHut;
    text(fields.get("building"), pending ? "Building Hut: " + Math.ceil(Math.max(0, pending.finishesAt - time) / 1000) + "s left"
      : state.population && !state.resources.food ? "Out of food. Your village is starving."
      : state.land < BUILDINGS.hut.land ? "No free land for another hut."
      : state.huts ? "Housing available: " + populationLimit(state) : "");
    if (build) {
      text(build, pending ? "Hut · " + Math.ceil(Math.max(0, pending.finishesAt - time) / 1000) + "s" : "Hut");
      const disabled = String(!!pending || state.resources.wood < quote.wood || state.land < BUILDINGS.hut.land);
      if (build.getAttribute("aria-disabled") !== disabled) build.setAttribute("aria-disabled", disabled);
    }
  }
  function tick() {
    const time = now();
    if (advanceCivilisation(state, time)) save();
    render(time);
  }
  function action(fn) {
    const time = now();
    const advanced = advanceCivilisation(state, time);
    const applied = fn(time);
    if (advanced || applied) save();
    render(time);
  }
  for (const [id, button] of buttons) button.addEventListener("click", () => action(() => gather(state.resources, id)));
  if (build) {
    const slot = build.closest(".civ-build-slot");
    slot?.addEventListener("pointerenter", () => slot.removeAttribute("data-tooltip-dismissed"));
    build.addEventListener("focus", () => slot?.removeAttribute("data-tooltip-dismissed"));
    build.addEventListener("keydown", event => {
      if (event.key === "Escape") slot?.setAttribute("data-tooltip-dismissed", "");
    });
    build.addEventListener("click", () => action(time => startHut(state, time)));
  }
  tick();
  return tick;
}
const root = globalThis.document?.getElementById("civilisation");
if (root) {
  const tick = mountCivilisation(root);
  setInterval(tick, 200);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
}
