// Copy the active crop definition to the matching seed item at world load.
export function applySeedInfo(items,crops){
 for(const crop of Object.values(crops??{})){
  const seed=items[crop.id+"_seed"];
  if(seed)seed.growingInfo={days:crop.days,level:crop.level,seasons:[...crop.seasons]};
 }
}
export function seedGrowthText(item){
 const d=item?.growingInfo;if(!d)return "";
 return d.days+" in-game day"+(d.days===1?"":"s")+" (water daily)";
}
export function seedDescription(item){
 const d=item?.growingInfo;if(!d)return "";
 return "Growth time: "+seedGrowthText(item)+"\nFarming level: "+d.level+"\nSeasons: "+d.seasons.join(", ");
}
