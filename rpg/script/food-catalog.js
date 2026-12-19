// Stable legacy IDs plus 250 method-specific fish and a new starter species.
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
const LEGACY_FISH=Object.fromEntries(variants.flatMap((prefix,tier)=>families.map(([family,...waterTypes],i)=>{
 const n=tier*families.length+i,level=1+Math.floor(n*119/249),name=prefix+" "+family,id=slug(name);
 // Moderate is included so every species has a possible habitat on the current world map.
 const d={name,raw:"raw_"+id,cooked:"cooked_"+id,level,xp:12+level*5,weight:Math.max(5,65-Math.floor(level/2)),difficulty:Math.min(10,1+Math.floor(level/12)),climates:[...climates],waterTypes:waterTypes.includes("Swamp")&&!waterTypes.includes("Pond")?[...waterTypes,"Pond"]:waterTypes,periods:[...periods],weather:[...weather],seasons:[...seasons],cookLevel:level,cookXp:10+level*4,burn:Math.min(75,18+Math.floor(level*.47)),heal:fishHealing(level),sellPrice:4+level*2};
 return [id,d];
})));
const methods=["net","rod","rod","fly","harpoon"];
const setups=[["worm_bait","small_hook","line_float"],["minnow_bait","barbed_hook","line_sinker"],["insect_bait","fine_hook","line_spinner"]];
const minLevels={net:5,rod:1,fly:15,harpoon:25};
const fishMethod=(d,method,level,extra={})=>({...d,method,level,cookLevel:level,xp:12+level*5,cookXp:10+level*4,heal:fishHealing(level),...extra});
const starter={name:"Pond Minnow",raw:"raw_pond_minnow",cooked:"cooked_pond_minnow",level:1,xp:12,weight:80,difficulty:1,climates:[...climates],waterTypes:["River","Stream","Pond","Lake"],periods:[...periods],weather:[...weather],seasons:[...seasons],cookLevel:1,cookXp:10,burn:18,heal:3,sellPrice:3,method:"rod",small:true};
const old=Object.entries(LEGACY_FISH).map(([id,d],i)=>{
 const method=/Minnow|Smelt|Herring|Sardine|Anchovy|Goby|Dace/.test(d.name)?"net":/Trout|Char|Whitefish|Crystalfin|Chub/.test(d.name)?"fly":/Swordfish|Marlin|Tuna|Sturgeon|Gar|Halibut/.test(d.name)?"harpoon":"rod";
 return [id,fishMethod(d,method,Math.max(minLevels[method],d.level),{small:method==="net",...(method==="rod"&&d.level>=12?{setup:setups[i%setups.length]}:{})})];
});
const prefixes=["Reed","Copper","Jade","Velvet","Obsidian"];
const suitable={net:["Minnow","Dace","Goby","Smelt","Herring","Sardine","Anchovy","Mullet","Loach","Killifish"],rod:families.map(f=>f[0]).filter(n=>!/Swordfish|Marlin|Tuna|Sturgeon|Gar|Halibut|Minnow|Sardine|Anchovy/.test(n)),fly:["Dace","Chub","Char","Whitefish","Bass","Perch","Sunfish","Dorado","Crystalfin","Moonfin"],harpoon:["Swordfish","Marlin","Tuna","Sturgeon","Gar","Halibut","Paddlefish","Cod","Snapper","Dragonfish"]};
const forms=["Spotted","Striped","Longfin","Golden","Crested"];
const newFish=prefixes.flatMap((prefix,tier)=>Array.from({length:50},(_,i)=>{
 const pool=suitable[methods[tier]],family=pool[i%pool.length],form=forms[Math.floor(i/pool.length)];
 const method=methods[tier],n=tier*50+i,level=Math.min(120,minLevels[method]+Math.floor(i* (120-minLevels[method])/49)),name=prefix+" "+form+" "+family,id=slug(name),base={...LEGACY_FISH[slug(variants[tier]+" "+family)],name,raw:"raw_"+id,cooked:"cooked_"+id,weight:Math.max(5,65-Math.floor(level/2)),difficulty:Math.min(10,1+Math.floor(level/12)),sellPrice:4+level*2,burn:Math.min(75,18+Math.floor(level*.47))};
 return [id,fishMethod(base,method,Math.max(method==="rod"?[5,10,15][(i+tier)%3]:1,level),{small:method==="net",...(method==="rod"?{setup:setups[(i+tier)%3]}:{})})];
}));
// A small group of advanced catches returns each year. Keep their existing habitats and gear;
 // each remains available through its whole season, not just a particular hour or date.
export const SEASONAL_FISH=Object.freeze({
 prismatic_moonfin:"Spring",velvet_golden_crystalfin:"Spring",
 prismatic_starfin:"Summer",obsidian_crested_marlin:"Summer",
 prismatic_ghostfin:"Autumn",obsidian_crested_sturgeon:"Autumn",
 astral_whitefish:"Winter",velvet_crested_char:"Winter"
});
export const EXTRA_FISH=Object.freeze(Object.fromEntries([...old,...newFish,["pond_minnow",starter]].map(([id,d])=>[
 id,Object.hasOwn(SEASONAL_FISH,id)?{...d,seasons:[SEASONAL_FISH[id]]}:d
])));
export const FISH_GEAR=Object.freeze({
 fishing_net:{name:"Fishing Net",method:"net",level:5,price:55,zoneWidth:33,netHealth:3},
 fine_fishing_net:{name:"Fine Fishing Net",method:"net",level:25,price:180,zoneWidth:46,netHealth:6},
 fly_fishing_rod:{name:"Fly Fishing Rod",method:"fly",level:15,price:125,zoneWidth:24},
 master_fly_rod:{name:"Master Fly Rod",method:"fly",level:45,price:420,zoneWidth:38},
 fishing_harpoon:{name:"Fishing Harpoon",method:"harpoon",level:25,price:180,zoneWidth:19},
 reinforced_harpoon:{name:"Reinforced Harpoon",method:"harpoon",level:50,price:450,zoneWidth:30}
});
export const FISH_ADDONS=Object.freeze({
 worm_bait:{name:"Worm Bait",kind:"bait",level:5,price:2,slow:.12},
 minnow_bait:{name:"Minnow Bait",kind:"bait",level:10,price:4,slow:.22},
 insect_bait:{name:"Insect Bait",kind:"bait",level:15,price:3,slow:.18},
 small_hook:{name:"Small Hook",kind:"hook",level:5,price:10,catchBoost:.12},
 barbed_hook:{name:"Barbed Hook",kind:"hook",level:10,price:25,catchBoost:.30},
 fine_hook:{name:"Fine Hook",kind:"hook",level:15,price:35,catchBoost:.20},
 line_float:{name:"Fishing Float",kind:"addon",level:5,price:15,width:5},
 line_sinker:{name:"Line Sinker",kind:"addon",level:10,price:30,width:8},
 line_spinner:{name:"Line Spinner",kind:"addon",level:15,price:45,width:12}
});
export function registerFishingGear(items,stock){
 if(items.feather)Object.assign(items.feather,{equipmentSlot:"fishing_bait",maxStack:9999,description:"Equip as fly-fishing bait, or use in arrow production."});
 for(const [id,d] of Object.entries(FISH_GEAR)){items[id]={name:d.name,category:"Tool",icon:d.method==="net"?"🥅":d.method==="harpoon"?"🔱":"🎣",toolType:"fishing_rod",equipmentSlot:"fishing_rod",fishingMethod:d.method,fishingLevel:d.level,zoneWidth:d.zoneWidth,...(d.netHealth?{netHealth:d.netHealth,description:"Net durability: "+d.netHealth+" HP per cast."}:{}),maxStack:1,source:"General Store"};stock[id]={price:d.price,stock:5};}
 for(const [id,d] of Object.entries(FISH_ADDONS)){items[id]={name:d.name,category:"Supply",icon:d.kind==="bait"?"🪱":d.kind==="hook"?"🪝":"🎣",equipmentSlot:"fishing_"+d.kind,maxStack:d.kind==="bait"?99:1,stackLimit:d.kind==="bait"?99:1,fishingLevel:d.level,description:"Fishing level "+d.level+" · "+d.kind,source:"General Store"};stock[id]={price:d.price,stock:d.kind==="bait"?100:10};}
}
const recipe=(id,name,level,stamina,ingredients,burn=20)=>{
 const base=mealHealing(level,ingredients),hot=/soup|stew|porridge/i.test(name),bites=/pie|platter|feast|rations/i.test(name)&&!hot?(level>=25?3:2):1;
 const heal=hot?Math.max(1,Math.ceil(base/3)):bites>1?Math.max(1,Math.ceil(base*.72)):base;
 return {id,name,cooked:id,cookLevel:level,cookXp:20+level*5,burn,heal,restoreStamina:stamina,ingredients:Object.entries(ingredients).map(([id,quantity])=>({id,quantity})),...(hot?{healOverTime:Math.max(1,Math.ceil(base*1.5/heal))}:bites>1?{bites}: {})};
};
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
 recipe("minnow_broth","Minnow Broth Soup",2,2,{raw_pond_minnow:2,carrot:1}),
 recipe("garden_hand_pie","Garden Hand Pie",7,3,{wheat:2,turnip:1,carrot:1}),
 ...Object.values(EXTRA_FISH).filter((_,i)=>i%25===0||i===249).map(d=>recipe("seasoned_"+d.cooked.slice(7),d.name+" Pepper Feast",Math.min(120,d.level+8),8+Math.floor(d.level/5),{[d.raw]:1,tomato:1,salt:1,ground_pepper:1},Math.min(85,d.burn+8))),
 ...Object.values(EXTRA_FISH).filter((_,i)=>i%12===0||i===249).map(d=>recipe("meal_"+d.cooked.slice(7),d.name+" Harvest Bowl",Math.min(120,d.level+3),3+Math.floor(d.level/7),{[d.raw]:1,carrot:1,wheat:1},Math.min(80,d.burn+5)))
]);
export const cookingIngredients=d=>d.ingredients??[{id:d.raw,quantity:1}];
export const cookingOutputs=d=>[{id:d.cooked,quantity:d.quantity??1},...(d.returns??[]),...(cookingIngredients(d).some(i=>i.id==="bucket_of_milk")?[{id:"bucket",quantity:cookingIngredients(d).find(i=>i.id==="bucket_of_milk").quantity}]:[])];
export function cookingQuantity(inventory,d){return Math.min(999,...cookingIngredients(d).map(i=>Math.floor(inventory.count(i.id)/i.quantity)));}
export function registerFoodItems(items){
 items.farm_egg??={name:"Farm Egg",category:"Material",icon:"🥚",maxStack:1,source:"Owned chickens"};
 for(const d of Object.values(EXTRA_FISH)){
  items[d.raw]={name:"Raw "+d.name,category:"Food",icon:"🐟",maxStack:1,source:"Fishing",sellPrice:d.sellPrice,description:"Fishing Lv "+d.level+" · "+d.method+(d.setup?" · "+d.setup.map(id=>FISH_ADDONS[id]?.name??id).join(" + "):d.method==="fly"?" · Feather":"")};
  items[d.cooked]={name:"Cooked "+d.name,category:"Food",icon:"🍽️",heal:d.heal,maxStack:1,source:"Cooking",sellPrice:d.sellPrice+3,description:"Cooking level "+d.cookLevel+" required."};
 }
 items.bucket_of_seawater={name:"Bucket of Seawater",category:"Supply",icon:"🪣",maxStack:1,source:"Ocean shore / fishing dock",description:"Evaporate at a campfire to obtain sea salt and recover the bucket."};
 items.salt={name:"Sea Salt",category:"Material",icon:"🧂",maxStack:99,stackLimit:99,source:"Evaporate seawater at a campfire or buy from general store",sellPrice:2};
 items.ground_pepper={name:"Ground Pepper",category:"Material",icon:"🌶️",maxStack:99,stackLimit:99,source:"Crush peppercorns in the cooking menu",sellPrice:4};
 for(const d of [...BASIC_COOKING,...MEAL_RECIPES]){
  const item={name:d.name,category:"Food",icon:d.name.includes("Soup")?"🥣":"🍲",heal:d.heal,restoreStamina:d.bites?Math.ceil(d.restoreStamina/d.bites):d.restoreStamina,maxStack:1,source:"Cooking",description:"Cooking level "+d.cookLevel+" required.",...(d.healOverTime?{healOverTime:d.healOverTime}:{}),...(d.bites?{bites:d.bites}: {})};
  items[d.cooked]=item;
  if(d.bites)for(let n=d.bites;n>1;n--){const id=n===d.bites?d.cooked:d.cooked+"_bites_"+n,next=d.cooked+"_bites_"+(n-1);items[id].nextBite=next;items[next]={...item,name:d.name+" ("+(n-1)+" bite"+(n===2?"":"s")+" left)",bites:n-1,nextBite:null,sellPrice:0};}
 }
}
