// Explicitly enabled by Solo entry points; legacy/multiplayer rules remain unchanged.
export const SOLO_SPEED=10;
export const soloSpeed=state=>state?.fastSolo===true?SOLO_SPEED:1;
export const soloMarchMillis=(state,baseMs)=>Math.max(1000,Math.ceil(baseMs/soloSpeed(state)));
