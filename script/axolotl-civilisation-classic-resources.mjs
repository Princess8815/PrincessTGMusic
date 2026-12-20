// Classic Age I Farm/Sawmill/Quarry/Ironmine curves recorded by the
// server 88 ELIXIR alliance (w.atwiki.jp/evony/pages/{14,21,35,36}.html).
export const CLASSIC_FIELD_FOR = Object.freeze({food:"farm",wood:"woodcutter",stone:"quarry",iron:"ironMine"});
export const CLASSIC_WORKERS_PER_CREW = Object.freeze({farm:10,woodcutter:10,quarry:20,ironMine:25});
export const CLASSIC_HOURLY_OUTPUT_PER_CREW = 100;
export const CLASSIC_CAPACITY_PER_CREW = 10_000;
export const fieldCrew = level => Math.min(Number.MAX_SAFE_INTEGER,level*(level+1)/2);
const fieldExtras=new WeakMap();
export function fieldCrewTotal(state,id){
  const levels=state.fieldLevels?.[id];
  if (!levels)return state.buildings?.[id]??0;
  if(!fieldExtras.has(levels))fieldExtras.set(levels,Object.values(levels).reduce((sum,n)=>sum+fieldCrew(n)-1,0));
  return Math.min(Number.MAX_SAFE_INTEGER,(state.buildings?.[id]??0)+fieldExtras.get(levels));
}
