import {ACADEMY_VERSION} from "./axolotl-civilisation-city-plots.mjs";
import {classicBuildGate} from "./axolotl-civilisation-build-requirements.mjs";
export const TOWN_VERSION=9;
export const TOWN_HALL_MAX=10;
export const FIELD_BUILDINGS=Object.freeze(["farm","woodcutter","quarry","ironMine"]);
export const PRODUCTION_RESOURCES=Object.freeze(["food","wood","stone","iron"]);
export const townHallLevel = state => Math.max(1,state.buildings?.townHall??1);
export const fieldsUsed = buildings => FIELD_BUILDINGS.reduce((total,id)=>total+(buildings?.[id]??0),0);
export const fieldsAllowed = state => 10+3*Math.min(TOWN_HALL_MAX,townHallLevel(state))+(state.economyVersion>=ACADEMY_VERSION?0:(state.legacyFields??0));
export const productionPercent = (state,id) => state.production?.[id]??100;
export function restoreProduction(raw){
  return Object.fromEntries(PRODUCTION_RESOURCES.map(id=>[id,Number.isInteger(raw?.[id])?Math.max(0,Math.min(100,raw[id])):100]));
}
export function setProduction(state,id,amount) {
  if(!PRODUCTION_RESOURCES.includes(id)||!Number.isInteger(amount)||amount<0||amount>100||amount===productionPercent(state,id))return false;
  state.production[id]=amount;
  state.economyVersion=Math.max(state.economyVersion,TOWN_VERSION);
  return true;
}
// Classic 2× material/time curve, scaled to this game's stock and clock.
export function hallQuote(level) {
  const factor=2**Math.min(TOWN_HALL_MAX-2,Math.max(0,level-1));
  return {costs:{wood:600*factor,stone:500*factor,food:40*factor,iron:20*factor},land:0,seconds:180*factor};
}
export function hallRequirements(state,scripts=0) {
  const next=townHallLevel(state)+1;
  if(next>TOWN_HALL_MAX)return ["Maximum level reached"];
  if(state.economyVersion>=ACADEMY_VERSION)return classicBuildGate(state,"townHall",next,scripts).missing;
  if(next===2)return [];
  if(next<5){
    const need=next-2;
    return (state.techLevels?.fortifications??0)<need?["Fortification "+need]:[];
  }
  return [
    ...((state.buildings?.quarry??0)<2 && !Object.values(state.fieldLevels?.quarry??{}).some(level=>level>=2)?["A Level 2 Quarry (or 2 Quarries)"]:[]),
    ...(!state.buildings?.workshop?["Workshop"]:[]),
    ...(next===10&&!state.expeditions?.stages?.[10]?.clears?["Builder’s Charter (clear Dungeon Level 10)"]:[]),
  ];
}
