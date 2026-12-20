import {ancientCity} from "./axolotl-civilisation-ancient.mjs";
import {barbarianTile} from "./axolotl-civilisation-world-map.mjs?v=classic-parity-1";
import {STARTER_QUESTS,starterQuestCleared} from "./axolotl-civilisation-quests.mjs?v=classic-parity-1";

const amount=value=>Number.isFinite(value)?Math.min(Number.MAX_SAFE_INTEGER,Math.max(0,Math.floor(value))):0;
const sum=values=>values.reduce((total,value)=>Math.min(Number.MAX_SAFE_INTEGER,total+amount(value)),0);
const recorded=(value)=>Object.values(value??{});
const FIELDS=["farm","woodcutter","quarry","ironMine"];

export function achievementRows({empire,capital,totals,active,roster,attacksWon,victory,allied}={}){
  const listed=Array.isArray(roster)?roster:empire?.cities;
  const places=new Map([[1,{id:1}]]);
  for(const city of Array.isArray(listed)?listed:[]){
    if(Number.isSafeInteger(city?.id)&&city.id>0)places.set(city.id,city);
  }
  const currentId=typeof active==="number"?active:empire?.active??1;
  const current=typeof active==="object"?active:null;
  const cities=[...places.values()];
  const states=cities.map(city=>city.id===currentId&&current?current:city.id===1?capital??city.state:city.state);
  const claims=new Set(Array.isArray(empire?.claims)?empire.claims:[]);
  const prestige=totals?.prestige??sum(states.map(state=>state?.prestige));
  const hall=totals?.townHall??Math.max(0,...states.map(s=>amount(s?.buildings?.townHall)));
  const residents=sum(states.map(state=>state?.population));
  const fields=sum(states.map(s=>sum(FIELDS.map(id=>s?.buildings?.[id]))));
  // Solo academy progress is shared. Do not count the same research once for every city.
  const tech=new Map();
  for(const state of states)for(const [id,level] of Object.entries(state?.techLevels??{}))
    tech.set(id,Math.max(tech.get(id)??0,amount(level)));
  const army=sum(states.map(s=>sum([
    ...recorded(s?.troops),...recorded(s?.expeditions?.march?.troops),
  ])));
  const gathered=states.some(state=>{
    const report=state?.expeditions?.lastResource;
    const cargo=typeof report?.loot==="number"?amount(report.loot):sum(recorded(report?.loot));
    return amount(report?.completedAt)>0&&cargo>0;
  });
  const barbarians=cities.filter(city=>barbarianTile(city.npc));
  const cityRows=cities.length;
  const a=(id,title,description,count,need,group="achievement")=>{
    const measured=Math.min(need,amount(count));
    return {id,group,title,description,count:measured,need,earned:measured===need};
  };
  return [
    a("busy-burrow","Busy Burrow","Reach 100 residents across your cities.",residents,100),
    a("fieldwork","Fieldwork","Build 20 resource fields across your cities.",fields,20),
    a("scholarly-pond","Scholarly Pond","Finish 10 Academy research levels.",sum([...tech.values()]),10),
    a("pond-renowned","Pond Renowned","Reach 1,000 total Prestige.",prestige,1000),
    a("mustered-gills","Mustered Gills","Have 100 trained troops at home or on a march.",army,100),
    a("seasoned-commander","Seasoned Commander","Win 10 attacks in the Solo campaign.",attacksWon,10),
    a("valley-haul","Valley Haul","Bring a resource expedition home with cargo.",Number(gathered),1),
    a("allied-ponds","Allied Ponds","Join an alliance in the Solo campaign.",Number(Boolean(allied)),1),
    a("first-roots","First Roots","Claim every starter quest reward.",STARTER_QUESTS.filter(quest=>starterQuestCleared(quest,[...claims])).length,STARTER_QUESTS.length,"milestone"),
    a("two-ponds","Two Ponds","Control two cities at once.",cityRows,2,"milestone"),
    a("stone-and-banner","Stone and Banner","Upgrade one Town Hall to level 10.",hall,10,"milestone"),
    a("barbarian-banner","Barbarian Banner","Conquer a Barbarian city and retain control of it.",barbarians.length,1,"milestone"),
    a("frontier-crown","Frontier Crown","Conquer and control a level 10 Barbarian city.",barbarians.filter(city=>barbarianTile(city.npc).level===10).length,1,"milestone"),
    a("historic-banner","Historic Banner","Conquer and control a Historic City.",cities.filter(city=>ancientCity(city.ancient)).length,1,"milestone"),
    a("ancient-victory","Seat of the Ancients","Conquer the Ancient Capital and win the Solo campaign.",Number(Boolean(victory)),1,"milestone"),
  ];
}
