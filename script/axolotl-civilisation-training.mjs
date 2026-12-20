import {addPrestige,troopPrestige} from "./axolotl-civilisation-prestige.mjs";
import {mayorStat,mayorTimeFactor} from "./axolotl-civilisation-heroes.mjs";
import {classicTroopData} from "./axolotl-civilisation-classic-data.mjs?v=classic-parity-1";
import {resourceCap} from "./axolotl-civilisation-storage.mjs?v=classic-parity-1";
export const TROOP_MAX = 1_000_000;
export const MAX_TRAIN_BATCH = 6000;
const profiles = [["worker","⌁",1,{}],["warrior","⚔",1,{}],["scout","🔭",2,{"informatics":1}],["pikeman","🔱",2,{"militaryTradition":1}],["swordsman","🛡",3,{"ironWorking":1}],["archer","🏹",4,{"archery":1}],["cavalry","🐎",5,{"horsebackRiding":1}],["cataphract","♞",7,{"horsebackRiding":5,"ironWorking":5}],["transporter","📦",6,{"logistics":1,"metalCasting":3}],["ballista","🎯",9,{"archery":6,"metalCasting":5}],["batteringRam","🪵",9,{"metalCasting":7,"ironWorking":8}],["catapult","☄",10,{"metalCasting":10,"archery":10}]];
// Classic Evony Age I, in food / lumber / stone / iron order.
// Contemporary price table: https://www.townshiprebellion.com/forum/general-discussion/1291-evony?start=6
const unitPrices = [
  [50,150,0,10], [80,100,0,50], [120,200,0,150], [150,500,0,100],
  [200,150,0,400], [300,350,0,300], [1000,600,0,500], [2000,500,0,2500],
  [600,1500,0,350], [2500,3000,0,2500], [4000,6000,0,1500], [5000,5000,8000,1200]
];
const materials = ["food","wood","stone","iron"];
export const TROOPS = Object.freeze([
  ["Worker","Support",5,10,100,180,10,200,2,1,50],
  ["Warrior","Infantry",50,50,200,200,20,20,3,1,25],
  ["Scout","Support",20,20,100,3000,20,5,5,1,100],
  ["Pikeman","Infantry",150,150,300,300,50,40,6,1,150],
  ["Swordsman","Infantry",100,250,350,275,30,30,7,1,225],
  ["Archer","Ranged",120,50,250,250,1200,25,9,2,350],
  ["Cavalry","Mounted",250,180,500,1000,100,100,18,3,500],
  ["Cataphract","Mounted",350,350,1000,750,80,80,35,6,1500],
  ["Transporter","Support",10,60,700,150,10,5000,10,4,1000],
  ["Ballista","Siege",450,160,320,100,1400,35,50,5,3000],
  ["Battering Ram","Siege",250,160,5000,120,600,45,100,10,4500],
  ["Catapult","Siege",600,200,480,80,1500,75,250,8,6000]
].map(([name,role,attack,defense,hp,speed,range,load,food,population,seconds],index) =>
  Object.freeze({id:profiles[index][0], icon:profiles[index][1], cost:Object.freeze(Object.fromEntries(materials.map((key,i)=>[key,unitPrices[index][i]]))), barracks:profiles[index][2], requires:Object.freeze(profiles[index][3]), name:"Axolotl " + name,role,attack,defense,hp,speed,range,load,food,population,seconds})));


export const TROOP_BY_ID = Object.freeze(Object.fromEntries(TROOPS.map(troop => [troop.id,troop])));
// A dismissed unit leaves the city permanently. Only unassigned troops stationed
// at home are represented here; active marches and barracks queues are separate.
export function dismissTroops(state,id,quantity){
  if(typeof id!=="string"||!Object.hasOwn(TROOP_BY_ID,id)||!Number.isSafeInteger(quantity)||quantity<1)return false;
  const home=state?.troops?.[id];
  if(!Number.isSafeInteger(home)||home<quantity)return false;
  state.troops[id]=home-quantity;
  return true;
}
export const upkeepSeconds = state => state.classicResources ? 3600 : 1;
export const upkeepLabel = state => state.classicResources ? "food/h" : "food/s";
export const armyUpkeep = state => TROOPS.reduce((rate,troop) => rate + ((state.troops?.[troop.id] ?? 0) + (state.expeditions?.march?.troops?.[troop.id] ?? 0)) * troop.food,0);
export const armyFoodPerSecond = state => armyUpkeep(state) / upkeepSeconds(state);
export const barracksCount = state => state.city?state.city.barracks.length:state.techLevels.garrisonNetwork ?? 0;
export const barracksLevel = (state,slot=null) => state.city
  ? (slot===null?Math.max(0,...state.city.barracks):(state.city.barracks[slot-1]??0))
  : state.techLevels.musterGrounds ?? 0;
export const availableTrainingSlots = state => Array.from({length:barracksCount(state)},(_,i)=>i+1)
  .filter(slot => !state.training[slot]);
// Classic Age I, unbuffed instant-training attack thresholds by troop.
export const INSTANT_TRAIN_ATTACK=Object.freeze({
  warrior:432,worker:571,scout:709,pikeman:790,swordsman:871,archer:959,
  cavalry:1030,transporter:1168,cataphract:1249,ballista:1388,batteringRam:1468,catapult:1526,
});
const classicTrainingData=(state,id)=>state?.classicHousing&&state?.classicResources?classicTroopData(id):null;
export const trainSeconds = (state,troop) => mayorStat(state,"attack")>=(INSTANT_TRAIN_ATTACK[troop.id]??Infinity)
  ?0:Math.max(1,Math.ceil((classicTrainingData(state,troop.id)?.seconds??troop.seconds) * mayorTimeFactor(state,"attack") * 0.9 ** ((state.techLevels.militaryScience ?? 0) + (["Siege"].includes(troop.role) || troop.id === "transporter" ? (state.techLevels.metalCasting ?? 0) : 0) + (troop.role==="Mounted"?((state.city?.levels?.stable??0)*.5):0) + (troop.role==="Siege"||troop.id==="transporter"?((state.city?.levels?.forge??0)*.5):0))));
export const troopRequirement = (state,troop) => ({
  barracks: barracksLevel(state) < troop.barracks,
  tech: Object.entries(troop.requires).filter(([id,level]) => (state.techLevels[id] ?? 0) < level),
});
export const troopStats = (state,troop) => {
  const t = state.techLevels;
  const boost = (key,rate) => 1 + (t[key] ?? 0) * rate;
  return {...troop, attack:Math.round(troop.attack * boost("militaryTradition",.05)),
    defense:Math.round(troop.defense * boost("ironWorking",.05)), hp:Math.round(troop.hp * boost("medicine",.05)),
    load:Math.round(troop.load * boost("logistics",.1)),
    speed:Math.round(troop.speed * (["Mounted","Siege"].includes(troop.role) ? boost("horsebackRiding",.05) : boost("compass",.10))),
    range:Math.round(troop.range * (["archer","ballista","catapult"].includes(troop.id) ? boost("archery",.05) : 1)),
  };
};

export const troopCosts = (troop, quantity = 1, state = null) => {
  const base=classicTrainingData(state,troop.id)?.costs??troop.cost;
  return Object.fromEntries(materials.filter(key=>base[key]).map(key=>[key,base[key]*quantity]));
};

export function trainingQuote(state, id, quantity, destination, free) {
  if (!Object.hasOwn(TROOP_BY_ID,id)) return {error:"Choose a troop to train."};
  const troop = TROOP_BY_ID[id];
  const requirements = troopRequirement(state,troop);
  if (!barracksCount(state)) return {error:state.city?"Place a Barracks in your city to train troops.":"Research Garrison Network to open a training queue."};
  if (requirements.barracks) return {error:"Requires a level "+troop.barracks+" Barracks."};
  if (requirements.tech.length) return {error:"This troop is locked. Check its research requirements."};
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > MAX_TRAIN_BATCH) return {error:"Enter a whole troop quantity."};
  const population = quantity * troop.population;
  if (population > free) return {error:"Not enough free population. Need " + population + "; have " + free + "."};
  const existing = Object.values(state.training).filter(job => job.id === id).reduce((sum,job)=>sum+job.count,0);
  if (state.troops[id] + (state.expeditions?.march?.troops?.[id] ?? 0) + existing + quantity > TROOP_MAX) return {error:"Troop capacity reached for this unit."};
  const available = availableTrainingSlots(state).filter(slot=>barracksLevel(state,slot)>=troop.barracks);
  const slots = destination === "split" ? available.slice(0,quantity) : available.filter(slot=> slot === Number(destination));
  if (!slots.length) return {error:state.city?"Choose a free Barracks at level "+troop.barracks+" or higher.":"Choose an available training queue."};
  const costs = troopCosts(troop,quantity,state);
  if (!state.classicResources && Object.entries(costs).some(([id,amount])=>amount>resourceCap(state,id))) return {error:"Not enough storage for this order. Build Storehouses or train fewer troops."};
  const missing = Object.entries(costs).filter(([key,amount])=>state.resources[key]<amount);
  if (missing.length) return {error:"Need more "+missing.map(([key])=>key).join(", ")+"."};
  const seconds = trainSeconds(state,troop);
  const chunk = Math.floor(quantity / slots.length);
  const extra = quantity % slots.length;
  return {population,costs, jobs:slots.map((slot,i) => {
    const count = chunk + Number(i < extra);
    return {slot,id,count,seconds:count*seconds};
  })};
}

export function startTraining(state, id, quantity, destination, now, free) {
  const quote = trainingQuote(state,id,quantity,destination,free);
  if (quote.error) return false;
  for (const [id,amount] of Object.entries(quote.costs)) {
    state.resources[id] = (Math.round(state.resources[id]*100) - amount*100) / 100;
  }
  state.population -= quote.population;
  for (const {slot,id,count,seconds} of quote.jobs) {
    state.training[slot]={id,count,finishesAt:now+seconds*1000};
    if(seconds===0){
      finishTraining(state,slot);
      addPrestige(state,troopPrestige(count,TROOP_BY_ID[id].barracks));
    }
  }
  return true;
}

export function finishTraining(state,slot) {
  const {id,count} = state.training[slot];
  state.troops[id] = Math.min(TROOP_MAX,state.troops[id]+count);
  delete state.training[slot];
}
