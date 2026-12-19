import {characterSkillUnlocked,unlockCharacterSkill,SKILL_UNLOCK_COST} from "./character-modes.js";
import {SkillGuidePanel} from "./skill-guide.js?v=staff-strike-1";
// XP is cumulative. Each next-level cost grows by 10% from the level 1 base.
export const BASE_XP=80;
export const XP_GROWTH=1.1;
export const SKILLS=[
  {
    "id": "attack",
    "name": "Attack",
    "icon": "⚔",
    "startLevel": 1
  },
  {
    "id": "strength",
    "name": "Strength",
    "icon": "💪",
    "startLevel": 1
  },
  {
    "id": "defense",
    "name": "Defense",
    "icon": "🛡",
    "startLevel": 1
  },
  {"id":"ranged","name":"Ranged","icon":"🏹","startLevel":1},
  {"id":"magic","name":"Magic","icon":"✦","startLevel":1},
  {
    "id": "health",
    "name": "Health",
    "icon": "♥",
    "startLevel": 10
  },
  {
    "id": "woodcutting",
    "name": "Woodcutting",
    "icon": "🪓",
    "startLevel": 1
  },
  {
    "id": "mining",
    "name": "Mining",
    "icon": "⛏",
    "startLevel": 1
  },
  {
    "id": "smithing",
    "name": "Smithing",
    "icon": "⚒",
    "startLevel": 1
  },
  {
    "id": "crafting",
    "name": "Crafting",
    "icon": "🧵",
    "startLevel": 1
  } ,
  {"id":"arcane_crafting","name":"Arcane Crafting","icon":"◈","startLevel":1},
  {"id":"fletching","name":"Fletching","icon":"🏹","startLevel":1},
  {"id":"fishing","name":"Fishing","icon":"🎣","startLevel":1},{"id":"cooking","name":"Cooking","icon":"🍳","startLevel":1},{"id":"firemaking","name":"Firemaking","icon":"🔥","startLevel":1},{"id":"farming","name":"Farming","icon":"🌱","startLevel":1}
];
export function defaultSkillSettings(){
  return Object.fromEntries(SKILLS.map(s=>[s.id,{startLevel:s.startLevel,baseXp:s.id==="arcane_crafting"?30:BASE_XP,growthPercent:s.id==="arcane_crafting"?5:10}]));
}
export function validSkillSettings(s){
  return Number.isInteger(s?.startLevel)&&s.startLevel>=1&&s.startLevel<=30
    &&Number.isInteger(s.baseXp)&&s.baseXp>=1&&s.baseXp<=100000
    &&Number.isInteger(s.growthPercent)&&s.growthPercent>=1&&s.growthPercent<=100;
}
export function mergeSkillSettings(overrides={}){
  const defaults=defaultSkillSettings();
  for(const id of Object.keys(defaults))if(validSkillSettings(overrides[id])){
    const {startLevel,baseXp,growthPercent}=overrides[id];
    defaults[id]={startLevel,baseXp:baseXp===100&&growthPercent===10?BASE_XP:baseXp,growthPercent};
  }
  return defaults;
}
const DEFAULT_CURVE={baseXp:BASE_XP,growthPercent:10};
// XP is arbitrary precision; levels remain ordinary safe integers for the
// combat, equipment and UI APIs. Cache exact cumulative thresholds per curve.
const SAFE_XP=BigInt(Number.MAX_SAFE_INTEGER),curves=new Map();
export function parseXp(value){
 if(typeof value==="bigint")return value>=0n?value:null;
 if(typeof value==="number")return Number.isSafeInteger(value)&&value>=0?BigInt(value):null;
 if(typeof value==="string"&&/^(0|[1-9][0-9]*)$/.test(value))return BigInt(value);
 return null;
}
export function encodeXp(value){const n=parseXp(value);if(n===null)throw Error("Invalid XP");return n<=SAFE_XP?Number(n):n.toString();}
export function formatXp(value){
 const n=parseXp(value);if(n===null)return "Invalid";
 const s=n.toString();if(s.length<=21)return n.toLocaleString();
 return s[0]+"."+s.slice(1,4)+"e+"+(s.length-1);
}
const gcd=(a,b)=>{while(b){const r=a%b;a=b;b=r;}return a;};
function curveCache(curve){
 const base=curve.baseXp,growth=curve.growthPercent,key=base+":"+growth;
 if(curves.has(key))return curves.get(key);
 const divisor=gcd(100+growth,100),c={base,growth,numerator:BigInt(base),denominator:1n,multiplier:BigInt((100+growth)/divisor),divisor:BigInt(100/divisor),totals:[0n,0n],legacy:true};
 curves.set(key,c);return c;
}
function extend(c){
 const level=c.totals.length-1,previous=c.totals[level];
 let cost=(c.numerator+c.denominator-1n)/c.denominator;
 // Preserve every threshold reachable under the former Number implementation.
 if(c.legacy){const old=Math.ceil(c.base*(1+c.growth/100)**(level-1)-1e-9);
 if(Number.isSafeInteger(old)&&previous+BigInt(old)<=SAFE_XP)cost=BigInt(old);else c.legacy=false;}
 c.totals.push(previous+cost);c.numerator*=c.multiplier;c.denominator*=c.divisor;
}
function ensure(c,level){while(c.totals.length<=level)extend(c);}
export function xpCost(level,curve=DEFAULT_CURVE){
 if(!Number.isSafeInteger(level)||level<1)return Infinity;
 const c=curveCache(curve);ensure(c,level+1);return c.totals[level+1]-c.totals[level];
}
export function xpForLevel(level,curve=DEFAULT_CURVE){
 if(!Number.isSafeInteger(level)||level<1)return Infinity;
 const c=curveCache(curve);ensure(c,level);return c.totals[level];
}
export function levelForXp(value,curve=DEFAULT_CURVE){
 const xp=parseXp(value);if(xp===null)return 1;
 const c=curveCache(curve);while(c.totals.at(-1)<=xp)extend(c);
 let lo=1,hi=c.totals.length-1;
 while(lo+1<hi){const mid=lo+Math.floor((hi-lo)/2);if(c.totals[mid]<=xp)lo=mid;else hi=mid;}
 return lo;
}
export function createSkills(settings=defaultSkillSettings()){
 const config=mergeSkillSettings(settings);
 return Object.fromEntries(SKILLS.map(s=>{const curve=config[s.id];return [s.id,{xp:xpForLevel(curve.startLevel,curve),level:curve.startLevel,curve}];}));
}
export function skillProgress(skill){
 const curve=skill.curve??DEFAULT_CURVE,xp=parseXp(skill.xp)??0n,level=levelForXp(xp,curve),start=xpForLevel(level,curve),next=xpForLevel(level+1,curve);
 return {level,totalXp:xp,nextLevelXp:next,remaining:next-xp,progress:xp-start,required:next-start};
}
export function progressFraction(p){return p.required>0n?Number(p.progress*1000000n/p.required)/1000000:0;}
export function awardXp(skills,id,amount){
 if(!Object.hasOwn(skills,id))return null;
 const gain=parseXp(amount),skill=skills[id],previous=parseXp(skill.xp);
 if(gain===null||gain<=0n||previous===null)return null;
 const before=skill.level;skill.xp=previous+gain;skill.level=levelForXp(skill.xp,skill.curve??DEFAULT_CURVE);
 return {id,amount,before,level:skill.level,leveledUp:skill.level>before};
}
const fmt=formatXp;
export class SkillsHUD{
  constructor(skills,extraSkills=()=>[],guideProvider=null,game=null){
    this.game=game;
    this.skills=skills;this.extraSkills=extraSkills;this.grid=document.getElementById("skills-grid");
    this.detail=document.getElementById("skill-detail");
    this.total=document.getElementById("skill-total-level");
    this.selected="health";this.guide=guideProvider?new SkillGuidePanel(this,guideProvider):null;this.render();
  }
  definitions(){return [...SKILLS,...this.extraSkills()];}
  progressFor(def){return skillProgress(def.skill??this.skills[def.id]);}
  showDetail(id){
    this.selected=id;
    const def=this.definitions().find(s=>s.id===id);if(!def)return;const p=this.progressFor(def);
    if(!characterSkillUnlocked(this.game,id)){
      this.detail.textContent=def.name+" is locked in Adventurous mode. ";
      const button=document.createElement("button");button.type="button";button.textContent="Unlock "+def.name+" ("+SKILL_UNLOCK_COST+" Village Coins)";
      button.onclick=()=>{const error=unlockCharacterSkill(this.game,id);if(error){this.game.notify(error);return;}this.game.notify(def.name+" unlocked.");this.render();void this.game.saves?.save?.();};this.detail.append(button);return;
    }
    this.detail.textContent=def.name+" · Level "+p.level+" · Total XP: "+fmt(p.totalXp)+" · XP to next level: "+fmt(p.remaining)+(def.locked?" · Members only · XP frozen; usable construction level 1":"");
  }
  render(){
    this.total.textContent="Total level: "+this.definitions().reduce((n,s)=>n+(characterSkillUnlocked(this.game,s.id)?this.progressFor(s).level:0),0);
    this.grid.replaceChildren(...this.definitions().map(def=>{
      const p=this.progressFor(def),button=document.createElement("button");
      button.type="button";button.className="skill-panel";button.dataset.skillId=def.id;
      const icon=document.createElement("span");icon.className="skill-icon";icon.textContent=def.icon;icon.setAttribute("aria-hidden","true");
      const unlocked=characterSkillUnlocked(this.game,def.id);
      const title=document.createElement("span");title.className="skill-name";title.textContent=def.name+(!unlocked?" · Locked":def.locked?" · Members only":"");
      const level=document.createElement("span");level.className="skill-level";level.textContent=unlocked?"Lv. "+p.level:"Locked";
      const progress=document.createElement("progress");progress.className="skill-progress";progress.max=1;progress.value=progressFraction(p);progress.setAttribute("aria-label",def.name+" level progress");
      const tip=document.createElement("span");tip.className="skill-tooltip";tip.textContent="Total XP: "+fmt(p.totalXp)+" · XP to next level: "+fmt(p.remaining)+(def.locked?" · Members only · XP frozen":"");
      button.title=tip.textContent;button.setAttribute("aria-label",def.name+", level "+p.level+", "+tip.textContent+(this.guide?", open skill guide":""));
      button.append(icon,title,level,progress,tip);
      for(const event of ["mouseenter","focus"])button.addEventListener(event,()=>this.showDetail(def.id));button.addEventListener("click",()=>{this.showDetail(def.id);if(unlocked)this.guide?.show(def.id);});
      return button;
    }));
    this.showDetail(this.selected);this.guide?.render();
  }
}
