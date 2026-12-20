// 3/2 applies only to construction: it does not multiply resource income
// or paid army growth. Outposts still pay their full materials at completion.
export const NPC_CONSTRUCTION_BOOST=Object.freeze({work:3,time:2});
export const npcBuildDuration=base=>Math.ceil(base*NPC_CONSTRUCTION_BOOST.time/NPC_CONSTRUCTION_BOOST.work);
export const npcBuildRequirement=threshold=>Math.ceil(threshold*NPC_CONSTRUCTION_BOOST.time/NPC_CONSTRUCTION_BOOST.work);

// Each of the 72 fixed rivals has its own 82%–118% pacing. Their stable IDs
// encode the rates; no reroll or change to existing saved development is needed.
export function npcConstructionRate(id){
  const slot=typeof id==="string"?Number(/^rival-(\d{1,2})$/.exec(id)?.[1]):NaN;
  return Number.isInteger(slot)&&slot>=1&&slot<=72?8200+((slot*37)%73)*50:10000;
}
const STARTER_GROWTH_PER_15={peaceful:5,easy:9,normal:15,hard:30};
export function starterNpcGrowth(difficulty,id,minute){
  const score=(STARTER_GROWTH_PER_15[difficulty]??15)*npcConstructionRate(id);
  // Cumulative integer differences distribute fractional growth across minutes
  // without introducing state or depending on live versus offline advancement.
  return Math.floor(minute*score/150000)-Math.floor((minute-1)*score/150000);
}
