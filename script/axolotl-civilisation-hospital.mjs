import {TROOPS,TROOP_BY_ID,TROOP_MAX} from "./axolotl-civilisation-training.mjs?v=classic-parity-1";
import {MAX_STORAGE} from "./axolotl-civilisation-storage.mjs?v=classic-parity-1";
export const HOSPITAL_VERSION=13;
export const BEDS_PER_LEVEL=100;
export const MAX_HONOR=1_000_000_000;
export const NPC_RECOVERY_PERCENT=10;
export const hospitalLevel=s=>s.buildings?.hospital??0;
export const hospitalBeds=s=>Math.min(Number.MAX_SAFE_INTEGER,hospitalLevel(s)*BEDS_PER_LEVEL);
export const hospitalOccupied=s=>Object.values(s.hospital?.wounded??{}).reduce((sum,n)=>sum+n,0);
export function hospitalQuote(level){
  const scale=1.055**Math.max(0,level);
  const units=n=>Math.min(MAX_STORAGE,Math.round(n*scale));
  return {costs:{wood:units(35),stone:units(25),iron:units(10)},land:level?0:1,seconds:Math.min(30*86400,Math.round(18*scale*10)/10)};
}
export function restoreHospital(raw,beds){
  const wounded={}; let space=beds;
  for(const {id} of [...TROOPS].reverse()){
    const n=raw?.wounded?.[id];
    if(Number.isSafeInteger(n)&&n>0&&space>0){wounded[id]=Math.min(TROOP_MAX,n,space);space-=wounded[id];}
  }
  const honor=Number.isSafeInteger(raw?.honor)?Math.min(MAX_HONOR,Math.max(0,raw.honor)):0;
  return {wounded,honor};
}
// NPC attacks have a fixed recovery rate. Relative Honor applies only to player battles.
export function recoveryPercent({pvp=false, ownHonor=0, opponentHonor=0, defending=false}={}){
  if(!pvp)return defending?20:NPC_RECOVERY_PERCENT;
  const own=Math.max(1,ownHonor), rival=Math.max(1,opponentHonor);
  return Math.min(50,Math.max(10,Math.round(30+20*Math.log2(rival/own))));
}
const value = roster => Object.entries(roster??{}).reduce((sum,[id,n])=>{
  const troop=Object.hasOwn(TROOP_BY_ID,id)?TROOP_BY_ID[id]:null;
  return sum+(troop&&Number.isSafeInteger(n)&&n>0 ? n*Object.values(troop.cost).reduce((a,b)=>a+b,0):0);
},0);
export function honorDelta({pvp=false, won=false, defending=false, lost={}, defeated={}}={}){
  if(!pvp)return 0;
  const change=Math.trunc((value(defeated)-value(lost))/100);
  return change>0&&!won&&!defending?0:change;
}
export function applyBattleHonor(state,battle){
  if(!battle.pvp)return 0;
  const before=state.hospital.honor;
  state.hospital.honor=Math.max(0,Math.min(MAX_HONOR,before+honorDelta(battle)));
  if(state.hospital.honor!==before)state.economyVersion=Math.max(state.economyVersion,HOSPITAL_VERSION);
  return state.hospital.honor-before;
}
export function splitCasualties(state,casualties,percent=NPC_RECOVERY_PERCENT){
  const wounded={}, losses={...casualties};let spaces=Math.max(0,hospitalBeds(state)-hospitalOccupied(state));
  // When beds are scarce, reserve them for the hardest types to replace.
  for(const {id} of [...TROOPS].reverse()){
    const n=Math.min(spaces,Math.floor((losses[id]??0)*percent/100));
    if(n>0){wounded[id]=n;losses[id]-=n;spaces-=n;if(!losses[id])delete losses[id];}
  }
  return {wounded,losses};
}
export function admitWounded(state,wounded){
  let available=Math.max(0,hospitalBeds(state)-hospitalOccupied(state));
  const overflow={};
  for(const {id} of [...TROOPS].reverse()){
    const n=wounded?.[id]??0, held=state.hospital.wounded[id]??0;
    const add=Math.min(n,available,TROOP_MAX-held);
    if(add>0){state.hospital.wounded[id]=held+add;available-=add;}
    if(add<n)overflow[id]=n-add;
  }
  if(Object.keys(state.hospital.wounded).length)state.economyVersion=Math.max(state.economyVersion,HOSPITAL_VERSION);
  return overflow;
}
function headroom(state,id){
  const queued=Object.values(state.training??{}).reduce((sum,job)=>sum+(job.id===id?job.count:0),0);
  const returning=state.expeditions?.march?.troops?.[id]??0;
  return Math.max(0,TROOP_MAX-state.troops[id]-queued-returning);
}
export const healGoldPerTroop=id=>Object.hasOwn(TROOP_BY_ID,id)?TROOP_BY_ID[id].barracks*2:0;
export function healingQuote(state,id,count) {
  const cost=healGoldPerTroop(id), patients=cost?(state.hospital?.wounded?.[id]??0):0;
  const available=patients?Math.min(patients,headroom(state,id)):0;
  const affordable=Math.min(available,cost?Math.floor(state.resources.gold/cost):0);
  const valid=Number.isSafeInteger(count)&&count>0&&count<=affordable;
  return {patients,available,affordable,cost:valid?count*cost:0,valid};
}
export function healTroops(state,id,count){
  const q=healingQuote(state,id,count);
  if(!q.valid)return false;
  state.resources.gold=(Math.round(state.resources.gold*100)-q.cost*100)/100;
  return restoreHealedTroops(state,id,count);
}
// Private shop stock authorizes this separate gold-free route.
export function healTroopsWithMedkit(state,id,count){
  if(!Number.isSafeInteger(count)||count<=0||count>healingQuote(state,id,count).available)return false;
  return restoreHealedTroops(state,id,count);
}
function restoreHealedTroops(state,id,count){
  state.troops[id]+=count;
  state.hospital.wounded[id]-=count;
  if(!state.hospital.wounded[id])delete state.hospital.wounded[id];
  return true;
}
