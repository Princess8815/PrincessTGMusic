import {ACADEMY_VERSION,cityLevel} from "./axolotl-civilisation-city-plots.mjs";
// Fixed, original candidates; only player progress is stored.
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
export const HERO_MAX_XP = 25 * 49 ** 2;
export const heroLevel = xp => 1 + Math.floor(Math.sqrt(xp / 25));
export const innLevel=state=>Math.min(10,state.buildings?.tavern??0);
export const heroCapacity=state=>state.economyVersion>=ACADEMY_VERSION?Math.min(10,cityLevel(state,"feastingHall")):innLevel(state);
export const HERO_ATTRIBUTES=["politics","attack","intelligence"];
const heroThreshold=level=>25*(level-1)**2;
const isModern=state=>state.economyVersion>=ACADEMY_VERSION;
const startingLevel=(state,id)=>isModern(state)?
  Math.min(50,1+Math.max(0,innLevel(state)-1)*3+(HEROES[id].recruitLevel-1)%4):
  Math.min(HEROES[id].recruitLevel,innLevel(state)+2);

// A veteran has spent their early levels already. Stats are stable for each
// candidate, and a rookie can direct those levels into a single chosen stat.
function recruitPoints(id,level){
  const points={politics:0,attack:0,intelligence:0};
  const offset=(HEROES[id].recruitLevel-1)%HERO_ATTRIBUTES.length;
  for(let n=0;n<level-1;n++)points[HERO_ATTRIBUTES[(n+offset)%HERO_ATTRIBUTES.length]]++;
  return points;
}
export const canLeadArmy=(state,id)=>HERO_IDS.includes(id)&&!!state.heroes?.[id]&&state.heroes[id].role!=="mayor"&&state.expeditions?.march?.hero!==id;
export function heroCandidate(state,id) {
  const row=HEROES[id];
  if(!row)return null;
  const level=startingLevel(state,id);
  if(!isModern(state))return {...row,level};
  const assigned=recruitPoints(id,level);
  return {...row,level,assigned,politics:row.politics+assigned.politics,attack:row.attack+assigned.attack,intelligence:row.intelligence+assigned.intelligence};
}
export function heroHireRequirement(state,id){
  if(!HERO_IDS.includes(id)||state.heroes?.[id])return "Hero unavailable.";
  if(!innLevel(state))return "Build an Inn to recruit heroes.";
  const capacity=heroCapacity(state);
  if(!capacity&&state.economyVersion>=ACADEMY_VERSION)return "Build a Feasting Hall to add a hero slot.";
  if(Object.keys(state.heroes??{}).length>=capacity)return state.economyVersion>=ACADEMY_VERSION?
    "Feasting Hall full. "+(capacity<10?"Upgrade it for another slot.":"All 10 slots are occupied."):"Tavern full.";
  if(HEROES[id].recruitLevel>innLevel(state)+2)return "Requires Inn level "+(HEROES[id].recruitLevel-2)+".";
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
    const xp=Math.max(0,Math.min(HERO_MAX_XP,item.xp)), level=heroLevel(xp);
    const role=item.role==="mayor"&&Object.values(heroes).some(h=>h.role==="mayor")?"idle":item.role;
    // Old heroes retain all stats already earned. New heroes spend one point per earned level.
    const row={xp,role};
    if(Number.isInteger(item.baseLevel)&&item.baseLevel>=1&&item.baseLevel<=level){
      row.baseLevel=item.baseLevel;
      let remaining=level-row.baseLevel;
      row.points={};
      for(const key of HERO_ATTRIBUTES){
        row.points[key]=Number.isInteger(item.points?.[key])?Math.max(0,Math.min(remaining,item.points[key])):0;
        remaining-=row.points[key];
      }
    }
    heroes[id]=row;
  }
  return heroes;
}
export function hireHero(state,id) {
  if (!canHireHero(state,id)) return false;
  state.resources.gold = (Math.round(state.resources.gold * 100) - HEROES[id].gold * 100) / 100;
  const level=startingLevel(state,id);
  const modern=isModern(state);
  state.heroes[id] = {xp:heroThreshold(level),role:"idle",baseLevel:modern?1:level,
    points:modern?recruitPoints(id,level):{politics:0,attack:0,intelligence:0}};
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
  const attrs=Object.fromEntries(HERO_ATTRIBUTES.map(key=>[key,HEROES[id][key]+(row.baseLevel??level)-1+(row.points?.[key]??0)]));
  return {...row,...attrs,level,unspent:row.baseLevel?level-row.baseLevel-spent:0,nextXp:level<50?heroThreshold(level+1):null};
}
export function investHeroPoint(state,id,attribute) {
  const hero=heroStats(state,id);
  if(!hero?.unspent||!HERO_ATTRIBUTES.includes(attribute)||state.expeditions?.march?.hero===id)return false;
  state.heroes[id].points[attribute]++;
  return true;
}
export const mayorId = state=>HERO_IDS.find(id=>state.heroes?.[id]?.role==="mayor");
export function mayorStat(state,stat) {
  const id = mayorId(state);
  return id ? heroStats(state,id)[stat] : 0;
}
export const mayorTimeFactor = (state,stat) => 0.995 ** mayorStat(state,stat);
export function awardHeroBattleXp(state,id,defeated,won) {
  return awardHeroXp(state,id,12*defeated+(won?25:0));
}
export function awardHeroXp(state,id,xp) {
  if (!id||!state.heroes?.[id]) return 0;
  const hero=state.heroes[id], before=hero.xp;
  hero.xp=Math.min(HERO_MAX_XP,hero.xp+xp);
  return hero.xp-before;
}
