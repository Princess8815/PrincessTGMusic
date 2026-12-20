import {resourceCap} from "./axolotl-civilisation-storage.mjs";

export const SERVERS = Object.freeze({
  solo: Object.freeze({number:1, name:"Solo", locked:false, shop:true, entryCents:0, saveId:"village"}),
  multiplayer: Object.freeze({number:2, name:"Multiplayer", locked:true, shop:true, entryCents:0, saveId:"server-2"}),
  noStore: Object.freeze({number:3, name:"No Store Multiplayer", locked:true, shop:false, entryCents:200, saveId:"server-3"}),
});
export const serverFor = id => Object.hasOwn(SERVERS,id) ? SERVERS[id] : null;
export const COIN_PACKS = Object.freeze([
  {id:"star-coins-5000", name:"5,000 Star Coins", coins:5000, priceCents:299},
  {name:"10,000 Star Coins", coins:10000, priceCents:499},
  {id:"star-coins-25000", name:"25,000 Star Coins", coins:25000, priceCents:999},
].map(Object.freeze));
const HOUR = 3600000;
export const CITY_SIZE = 32;
export const SHIELD_COOLDOWN_MS = 12 * HOUR;
export const ITEMS = Object.freeze(Object.fromEntries(Object.entries({
  speed15:{name:"15-minute speedup", price:500, kind:"speed", ms:900000, description:"Shave up to 15 minutes off one active construction or research job."},
  speed60:{name:"1-hour speedup", price:1500, kind:"speed", ms:HOUR, description:"Shave up to 1 hour off one active construction or research job."},
  speed480:{name:"8-hour speedup", price:5000, kind:"speed", ms:8*HOUR, description:"Shave up to 8 hours off one active construction or research job."},
  shield:{name:"City Shield", price:1500, kind:"shield", description:"Blocks city attacks for 8 hours. 12-hour cooldown. Available when multiplayer opens."},
  food:{name:"Food Crate", price:250, kind:"crate", resource:"food"},
  wood:{name:"Wood Crate", price:250, kind:"crate", resource:"wood"},
  stone:{name:"Stone Crate", price:250, kind:"crate", resource:"stone"},
  iron:{name:"Iron Crate", price:250, kind:"crate", resource:"iron"},
  boost:{name:"Builder’s Momentum", price:750, kind:"boost", description:"For 1 hour, new construction and research jobs take half their normal time."},
  randomTp:{name:"Random Teleport", price:500, kind:"randomTp", description:"Move your city to a different random tile."},
  advancedTp:{name:"Advanced Teleport", price:1250, kind:"advancedTp", description:"Move your city to the tile you choose."},
}).map(([id,item])=>[id,Object.freeze(item)])));
export const emptyShop = () => ({city:{x:16,y:16}, boostUntil:0, shieldUntil:0, shieldReadyAt:0, speedups:{}});
export const hasCityShield = (meta, now) => (meta?.shieldUntil ?? 0) > now;
export const timedJobDuration = (meta, now, ms) => (meta?.boostUntil ?? 0) > now ? Math.ceil(ms/2) : ms;
export const SPEEDUPS = Object.freeze(Object.keys(ITEMS).filter(id=>ITEMS[id].kind==="speed"));
export const jobKey = job => job ? String(job.jobId ?? (job.id + ":" + job.finishesAt)) : "";
export const jobsFor = (state, type) => {
  if(type!=="construction" && type!=="research")return [];
  const jobs=state[type];
  return Array.isArray(jobs) ? jobs : jobs ? [jobs] : [];
};
export const speedupCount = (meta,id) => {
  const n=meta?.speedups?.[id];
  return SPEEDUPS.includes(id)&&Number.isSafeInteger(n)&&n>0?n:0;
};
const validTile = x => Number.isInteger(x) && x >= 0 && x < CITY_SIZE;
export function itemOffer(state, meta, request, now, grossRate = () => 0) {
  const server = serverFor(request.server);
  const item = Object.hasOwn(ITEMS,request.item) ? ITEMS[request.item] : null;
  if (!server || server.locked || !server.shop) return {error:"This server is locked or has no item shop."};
  if (!item) return {error:"Unknown shop item."};
  if (item.kind === "shield") return {error:"City Shields unlock when multiplayer opens."};
  if (item.kind === "speed") {
    const owned=speedupCount(meta,request.item);
    if(request.action!=="use")return owned < 999 ? {item} : {error:"Your speedup inventory is full."};
    const matches=jobsFor(state,request.target).filter(job=>jobKey(job)===request.job && job.finishesAt>now);
    if(matches.length!==1)return {error:"That job has finished or changed. No speedup was used."};
    if(!owned)return {error:"You don't own that speedup."};
    return {item,job:matches[0],actualMs:Math.min(item.ms,matches[0].finishesAt-now)};
  }
  if (item.kind === "crate") {
    const amount = Math.round(Math.min(resourceCap(state)-state.resources[item.resource],grossRate(state,item.resource)*3600)*100)/100;
    if (!(amount > 0)) return {error:"Assign producers and make room in storage first."};
    return {item,amount};
  }
  if (item.kind === "boost" && meta.boostUntil > now) return {error:"A timed boost is already active."};
  if (item.kind === "advancedTp") {
    if (!validTile(request.x) || !validTile(request.y)) return {error:"Choose city coordinates from 0 to 31."};
    if (meta.city.x === request.x && meta.city.y === request.y) return {error:"Your city is already on that tile."};
  }
  return {item};
}
// Kept separate from payments so the Worker can preview and validate without debit.
export function applyItem(state, meta, request, offer, now, randomTile) {
  const item = offer.item;
  switch (item.kind) {
    case "speed": {
      meta.speedups ??= {};
      const count=speedupCount(meta,request.item);
      if(request.action==="use"){
        offer.job.finishesAt -= offer.actualMs;
        meta.speedups[request.item]=count-1;
        return item.name+" applied to "+offer.job.id+".";
      }
      meta.speedups[request.item]=count+1;
      return item.name+" added to your inventory.";
    }
    case "crate":
      state.resources[item.resource]=Math.round((state.resources[item.resource]+offer.amount)*100)/100;
      return "+"+offer.amount+" "+item.resource+".";
    case "boost":
      meta.boostUntil=now+HOUR;
      return "Builder’s Momentum active for 1 hour.";
    case "randomTp": {
      const old=meta.city.y*CITY_SIZE+meta.city.x;
      let next=randomTile(CITY_SIZE*CITY_SIZE-1);
      if(next>=old)next++;
      meta.city={x:next%CITY_SIZE,y:Math.floor(next/CITY_SIZE)};
      break;
    }
    case "advancedTp":
      meta.city={x:request.x,y:request.y};
      break;
  }
  return "City moved to "+meta.city.x+", "+meta.city.y+".";
}
export function activateCityShield(meta, now) {
  if (now < meta.shieldReadyAt) return false;
  meta.shieldUntil=now+8*HOUR;
  meta.shieldReadyAt=now+SHIELD_COOLDOWN_MS;
  return true;
}
