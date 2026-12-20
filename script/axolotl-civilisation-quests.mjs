import {classicBuildingData,classicResearchData} from "./axolotl-civilisation-classic-data.mjs?v=classic-parity-1";
import {cityBarracks,cityLevel,highestCityPlot} from "./axolotl-civilisation-city-plots.mjs";
import {fieldCapacity} from "./axolotl-civilisation-fields.mjs?v=classic-parity-1";
import {FIELD_BUILDINGS,fieldsUsed,hallQuote,townHallLevel} from "./axolotl-civilisation-town-hall.mjs";
import {DAILY_IDS,dailyTaskCount} from "./axolotl-civilisation-empire.mjs?v=classic-parity-1";

const sum=values=>values.reduce((a,b)=>a+(Number(b)||0),0);
const techs=s=>sum(Object.values(s?.techLevels??{}));
const level=(s,id)=>highestCityPlot(s,id);
export const starterHomeName=state=>state?.classicHousing===true?"House":"Hut";
const hasHouse=s=>s?.buildings?.house>0||Object.values(s?.city?.lots??{}).some(lot=>lot?.id==="house"&&lot.level>0)||s?.city?.base?.house>0;
const home=s=>hasHouse(s)||s?.classicHousing!==true&&(
  s?.huts>0||s?.city?.housing?.mansion>0||s?.buildings?.bigHouse>0||s?.city?.housing?.castle>0
);
export function starterQuestDescription(quest,state){
  return quest?.id==="first-home"?"Select an empty City plot and build a "+starterHomeName(state)+".":quest?.description;
}
const shortStarterInstructions=Object.freeze({
  "first-farm":"Open Resource Fields and place a Farm.",
  "first-resident":"Keep taxes low and wait for a resident to move in.",
  "first-storage":"Build a Warehouse in the City.",
  "first-hall-upgrade":"Open Town Hall and upgrade it to level 2.",
  "first-rally":"Build a Rally Spot in the City.",
  "first-barracks":"Build a Barracks in the City.",
  "first-training":"Train one Warrior at the Barracks.",
  "second-city":"Choose a vacant Plains tile to found a second city.",
});
export function starterQuestHint(quest,state){
  return shortStarterInstructions[quest?.id]??starterQuestDescription(quest,state)??"";
}
const army=s=>sum(Object.values(s?.troops??{}))+sum(Object.values(s?.expeditions?.march?.troops??{}));

const starter=(id,title,description,target,done,prestige=8,resources={},medals=0)=>({id,title,description,target,done,prestige,resources,medals,...(medals?{medalTier:"cross"}:{})});
export const STARTER_QUESTS=[
  starter("first-home","A place to call home","Select an empty City plot and build a Hut.","city",home,8,{wood:20,food:15}),
  starter("first-farm","A little patch of green","In Resource Fields, click the + plot to place a Farm.","fields",s=>s?.buildings?.farm>0,8,{wood:20}),
  starter("first-resident","Room for a neighbor","Let your first resident move in. Keep taxes low at Town Hall so your city stays welcoming.","hall",s=>s?.population>0||army(s)>0,8,{wood:25,stone:10}),
  starter("first-wood","From pond to plank","Build a Sawmill in Resource Fields.","fields",s=>s?.buildings?.woodcutter>0,8,{wood:20,stone:10}),
  starter("first-stone","Set in stone","Build a Quarry in Resource Fields.","fields",s=>s?.buildings?.quarry>0,8,{wood:20,iron:15}),
  starter("first-iron","Under the hillside","Build an Iron Mine in Resource Fields.","fields",s=>s?.buildings?.ironMine>0,8,{wood:30,stone:15}),
  starter("first-storage","Supplies for tomorrow","Build a Warehouse. This reward also supplies the Town Hall level 2 upgrade.","city",s=>level(s,"storehouse")>0,10,{...hallQuote(1).costs,gold:15}),
  starter("first-hall-upgrade","Room to grow","Select Town Hall and choose Upgrade to level 2. This unlocks the Academy and Embassy.","hall",s=>townHallLevel(s??{})>=2,8,{wood:35,stone:20}),
  starter("first-academy","A school of thought","Build an Academy on a City plot.","city",s=>level(s,"school")>0,10,{gold:15,food:20,wood:15}),
  starter("first-research","A better harvest","Open the Academy and finish Agriculture level 1.","academy",s=>s?.techLevels?.agriculture>0,10,{food:30,wood:65,stone:20,iron:25,gold:15},1),
  starter("first-rally","A place to rally","Build a Rally Station on a City plot. A Barracks needs it, and it lets your city send marches.","city",s=>s?.buildings?.rallyStation>0,8,{wood:30,stone:20,iron:10}),
  starter("first-barracks","Ready to defend","Build a Barracks on a City plot. The reward covers one Warrior.","city",s=>cityBarracks(s).length>0,10,{wood:100,food:80,iron:50}),
  starter("first-training","The first recruit","Train one Warrior at the Barracks. If Free Pop is 0, briefly lower the four production sliders in Town Hall to free a resident, then raise them again after queuing.","barracks",s=>army(s)>0,12,{food:50,wood:25}),
  starter("first-field-upgrade","Make the most of it","Select any built field and upgrade it to level 2.","fields",s=>FIELD_BUILDINGS.some(id=>Object.values(s?.fieldLevels?.[id]??{}).some(n=>n>=2)),12,{wood:20,stone:20},1),
  starter("second-city","Two ponds are better than one","Unlock the next city slot beside the account bar, then choose a Plains tile. Your first city stays intact.","found",(_s,empire)=>empire.cities.length>0,15,{wood:25}),
];
// Front-load already-existing tutorial rewards to cover the next original-price order.
// Do not change past claims or any stockpile on load.
const classicNextOrder=Object.freeze({
  "first-storage":()=>classicBuildingData("townHall",2),
  "first-hall-upgrade":()=>classicBuildingData("school",1),
  "first-academy":()=>classicResearchData("agriculture",1),
  "first-research":()=>classicBuildingData("rallyStation",1),
  "first-rally":()=>classicBuildingData("barracks",1),
  "first-training":()=>classicBuildingData("farm",2),
});
export function starterQuestResources(quest,state){
  const base=quest?.resources??{};
  if(!(state?.classicResources&&state?.classicHousing)||!Object.hasOwn(classicNextOrder,quest?.id??""))return base;
  const costs=classicNextOrder[quest.id]().costs;
  return {...base,...Object.fromEntries(Object.entries(costs).map(([id,n])=>[id,Math.max(n,base[id]??0)]))};
}
export function starterQuestCleared(quest,claims=[]){
  const has=id=>claims.includes(id);
  return has(quest.id)||(quest.id==="first-hall-upgrade"&&has("first-academy"));
}
export const nextStarterQuest=(claims=[])=>STARTER_QUESTS.find(quest=>!starterQuestCleared(quest,claims));
export const DAILY=Object.freeze({
  build:{title:"Build or upgrade a city building",need:1},
  fields:{title:"Build or upgrade a resource field",need:1},
  research:{title:"Finish one research level",need:1},
  train:{title:"Finish one troop training order",need:1},
  campaign:{title:"Win one expedition battle",need:1},
  gather:{title:"Bring resources home from a map tile",need:1},
});
export function dailyQuests(level){
  return DAILY_IDS.slice(0,dailyTaskCount(level)).map(id=>({id,...DAILY[id],prestige:10}));
}
export function watchQuestEvents(state){
  const cityBuildings=sum(Object.values(state.city?.base??{}))+sum(Object.values(state.city?.lots??{}).map(x=>x.level??1))+
    sum(Object.values(state.city?.levels??{}))+sum(cityBarracks(state))+Number(state.buildings?.townHall??0)+Number(state.buildings?.hospital??0)+
    Number(state.buildings?.tavern??0)+Number(state.buildings?.rallyStation??0)+Number(state.buildings?.workshop??0);
  return {build:cityBuildings,fields:sum(FIELD_BUILDINGS.map(id=>fieldCapacity(state,id))),research:techs(state),
    training:Object.entries(state.training??{}).map(([id,job])=>[id,job.finishesAt]),battle:state.expeditions?.lastBattle?.at??0,
    gathered:state.expeditions?.lastResource?.completedAt??0};
}
export function questEvents(before,state,time){
  const after=watchQuestEvents(state),battle=state.expeditions?.lastBattle,resource=state.expeditions?.lastResource;
  return {build:Number(after.build>before.build),fields:Number(after.fields>before.fields),research:Number(after.research>before.research),
    train:before.training.filter(([id,end])=>end<=time&&state.training?.[id]?.finishesAt!==end).length,
    campaign:Number(battle?.won===true&&after.battle>before.battle),
    gather:Number(after.gathered>before.gathered&&Object.values(typeof resource?.loot==="number"?{quantity:resource.loot}:resource?.loot??{}).some(n=>n>0))};
}
