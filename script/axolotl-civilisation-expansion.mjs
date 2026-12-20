import {cityGoal} from "./axolotl-civilisation-empire.mjs?v=classic-parity-1";
import {medalName} from "./axolotl-civilisation-medals.mjs";

export const SOLO_MAX_CITIES=12;
const ownedCities=empire=>1+(Array.isArray(empire?.cities)?empire.cities.length:0);
const ledgerAmount=(empire,tier)=>{
  const value=empire?.medals?.[tier];
  return Number.isSafeInteger(value)&&value>=0?value:0;
};

// Saves predating paid slots keep the capacity they were already using.
// Existing cities over the new cap are kept; the cap only gates additions.
export function soloCityCapacity(empire){
  const saved=Number.isSafeInteger(empire?.cityCapacity)?empire.cityCapacity:1;
  return Math.min(SOLO_MAX_CITIES,Math.max(ownedCities(empire),saved));
}

export function canOccupySoloSlot(empire){
  return !!empire&&Array.isArray(empire.cities)&&ownedCities(empire)<soloCityCapacity(empire);
}

export function soloExpansionQuote(empire,totals={}){
  const owned=ownedCities(empire), capacity=soloCityCapacity(empire), max=SOLO_MAX_CITIES;
  const open=Math.max(0,capacity-owned), maxed=capacity>=max;
  const next=maxed?null:capacity+1, goal=maxed?null:cityGoal(capacity);
  const requirements=[];
  if(maxed)requirements.push("The Solo city limit is "+max+".");
  else if(!empire||!Array.isArray(empire.cities))requirements.push("Open your Solo campaign first.");
  else {
    if(goal.townHall&&!(Number.isFinite(totals.townHall)&&totals.townHall>=goal.townHall))
      requirements.push("Town Hall "+goal.townHall+" in any owned city");
    if(!(Number.isFinite(totals.prestige)&&totals.prestige>=goal.prestige))
      requirements.push(goal.prestige.toLocaleString("en-US")+" Prestige");
    if(ledgerAmount(empire,goal.medalTier)<goal.medals)
      requirements.push(goal.medals+" "+medalName(goal.medalTier,goal.medals));
  }
  const available=requirements.length===0;
  const reason=available?"Spend "+goal.medals+" "+medalName(goal.medalTier,goal.medals)+" to unlock city slot "+next+".":
    maxed||!empire?requirements[0]:"Requires "+requirements.join(", ")+".";
  return {available,allowed:available,requirements,reason,goal,capacity,owned,next,max,maxed,open};
}

// Call only after the player confirms this medal spend. No founding or capture
// path should debit medals; an unlocked empty slot can be reused after a loss.
export function unlockSoloCitySlot(empire,totals){
  const quote=soloExpansionQuote(empire,totals);
  if(!quote.available)return {...quote,ok:false};
  const {goal,next}=quote;
  empire.medals={...empire.medals,[goal.medalTier]:ledgerAmount(empire,goal.medalTier)-goal.medals};
  empire.cityCapacity=next;
  return {...quote,ok:true,capacity:next,unlocked:next,open:next-quote.owned,
    reason:"Unlocked city slot "+next+". You can now found or capture another city."};
}
