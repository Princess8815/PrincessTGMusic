export const COMBAT_SKILLS=Object.freeze(["attack","strength","defense","health","ranged","magic","prayer"]);
export const SKILL_UNLOCK_COST=100;
export const ADVENTUROUS_BRONZE=Object.freeze(["bronze_helmet","bronze_chestplate","bronze_leggings","bronze_gloves","bronze_boots","bronze_long_sword","bronze_shield"]);
export function normalizeCharacterMode(raw){
 const difficulty=["easy","normal","hardcore"].includes(raw?.difficulty)?raw.difficulty:"normal";
 return {difficulty,iron:raw?.iron===true,traveler:raw?.traveler===true,adventurous:raw?.adventurous===true};
}
export const characterMode=game=>normalizeCharacterMode(game?.featureState?.characterMode);
export function modeXpMultiplier(raw){
 const {difficulty,iron,traveler,adventurous}=normalizeCharacterMode(raw);
 return Math.min(5,Math.max(.5,1+(difficulty==="easy"?-.5:difficulty==="hardcore"?1:0)+Number(iron)+Number(traveler)+Number(adventurous)));
}
export const modeLootMultiplier=raw=>1+(modeXpMultiplier(raw)-1)*.05;
export const canCharacterTrade=game=>!characterMode(game).iron;
export const canCharacterFastTravel=game=>!characterMode(game).traveler;
// The shared wallet currently has no trustworthy purchased/earned balance split.
export const canUsePurchasedStarCoins=game=>!characterMode(game).iron;
export function characterSkillUnlocked(game,id){
 return !characterMode(game).adventurous||COMBAT_SKILLS.includes(id)||Array.isArray(game.featureState?.unlockedSkills)&&game.featureState.unlockedSkills.includes(id);
}
export const skillUnlockMessage=id=>"Unlock "+id.replace(/^./,s=>s.toUpperCase())+" in the Skills menu for "+SKILL_UNLOCK_COST+" Village Coins.";
export function unlockCharacterSkill(game,id){
 const features=game?.featureState;
 if(!features||id!=="construction"&&!Object.hasOwn(game.player?.skills??{},id))return "Unknown skill.";
 if(characterSkillUnlocked(game,id))return "This skill is already unlocked.";
 if(game.inventory?.isBusy?.())return "Wait for the current save to finish.";
 if(!game.inventory?.exchange?.([{id:"coin",quantity:SKILL_UNLOCK_COST}],[]))return "Not enough Village Coins.";
 features.unlockedSkills=[...new Set([...(Array.isArray(features.unlockedSkills)?features.unlockedSkills:[]),id])];
 return "";
}
export function initializeAdventurousCharacter(game){
 const features=game?.featureState;
 if(!features||!characterMode(game).adventurous||features.adventurousStarterGiven)return false;
 const kit=ADVENTUROUS_BRONZE.map(id=>[id,game.world.items[id]?.equipmentSlot]);
 if(kit.some(([,slot])=>!slot)||!game.player?.equipment?.slots)return false;
 for(const [id,slot] of kit)game.player.equipment.slots[slot]={id,quantity:1};
 features.adventurousStarterGiven=true;
 game.tools?.refresh?.("sword");game.equipmentHUD?.render?.();
 return true;
}
