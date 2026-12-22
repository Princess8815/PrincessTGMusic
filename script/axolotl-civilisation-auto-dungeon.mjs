import {DUNGEONS,dungeonStatus,marchCapacity} from "./axolotl-civilisation-expeditions.mjs?v=production-cap-1";
import {townHallLevel} from "./axolotl-civilisation-town-hall.mjs";
import {TROOP_BY_ID,TROOP_MAX} from "./axolotl-civilisation-training.mjs?v=production-cap-1";

export const AUTO_DUNGEON_INTERVAL_MS=5*60*1000;
const waiting=new Set(["march","restocking","rations"]);
const stopped=new Set(["troops","townHall","rally","locked"]);
const timestamp=n=>Number.isSafeInteger(n)&&n>=0&&n<=8.64e15;
function troopSelection(raw){
  if(!raw||typeof raw!=="object"||Array.isArray(raw))return null;
  const entries=Object.entries(raw);
  if(entries.length>Object.keys(TROOP_BY_ID).length||entries.some(([id,n])=>!Object.hasOwn(TROOP_BY_ID,id)||!Number.isSafeInteger(n)||n<0||n>TROOP_MAX))return null;
  const selected=entries.filter(([,n])=>n>0);
  return selected.length?Object.fromEntries(selected):null;
}
export function restoreAutoDungeon(raw){
  if(!raw||!Number.isSafeInteger(raw.level)||raw.level<1||raw.level>DUNGEONS.length||!timestamp(raw.nextAt))return null;
  const troops=troopSelection(raw.troops), {level,nextAt,status,reason}=raw;
  if(!troops||!(status==="active"||status==="waiting"&&waiting.has(reason)||status==="stopped"&&stopped.has(reason)))return null;
  return {level,troops,nextAt,status,...(status!=="active"?{reason}:{})};
}
const total=troops=>Object.values(troops).reduce((n,qty)=>n+qty,0);
export function createAutoDungeon(state,now,{level,troops}){
  const plan=restoreAutoDungeon({level,troops,nextAt:now+AUTO_DUNGEON_INTERVAL_MS,status:"active"});
  if(!plan||townHallLevel(state)<5||!dungeonStatus(state,plan.level,now).unlocked||total(plan.troops)>marchCapacity(state))return null;
  return plan;
}
export const autoDungeonDue=plan=>!plan||plan.status==="stopped"?Infinity:plan.nextAt;

// Caller controls the game clock, canonical target, competing marches, and the normal launch path.
export function advanceAutoDungeon(plan,state,now,{busy,ready,launch}){
  if(autoDungeonDue(plan)>now)return plan;
  const {level,troops}=plan;
  const update=(status,reason)=>({level,troops,nextAt:now+AUTO_DUNGEON_INTERVAL_MS,status,...(reason?{reason}:{})});
  if(townHallLevel(state)<5)return update("stopped","townHall");
  if(!dungeonStatus(state,level,now).unlocked)return update("stopped","locked");
  if(total(troops)>marchCapacity(state))return update("stopped","rally");
  if(busy||state.expeditions.march)return update("waiting","march");
  if(Object.entries(troops).some(([id,n])=>n>(state.troops[id]??0)))return update("stopped","troops");
  if(!ready)return update("waiting","restocking");
  return launch(level,troops)?update("active"):update("waiting","rations");
}
