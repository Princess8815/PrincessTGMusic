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

export function mountCivilisation(root, getStorage = () => globalThis.localStorage) {
  let saved;
  try { saved = JSON.parse(getStorage().getItem(SAVE_KEY)); } catch { /* Fresh or private session. */ }
  const resources = normaliseResources(saved);
  const buttons = new Map([...root.querySelectorAll("[data-gather]")].map(button => [button.dataset.gather, button]));
  for (const output of root.querySelectorAll("[data-resource]")) {
    const id = output.dataset.resource;
    const button = buttons.get(id);
    function render() {
      output.textContent = resources[id] + " / " + RESOURCE_CAP;
      if (button) button.disabled = resources[id] >= RESOURCE_CAP;
    }
    render();
    button?.addEventListener("click", () => {
      if (!gather(resources, id)) return;
      render();
      try { getStorage().setItem(SAVE_KEY, JSON.stringify(resources)); } catch { /* Play still works in memory. */ }
    });
  }
}
const root = globalThis.document?.getElementById("civilisation");
if (root) mountCivilisation(root);
