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
export function stationReference(value) {
  const id=value?.id;
  if(id==="custom") {
    const name=stationName(value.name),key=value.key;
    if(!name||(key!==undefined&&!isCustomRadioKey(key)))return null;
    const genreHint=typeof value.genreHint==="string"&&value.genreHint.trim().length<=180&&!CLEAN.test(value.genreHint)?value.genreHint.trim():"";
    return {id,name,...(key&&key!==customStationId(name)?{key}:{}),...(genreHint?{genreHint}:{})};
  }
  return typeof id==="string" && /^[a-z0-9][a-z0-9-]{0,69}$/.test(id) && !id.startsWith("custom-") && id!=="starlight-radio"?{id}:null;
}
export const isCustomRadioKey = key => typeof key==="string"&&/^custom-[a-z0-9][a-z0-9-]{0,62}$/.test(key);
export const radioStationKey = ref => ref.id==="custom"?(ref.key??customStationId(ref.name)):ref.id;
export function radioStationRefs(setting) {
  if(setting?.mode!=="station")return [];
  const refs=new Map();
  for(const entry of [setting,...(Array.isArray(setting.additionalStations)?setting.additionalStations.slice(0,99):[])]) {
    const ref=stationReference(entry);
    if(ref&&!refs.has(radioStationKey(ref)))refs.set(radioStationKey(ref),ref);
  }
  return [...refs.values()];
}
export function readRadioSetting(value) {
  if(value?.mode==="off"||value?.mode==="auto")return {mode:value.mode};
  if(value?.mode!=="station"||!isRadioDuration(value.durationSeconds)||!stationReference(value))return null;
  const [primary,...extra]=radioStationRefs(value);
  return {mode:"station",...primary,durationSeconds:value.durationSeconds,...(extra.length?{additionalStations:extra}:{})};
}
