const CLEAN = /[\p{Cc}\p{Cf}]/u;
export const MAX_STATION_LABEL = 60;
const slug = text => text.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
export const isRadioDuration = value => Number.isFinite(value) && value >= 2 && value <= 3600;
export const christianGenre = value => /\bchristian\b/i.test(value);
export function stationName(value) {
  const name = typeof value === "string" ? value.trim().replace(/ +/g," ") : "";
  return name && name.length <= MAX_STATION_LABEL && !CLEAN.test(name) && /[\p{L}\p{N}]/u.test(name) ? name : "";
}
export function customStationId(name) {
  // Hash the folded label as well as slugging it so names in different scripts
  // (or names with the same ASCII transliteration) don't share a station.
  const folded = name.normalize("NFKC").toLowerCase();
  let hash = 2166136261;
  for (const ch of folded) hash = Math.imul(hash ^ ch.codePointAt(0), 16777619);
  return "custom-" + (slug(folded).slice(0,48) || "station") + "-" + (hash >>> 0).toString(36);
}
export function readRadioSetting(value) {
  if (value?.mode === "off" || value?.mode === "auto") return {mode:value.mode};
  if (value?.mode !== "station" || !isRadioDuration(value.durationSeconds)) return null;
  const {id} = value;
  if (id === "custom") {
    const name = stationName(value.name);
    return name ? {mode:"station", id, name, durationSeconds:value.durationSeconds} : null;
  }
  return typeof id === "string" && /^[a-z0-9][a-z0-9-]{0,69}$/.test(id) &&
    !id.startsWith("custom-") && id !== "starlight-radio"
    ? {mode:"station", id, durationSeconds:value.durationSeconds} : null;
}
