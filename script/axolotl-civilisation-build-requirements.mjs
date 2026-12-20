import {ACADEMY_VERSION,cityLevel} from "./axolotl-civilisation-city-plots.mjs";

export const BUILDER_SCRIPT="Builder’s Script";
export const builderScriptLabel=count=>count+" "+BUILDER_SCRIPT+(count===1?"":"s");
const FIELD_IDS=new Set(["farm","woodcutter","quarry","ironMine"]);
const CLASSIC_IDS=new Set(["townHall","walls","house","barracks","tavern","feastingHall","school","storehouse","marketplace",
  "rallyStation","workshop","forge","stable","beaconTower","embassy","reliefStation",...FIELD_IDS]);

// Classic Age I city works: contemporary server-88 Town Hall and Walls tables
// (w.atwiki.jp/evony/pages/45.html and /62.html) plus the period building guide
// (evonyguideage1.blogspot.com/p/items.html). Civilisation-only buildings keep
// their own progression, and no blanket "Town Hall = upgrade level" rule is added.
export function classicBuildGate(state,id,level,scripts=0){
  const missing=[];
  if((state.economyVersion??0)<ACADEMY_VERSION)return {missing,scriptCost:0};
  const quarryTwo=Object.values(state.fieldLevels?.quarry??{}).some(n=>n>=2);
  const masonry=()=>{
    if(!quarryTwo)missing.push("Quarry level 2");
    if(!(state.buildings?.workshop>0))missing.push("Workshop level 1");
  };
  if(id==="townHall"){
    if(level===3||level===4){const needed=level-2;if(cityLevel(state,"walls")<needed)missing.push("Walls level "+needed);}
    if(level>=5&&level<=10)masonry();
  }
  if(id==="walls")masonry();
  if(id==="house"&&state.classicHousing&&level>=3){
    const need=Math.min(10,level-1);
    if((state.buildings?.townHall??1)<need)missing.push("Town Hall level "+need);
  }
  if((id==="school"||id==="embassy")&&level===1&&(state.buildings?.townHall??1)<2)missing.push("Town Hall level 2");
  if(id==="barracks"&&level===1&&!(state.buildings?.rallyStation>0))missing.push("Rally Station level 1");
  if(id==="feastingHall"&&!(state.buildings?.tavern>0))missing.push("Inn level 1");
  // Period player notes require a Stable to build or upgrade a Relief Station; no higher matching Stable tier is verified.
  if(id==="reliefStation"&&level>=1&&!cityLevel(state,"stable"))missing.push("Stable level 1");
  const solo=state.classicHousing===true;
  const eligible=CLASSIC_IDS.has(id)||(solo&&id==="hospital");
  const scriptCost=eligible&&Number.isSafeInteger(level)&&level>0&&level%10===0&&(solo||level===10)?level/10:0;
  if(scriptCost&&!(scripts>=scriptCost))missing.push(builderScriptLabel(scriptCost)+(solo?" (from quests, the Star Coin shop, or a rare Level 10 Barbarian drop)":" (from Daily tasks at Town Hall 9+)"));
  return {missing,scriptCost};
}
