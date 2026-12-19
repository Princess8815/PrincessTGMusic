// A local character bank for paid-in-time repeat entries. Callers bypass the
// bank for the quest run and its recovery attempts. Only persist after the quest.
export const ESSENCE_ENTRY_LIMIT=20;
export const ESSENCE_ENTRY_INTERVAL_MS=30*60*1000;
const MAX_CLOCK=Number.MAX_SAFE_INTEGER-2*ESSENCE_ENTRY_INTERVAL_MS;
const isTime=value=>Number.isSafeInteger(value)&&value>=0&&value<=MAX_CLOCK+ESSENCE_ENTRY_INTERVAL_MS;
const currentTime=value=>Math.min(MAX_CLOCK,isTime(value)?value:Date.now());
const count=value=>Number.isSafeInteger(value)?Math.min(ESSENCE_ENTRY_LIMIT,Math.max(0,value)):0;

export function restoreEssenceEntryBank(raw,now=Date.now()){
 const clock=currentTime(now);
 if(raw==null)return {entries:ESSENCE_ENTRY_LIMIT,refillAt:null,observedAt:clock};
 const observedAt=Math.max(clock,isTime(raw.observedAt)?Math.min(MAX_CLOCK,raw.observedAt):0);
 let entries=count(raw.entries);
 if(entries===ESSENCE_ENTRY_LIMIT)return {entries,refillAt:null,observedAt};
 let refillAt=isTime(raw.refillAt)?raw.refillAt:observedAt+ESSENCE_ENTRY_INTERVAL_MS;
 if(refillAt<=observedAt){
  const earned=1+Math.floor((observedAt-refillAt)/ESSENCE_ENTRY_INTERVAL_MS);
  entries=Math.min(ESSENCE_ENTRY_LIMIT,entries+earned);
  refillAt=entries===ESSENCE_ENTRY_LIMIT?null:refillAt+earned*ESSENCE_ENTRY_INTERVAL_MS;
 }
 return {entries,refillAt,observedAt};
}

export function spendEssenceEntry(raw,now=Date.now()){
 const bank=restoreEssenceEntryBank(raw,now);
 if(bank.entries===0)return {ok:false,bank};
 if(bank.entries===ESSENCE_ENTRY_LIMIT)bank.refillAt=bank.observedAt+ESSENCE_ENTRY_INTERVAL_MS;
 bank.entries--;
 return {ok:true,bank};
}
export function essenceEntryStatus(raw,now=Date.now()){
 const bank=restoreEssenceEntryBank(raw,now);
 return {entries:bank.entries,bank,waitMs:bank.refillAt===null?0:Math.max(0,bank.refillAt-currentTime(now))};
}
