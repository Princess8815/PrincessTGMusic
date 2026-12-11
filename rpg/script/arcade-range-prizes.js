import {ARROW_TIERS} from "./archery.js";
export const ARCADE_PACKS=[
 {id:"small_arrows",name:"Small Arrow Pack",cost:300,min:50,max:100,tiers:[0,4]},
 {id:"medium_arrows",name:"Medium Arrow Pack",cost:900,min:200,max:250,tiers:[4,9]},
 {id:"high_arrows",name:"High Arrow Pack",cost:2500,min:500,max:1000,tiers:[9,13]},
 {id:"food_pack",name:"Food Pack",cost:500,min:12,max:24}
];
export const BAT_GEAR=[["hood","head",450,2,3],["body","chest",1200,5,8],["chaps","legs",900,4,6],["vambraces","gloves",350,2,2],["boots","boots",350,1,2]];
export const EXTRA_PRIZES=[...BAT_GEAR.map(([name,slot,cost])=>["bat_leather_"+name,cost]),["furniture_dragon_statue",5000]];
export function registerRangePrizes(items){
 for(const [name,slot,cost,attack,defense] of BAT_GEAR){const id="bat_leather_"+name;items[id]={name:"Bat Leather "+name[0].toUpperCase()+name.slice(1),icon:"🦇",iconAsset:"assets/arcade/"+id+".svg",category:"Armor",equipmentSlot:slot,armorType:"ranged",rangedLevel:10,defenseLevel:1,attackLevel:1,strengthLevel:1,rangedAttack:attack,rangedDefense:defense,magicDefense:Math.max(1,Math.floor(defense/2)),stabDefense:Math.max(1,Math.floor(defense/2)),slashDefense:Math.max(1,Math.floor(defense/2)),crushDefense:Math.max(1,Math.floor(defense/2)),maxStack:1,stackLimit:1,description:"Ranged level 10. Light bat-leather armor from the arcade."};}
}
export function packContents(pack,items,random=Math.random){
 const pool=pack.tiers?ARROW_TIERS.slice(...pack.tiers).map(m=>m+"_arrow").filter(id=>items[id]?.category==="Ammo"):["cooked_shrimp","cooked_pond_minnow","cooked_chicken","cooked_beef","bread"].filter(id=>items[id]?.category==="Food"&&items[id].heal>0);
 if(!pool.length)return [];
 const qty=pack.min+Math.floor(random()*(pack.max-pack.min+1)),counts={};
 // Assorted arrows, randomized in small batches; food is individual portions.
 let left=qty;while(left>0){const n=pack.tiers?Math.min(left,5+Math.floor(random()*16)):1,id=pool[Math.floor(random()*pool.length)];counts[id]=(counts[id]??0)+n;left-=n;}
 return Object.entries(counts).map(([id,quantity])=>({id,quantity}));
}
