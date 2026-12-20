// Classic Evony Age I medal names, in ascending order. The level bands are
// Civilisation's own drop balance, not the original game's server tables.
export const MEDAL_TIERS=Object.freeze(["cross","rose","lion","honor","courage","wisdom","freedom","justice","nation"]);
export const MEDAL_LABELS=Object.freeze(Object.fromEntries(MEDAL_TIERS.map(id=>[id,id[0].toUpperCase()+id.slice(1)])));
const bands=Object.freeze([
  [],["cross"],["cross","rose"],["rose","lion"],["lion","honor"],["honor","courage"],
  ["courage","wisdom"],["wisdom","freedom"],["freedom","justice"],["justice","nation"],["nation","justice"],
].map(Object.freeze));
export function normalizeMedals(raw){
  const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
  return Object.fromEntries(MEDAL_TIERS.map(id=>[id,count(Number.isSafeInteger(raw)?id==="cross"?raw:0:raw?.[id])]));
}
export function grantMedal(empire,id,amount=1){
  if(!MEDAL_TIERS.includes(id)||!Number.isSafeInteger(amount)||amount<1)return false;
  empire.medals[id]=Math.min(Number.MAX_SAFE_INTEGER,(empire.medals[id]??0)+amount);
  return true;
}
export const medalName=(id,amount=1)=>MEDAL_LABELS[id]+" Medal"+(amount===1?"":"s");
export function medalDropTier(level,roll){
  const choices=Number.isSafeInteger(level)?bands[level]:null;
  if(!choices?.length)return null;
  return choices[roll<7000||choices.length===1?0:1];
}
export const medalDropLevels=id=>bands.flatMap((group,level)=>group.includes(id)?[level]:[]);
