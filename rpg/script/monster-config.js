import {validSpecials} from "./enemy-specials.js";
export const MONSTER_FIELDS={attack:["Attack",1,1000],strength:["Strength",1,1000],defense:["Defense",1,1000],maxHealth:["Health",1,10000],maxHit:["Base max hit",1,10000],cooldown:["Attack cooldown (ms)",300,60000],respawn:["Respawn (ms)",1000,600000],speed:["Movement speed (px/sec)",0,300],aggroRange:["Aggression range (px)",48,384]};
export const MONSTER_EQUIPMENT_FIELDS={equipmentAttack:"Equipment accuracy bonus",equipmentStrength:"Equipment damage bonus",equipmentDefense:"Equipment defense bonus",jumpDamage:"Boss slam damage",jumpWarning:"Boss slam warning (ms)",jumpCooldown:"Boss slam cooldown (ms)"};
export function equipmentBonus(monster,key){const n=monster?.[key];return Number.isInteger(n)&&n>=0&&n<=10000?n:0;}
export const APPEARANCES=["slime","beetle","spirit","rat","chicken","cow","golem","abyssal","knight","mole","bat"];
export function combatLevel(s){return Math.max(1,1+Math.floor(.30*(s.attack-1)+.30*(s.strength-1)+.25*(s.defense-1)+.15*Math.max(0,s.maxHealth-10)));}
export function playerCombatLevel(p){const alternative=Math.max(p.skills.ranged?.level??1,p.skills.magic?.level??1);return combatLevel({attack:Math.max(p.skills.attack.level,alternative),strength:Math.max(p.skills.strength.level,alternative),defense:p.skills.defense.level,maxHealth:p.stats.maxHealth});}
export function levelColor(enemy,player){const d=Math.max(-15,Math.min(15,enemy-player));return "hsl("+(60-d*4)+",85%,65%)";}
export function validMonster(id,s){return /^[a-z0-9_]{1,40}$/.test(id)&&s&&typeof s.name==="string"&&s.name.trim().length>0&&s.name.length<=40&&APPEARANCES.includes(s.appearance)&&/^#[0-9a-f]{6}$/i.test(s.color)&&typeof s.aggressive==="boolean"&&(s.lootTable===undefined||s.lootTable===""||typeof s.lootTable==="string"&&/^[a-z0-9_]{1,40}$/.test(s.lootTable))&&(s.specials===undefined||validSpecials(s.specials))&&Object.keys(MONSTER_EQUIPMENT_FIELDS).every(k=>s[k]===undefined||(Number.isInteger(s[k])&&s[k]>=0&&s[k]<=10000))&&Object.entries(MONSTER_FIELDS).every(([key,[,min,max]])=>Number.isInteger(s[key])&&s[key]>=min&&s[key]<=max);}
export async function readMonsterDefaults(){const r=await fetch(new URL("../json/monsters.json",import.meta.url));if(!r.ok)throw Error("Monster catalogue unavailable");return r.json();}
const pendingCollections=new Map();
export async function readRpgCollection(name){
 const [{db,auth},{collection,getDocsFromServer}]=await Promise.all([import("../../script/firebase.js"),import("https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js")]);
 const uid=auth.currentUser?.uid??"guest",key=uid+":"+name;
 let pending=pendingCollections.get(key);
 if(!pending){pending=getDocsFromServer(collection(db,name)).then(snap=>Object.fromEntries(snap.docs.map(d=>[d.id,d.data()])));pendingCollections.set(key,pending);}
 try{const value=await pending;if((auth.currentUser?.uid??"guest")!==uid)throw Error("Account changed");return structuredClone(value);}
 finally{if(pendingCollections.get(key)===pending)pendingCollections.delete(key);}
}
export async function optionalRpgCollection(name){let timer;try{return await Promise.race([readRpgCollection(name),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Settings timeout")),2500);})]);}catch(e){console.warn("Using bundled RPG settings:",name,e);return {};}finally{clearTimeout(timer);}}
export function mergeMonsters(defaults,overrides){const out={...defaults};for(const [id,v] of Object.entries(overrides))if(validMonster(id,v.stats))out[id]={...defaults[id],...v.stats};return out;}
export async function loadMonsters(strict=false){const [defaults,overrides]=await Promise.all([readMonsterDefaults(),strict?readRpgCollection("rpgMonsters"):optionalRpgCollection("rpgMonsters")]);return mergeMonsters(defaults,overrides);}
