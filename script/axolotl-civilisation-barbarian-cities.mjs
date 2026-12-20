import {TECH_IDS,techMaxLevel} from "./axolotl-civilisation-tech.mjs?v=classic-parity-1";

// Classic Age I NPC scouting tables: https://w.atwiki.jp/evony/pages/49.html
const roster=[
 [50,40,30,10,8,1000,0,0,0,0],
 [50,45,40,30,25,1850,550,0,0,0],
 [200,160,65,40,60,2000,1000,650,0,0],
 [400,400,100,100,150,4500,1875,550,0,0],
 [750,1000,350,250,200,3750,1875,1250,750,0],
 [4000,1750,550,500,450,4250,1500,1500,950,400],
 [12000,3000,750,800,750,5600,2800,1850,1100,700],
 [15000,6750,4000,3000,2000,7200,3600,2400,1440,900],
 [60000,18000,2000,6750,2500,9000,4500,3000,1800,1125],
 [400000,0,0,0,0,11000,5500,3666,2200,1375],
];
const reserves=[
 [100000,20000,55000],[200000,30000,65000],[900000,75000,75000],[1600000,120000,300000],
 [3000000,180000,450000],[4000000,200000,600000],[4500000,500000,800000],
 [8000000,800000,1000000],[14000000,550000,1200000],[19000000,600000,1500000],
];
const labels=["Bramble Outpost","Crow Fen","Thornwatch","Slate Cross","Ashbridge","Redwater Hold","Blackreed Bastion","Stormgill Keep","Ironfen Citadel","Obsidian Crown"];
const keyed=(ids,values)=>Object.freeze(Object.fromEntries(ids.map((id,i)=>[id,values[i]])));
export const BARBARIAN_RESERVE_MS=8*60*60*1000;
export const BARBARIAN_DEFENSE_MS=60*60*1000;
export const BARBARIAN_RECOVERY_TICK_MS=6*60*1000;
export const NPC_LOYALTY_RECOVERY=3;
export function applyBarbarianSiege(loyalty){
 loyalty.value=Math.max(0,loyalty.value-(loyalty.value>50?3:2));
 loyalty.grievance=Math.min(100,loyalty.grievance+10);
 loyalty.seconds=0;
}
export const fullNpcResearch=(level)=>Object.freeze(Object.fromEntries(TECH_IDS.map(id=>[id,Math.min(level,techMaxLevel(id))])));
export const BARBARIAN_CITIES=Object.freeze(roster.map((row,i)=>{
 const level=i+1,[food,material,gold]=reserves[i];
 return Object.freeze({level,name:labels[i],description:"Barbarian City "+level+" · Classic Evony Age I garrison and stockpile.",
   troops:keyed(["warrior","pikeman","swordsman","archer","cavalry"],row.slice(0,5)),
   forts:keyed(["trap","abatis","archerTower","rollingLog","trebuchet"],row.slice(5)),
   tech:fullNpcResearch(level),wallHp:1000*level**2,land:0,
   loot:Object.freeze({food,wood:material,stone:material,iron:material,gold})});
}));
export const isBarbarian=tile=>tile?.kind==="barbarian";
