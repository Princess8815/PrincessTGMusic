export const VERSION=2, CHECKPOINT="arcadeCheckpoint";
export const COIN_TASKS=Object.freeze({
 till:["plant","water","villageIntro"],plant:["water","villageIntro"],water:["villageIntro"],
 introductions:["villageDone"],mine:["oreReturn"],smelt:["barReturn"],smith:["daggerReturn"],
 equip:["slimeIntro"],slime:["bronzeReward"],oldFin:["oldFinDone"],fish:["fishDone"],
 logs:["tinderbox"],fire:["cookIntro"],cook:["cookDone"],rangeLog:["shaftsIntro"],shafts:["arrowsIntro"],
 arrows:["rangedEquipment"],rangedEquip:["arcadeIntro"],arcade:["arcadeDone"]
});
export function awardTutorialCoins(game,state,stage){
 const claims=state.coinClaims??=[];
 if(claims.includes(stage)||!game.world?.items?.coin)return false;
 const before=game.inventory.count?.("coin")??0,delivered=safeTutorialReward(game,"coin",50);
 claims.push(stage);
 game.notify?.("Tutorial task complete: +50 Village Coins"+(delivered==="chest"?" (home reward chest)":(game.inventory.count?.("coin")??0)-before>=50?"":" (check your bank)")+".");
 return true;
}
export const MAGIC_INTRO="magicIntro", MAGIC_PRACTICE="magicPractice", MAGIC_RETURN="magicReturn", TUTORIAL_DONE="magicComplete";
export const TUTORIAL_MAGIC_STAGES=Object.freeze([MAGIC_INTRO,MAGIC_PRACTICE,MAGIC_RETURN]);
export const TUTORIAL_AIR_WAND="air_wand";
export const NOVICE_WIZARD_GEAR=Object.freeze([
 ["novice_wizard_hood","Hood","head"],["novice_wizard_robe","Robe","chest"],["novice_wizard_leggings","Leggings","legs"],["novice_wizard_gloves","Gloves","gloves"],["novice_wizard_boots","Boots","boots"]
]);
export const TUTORIAL_RUNES=Object.freeze(["rune_air","rune_fire","rune_earth","rune_water","rune_mind"]);
export const BRONZE_GEAR=["bronze_helmet","bronze_chestplate","bronze_leggings","bronze_gloves","bronze_boots","bronze_long_sword","bronze_shield"];
export const RANGED_GEAR=["wooden_short_bow","leather_helmet","leather_chestplate","leather_leggings","leather_gloves","leather_boots"];
export const OBJECTIVES={
 villageIntro:"Talk to Coralie about meeting the village.",introductions:"Introduce yourself to five different axolotls.",villageDone:"Return to Coralie.",
 smithIntro:"Speak to the blacksmith, Ember Flint.",mine:"Mine and collect one copper ore and one tin ore.",oreReturn:"Bring the copper and tin to the blacksmith.",
 smelt:"Use the smeltery to make one bronze bar from copper and tin.",barReturn:"Take your bronze bar to the blacksmith.",
 smith:"Use the anvil to smith a bronze dagger.",daggerReturn:"Show your bronze dagger to the blacksmith.",equip:"Equip and select your bronze dagger.",
 slimeIntro:"Speak to the blacksmith about fighting a slime.",slime:"Defeat one slime with your bronze dagger.",bronzeReward:"Return to the blacksmith.",
 oldFin:"Complete Fishermen's Lost Rod with Old Fin.",oldFinDone:"Meet Coralie outside. She’ll come over to talk about Old Fin’s rod.",fishIntro:"Learn to fish with Coralie.",fish:"Catch one fish with a rod.",
 fishDone:"Talk to Coralie about your catch.",logsIntro:"Talk to Puddleton about finding fuel.",logs:"Chop and collect a standard log.",tinderbox:"Return to Puddleton with the log.",
 fire:"Use a log in your inventory with a tinderbox to light a fire outside.",cookIntro:"Talk to Puddleton about cooking your fish.",cook:"Interact with a campfire and cook your tutorial fish.",
 cookDone:"Tell Puddleton how your first meal turned out.",ranged:"Talk to Puddleton about ranged combat.",rangeLog:"Chop and collect another standard log.",
 shaftsIntro:"Take the log back to Puddleton.",shafts:"Use Fletching to make one batch of arrow shafts.",arrowsIntro:"Talk to Puddleton for your arrow supplies.",
 arrows:"Craft 100 bronze arrows in Fletching.",rangedEquipment:"Return to Puddleton for your bow and leather armor.",
 rangedEquip:"Equip your shortbow, bronze arrows, and beginner leather armor.",arcadeIntro:"Talk to Puddleton about the arcade.",arcade:"Speak to the Range Master at the village arcade and finish one archery round. No minimum score.",
 arcadeDone:"Return to Puddleton after your arcade round.",
 [MAGIC_INTRO]:"Talk to Sorcerer Vey beside Puddleton in Willowfin.",
 [MAGIC_PRACTICE]:"Equip your Air Wand, assign Air Dust to Manual Spell in the Spellbook, draw the wand and cast once. No target needed.",
 [MAGIC_RETURN]:"Return to Vey to finish your lesson.",
 [TUTORIAL_DONE]:"Tutorial complete.",
 [CHECKPOINT]:"Willowfin training checkpoint reached. Your tutorial continues in a future update."
};
export const FARM_STAGES=["intro","marina","till","plant","water"];
const LESSON_STAGES=Object.keys(OBJECTIVES),ROD_LESSON_STAGES=new Set([...FARM_STAGES,...LESSON_STAGES.slice(0,LESSON_STAGES.indexOf("fishDone"))]);
export const fishingLessonNeedsRod=stage=>ROD_LESSON_STAGES.has(stage);
const OLD_STAGES=["aqualily","wood","fletch","fire","jump","melee","oldFin","fish","chapterBreak"];
const EARLY_STEPS=["bar","dagger","slime","shafts","fire","cooked","arcade","rangedEquipped"];
const AFTER_FIRST_LOG=[...TUTORIAL_MAGIC_STAGES,TUTORIAL_DONE,"tinderbox","fire","cookIntro","cook","cookDone","ranged","rangeLog","shaftsIntro","shafts","arrowsIntro","arrows","rangedEquipment","rangedEquip","arcadeIntro","arcade","arcadeDone",CHECKPOINT];
const FARM_LIST_LIMIT=5000;
const FARM_KEYS=/^\d{1,6},\d{1,6}$/;
const arr=(v,length,test)=>Array.isArray(v)?[...new Set(v.filter(test))].slice(0,length):[];
const stringId=x=>typeof x==="string"&&/^[a-z0-9_-]{1,90}$/i.test(x);
export function restoreOnboarding(raw){
 const original=raw?.stage,valid=FARM_STAGES.includes(original)||Object.hasOwn(OBJECTIVES,original)||OLD_STAGES.includes(original);
 const legacy=valid&&raw.version!==VERSION;
 const resetScanCredit=valid&&!legacy&&raw.farmActionCredit!==true&&["till","plant","water","villageIntro"].includes(original);
 const stage=!valid?"intro":resetScanCredit?"till":legacy&&OLD_STAGES.includes(original)?"villageIntro":original;
 const plotKey=x=>typeof x==="string"&&FARM_KEYS.test(x);
 const tilled=arr(raw?.tilled,FARM_LIST_LIMIT,plotKey);
 const tilledKeys=new Set(tilled),planted=arr(raw?.planted,FARM_LIST_LIMIT,x=>tilledKeys.has(x));
 const plantedKeys=new Set(planted),watered=arr(raw?.watered,4,x=>plantedKeys.has(x));
 return {version:VERSION,stage,houseSpawned:valid&&raw.houseSpawned===true,openingSeen:valid&&(raw.openingSeen===true||stage!=="intro"),reviewCreator:stage==="intro"&&raw?.reviewCreator===true,coralieGreeted:raw?.coralieGreeted===true,coralieBriefed:raw?.coralieBriefed===true||resetScanCredit,farmActionCredit:true,
  farmTaughtPlant:!resetScanCredit&&raw?.farmTaughtPlant===true,farmTaughtWater:!resetScanCredit&&raw?.farmTaughtWater===true,
  tilled:resetScanCredit?[]:tilled,planted:resetScanCredit?[]:planted,watered:resetScanCredit?[]:watered,met:arr(raw?.met,5,stringId),
  mined:arr(raw?.mined,2,x=>["copper_ore","tin_ore"].includes(x)),felled:raw?.felled===true,
  early:{...Object.fromEntries(EARLY_STEPS.map(id=>[id,raw?.early?.[id]===true])),logs:Math.min(2,Math.max(AFTER_FIRST_LOG.includes(stage)?1:0,Number.isInteger(raw?.early?.logs)?raw.early.logs:0))},
  craftedArrows:Number.isSafeInteger(raw?.craftedArrows)?Math.min(100,Math.max(0,raw.craftedArrows)):0,fish:stringId(raw?.fish)?raw.fish:null,
  magicKit:raw?.magicKit===true,magicPrize:raw?.magicPrize===true,
  coinClaims:arr(raw?.coinClaims,32,stringId),
  claims:arr(raw?.claims,8,x=>["seeds","bronze","tinder","knife","arrows","ranged","arcade","rod"].includes(x)),recovery:arr(raw?.recovery,8,x=>["tinderbox","knife","fishing_rod","arrow_materials","wild_seed","ranged_gear","air_wand"].includes(x))};
}
export function isIntroduction(npc){return Boolean(npc?.id&&npc.type==="npc"&&!npc.collected&&!npc.id.startsWith("tutorial-"));}
export function registerIntroduction(state,npc){
 if(state.stage!=="introductions"||!isIntroduction(npc)||state.met.includes(npc.id))return false;
 state.met.push(npc.id);return true;
}
export function creditTutorialArrows(state,quantity){
 if(!Number.isSafeInteger(quantity)||quantity<1)return false;
 state.craftedArrows=Math.min(100,state.craftedArrows+quantity);return state.craftedArrows===100;
}
export function selectTutorialFish(state,id,life,level){
 const fish=Object.values(life?.fish??{}).find(d=>d.raw===id);
 if(!fish||fish.cookLevel>level)return false;
 state.fish=id;return true;
}
export function deliverInventoryReward(g,id,n,bankOnly=false){
 if(!Object.hasOwn(g.world.items,id)||!Number.isSafeInteger(n)||n<1)throw Error("Invalid inventory reward: "+id);
 const bank=g.bank,stacks=bank?.stacks,owned=stacks?.[id]??0;
 const bankRoom=stacks&&(owned>0||Object.keys(stacks).length<bank.capacity)?Math.max(0,1e9-owned):0;
 const existing=g.dungeonRewards?.[id]??0;
 const plan=inventory=>{const bank=Math.min(n-inventory,bankRoom),chest=n-inventory-bank;if(!Number.isSafeInteger(existing+chest))throw Error("Home reward chest cannot store "+id);return {inventory,bank,chest};};
 let result=plan(bankOnly?0:Math.min(n,g.inventory.capacityFor?.(id)??n));
 // add is all-or-nothing; never reduce the amount saved unless it succeeded.
 if(result.inventory&&!g.inventory.add(id,result.inventory))result=plan(0);
 if(result.bank)stacks[id]=owned+result.bank;
 if(result.chest)(g.dungeonRewards??={})[id]=existing+result.chest;
 return result;
}
export function rewardOverflowHint(receipts){
 const destinations=[],bank=receipts.reduce((n,x)=>n+x.bank,0),home=receipts.reduce((n,x)=>n+x.chest,0);
 if(bank)destinations.push(bank+" to your bank");
 if(home)destinations.push(home+" to your Home Reward Chest at the farm");
 return destinations.length?" No room in your pack for everything. Sent "+destinations.join(" and ")+".":"";
}
export function safeTutorialReward(g,id,n,bankOnly=false){
 const delivery=deliverInventoryReward(g,id,n,bankOnly);
 return delivery.chest?"chest":bankOnly?"bank":"delivered";
}
