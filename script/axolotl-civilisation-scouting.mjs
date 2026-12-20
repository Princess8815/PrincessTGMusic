import {TROOPS,TROOP_MAX} from "./axolotl-civilisation-training.mjs";

export const RECONNAISSANCE_THRESHOLD_PERCENT=10;
export const MAX_INFORMATICS=10;
const ids=TROOPS.map(t=>t.id);
const rosterIds=new Set(ids);
const count=n=>Number.isSafeInteger(n)?Math.min(TROOP_MAX,Math.max(0,n)):0;
const research=n=>Number.isSafeInteger(n)?Math.max(0,Math.min(MAX_INFORMATICS,n)):0;

export function scoutOrderCount(roster,hero){
  if(hero||!roster||typeof roster!=="object"||Array.isArray(roster)||!Object.hasOwn(roster,"scout"))return 0;
  for(const [id,n] of Object.entries(roster)){
    if(!rosterIds.has(id)||!Number.isSafeInteger(n)||n<0||n>TROOP_MAX||(id!=="scout"&&n!==0))return 0;
  }
  return Number.isSafeInteger(roster.scout)&&roster.scout>0&&roster.scout<=TROOP_MAX?roster.scout:0;
}

function estimate(n,mode){
  if(n===TROOP_MAX)return {min:mode==="rough"?Math.floor(n/10):n-Math.ceil(n/100),max:n};
  if(mode==="rough"){
    const size=10**(String(n).length-1);
    return {min:size,max:Math.min(TROOP_MAX,10*size-1)};
  }
  const size=10**Math.max(0,String(n).length-2);
  // Even a tiny stack is reported as a range until Informatics 10.
  const step=Math.max(5,size),min=Math.max(1,Math.floor(n/step)*step);
  return {min,max:Math.min(TROOP_MAX,Math.max(4,Math.floor(n/step)*step+step-1))};
}

export function scoutingIntel(roster,informatics){
  const level=research(informatics);
  const mode=level>=10?"exact":level>=6?"estimate":level>=3?"rough":"presence";
  const troops=ids.flatMap(id=>{
    const n=count(roster?.[id]);
    if(!n)return [];
    if(mode==="presence")return [{id}];
    if(mode==="exact")return [{id,count:n}];
    return [{id,...estimate(n,mode)}];
  });
  return {level,mode,troops};
}

export function resolveScouting({attackers,defenders,attackerInformatics,defenderInformatics,hero}={}){
  const sent=scoutOrderCount(attackers,hero);
  if(!sent)return null;
  const defending=count(defenders?.scout);
  // A simultaneous scout clash: equally informed scouts trade one for one;
  // every Informatics level adds 5% effectiveness before whole-unit rounding.
  const attackPower=100+5*research(attackerInformatics), defensePower=100+5*research(defenderInformatics);
  const attackerLosses=Math.min(sent,Math.floor(defending*defensePower/attackPower));
  const defenderLosses=Math.min(defending,Math.floor(sent*attackPower/defensePower));
  const attackerSurvivors=sent-attackerLosses,defenderSurvivors=defending-defenderLosses;
  const disclosed=!defending||defenderLosses*100>=defending*RECONNAISSANCE_THRESHOLD_PERCENT;
  const intel=disclosed?scoutingIntel({...defenders,scout:defenderSurvivors},attackerInformatics):null;
  return {
    attackerSurvivors,defenderSurvivors,attackerLosses,defenderLosses,
    attackReport:{sent,lost:attackerLosses,survived:attackerSurvivors,disclosed,intel},
    defenseReport:attackerSurvivors?null:{sent,eliminated:attackerLosses,defending,lost:defenderLosses,survived:defenderSurvivors},
  };
}
