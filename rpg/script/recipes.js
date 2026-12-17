import {arcanePortableRecipes,isArcanePortableRecipe,itemMembershipRestriction} from "./arcane-catalog.js";
import {arcaneCraftingUnlocked,essenceQuestStage,RUNE_STAGE,markFocusSpindleCrafted} from "./essence-quest.js";
import {FOCUS_SPINDLE,FOCUS_RECIPE} from "./rune-quest-items.js";
import {characterSkillUnlocked,skillUnlockMessage} from "./character-modes.js";
import {archeryRecipes,archeryRecipe} from "./archery.js";
export const PRODUCTION_SKILLS=["crafting","fletching","smithing","smelting"];
export function validRecipe(r,items,output){
 if(r===null)return true;
 return !!items[output]&&PRODUCTION_SKILLS.includes(r?.skill)&&Number.isInteger(r.level)&&r.level>=1&&r.level<=1000&&Number.isInteger(r.xp)&&r.xp>=0&&r.xp<=1000000&&Number.isInteger(r.quantity)&&r.quantity>=1&&r.quantity<=99&&Array.isArray(r.ingredients)&&r.ingredients.length>=1&&r.ingredients.length<=12&&r.ingredients.every(i=>i&&i.id!==output&&Object.hasOwn(items,i.id)&&Number.isInteger(i.quantity)&&i.quantity>=1&&i.quantity<=999)&&new Set(r.ingredients.map(i=>i.id)).size===r.ingredients.length&&Array.isArray(r.requires)&&r.requires.length<=6&&new Set(r.requires).size===r.requires.length&&r.requires.every(id=>id!==output&&Object.hasOwn(items,id)&&!r.ingredients.some(i=>i.id===id));
}
export function retiredGear(id,items){return items[id]?.status==="Legacy equipment";}
export function mergeRecipes(base,overrides,items){const out={...base};for(const [id,r] of Object.entries(overrides)){if(archeryRecipe(id)||isArcanePortableRecipe(id,items[id])||items[id]?.recipeLocked||items[id]?.arcaneType||items[id]?.arcaneRune||items[id]?.arcaneMembersOnly||!Object.hasOwn(items,id)||retiredGear(id,items)||!validRecipe(r,items,id))continue;if(r===null){delete out[id];continue;}
 const normalized=r.skill==="smithing"?{...r,ingredients:r.ingredients.filter(i=>i.id!=="wood"),requires:r.requires.filter(id=>id!=="wood")}:r;
 if(id==="bronze_dagger"&&base[id])out[id]={...base[id],xp:r.xp};
 else if(validRecipe(normalized,items,id))out[id]=normalized;}return out;}
import {seedBagRecipes} from "./seed-bags.js";
import {textileRecipes} from "./textile-workshops.js";
export async function loadRecipeDefaults(items={}){const r=await fetch(new URL("../json/recipes.json?v=bar-only-smithing",import.meta.url));if(!r.ok)throw Error("Recipes unavailable");const recipes=arcanePortableRecipes(seedBagRecipes(archeryRecipes(textileRecipes(await r.json()))),items);if(items[FOCUS_SPINDLE])recipes[FOCUS_SPINDLE]=FOCUS_RECIPE;return recipes;}
export async function readRecipeOverrides(){const [{db},{collection,getDocsFromServer}]=await Promise.all([import("../../script/firebase.js"),import("https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js")]);const snap=await getDocsFromServer(collection(db,"rpgRecipes"));return Object.fromEntries(snap.docs.map(d=>[d.id,d.data().recipe]));}
export async function loadRecipes(items){const base=await loadRecipeDefaults(items);let timer;try{return mergeRecipes(base,await Promise.race([readRecipeOverrides(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Recipe settings timeout")),2500);})]),items);}catch(e){console.warn("Default recipes in use",e);return base;}finally{clearTimeout(timer);}}
export function productionSkill(skill){return skill==="smelting"?"smithing":skill;}
export function recipeRestriction(game,r,station,id){
 const skill=productionSkill(r.skill);if(!characterSkillUnlocked(game,skill))return skillUnlockMessage(skill);
 const membership=[id,...r.ingredients.map(i=>i.id),...r.requires].map(id=>itemMembershipRestriction(game.world.items[id],game.player)).find(Boolean);if(membership)return membership;
 if(id===FOCUS_SPINDLE&&essenceQuestStage(game)!==RUNE_STAGE.FLETCH)return "Vey hasn’t asked you to make a spindle.";
 if(game.world.items[id]?.arcaneLocator&&!arcaneCraftingUnlocked(game))return "Complete The Missing Rune to craft locators.";
 const expected=r.skill==="smelting"?"forge":r.skill==="smithing"?"blacksmith":"portable";
 if(station!==expected)return "Use the correct station.";
 if(game.player.skills[skill].level<r.level)return skill[0].toUpperCase()+skill.slice(1)+" level "+r.level+" required.";
 for(const id of r.requires)if(game.inventory.count(id)<1&&!Object.values(game.player.equipment.slots).some(s=>s?.id===id))return "Requires "+game.world.items[id].name+".";
 for(const i of r.ingredients)if(game.inventory.count(i.id)<i.quantity)return "Not enough "+game.world.items[i.id].name+".";
 return "";
}
export function produce(game,id,station){
 const r=game.world.recipes[id];if(!r)return {ok:false,reason:"Recipe unavailable."};
 const reason=recipeRestriction(game,r,station,id);if(reason)return {ok:false,reason};
 if(!game.inventory.exchange(r.ingredients,[{id,quantity:r.quantity}]))return {ok:false,reason:"Not enough inventory space."};
 const gain=id===FOCUS_SPINDLE?markFocusSpindleCrafted(game):game.gainXp(productionSkill(r.skill),r.xp);game.tutorial?.made?.(id,r.quantity);return {ok:true,quantity:r.quantity,gain};
}
