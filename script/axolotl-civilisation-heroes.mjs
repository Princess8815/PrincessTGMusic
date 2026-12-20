import {ACADEMY_VERSION,cityLevel} from "./axolotl-civilisation-city-plots.mjs";
// Candidate identities and legacy stats stay fixed; modern recruits roll from these templates.
export const HEROES = Object.freeze({
  reed: Object.freeze({name:"Reed Hartgill", icon:"🛡️", politics:14, attack:34, intelligence:18, gold:20, recruitLevel:1}),
  lotus: Object.freeze({name:"Lotus Amberfin", icon:"👑", politics:34, attack:12, intelligence:21, gold:25, recruitLevel:3}),
  ink: Object.freeze({name:"Ink Moonwhisker", icon:"📚", politics:21, attack:15, intelligence:34, gold:25, recruitLevel:2}),
  pearl: Object.freeze({name:"Pearl Marshlight",icon:"🌙",politics:26,attack:19,intelligence:32,gold:30,recruitLevel:4}),
  fern: Object.freeze({name:"Fern Brookwatch",icon:"🌿",politics:32,attack:24,intelligence:17,gold:35,recruitLevel:5}),
  dusk: Object.freeze({name:"Dusk Riftfin",icon:"🗡️",politics:18,attack:37,intelligence:18,gold:40,recruitLevel:6}),
  moss: Object.freeze({name:"Moss Goldgill",icon:"🍃",politics:38,attack:19,intelligence:19,gold:45,recruitLevel:7}),
  rain: Object.freeze({name:"Rain Silverpool",icon:"💧",politics:29,attack:25,intelligence:31,gold:50,recruitLevel:8}),
  ember: Object.freeze({name:"Ember Flinttail",icon:"🔥",politics:18,attack:40,intelligence:22,gold:60,recruitLevel:9}),
  star: Object.freeze({name:"Star Moonreed",icon:"⭐",politics:25,attack:19,intelligence:41,gold:70,recruitLevel:10}),
});
export const HERO_IDS = Object.freeze(Object.keys(HEROES));
// This is storage precision, not a gameplay level cap.
export const HERO_XP_INTEGER_LIMIT = Number.MAX_SAFE_INTEGER;
export function heroLevel(xp) {
  const rank=Math.floor(Math.sqrt(xp/25));
  // Correct rounding at exact square thresholds even near the JS integer limit.
  return 1+(25*rank**2>xp?rank-1:25*(rank+1)**2<=xp?rank+1:rank);
}
export const innLevel=state=>Math.min(10,state.buildings?.tavern??0);
export const heroCapacity=state=>state.economyVersion>=ACADEMY_VERSION?Math.min(10,cityLevel(state,"feastingHall")):innLevel(state);
export const HERO_ATTRIBUTES=["politics","attack","intelligence"];
const heroThreshold=level=>25*(level-1)**2;
const isModern=state=>state.economyVersion>=ACADEMY_VERSION;
const startingLevel=(state,id)=>isModern(state)?
  1+Math.max(0,innLevel(state)-1)*3+(HEROES[id].recruitLevel-1)%4:
  Math.min(HEROES[id].recruitLevel,innLevel(state)+2);

function recruitSeed(scope,id){
  let seed=2166136261;
  for(const character of scope+":"+id)seed=Math.imul(seed^character.codePointAt(0),16777619);
  return seed>>>0;
}
// A stable gameplay roll per city/recruit: previewing or reloading never rerolls it.
function rollRecruit(id,seed,level){
  const draw=limit=>{
    seed=(seed+0x6D2B79F5)>>>0;
    let n=Math.imul(seed^(seed>>>15),seed|1);
    n^=n+Math.imul(n^(n>>>7),n|61);
    return Math.floor(((n^(n>>>14))>>>0)/4294967296*limit);
  };
  const base=Object.fromEntries(HERO_ATTRIBUTES.map(key=>[key,HEROES[id][key]+draw(17)-8]));
  const assigned={politics:0,attack:0,intelligence:0};
  for(let n=1;n<level;n++)assigned[HERO_ATTRIBUTES[draw(HERO_ATTRIBUTES.length)]]++;
  return {base,assigned};
}
export const canLeadArmy=(state,id)=>HERO_IDS.includes(id)&&!!state.heroes?.[id]&&state.heroes[id].role!=="mayor"&&state.expeditions?.march?.hero!==id;
export function heroCandidate(state,id,scope="") {
  const row=HEROES[id];
  if(!row)return null;
  const level=startingLevel(state,id);
  if(!isModern(state))return {...row,level,...Object.fromEntries(HERO_ATTRIBUTES.map(key=>[key,row[key]+level-1]))};
  const {base,assigned}=rollRecruit(id,recruitSeed(scope,id),level);
  return {name:row.name,icon:row.icon,gold:row.gold,level,
    ...Object.fromEntries(HERO_ATTRIBUTES.map(key=>[key,base[key]+assigned[key]]))};
}
export const INN_REFRESH_MS=5*60_000;
export function innRecruitChoices(state,at,scope="",excluded=()=>false){
  if(!innLevel(state))return [];
  const start=(recruitSeed(scope,"inn")+Math.floor(at/INN_REFRESH_MS)*3)%HERO_IDS.length;
  const ordered=HERO_IDS.slice(start).concat(HERO_IDS.slice(0,start));
  const available=id=>!state.heroes?.[id]&&!excluded(id);
  const waiting=ordered.slice(3).filter(available);
  return ordered.slice(0,3).map(id=>available(id)?id:waiting.shift()).filter(Boolean);
}
export function heroHireRequirement(state,id,{rotating=false}={}){
  if(!HERO_IDS.includes(id)||state.heroes?.[id])return "Hero unavailable.";
  if(!innLevel(state))return "Build an Inn to recruit heroes.";
  const capacity=heroCapacity(state);
  if(!capacity&&state.economyVersion>=ACADEMY_VERSION)return "Build a Feasting Hall to add a hero slot.";
  if(Object.keys(state.heroes??{}).length>=capacity)return state.economyVersion>=ACADEMY_VERSION?
    "Feasting Hall full. "+(capacity<10?"Upgrade it for another slot.":"All 10 slots are occupied."):"Tavern full.";
  if(!rotating&&HEROES[id].recruitLevel>innLevel(state)+2)return "Requires Inn level "+(HEROES[id].recruitLevel-2)+".";
  if(state.resources.gold<HEROES[id].gold)return "Need "+HEROES[id].gold+" gold to hire.";
  return "";
}
export const canHireHero=(state,id)=>!heroHireRequirement(state,id);
export function restoreHeroes(saved, tavern) {
  const heroes = {};
  if (!tavern) return heroes;
  const roles = ["idle","mayor","military"];
  for (const id of HERO_IDS) {
    const item = saved?.[id];
    if (!item || !Number.isSafeInteger(item.xp) || !roles.includes(item.role)) continue;
    const xp=Math.max(0,item.xp), level=heroLevel(xp);
    const role=item.role==="mayor"&&Object.values(heroes).some(h=>h.role==="mayor")?"idle":item.role;
    // Old heroes retain all stats already earned. New heroes spend one point per earned level.
    const row={xp,role};
    if(Number.isInteger(item.baseLevel)&&item.baseLevel>=1&&item.baseLevel<=level){
      row.baseLevel=item.baseLevel;
      if(row.baseLevel===1&&Number.isInteger(item.rollSeed)&&item.rollSeed>=0&&item.rollSeed<=0xffffffff)row.rollSeed=item.rollSeed;
      let remaining=level-row.baseLevel;
      row.points={};
      for(const key of HERO_ATTRIBUTES){
        row.points[key]=Number.isInteger(item.points?.[key])?Math.max(0,Math.min(remaining,item.points[key])):0;
        remaining-=row.points[key];
      }
    }
    if(!row.baseLevel){row.baseLevel=level;row.points={politics:0,attack:0,intelligence:0};}
    heroes[id]=row;
  }
  return heroes;
}
export function hireHero(state,id,scope="",options) {
  if (heroHireRequirement(state,id,options)) return false;
  state.resources.gold = (Math.round(state.resources.gold * 100) - HEROES[id].gold * 100) / 100;
  const level=startingLevel(state,id);
  const modern=isModern(state);
  const rollSeed=recruitSeed(scope,id);
  state.heroes[id] = {xp:heroThreshold(level),role:"idle",baseLevel:modern?1:level,
    points:modern?rollRecruit(id,rollSeed,level).assigned:{politics:0,attack:0,intelligence:0},
    ...(modern?{rollSeed}:{})};
  state.economyVersion=Math.max(state.economyVersion,10);
  return true;
}
export function assignHero(state,id,role) {
  if (!HERO_IDS.includes(id) || !["idle","mayor","military"].includes(role) || !state.heroes[id] ||
      state.heroes[id].role === role || state.expeditions?.march?.hero === id) return false;
  if (role==="mayor") for (const row of Object.values(state.heroes)) if(row.role==="mayor") row.role="idle";
  state.heroes[id].role=role;
  return true;
}
export function heroStats(state,id) {
  const row = state.heroes?.[id];
  if (!HERO_IDS.includes(id) || !row) return null;
  const level=heroLevel(row.xp);
  const spent=HERO_ATTRIBUTES.reduce((sum,key)=>sum+(row.points?.[key]??0),0);
  const base=row.rollSeed===undefined?HEROES[id]:rollRecruit(id,row.rollSeed,1).base;
  const attrs=Object.fromEntries(HERO_ATTRIBUTES.map(key=>[key,base[key]+(row.baseLevel??level)-1+(row.points?.[key]??0)]));
  const next=heroThreshold(level+1);
  return {...row,...attrs,level,unspent:row.baseLevel?level-row.baseLevel-spent:0,nextXp:Number.isSafeInteger(next)?next:null};
}
export function investHeroPoint(state,id,attribute) {
  const hero=heroStats(state,id);
  if(!hero?.unspent||!HERO_ATTRIBUTES.includes(attribute)||state.expeditions?.march?.hero===id)return false;
  state.heroes[id].points[attribute]++;
  return true;
}
export function reclaimableHeroPoints(state,id){
  if(!HERO_IDS.includes(id)||state.expeditions?.march?.hero===id)return 0;
  const row=state.heroes?.[id];
  return row?.baseLevel?HERO_ATTRIBUTES.reduce((sum,key)=>sum+(row.points?.[key]??0),0):0;
}
export function resetHeroPoints(state,id){
  const reclaimed=reclaimableHeroPoints(state,id);
  if(reclaimed)state.heroes[id].points={politics:0,attack:0,intelligence:0};
  return reclaimed;
}
export const mayorId = state=>HERO_IDS.find(id=>state.heroes?.[id]?.role==="mayor");
export function mayorStat(state,stat) {
  const id = mayorId(state);
  return id ? heroStats(state,id)[stat] : 0;
}
export const mayorTimeFactor = (state,stat) => 0.995 ** mayorStat(state,stat);
// Construction and research complete immediately once their adjusted timer
// is under one second. Extreme attributes can safely underflow to zero.
export const heroJobMillis = millis => millis < 1000 ? 0 : Math.round(millis);
export function awardHeroBattleXp(state,id,defeated,won) {
  return awardHeroXp(state,id,12*defeated+(won?25:0));
}
export function awardHeroXp(state,id,xp) {
  if (!id||!state.heroes?.[id]||!Number.isSafeInteger(xp)||xp<=0) return 0;
  const hero=state.heroes[id], before=hero.xp;
  if(!hero.baseLevel){hero.baseLevel=heroLevel(before);hero.points={politics:0,attack:0,intelligence:0};}
  hero.xp=before+Math.min(xp,HERO_XP_INTEGER_LIMIT-before);
  return hero.xp-before;
}
