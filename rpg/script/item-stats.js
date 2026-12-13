import {BOW_TIERS,LEGACY_BOW_TIERS,ARROW_TIERS} from "./archery.js";
import {armorDefaults} from "./combat-style-stats.js";
// Equipment balance is independent of production recipes. Strength is the
// actual harvesting power; combat strengthBonus is a separate bonus.
export const STAT_LABELS={strength:"Tool strength",zoneWidth:"Fishing green zone (%)",fishingLevel:"Fishing level required",capacity:"Capacity",radius:"Radius (tiles)",stabAttack:"Stab attack",slashAttack:"Slash attack",crushAttack:"Crush attack",magicAttack:"Magic attack",rangedAttack:"Ranged attack",stabDefense:"Stab defense",slashDefense:"Slash defense",crushDefense:"Crush defense",magicDefense:"Magic defense",rangedDefense:"Ranged defense",strengthBonus:"Melee strength bonus",rangedStrength:"Ranged strength bonus",magicDamage:"Magic damage bonus (%)",prayer:"Prayer bonus",attackSpeed:"Weapon cooldown (0.6 sec per tick)",attackLevel:"Attack level required",defenseLevel:"Defense level required",strengthLevel:"Strength level required",rangedLevel:"Ranged level required",bowRange:"Maximum bow range (tiles)"};
const attack=["stabAttack","slashAttack","crushAttack","magicAttack","rangedAttack"],defense=["stabDefense","slashDefense","crushDefense","magicDefense","rangedDefense"],bonuses=["strengthBonus","rangedStrength","magicDamage","prayer"];
export function statKeys(item){
 if(!item)return [];
 if(["hoe","watering_can"].includes(item.toolType))return ["capacity","radius"];
 if(item.toolType==="fishing_rod")return ["zoneWidth","fishingLevel"];
 if(item.toolType==="sword")return ["strength",...attack,...defense,...bonuses,"attackSpeed","attackLevel",...(item.weaponClass?["strengthLevel"]:[])];
 if(item.weaponClass==="bow")return [...attack,...defense,...bonuses,"attackSpeed","rangedLevel","bowRange"];
 if(item.category==="Weapon")return [...attack,...defense,...bonuses,"attackSpeed","attackLevel",...(item.weaponClass?["strengthLevel"]:[])];
 if(item.category==="Armor")return [...attack,...defense,...bonuses,"defenseLevel",...(item.rangedLevel!=null?["rangedLevel"]:[])];
 if(item.category==="Ammo")return ["rangedStrength","rangedAttack","rangedLevel"];
 if(item.category==="Tool")return ["strength"];
 return [];
}
export function statRange(key){
 if(key==="strength"||key==="capacity")return [1,100000];
 if(key==="radius")return [0,30];
 if(key==="zoneWidth")return [5,90];
 if(key==="fishingLevel"||key==="rangedLevel")return [1,1000];
 if(key==="bowRange")return [1,30];
 if(key==="attackSpeed")return [1,100];
 if(key==="attackLevel"||key==="defenseLevel"||key==="strengthLevel")return [1,1000];
 return [-10000,10000];
}
export function defaultStats(item){
 const t=item.tier??item.defense??1,armor=armorDefaults(item);
 return Object.fromEntries(statKeys(item).map(k=>[k,armor[k]??(Number.isInteger(item[k])?item[k]:k==="zoneWidth"?Math.min(90,20+t*4):k==="fishingLevel"?1:k==="capacity"?Math.max(1,t*5):k==="radius"?Math.max(1,Math.floor(t/2)):k==="strength"?Math.max(1,t):k==="attackSpeed"?4:k==="attackLevel"||k==="defenseLevel"||k==="strengthLevel"||k==="rangedLevel"?1:k==="bowRange"?10:k==="slashAttack"&&item.toolType==="sword"?t*2:k==="stabAttack"&&item.toolType==="sword"?t:k==="strengthBonus"&&item.toolType==="sword"?t:k==="rangedAttack"&&item.category==="Weapon"?t*2:k.endsWith("Defense")&&item.category==="Armor"&&k!=="magicDefense"?t:0)]));
}
export function validStats(item,stats){const keys=statKeys(item);return !!stats&&typeof stats==="object"&&!Array.isArray(stats)&&keys.length>0&&Object.keys(stats).length===keys.length&&keys.every(k=>{const [min,max]=statRange(k);return Number.isInteger(stats[k])&&stats[k]>=min&&stats[k]<=max;});}
export function mergeItemStats(items,overrides={}){
 return Object.fromEntries(Object.entries(items).map(([id,item])=>{let override=overrides[id];if(item.weaponClass==="bow"&&override&&typeof override==="object"&&!Array.isArray(override)){const keys=statKeys(item);override={...defaultStats(item),...Object.fromEntries(Object.entries(override).filter(([key])=>keys.includes(key)))};}if(item.weaponClass==="bow"&&override&&Number.isInteger(override.bowRange)){const tier=BOW_TIERS[id],legacy=LEGACY_BOW_TIERS[id],oldRange=tier?tier.range-(tier.kind==="long"?7:5):legacy?(id==="wooden_bow"?6:7):null;if(override.bowRange===oldRange||override.bowRange<10)override={...override,bowRange:Math.max(10,item.bowRange??10)};}if(item.category==="Ammo"&&override){override={...override,rangedLevel:override.rangedLevel??item.rangedLevel??1};const tier=ARROW_TIERS.indexOf(id.replace(/_arrow$/,""));if(tier>=0&&override.rangedStrength===tier+1)override={...override,rangedStrength:item.rangedStrength};}const merged={...item,...defaultStats(item),...(validStats(item,override)?override:{})};if(item.weaponClass==="bow")merged.description="Hold interact to draw; release to shoot. Full draw: "+merged.bowRange+" tiles.";if(["hoe","watering_can"].includes(item.toolType))delete merged.strength;return [id,merged];}));
}
export function statSummary(item){return statKeys(item).filter(k=>item[k]!==0||["radius","attackLevel","defenseLevel"].includes(k)).map(k=>(item.weaponClass==="bow"&&k==="rangedAttack"?"Bow accuracy":item.weaponClass==="bow"&&k==="rangedStrength"?"Bow power":item.weaponClass==="bow"&&k==="attackSpeed"?"Draw speed":item.category==="Ammo"&&k==="rangedStrength"?"Arrow damage":STAT_LABELS[k])+": "+item[k]).join(" · ");}
export async function readItemStatOverrides(){const [{db},{collection,getDocsFromServer}]=await Promise.all([import("../../script/firebase.js"),import("https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js")]);const snap=await getDocsFromServer(collection(db,"rpgItemStats"));return Object.fromEntries(snap.docs.map(d=>[d.id,d.data().stats]));}
export async function loadItemStats(items){let timer;try{return mergeItemStats(items,await Promise.race([readItemStatOverrides(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Item stats timeout")),2500);})]));}catch(e){console.warn("Using default item stats",e);return mergeItemStats(items);}finally{clearTimeout(timer);}}
