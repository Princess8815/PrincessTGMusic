import {cityUpgradeBonus} from "./axolotl-civilisation-city-plots.mjs";
export const RESOURCE_CAP = 100;
export const MAX_STORAGE = 1_000_000_000_000; // Keep hundredths well within safe integer precision.
export const capacityForStorehouses = count => Math.min(MAX_STORAGE,Math.floor(RESOURCE_CAP * 1.1 ** count));
export const resourceCap = state => capacityForStorehouses((state.buildings?.storehouse ?? 0)+cityUpgradeBonus(state,"storehouse"));
