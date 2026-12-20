import {cityLevel,cityBarracks} from "./axolotl-civilisation-city-plots.mjs";
import {barbarianTile} from "./axolotl-civilisation-world-map.mjs";
import {ancientCity} from "./axolotl-civilisation-ancient.mjs";
import {addPrestige} from "./axolotl-civilisation-prestige.mjs";
import {grantMedal} from "./axolotl-civilisation-medals.mjs";
import {resourceCap} from "./axolotl-civilisation-storage.mjs";

const goal=(id,title,description,done,prestige,extra={})=>({id,title,description,done,prestige,...extra});
const cities=c=>[c.capital,...c.empire.cities.map(row=>row.id===c.empire.active?c.active:row.state)].filter(Boolean);
const places=c=>[c.home,...c.empire.cities].filter(Boolean);
const ownsBarbarian=(c,level)=>places(c).some(city=>barbarianTile(city.npc)?.level>=level);
const ownsAncient=(c,level)=>places(c).some(city=>ancientCity(city.ancient)?.level>=level);
const knowsTech=(state,n)=>Object.values(state.techLevels??{}).filter(level=>level>=n).length;
const buildings=(c,id,n)=>cities(c).some(city=>cityLevel(city,id)>=n||(city.buildings?.[id]??0)>=n);
const routine=[
  goal("routine-survey","Survey the realm","Reach Town Hall 3 in any city.",c=>c.totals.townHall>=3,25,{resources:{wood:300,stone:250}}),
  goal("routine-grow","Diversify production","Build at least three of each resource field in the same city.",c=>cities(c).some(s=>["farm","woodcutter","quarry","ironMine"].every(id=>(s.buildings?.[id]??0)>=3)),40,{resources:{food:500,wood:500}}),
  goal("routine-study","Fund the Academy","Research any three technologies to level 3.",c=>cities(c).some(s=>knowsTech(s,3)>=3),35,{resources:{gold:500}}),
  goal("routine-muster","Expand the garrison","Build at least two completed Barracks in a city.",c=>cities(c).some(s=>cityBarracks(s).length>=2),30,{resources:{food:800,iron:350}}),
  goal("routine-wall","Fortify the gates","Upgrade Walls to level 5 in any city.",c=>buildings(c,"walls",5),50,{resources:{stone:1200,iron:600}}),
  goal("routine-officer","Promote an officer","Raise any hero’s level to 10.",c=>cities(c).some(s=>Object.values(s.heroes??{}).some(h=>h.xp>=2025)),60,{resources:{gold:1200}}),
];
const crown=[
  goal("crown-rise","Rise through the ranks","Reach 100 Prestige and earn two Cross Medals, or already have a second city.",c=>c.totals.prestige>=100&&(c.empire.medals.cross>=2||c.empire.cities.length>0),20),
  goal("crown-expand","A second seat","Control at least two cities.",c=>c.empire.cities.length>=1,35,{resources:{food:1000,wood:1000},scripts:1}),
  goal("crown-secure","Banner over the keep","Conquer and hold a level 8 or higher Barbarian City.",c=>ownsBarbarian(c,8),80,{medal:{id:"honor",count:1}}),
  goal("crown-siege","Raise the royal standard","Conquer and hold a level 10 Barbarian City.",c=>ownsBarbarian(c,10),140,{scripts:1}),
  goal("crown-history","Seat of history","Conquer and hold a level 12 or higher Ancient City.",c=>ownsAncient(c,12),200,{medal:{id:"wisdom",count:1}}),
  goal("crown-capital","The crown of the ponds","Capture the Ancient Capital at (0, 0).",c=>!!c.victory||ownsAncient(c,18),500,{scripts:2}),
];
const donations=[
  goal("donate-grain","Donate grain","Send 1,000 Food from your active city.",null,25,{cost:{food:1000}}),
  goal("donate-timber","Donate lumber","Send 1,000 Wood from your active city.",null,25,{cost:{wood:1000}}),
  goal("donate-stone","Donate stone","Send 1,000 Stone from your active city.",null,25,{cost:{stone:1000}}),
  goal("donate-iron","Donate iron","Send 1,000 Iron from your active city.",null,25,{cost:{iron:1000}}),
  goal("donate-gold","Donate gold","Send 1,000 Gold from your active city.",null,35,{cost:{gold:1000}}),
  goal("donate-soldiers","Send recruits","Donate 25 Warriors stationed in your active city.",null,40,{troops:{warrior:25}}),
];
export const AGE_TWO_QUESTS=Object.freeze({routine,crown,donations});
const covers=(owned,cost)=>Object.entries(cost??{}).every(([id,n])=>Number.isFinite(owned?.[id])&&owned[id]>=n);
export function ageTwoQuestRows(context){
  const {empire,active}=context;
  const first=crown.find(q=>!empire.claims.includes(q.id));
  return Object.entries(AGE_TWO_QUESTS).flatMap(([group,list])=>list.map(quest=>{
    let status="in-progress";
    if(empire.claims.includes(quest.id))status="claimed";
    else if(group==="crown"&&quest!==first)status="locked";
    else if(quest.done?quest.done(context):covers(active?.resources,quest.cost)&&covers(active?.troops,quest.troops))status="ready";
    return {...quest,group,status};
  }));
}
export function ageTwoRewardLabel(quest){
  return [quest.prestige+" Prestige",
    ...(quest.scripts?[quest.scripts+" Builder’s Script"+(quest.scripts===1?"":"s")]:[]),
    ...(quest.medal?[quest.medal.count+" "+quest.medal.id[0].toUpperCase()+quest.medal.id.slice(1)+" Medal"]:[]),
    ...Object.entries(quest.resources??{}).map(([id,n])=>n.toLocaleString("en-US")+" "+id)].join(" · ");
}
// Only mutate detached drafts; the caller commits the whole campaign once.
export function applyAgeTwoQuest(id,context){
  const q=ageTwoQuestRows(context).find(row=>row.id===id);
  if(!q||q.status!=="ready")return null;
  const {active,empire}=context;
  for(const [key,n] of Object.entries(q.cost??{}))active.resources[key]=(Math.round(active.resources[key]*100)-n*100)/100;
  for(const [key,n] of Object.entries(q.troops??{}))active.troops[key]-=n;
  for(const [key,n] of Object.entries(q.resources??{})){
    const stock=active.resources[key];
    active.resources[key]=Math.max(stock,Math.min(stock+n,resourceCap(active,key)));
  }
  addPrestige(active,q.prestige);
  if(q.scripts)empire.builderScripts=Math.min(Number.MAX_SAFE_INTEGER,empire.builderScripts+q.scripts);
  if(q.medal)grantMedal(empire,q.medal.id,q.medal.count);
  empire.claims.push(q.id);
  return q;
}
