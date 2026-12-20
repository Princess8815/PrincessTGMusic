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
  house:75,        // https://joevony.wordpress.com/2016/06/14/2-cottages/
});
// Academy is a Civilisation balance choice, not a verified historical time.
// The 2009 walkthrough waits for the Academy rather than using the free under-five-minute speedup.
const CIVILISATION_ACADEMY_BASE=600;
// Final-tier entries from the same 2009 tables rather than extrapolated durations.
const LEVEL_TEN=Object.freeze({townHall:461170,walls:921610,storehouse:300000});
export const classicConstructionEnabled=state=>state?.classicHousing===true&&state?.classicResources===true;
export function classicConstructionSeconds(id,targetLevel){
  if((id!=="school"&&!Object.hasOwn(BASE_SECONDS,id))||!Number.isSafeInteger(targetLevel)||targetLevel<1||targetLevel>10||id==="townHall"&&targetLevel===1)return null;
  if(id==="school")return CIVILISATION_ACADEMY_BASE*2**(targetLevel-1);
  if(targetLevel===10&&Object.hasOwn(LEVEL_TEN,id))return LEVEL_TEN[id];
  return BASE_SECONDS[id]*2**(targetLevel-(id==="townHall"?2:1));
}
