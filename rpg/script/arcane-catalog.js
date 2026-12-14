export const ARCANE_SKILL="arcane_crafting";
export const ESSENCE="rune_essence";
export const LAW_RUNE=Object.freeze({id:"law",name:"Law",rune:"rune_law",color:"#eedca1",altar:"earth",level:18,xp:25,memberOnly:false});
export const ROD_OF_RUNECRAFTING="rod_of_runecrafting";
const catalogue=[
 // type, required Arcane Crafting level, rune XP, paired staff timber, colour, paid only
 ["air",1,9,"wood","#d8edff"],
 ["fire",5,12,"oak_log","#ff7255"],
 ["earth",10,15,"pine_log","#ba9068"],
 ["water",15,18,"birch_log","#56b6f4"],
 ["body",20,22,"willow_log","#e8b375"],
 ["flesh",25,26,"maple_log","#ffaab4"],
 ["mind",30,31,"cherry_log","#ffe295"],
 ["chaos",35,38,"dark_oak_log","#fa8e52"],
 ["cosmic",42,45,"crystal_log","#bda7f7"],
 ["astral",50,56,"frost_log","#8fe0f8",true],
 ["death",58,71,"ancient_log","#b9bed6"],
 ["blood",66,89,"blood_log","#ff6f8b",true],
 ["arcana",76,112,"magic_log","#cc9bff",true],
 ["axorune",88,142,"axolotl_log","#ff94d3",true],
];
export const ARCANE_RUNES=Object.freeze(Object.fromEntries(catalogue.map(([id,level,xp,log,color,memberOnly],index)=>[id,Object.freeze({
 id,level,xp,log,color,memberOnly:!!memberOnly,name:id[0].toUpperCase()+id.slice(1),rune:"rune_"+id,locator:"rune_locator_"+id,staffCost:4+Math.floor(index*.8)
})])));
const alternateAltars={golden_log:"cosmic"};
export const runeForLog=id=>Object.values(ARCANE_RUNES).find(r=>r.log===id)??ARCANE_RUNES[alternateAltars[id]]??ARCANE_RUNES.air;
export const isStaffLog=id=>id==="wood"||/_log$/.test(id);
export const plainStaffId=log=>log==="wood"?"wooden_staff":log.replace(/_log$/,"_staff");
export const attunedStaffId=log=>"attuned_"+plainStaffId(log);
const logName=(id,item)=>id==="wood"?"Wooden":item.name.replace(/ Log$/i,"");
export const arcaneStaffLogs=items=>Object.entries(items).filter(([id])=>isStaffLog(id));
export function itemMembershipRestriction(item,player) {
 return item?.arcaneMembersOnly===true&&player?.paidMembership!==true?"Paid membership required to obtain or use this item.":"";
}
export function registerArcaneItems(items){
 const logs=arcaneStaffLogs(items);
 items[ESSENCE]={name:"Rune Essence",icon:"◈",category:"Material",status:"Available",source:"Rune Essence Mine",description:"Unrefined essence. Each piece takes one inventory slot. Shape it at an altar to make runes.",maxStack:1,stackLimit:1,tradeable:false,recipeLocked:true};
 items[ROD_OF_RUNECRAFTING]={name:"Rod of Runecrafting (Incomplete)",icon:"✧",category:"Material",status:"Available",source:"Rune Essence Mine chest",description:"An incomplete, members-only component for future high-level staff crafting. It cannot be wielded yet.",maxStack:1,stackLimit:1,tradeable:false,recipeLocked:true,arcaneMembersOnly:true,memberOnly:true};
 for(const r of Object.values(ARCANE_RUNES)){
  const member=r.memberOnly?{arcaneMembersOnly:true,memberOnly:true,tradeable:false}:{};
  items[r.rune]={name:r.name+" Rune",icon:"◆",category:"Material",status:"Available",source:r.name+" Altar",tradeable:false,description:"A stackable rune used in Arcane Crafting.",maxStack:9999,stackLimit:9999,arcaneRune:r.id,...member};
  items[r.locator]={name:r.name+" Altar Locator",icon:"🧭",category:"Tool",status:"Available",source:"Portable Crafting",description:"Use outdoors to point toward the "+r.name+" Altar.",maxStack:1,stackLimit:1,tradeable:false,arcaneLocator:r.id,...member};
 }
 items[LAW_RUNE.rune]={name:"Law Rune",icon:"◇",category:"Material",status:"Available",source:"Earth Altar",description:"Shape rune essence at the Earth Altar with Arcane Crafting level 18. Used in teleportation spells.",maxStack:9999,stackLimit:9999,arcaneRune:LAW_RUNE.id,tradeable:false};
 for(const [log,item] of logs){
  const r=runeForLog(log),name=logName(log,item);
  const level=log==="golden_log"?45:r.level;
  const base={category:"Weapon",equipmentSlot:"sword",weaponClass:"staff",arcaneStaff:true,arcaneBaseDamage:1,status:"Available",tradeable:false,icon:"🪄",attackSpeed:5,attackLevel:1,rangedAttack:0,crushAttack:1,maxStack:1,stackLimit:1};
  items[plainStaffId(log)]={...base,name:name+" Staff",source:"Fletching",magicAttack:1,magicDamage:0,description:"A weak, unenchanted staff. Cast spells with runes, or use its free staff pulse. Upgrade it at the "+r.name+" Altar."};
  items[attunedStaffId(log)]={...base,name:name+" Staff · "+r.name+" attuned",source:r.name+" Altar",magicAttack:4+Math.floor(level*.23),magicDamage:1+Math.floor(level*.075),crushAttack:2+Math.floor(level*.08),arcaneBaseDamage:2+Math.floor(level*.065),attackSpeed:4,arcaneType:r.id,arcaneColor:r.color,arcaneLevel:level,requirements:{equip:{[ARCANE_SKILL]:level},use:{[ARCANE_SKILL]:level}},...(r.memberOnly?{arcaneMembersOnly:true,memberOnly:true,tradeable:false}:{}),description:"An attuned staff. Requires Arcane Crafting level "+level+" to equip and use."};
 }
 return items;
}
export function arcanePortableRecipes(recipes,items){
 for(const r of Object.values(ARCANE_RUNES)){
  const id=r.locator;
  if(items&&!items[id])continue;
  recipes[id]={skill:"crafting",level:1,xp:5,ingredients:[{id:"stone",quantity:1},{id:"stick",quantity:1}],quantity:1,requires:[]};
 }
 // Use the real item catalogue, including added logs when supplied at runtime.
 const logs=items?arcaneStaffLogs(items):[...new Set([...catalogue.map(t=>t[3]),...Object.keys(alternateAltars)])].map(id=>[id,null]);
 for(const [log] of logs){
  const r=runeForLog(log),level=log==="golden_log"?24:Math.max(1,Math.ceil(r.level*.55));
  recipes[plainStaffId(log)]={skill:"fletching",level,xp:7+Math.floor(level*.8),ingredients:[{id:log,quantity:1}],quantity:1,requires:["knife"]};
 }
 return recipes;
}
export const isArcanePortableRecipe=(id,item)=>!!item?.arcaneLocator||item?.arcaneStaff&&!item.arcaneType;
export function altarUpgrades(items,type){
 return Object.entries(items).filter(([,item])=>item.arcaneType===type).map(([id,item])=>({
  id,base:id.replace(/^attuned_/,""),level:item.arcaneLevel,xp:Math.max(15,Math.round(item.arcaneLevel*2.2)),cost:ARCANE_RUNES[type].staffCost
 })).sort((a,b)=>a.level-b.level);
}
