export const REPORT_TYPES=Object.freeze({
  trade:Object.freeze({label:"Trade",color:"green"}),
  attack:Object.freeze({label:"Your attacks",color:"yellow"}),
  defense:Object.freeze({label:"Enemy attacks",color:"red"}),
});
const KEYS=Object.keys(REPORT_TYPES);
const PREFIX="ptg:civilisation:reports:";
const MAX_REPORTS=100;
const initial=()=>({filters:Object.fromEntries(KEYS.map(key=>[key,true])),events:[]});
function clean(event){
  if(!event||!Object.hasOwn(REPORT_TYPES,event.type)||typeof event.id!=="string"||!event.id||event.id.length>180||
    !Number.isSafeInteger(event.at)||event.at<=0||event.at>8.64e15||typeof event.title!=="string"||!event.title.trim())return null;
  return {id:event.id,type:event.type,at:event.at,title:event.title.trim().slice(0,140),detail:typeof event.detail==="string"?event.detail.slice(0,360):"",read:event.read===true};
}
export function normalizeReportLog(raw){
  const log=initial();
  for(const key of KEYS)log.filters[key]=raw?.filters?.[key]!==false;
  const known=new Set();
  const rawEvents=Array.isArray(raw?.events)?raw.events.slice(0,MAX_REPORTS*2):[];
  for(const field of rawEvents){
    const event=clean(field);
    if(!event||known.has(event.id))continue;
    known.add(event.id);log.events.push(event);
  }
  log.events.sort((a,b)=>b.at-a.at);
  log.events.length=Math.min(log.events.length,MAX_REPORTS);
  return log;
}
export function unreadReports(log){
  const counts={trade:0,attack:0,defense:0};
  for(const event of log.events)if(!event.read)counts[event.type]++;
  return counts;
}
export function createReportLog({getStorage=()=>globalThis.localStorage,getScope}={}){
  let key,log;
  function snapshot(){
    let scope;
    try {scope=getScope?.();} catch { /* Anonymous scope if login is unavailable. */ }
    const next=PREFIX+encodeURIComponent(String(scope||"solo-device").slice(0,300));
    if(next!==key){key=next;reload();}
    return log;
  }
  function reload(){
    try {log=normalizeReportLog(JSON.parse(getStorage()?.getItem(key)??"null"));}
    catch {log=initial();}
  }
  function write(){
    try {getStorage()?.setItem(key,JSON.stringify(log));} catch { /* Session fallback. */ }
  }
  return {
    snapshot,
    observe(event){
      snapshot();
      const item=clean(event);
      if(!item||log.events.some(row=>row.id===item.id)||(log.events.length>=MAX_REPORTS&&log.events.at(-1).at>=item.at))return false;
      log.events=normalizeReportLog({events:[{...item,read:false},...log.events]}).events;
      write();return true;
    },
    filter(type,show){
      snapshot();
      if(!Object.hasOwn(REPORT_TYPES,type)||log.filters[type]===!!show)return false;
      log.filters[type]=!!show;write();return true;
    },
    markRead(id){
      snapshot();
      const event=log.events.find(row=>row.id===id);
      if(!event||event.read)return false;
      event.read=true;write();return true;
    },
    markVisibleRead(){
      snapshot();let changed=false;
      for(const event of log.events)if(log.filters[event.type]&&!event.read){event.read=true;changed=true;}
      if(changed)write();
      return changed;
    },
    onStorage(event){
      snapshot();
      if(event?.key!==key)return false;
      reload();return true;
    },
  };
}
export function battleReportEvent(battle,site,origin,outcomeDetail=""){
  if(!battle||!Number.isSafeInteger(battle.at)||battle.at<=0||!Number.isSafeInteger(battle.level))return null;
  const route=battle.route, from=route?route.fromX+","+route.fromY:origin?.x+","+origin?.y;
  const to=route?route.toX+","+route.toY:"level-"+battle.level;
  const result=battle.won?(battle.rounds?"Victory":"Loot run"):"Defeat";
  const where=site?.name??"Dungeon Level "+battle.level;
  return {id:"battle:"+battle.at+":"+from+":"+to,type:"attack",at:battle.at,title:result+" · "+where,detail:outcomeDetail};
}
