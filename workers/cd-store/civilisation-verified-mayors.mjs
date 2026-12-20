import {captureCityMayor,rescueMayors,mayorCaptureSummary,mayorPrisoners,releaseMayor,scheduleMayorRecruitment,advanceMayorCaptives,recruitCapturedMayor,restoreCapturedHero,returnRescuedHeroes,isMayorHeld} from "../../script/axolotl-civilisation-mayors.mjs";
import {heroCapacity,mayorId} from "../../script/axolotl-civilisation-heroes.mjs";
import {heroLoyalty,recordHeroLoyaltyRecruit} from "../../script/axolotl-civilisation-hero-loyalty.mjs";

const cityFor=(progress,id)=>progress.cities.find(city=>String(city.uid)===id);
const loyaltyFor=(progress,id)=>progress.heroLoyalty[id]??=(Object.create(null));
function returnHero(progress,row){
  const home=cityFor(progress,row.defender.id), capital=progress.cities[0];
  if(home&&restoreCapturedHero(row,home.state))return true;
  if(!capital||capital===home||!restoreCapturedHero(row,capital.state))return false;
  const previous=loyaltyFor(progress,row.defender.id)[row.mayor.id];
  if(previous)loyaltyFor(progress,capital.uid)[row.mayor.id]={...previous};
  return true;
}
export function applyVerifiedMayorBattle(progress,{at,kind,attacker,defender,defenderState,battle}){
  if(!battle.won)return [];
  const options={at,kind,attacker,defender,defenderState,mode:"solo",won:true,attackingSurvivors:battle.attackers,defendingSurvivors:battle.defenders,wallRemaining:battle.wallHp};
  const rescued=rescueMayors(progress,{...options,kind:"attack",returnHero:row=>returnHero(progress,row)});
  const officer=defenderState?mayorId(defenderState):null;
  const captive=captureCityMayor(progress,{...options,loyalty:officer?heroLoyalty(loyaltyFor(progress,defender.id),officer):undefined});
  return [...rescued,...(captive?[captive]:[])].map(row=>({label:"Mayor",value:mayorCaptureSummary(row)}));
}
export function verifiedMayorCommand(progress,action,id,at){
  const row=mayorPrisoners(progress).find(row=>row.id===id);
  if(row?.attacker.kind!=="player")return false;
  if(action==="releaseMayor")return !!releaseMayor(progress,id,at);
  const city=cityFor(progress,row.attacker.id);
  if(action!=="recruitMayor"||!city||!(city.state.buildings.tavern>0)||Object.keys(city.state.heroes).length>=heroCapacity(city.state))return false;
  return !!scheduleMayorRecruitment(progress,id,at);
}
export function advanceVerifiedMayors(progress,at){
  const added=advanceMayorCaptives(progress,at,row=>{
    const city=cityFor(progress,row.attacker.id);
    return city?recruitCapturedMayor(row,city.state,city.uid,{heroAllowed:id=>!isMayorHeld(progress,city.uid,id)}):null;
  });
  for(const row of added)recordHeroLoyaltyRecruit(loyaltyFor(progress,row.recruited.cityId),row.recruited.heroId,{captured:true});
  returnRescuedHeroes(progress,row=>returnHero(progress,row));
}
