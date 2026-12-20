import {TROOPS,TROOP_MAX,TROOP_BY_ID,troopStats} from "./axolotl-civilisation-training.mjs?v=classic-parity-1";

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

// Quantity bands recorded by Classic players (Guides For Evony, October 2009).
const bands=[[1,24,"Few"],[25,49,"Pack"],[50,99,"Lots"],[100,249,"Horde"],[250,499,"Throng"],[500,999,"Swarm"],
  [1000,2499,"Zounds"],[2500,4999,"Legion"],[5000,9999,"Bulk"],[10000,20_000_000,"Giga"]];
export const classicScoutBandUpper=band=>bands.find(([, ,label])=>label===band)?.[1]??0;
function classicScoutIntel(roster,level,details){
  const exact=level>=10;
  const troops=ids.flatMap(id=>{
    const n=Number.isSafeInteger(roster?.[id])?Math.min(20_000_000,Math.max(0,roster[id])):0;
    if(!n)return [];
    if(exact)return [{id,count:n}];
    const [min,max,band]=bands.find(([,hi])=>n<=hi);
    return [{id,min,max,band}];
  });
  const intel={level,mode:exact?"exact":"classic-bands",troops};
  if(level>=5&&Number.isSafeInteger(details?.wallHp)&&details.wallHp>0)intel.wallHp=details.wallHp;
  if(level>=5&&details?.forts)intel.fortifications=Object.entries(details.forts).flatMap(([id,n])=>{
    if(!Number.isSafeInteger(n)||n<=0)return [];
    if(exact)return [{id,count:n}];
    return [{id,band:bands.find(([,hi])=>n<=hi)?.[2]??"Giga"}];
  });
  if(level>=8&&details?.tech)intel.research=Object.fromEntries(Object.entries(details.tech).filter(([,n])=>Number.isSafeInteger(n)&&n>0));
  return intel;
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

export function resolveScouting({attackers,defenders,attackerInformatics,defenderInformatics,hero,classic=false,gatesOpen=true,valleyLevel=0,details,attackerTech={},defenderTech={},defenderHeroAttack=0}={}){
  const sent=scoutOrderCount(attackers,hero);
  if(!sent)return null;
  const defending=classic&&!gatesOpen?0:classic&&Number.isSafeInteger(defenders?.scout)?Math.min(20_000_000,Math.max(0,defenders.scout)):count(defenders?.scout);
  // Informatics reveals intelligence. In Classic rules the defending scouts'
  // military technology and defending hero affect the fight, not report skill.
  const power=(tech,hero=0)=>{
    const scout=troopStats({techLevels:tech},TROOP_BY_ID.scout);
    return Math.sqrt(scout.attack*(1+hero/100)*scout.hp*(1+scout.defense/100));
  };
  const attackPower=classic?power(attackerTech):100+5*research(attackerInformatics);
  const defensePower=classic?power(defenderTech,defenderHeroAttack):100+5*research(defenderInformatics);
  const attackerLosses=Math.min(sent,Math.floor(defending*defensePower/attackPower));
  const defenderLosses=Math.min(defending,Math.floor(sent*attackPower/defensePower));
  const attackerSurvivors=sent-attackerLosses,defenderSurvivors=defending-defenderLosses;
  const level=research(attackerInformatics);
  const surveyed={...defenders,scout:classic&&!gatesOpen?defenders?.scout:defenderSurvivors};
  // Classic's 10% rule belongs to combat reports, not to a wiped spy mission.
  const disclosed=classic?attackerSurvivors>0&&level>0&&(!valleyLevel||level>=valleyLevel&&sent>=10*valleyLevel):
    !defending||defenderLosses*100>=defending*RECONNAISSANCE_THRESHOLD_PERCENT;
  const intel=disclosed?(classic?classicScoutIntel(surveyed,level,details):scoutingIntel(surveyed,attackerInformatics)):null;
  return {
    attackerSurvivors,defenderSurvivors,attackerLosses,defenderLosses,
    attackReport:{sent,lost:attackerLosses,survived:attackerSurvivors,disclosed,intel},
    defenseReport:{sent,eliminated:attackerLosses,defending,lost:defenderLosses,survived:defenderSurvivors},
  };
}
