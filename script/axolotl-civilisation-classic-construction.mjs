// Classic browser Evony base construction times, not final timers after boosts.
// ELIXIR (server 88, 2009) building tables, by current game ID.
const BASE_SECONDS=Object.freeze({
  walls:1800,       // https://w.atwiki.jp/evony/pages/62.html
  townHall:1800,    // https://w.atwiki.jp/evony/pages/45.html (target 2; starts at 1)
  storehouse:600,   // https://w.atwiki.jp/evony/pages/68.html
  farm:30,         // https://w.atwiki.jp/evony/pages/14.html
  woodcutter:45,    // https://w.atwiki.jp/evony/pages/21.html
  quarry:60,       // https://w.atwiki.jp/evony/pages/35.html
  ironMine:90,     // https://w.atwiki.jp/evony/pages/36.html
  school:480,      // Classic browser game Academy; see cost data below.
  house:75,        // https://joevony.wordpress.com/2016/06/14/2-cottages/
});
// Academy levelData costs match both official browser clients (1657 and 1921).
// https://download1.evony.com/EvonyClient1657.swf
const ACADEMY_BASE_COSTS=Object.freeze({food:120,wood:2500,stone:1500,iron:200});
export function classicAcademyCosts(targetLevel){
  if(!Number.isSafeInteger(targetLevel)||targetLevel<1||targetLevel>10)return null;
  return Object.fromEntries(Object.entries(ACADEMY_BASE_COSTS).map(([id,cost])=>[id,cost*2**(targetLevel-1)]));
}
// Keep deadlines already paid for under the previous 10-minute base.
export const previousAcademySeconds=targetLevel=>classicAcademyCosts(targetLevel)?600*2**(targetLevel-1):0;
// Final-tier entries from the same 2009 tables rather than extrapolated durations.
const LEVEL_TEN=Object.freeze({townHall:461170,walls:921610,storehouse:300000});
export const classicConstructionEnabled=state=>state?.classicHousing===true&&state?.classicResources===true;
export function classicConstructionSeconds(id,targetLevel){
  if(!Object.hasOwn(BASE_SECONDS,id)||!Number.isSafeInteger(targetLevel)||targetLevel<1||targetLevel>10||id==="townHall"&&targetLevel===1)return null;
  if(targetLevel===10&&Object.hasOwn(LEVEL_TEN,id))return LEVEL_TEN[id];
  return BASE_SECONDS[id]*2**(targetLevel-(id==="townHall"?2:1));
}
