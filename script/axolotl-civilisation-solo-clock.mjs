const valid=n=>Number.isSafeInteger(n)&&n>=0&&n<=8.64e15;
export const soloPaused=clock=>clock?.pausedAt!=null;
export function soloGameTime(clock,realAt){
  return Math.max(0,(clock?.pausedAt??realAt)-(clock?.offset??0));
}
export function pauseSoloClock(clock,realAt){
  return soloPaused(clock)?clock:{...clock,pausedAt:realAt};
}
export function resumeSoloClock(clock,realAt,realTruceUntil=0){
  if(!soloPaused(clock))return clock;
  const elapsed=Math.max(0,realAt-clock.pausedAt);
  const offset=(clock.offset??0)+elapsed;
  const skippedTruce=Math.max(0,Math.min(realAt,realTruceUntil)-clock.pausedAt);
  const gameAt=soloGameTime(clock,clock.pausedAt);
  const shifts=[...(clock.shifts??[])];
  if(elapsed){
    if(shifts.at(-1)?.at===gameAt)shifts.pop();
    shifts.push({at:gameAt,offset});
  }
  return {offset,truceOffset:(clock.truceOffset??0)+skippedTruce,shifts:shifts.slice(-1024)};
}
export const soloTruceGameTime=(clock,realTruceUntil)=>Math.max(0,realTruceUntil-(clock?.truceOffset??0));
export function soloWallTime(clock,gameAt){
  const shifts=clock?.shifts??[];
  // Keep timestamps before a pause unchanged, but show real scheduled times after it.
  return gameAt+(shifts.findLast(shift=>shift.at<=gameAt)?.offset??0);
}
export function normalizeSoloClock(raw,savedAt){
  if(raw===undefined)return undefined;
  if(!raw||typeof raw!=="object"||Array.isArray(raw))throw new Error("Invalid Solo pause clock.");
  const {pausedAt,offset=0,truceOffset=0,shifts=[]}=raw;
  if(!valid(offset)||offset>savedAt||!valid(truceOffset)||truceOffset>offset||
      (pausedAt!==undefined&&(!valid(pausedAt)||pausedAt>savedAt||pausedAt<offset))||!Array.isArray(shifts)||shifts.length>1024)
    throw new Error("Invalid Solo pause clock.");
  let lastAt=-1,lastOffset=0;
  const checked=shifts.map(point=>{
    if(!valid(point?.at)||point.at<=lastAt||!valid(point.offset)||point.offset<=lastOffset||point.offset>offset||point.at+point.offset>savedAt)
      throw new Error("Invalid Solo pause clock.");
    lastAt=point.at;lastOffset=point.offset;return {at:lastAt,offset:lastOffset};
  });
  if(lastOffset!==offset)throw new Error("Invalid Solo pause clock.");
  return {offset,truceOffset,shifts:checked,...(pausedAt!==undefined?{pausedAt}:{})};
}
