import {resourceCap} from "./axolotl-civilisation-storage.mjs?v=classic-parity-1";
import {awardHeroXp,HEROES,HERO_XP_INTEGER_LIMIT,reclaimableHeroPoints,resetHeroPoints} from "./axolotl-civilisation-heroes.mjs";
import {TROOP_BY_ID} from "./axolotl-civilisation-training.mjs?v=classic-parity-1";
import {healingQuote,healTroopsWithMedkit} from "./axolotl-civilisation-hospital.mjs?v=classic-parity-1";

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
  heroXp250:{name:"Hero XP Bottle", price:300, kind:"heroXp", xp:250, description:"Give one hired hero up to 250 XP. Open Army & Hero Inventory to choose who uses it."},
  heroXp1000:{name:"Greater Hero XP Bottle", price:1000, kind:"heroXp", xp:1000, description:"Give one hired hero 1,000 XP."},
  heroReset:{name:"Hero Reset", price:500, kind:"heroReset", description:"Return all assigned points on one hired hero, including points assigned before hiring. XP, level, and base stats stay the same."},
  builderScript:{name:"Builder’s Script",price:300,kind:"portableCampaign",description:"Unlocks one eligible late-level building or field upgrade in your Solo campaign."},
  starterMedalBox:{name:"Starter Medal Box",price:500,kind:"portableCampaign",medals:Object.freeze({cross:3,rose:2,lion:1}),description:"3 Cross Medals, 2 Rose Medals, and 1 Lion Medal. Fixed contents."},
  veteranMedalBox:{name:"Veteran Medal Box",price:950,kind:"portableCampaign",medals:Object.freeze({honor:2,courage:2,wisdom:1}),description:"2 Honor Medals, 2 Courage Medals, and 1 Wisdom Medal. Fixed contents."},
  tradeExpress:{name:"Trade Express",price:150,kind:"portableCampaign",description:"Instantly finishes one eligible trade delivery you select in your Solo campaign."},
  royalMedalBox:{name:"Royal Medal Box",price:1600,kind:"portableCampaign",medals:Object.freeze({freedom:2,justice:1,nation:1}),description:"2 Freedom Medals, 1 Justice Medal, and 1 Nation Medal. Fixed contents."},
  armyTrain15:{name:"Barracks Orders", price:500, kind:"armyOrder", target:"training", ms:900000, description:"Take up to 15 minutes off one active barracks training order."},
  armyMedkit25:{name:"Field Medkit", price:400, kind:"medkit", troops:25, description:"Return up to 25 wounded troops of one type from the hospital to your army without spending gold."},
  armyFort15:{name:"Fortification Orders", price:500, kind:"armyOrder", target:"fort", ms:900000, description:"Take up to 15 minutes off the active wall-defense construction order."},
  randomTp:{name:"Random Teleport", price:500, kind:"randomTp", description:"Move your city to a different random tile."},
  advancedTp:{name:"Advanced Teleport", price:1250, kind:"advancedTp", description:"Move your city to an empty Plains tile you choose."},
  dynamite:{name:"Dynamite",price:75,kind:"soloConsumable",description:"Instantly remove one eligible city building."},
  wheelTicket:{name:"Prize Wheel Ticket",price:500,kind:"soloConsumable",description:"One extra spin. The free daily spin is still available without a purchase."},
}).map(([id,item])=>[id,Object.freeze(item)])));
export const PORTABLE_CAMPAIGN_ITEMS = Object.freeze(Object.keys(ITEMS).filter(id=>ITEMS[id].kind==="portableCampaign"));
export const SOLO_STORE_ITEMS=Object.freeze(Object.keys(ITEMS).filter(id=>ITEMS[id].kind!=="shield"));
export function portableCampaignOffer(id){
  if(!SOLO_STORE_ITEMS.includes(id))return null;
  const item=ITEMS[id],contents=item.medals?{medals:item.medals}:id==="tradeExpress"?{tradeExpress:1}:
    id==="builderScript"?{builderScripts:1}:id==="dynamite"?{dynamite:1}:{items:{[id]:1}};
  return {...item,contents,reference:item.price+":"+JSON.stringify(contents)};
}
export const emptyShop = () => ({city:{x:16,y:16}, boostUntil:0, shieldUntil:0, shieldReadyAt:0, speedups:{}});
export const hasCityShield = (meta, now) => (meta?.shieldUntil ?? 0) > now;
export const timedJobDuration = (meta, now, ms) => (meta?.boostUntil ?? 0) > now ? Math.ceil(ms/2) : ms;
export const SPEEDUPS = Object.freeze(Object.keys(ITEMS).filter(id=>ITEMS[id].kind==="speed"));
export const SUPPLIES = Object.freeze(Object.keys(ITEMS).filter(id=>["heroXp","heroReset","armyOrder","medkit"].includes(ITEMS[id].kind)));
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
export const supplyCount = (meta,id) => {
  const n=meta?.supplies?.[id];
  return SUPPLIES.includes(id)&&Number.isSafeInteger(n)&&n>0?n:0;
};
export function supplyTargets(state,item,now){
  if(item.kind==="heroXp")return Object.entries(state.heroes??{})
    .filter(([id,hero])=>Object.hasOwn(HEROES,id)&&Number.isSafeInteger(hero.xp)&&hero.xp<HERO_XP_INTEGER_LIMIT)
    .map(([id,hero])=>({key:id,label:HEROES[id].name+" · "+hero.xp.toLocaleString()+" XP",hero}));
  if(item.kind==="heroReset")return Object.keys(state.heroes??{})
    .map(id=>({id,points:reclaimableHeroPoints(state,id)})).filter(({points})=>points>0)
    .map(({id,points})=>({key:id,label:HEROES[id].name+" · "+points+" assigned",points}));
  if(item.kind==="medkit")return Object.keys(state.hospital?.wounded??{}).filter(id=>Object.hasOwn(TROOP_BY_ID,id))
    .map(id=>({key:id,label:TROOP_BY_ID[id].name+" · "+state.hospital.wounded[id]+" wounded",available:healingQuote(state,id,1).available})).filter(t=>t.available>0);
  if(item.target==="training")return Object.entries(state.training??{}).filter(([,job])=>job?.finishesAt>now)
    .map(([slot,job])=>({key:slot+":"+jobKey(job),label:"Barracks "+slot+" · "+job.count+" × "+(TROOP_BY_ID[job.id]?.name??job.id),job}));
  if(item.target==="fort"&&state.expeditions?.fortJob?.finishesAt>now){
    const job=state.expeditions.fortJob;
    return [{key:jobKey(job),label:"Wall defenses · "+job.count+" × "+job.id,job}];
  }
  return [];
}
export function validItemUse(item,request){
  const target=request.target,job=request.job;
  if(typeof job!=="string"||job.length<1||job.length>100)return false;
  if(item?.kind==="speed")return ["construction","research"].includes(target);
  if(item?.kind==="heroXp"||item?.kind==="heroReset")return target==="hero"&&Object.hasOwn(HEROES,job);
  if(item?.kind==="medkit")return target==="wounded"&&Object.hasOwn(TROOP_BY_ID,job);
  if(item?.kind==="armyOrder")return target===item.target;
  return false;
}
const validTile = x => Number.isInteger(x) && x >= 0 && x < CITY_SIZE;
export function itemOffer(state, meta, request, now, grossRate = () => 0) {
  const server = serverFor(request.server);
  const item = Object.hasOwn(ITEMS,request.item) ? ITEMS[request.item] : null;
  if (!server || server.locked || !server.shop) return {error:"This server is locked or has no item shop."};
  if (!item) return {error:"Unknown shop item."};
  if (item.kind === "portableCampaign") return {error:"Buy this for a specific Solo campaign from its city shop."};
  if (item.kind === "shield") return {error:"City Shields unlock when multiplayer opens."};
  if (request.action==="use"&&!validItemUse(item,request))return {error:"Invalid item target."};
  if (SUPPLIES.includes(request.item)) {
    const owned=supplyCount(meta,request.item);
    if(request.action!=="use")return owned<999?{item}:{error:"Your supply stack is full."};
    if(!owned)return {error:"You don't own that supply."};
    const selected=supplyTargets(state,item,now).find(target=>target.key===request.job);
    if(!selected)return {error:item.kind==="heroXp"?"Choose a hired hero who can gain XP. No bottle was used.":item.kind==="heroReset"?"Choose a hired hero at home with assigned points. No reset was used.":item.kind==="medkit"?"No wounded troops of that type can return to service. No medkit was used.":"That order has finished or changed. No supply was used."};
    if(item.kind==="heroXp")return {item,heroId:selected.key,xp:Math.min(item.xp,HERO_XP_INTEGER_LIMIT-selected.hero.xp)};
    if(item.kind==="heroReset")return {item,heroId:selected.key,points:selected.points,heroName:HEROES[selected.key].name};
    if(item.kind==="medkit")return {item,troop:request.job,count:Math.min(item.troops,selected.available)};
    return {item,job:selected.job,actualMs:Math.min(item.ms,selected.job.finishesAt-now)};
  }
  if (item.kind === "speed") {
    const owned=speedupCount(meta,request.item);
    if(request.action!=="use")return owned < 999 ? {item} : {error:"Your speedup inventory is full."};
    const matches=jobsFor(state,request.target).filter(job=>jobKey(job)===request.job && job.finishesAt>now);
    if(matches.length!==1)return {error:"That job has finished or changed. No speedup was used."};
    if(!owned)return {error:"You don't own that speedup."};
    return {item,job:matches[0],actualMs:Math.min(item.ms,matches[0].finishesAt-now)};
  }
  if (item.kind === "crate") {
    const amount = Math.round(Math.min(resourceCap(state,item.resource)-state.resources[item.resource],grossRate(state,item.resource)*3600)*100)/100;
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
    case "heroXp":
    case "heroReset":
    case "medkit":
    case "armyOrder": {
      meta.supplies ??= {};
      const count=supplyCount(meta,request.item);
      if(request.action!=="use"){
        meta.supplies[request.item]=count+1;
        return item.name+" added to your Army & Hero Inventory.";
      }
      if(item.kind==="heroReset"){
        const returned=resetHeroPoints(state,offer.heroId);
        if(!returned)throw Error("Hero reset target changed.");
        meta.supplies[request.item]=count-1;
        return HEROES[offer.heroId].name+" has "+returned+" point"+(returned===1?"":"s")+" ready to reassign.";
      }
      meta.supplies[request.item]=count-1;
      if(item.kind==="heroXp"){
        const added=awardHeroXp(state,offer.heroId,offer.xp);
        return HEROES[offer.heroId].name+" gained "+added.toLocaleString()+" hero XP.";
      }
      if(item.kind==="medkit"){
        if(!healTroopsWithMedkit(state,offer.troop,offer.count))throw Error("Medkit target changed.");
        return offer.count+" wounded "+TROOP_BY_ID[offer.troop].name+" returned to your army.";
      }
      offer.job.finishesAt-=offer.actualMs;
      return item.name+" shortened the selected "+(item.target==="training"?"barracks":"wall-defense")+" order.";
    }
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
