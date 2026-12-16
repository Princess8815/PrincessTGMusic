// Larger bags use the same plot pattern as the hoe and watering can.
export const SEED_BAG_TIERS=Object.freeze([
 {id:"leather_seed_bag",name:"Leather Seed Bag",leather:"leather",level:8,radius:6,color:0xa67751},
 {id:"green_dragon_seed_bag",name:"Green Dragon Seed Bag",leather:"green_dragon_leather",level:28,radius:9,color:0x54894c,price:180},
 {id:"blue_dragon_seed_bag",name:"Blue Dragon Seed Bag",leather:"blue_dragon_leather",level:45,radius:12,color:0x437fba,price:350},
 {id:"red_dragon_seed_bag",name:"Red Dragon Seed Bag",leather:"red_dragon_leather",level:62,radius:16,color:0xb9444f,price:600},
 {id:"black_dragon_seed_bag",name:"Black Dragon Seed Bag",leather:"black_dragon_leather",level:80,radius:20,color:0x454056,price:975},
 {id:"rainbow_seed_bag",name:"Rainbow Seed Bag",leather:"rainbow_leather",level:99,radius:30,color:0xab75c3,price:1600}
]);
export function registerSeedBagItems(items,stock){
 for(const tier of SEED_BAG_TIERS){
  if(tier.price&&!Object.hasOwn(items,tier.leather)){
   const name=tier.name.replace("Seed Bag","Leather");
   items[tier.leather]={name,category:"Material",icon:"🧵",maxStack:99,source:"General Store",status:"Available"};
   stock[tier.leather]={stock:6,price:tier.price};
  }
  items[tier.id]={...items[tier.id],name:tier.name,icon:"🌱",category:"Tool",equipmentSlot:"seed_bag",toolType:"seed_bag",radius:tier.radius,seedBagColor:tier.color,maxStack:1,source:"Crafting",status:"Equippable",description:"Plant up to "+tier.radius+" targeted tiles."};
 }
}
export function seedBagRecipes(base){
 for(const tier of SEED_BAG_TIERS)base[tier.id]={skill:"crafting",level:tier.level,xp:12+tier.level*3,quantity:1,requires:[],ingredients:[{id:tier.leather,quantity:2},{id:"thread",quantity:1}]};
 return base;
}
