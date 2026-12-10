// Stable IDs and deterministic balance for 250 new aquatic species.
const families=[
 ["Minnow","River","Stream","Pond","Lake"],["Perch","Lake","Pond","River"],["Carp","Pond","Lake","River"],["Dace","River","Stream"],["Goby","Ocean","Stream"],["Smelt","Lake","Ocean"],["Bream","Lake","River"],["Sunfish","Pond","Lake"],["Chub","River","Stream"],["Mullet","Ocean"],["Catfish","Swamp","River","Lake"],["Pike","Lake","River"],["Bass","Lake","Pond","River"],["Herring","Ocean"],["Eel","Swamp","River","Ocean"],["Sardine","Ocean"],["Crappie","Lake","Pond"],["Loach","Stream","Swamp"],["Tench","Pond","Swamp"],["Mackerel","Ocean"],["Char","Lake","Stream"],["Whitefish","Lake","River"],["Flounder","Ocean"],["Gar","Swamp","River"],["Tilapia","Pond","Lake"],["Cod","Ocean"],["Sturgeon","River","Lake"],["Snapper","Ocean"],["Gourami","Swamp","Pond"],["Walleye","Lake","River"],["Barbel","River","Stream"],["Anchovy","Ocean"],["Killifish","Swamp","Pond"],["Swordfish","Ocean"],["Mudskipper","Swamp"],["Koi","Pond","Lake"],["Dorado","River"],["Tuna","Ocean"],["Lamprey","River","Stream"],["Halibut","Ocean"],["Bichir","Swamp","Lake"],["Archerfish","Swamp","River"],["Marlin","Ocean"],["Paddlefish","River","Lake"],["Dragonfish","Ocean","Swamp"],["Moonfin","Lake","Pond"],["Crystalfin","Stream","River"],["Starfin","Ocean","Lake"],["Ghostfin","Swamp","Pond"],["Celestial Koi","Lake","River","Stream","Pond","Ocean","Swamp"]
];
const variants=["Silver","Amber","Azure","Prismatic","Astral"];
const seasons=["Spring","Summer","Autumn","Winter"],weather=["Clear","Rain","Fog","Storm","Snow","Cloudy"],periods=["Morning","Noon","Night"],climates=["Moderate","Tropical","Arid","Mediterranean","Cold","Polar"];
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,"_");
// Balance against 120 unbuffed HP. Restore fixed HP, not a percentage of buffed maximum HP.
export const BASE_HEALTH_CAP=120;
const foodLevel=level=>Math.max(1,Math.min(120,Number(level)||1));
export function fishHealing(level){return 3+Math.round((foodLevel(level)-1)*21/119);}
export function mealHealing(level,ingredients){
 const ids=Object.keys(ingredients),n=ids.length;
 if(ids.includes("bucket_of_seawater")||ids.length===1&&ids[0]==="peppercorn")return 0;
 if(n===1&&["raw_beef","raw_chicken"].includes(ids[0]))return fishHealing(level);
 // Reward preparation and seasoning, without a huge early-game HP spike.
 const complexity=Math.min(3,Math.max(0,n-1)),seasoned=ids.includes("salt")&&ids.includes("ground_pepper")?1:0;
 return Math.min(36,4+Math.round((foodLevel(level)-1)*28/119)+complexity+seasoned);
}
export const EXTRA_FISH=Object.freeze(Object.fromEntries(variants.flatMap((prefix,tier)=>families.map(([family,...waterTypes],i)=>{
 const n=tier*families.length+i,level=1+Math.floor(n*119/249),name=prefix+" "+family,id=slug(name);
 // Moderate is included so every species has a possible habitat on the current world map.
 const d={name,raw:"raw_"+id,cooked:"cooked_"+id,level,xp:12+level*5,weight:Math.max(5,65-Math.floor(level/2)),difficulty:Math.min(10,1+Math.floor(level/12)),climates:[...climates],waterTypes:waterTypes.includes("Swamp")&&!waterTypes.includes("Pond")?[...waterTypes,"Pond"]:waterTypes,periods:[...periods],weather:[...weather],seasons:[...seasons],cookLevel:level,cookXp:10+level*4,burn:Math.min(75,18+Math.floor(level*.47)),heal:fishHealing(level),sellPrice:4+level*2};
 return [id,d];
}))));
const recipe=(id,name,level,stamina,ingredients,burn=20)=>({id,name,cooked:id,cookLevel:level,cookXp:20+level*5,burn,heal:mealHealing(level,ingredients),restoreStamina:stamina,ingredients:Object.entries(ingredients).map(([id,quantity])=>({id,quantity}))});
// Plain meat remains cookable for existing saves, but is not a prepared meal.
export const BASIC_COOKING=Object.freeze([
 recipe("cooked_chicken","Cooked Chicken",1,0,{raw_chicken:1}),
 recipe("cooked_beef","Cooked Beef",4,0,{raw_beef:1},24)
]);
export const SEASONING_RECIPES=Object.freeze([
 {...recipe("salt","Sea Salt",1,0,{bucket_of_seawater:1},0),quantity:3,returns:[{id:"bucket",quantity:1}],preparation:"Evaporate seawater"},
 {...recipe("ground_pepper","Ground Pepper",5,0,{peppercorn:1},0),quantity:2,preparation:"Crush dried peppercorns"}
]);
export const MEAL_RECIPES=Object.freeze([
 recipe("fried_egg","Fried Egg",1,1,{farm_egg:1}),
 recipe("roasted_turnip","Roasted Turnip",1,1,{turnip:1}),
 recipe("carrot_soup","Carrot Soup",3,2,{carrot:2}),
 recipe("oat_porridge","Oat Porridge",4,5,{oat:2,bucket_of_milk:1}),
 recipe("chicken_soup","Chicken Soup",6,3,{raw_chicken:1,carrot:1,turnip:1}),
 recipe("beef_stew","Beef Stew",10,4,{raw_beef:1,carrot:1,turnip:1}),
 recipe("tomato_omelette","Tomato Omelette",8,4,{farm_egg:2,tomato:1}),
 recipe("pumpkin_soup","Creamy Pumpkin Soup",12,6,{pumpkin:1,bucket_of_milk:1}),
 recipe("shrimp_skewers","Shrimp and Vegetable Skewers",8,3,{raw_shrimp:2,carrot:1}),
 recipe("trout_dinner","Herbed Trout Dinner",13,5,{raw_trout:1,carrot:1,tomato:1}),
 recipe("salmon_dinner","Salmon Dinner",18,6,{raw_salmon:1,turnip:1,tomato:1}),
 recipe("chicken_pie","Chicken Pie",20,5,{raw_chicken:2,wheat:2,carrot:1}),
 recipe("steak_pie","Steak Pie",25,6,{raw_beef:2,wheat:2,turnip:1}),
 recipe("farmhouse_breakfast","Farmhouse Breakfast",30,10,{farm_egg:2,raw_beef:1,oat:2}),
 recipe("harvest_platter","Harvest Platter",35,12,{pumpkin:1,carrot:2,tomato:2,turnip:2}),
 recipe("hearty_chicken_feast","Hearty Chicken Feast",40,10,{raw_chicken:3,wheat:2,pumpkin:1}),
 recipe("royal_beef_feast","Royal Beef Feast",50,14,{raw_beef:3,carrot:2,pumpkin:1}),
 recipe("salted_chicken","Salt-Roasted Chicken",8,2,{raw_chicken:1,salt:1}),
 recipe("pepper_steak","Pepper Steak",15,4,{raw_beef:1,ground_pepper:1,salt:1}),
 recipe("seasoned_salmon","Seasoned Salmon",22,7,{raw_salmon:1,salt:1,ground_pepper:1,tomato:1}),
 recipe("peppered_omelette","Peppered Garden Omelette",14,7,{farm_egg:2,tomato:1,ground_pepper:1,salt:1}),
 recipe("spiced_pumpkin_soup","Spiced Pumpkin Soup",18,10,{pumpkin:1,bucket_of_milk:1,salt:1,ground_pepper:1}),
 recipe("salted_shrimp_bowl","Salted Shrimp Bowl",12,5,{raw_shrimp:2,wheat:1,salt:1}),
 recipe("pepper_chicken_pie","Pepper Chicken Pie",32,10,{raw_chicken:2,wheat:2,carrot:1,ground_pepper:1,salt:1}),
 recipe("pepper_beef_stew","Peppercorn Beef Stew",42,12,{raw_beef:2,carrot:2,turnip:1,salt:1,ground_pepper:2}),
 recipe("royal_spiced_roast","Royal Spiced Roast",65,18,{raw_beef:3,pumpkin:1,wheat:2,salt:2,ground_pepper:2},38),
 recipe("adventurer_rations","Adventurer's Seasoned Rations",55,25,{raw_chicken:2,oat:2,salt:2,ground_pepper:1},32),
 ...Object.values(EXTRA_FISH).filter((_,i)=>i%25===0||i===249).map(d=>recipe("seasoned_"+d.cooked.slice(7),d.name+" Pepper Feast",Math.min(120,d.level+8),8+Math.floor(d.level/5),{[d.raw]:1,tomato:1,salt:1,ground_pepper:1},Math.min(85,d.burn+8))),
 ...Object.values(EXTRA_FISH).filter((_,i)=>i%12===0||i===249).map(d=>recipe("meal_"+d.cooked.slice(7),d.name+" Harvest Bowl",Math.min(120,d.level+3),3+Math.floor(d.level/7),{[d.raw]:1,carrot:1,wheat:1},Math.min(80,d.burn+5)))
]);
export const cookingIngredients=d=>d.ingredients??[{id:d.raw,quantity:1}];
export const cookingOutputs=d=>[{id:d.cooked,quantity:d.quantity??1},...(d.returns??[]),...(cookingIngredients(d).some(i=>i.id==="bucket_of_milk")?[{id:"bucket",quantity:cookingIngredients(d).find(i=>i.id==="bucket_of_milk").quantity}]:[])];
export function cookingQuantity(inventory,d){return Math.min(999,...cookingIngredients(d).map(i=>Math.floor(inventory.count(i.id)/i.quantity)));}
export function registerFoodItems(items){
 items.farm_egg??={name:"Farm Egg",category:"Material",icon:"🥚",maxStack:1,source:"Owned chickens"};
 for(const d of Object.values(EXTRA_FISH)){
  items[d.raw]={name:"Raw "+d.name,category:"Food",icon:"🐟",maxStack:1,source:"Fishing",sellPrice:d.sellPrice,description:"Fishing level "+d.level+" required."};
  items[d.cooked]={name:"Cooked "+d.name,category:"Food",icon:"🍽️",heal:d.heal,maxStack:1,source:"Cooking",sellPrice:d.sellPrice+3,description:"Cooking level "+d.cookLevel+" required."};
 }
 items.bucket_of_seawater={name:"Bucket of Seawater",category:"Supply",icon:"🪣",maxStack:1,source:"Ocean shore / fishing dock",description:"Evaporate at a campfire to obtain sea salt and recover the bucket."};
 items.salt={name:"Sea Salt",category:"Material",icon:"🧂",maxStack:99,stackLimit:99,source:"Evaporate seawater at a campfire or buy from general store",sellPrice:2};
 items.ground_pepper={name:"Ground Pepper",category:"Material",icon:"🌶️",maxStack:99,stackLimit:99,source:"Crush peppercorns in the cooking menu",sellPrice:4};
 for(const d of [...BASIC_COOKING,...MEAL_RECIPES])items[d.cooked]={name:d.name,category:"Food",icon:d.name.includes("Soup")?"🥣":"🍲",heal:d.heal,restoreStamina:d.restoreStamina,maxStack:1,source:"Cooking",description:"Cooking level "+d.cookLevel+" required."};
}
