// Real elapsed time, including menus, measured from entry (or first tutorial dismissal) to final boss defeat.
export function formatClearTime(ms){
 if(!Number.isSafeInteger(ms)||ms<0)return "No record";
 const hundredths=Math.floor(ms/10),minutes=Math.floor(hundredths/6000),seconds=Math.floor(hundredths/100)%60,cs=hundredths%100;
 return minutes+":"+String(seconds).padStart(2,"0")+"."+String(cs).padStart(2,"0");
}
const recordKey=(game,id)=>id==="rat-cellar"?id+":"+ (game.ratRun?.mode??"easy"):id==="slime-dungeon"?id+":"+(game.slimeRun?.mode??"easy"):id==="mining-dungeon"?id+":"+(game.world.interiors[id].mode??"easy"):id;
export function dungeonRecord(game,id){return game.dungeonBestTimes?.[recordKey(game,id)]??((id==="rat-cellar"&&(game.ratRun?.mode??"easy")==="easy"||id==="slime-dungeon"&&(game.slimeRun?.mode??"easy")==="easy"||id==="mining-dungeon"&&(game.world.interiors[id].mode??"easy")==="medium")?game.dungeonBestTimes?.[id]:undefined);}
export function beginDungeonRun(game,id,now=performance.now()){game.dungeonRun={id,start:now};}
export function cancelDungeonRun(game){game.dungeonRun=null;}
export function finishDungeonRun(game,id,now){
 const run=game.dungeonRun;
 if(run?.id!==id||!Number.isFinite(run.start)||!Number.isFinite(now)||now<run.start)return null;
 const elapsed=Math.max(1,Math.floor(now-run.start));
 if(!Number.isSafeInteger(elapsed))return null;
 const records=game.dungeonBestTimes??={};
 const key=recordKey(game,id),old=dungeonRecord(game,id);
 const previous=Number.isSafeInteger(old)&&old>0?old:null;
 const newBest=previous===null||elapsed<previous;
 if(newBest||!records[key])records[key]=newBest?elapsed:previous;
 game.dungeonRun=null;
 return {elapsed,best:records[key],previous,newBest};
}
export function restoreDungeonTimes(raw,world){
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return {};
 return Object.fromEntries(Object.entries(raw).filter(([id,ms])=>(Object.hasOwn(world.interiors??{},id)&&(world.interiors[id].dungeon===true||["rat-cellar","slime-dungeon"].includes(id))||/^(rat-cellar|slime-dungeon|mining-dungeon):(easy|medium|hard)$/.test(id)&&Object.hasOwn(world.interiors??{},id.split(":")[0]))&&Number.isSafeInteger(ms)&&ms>0));
}
export function currentDungeonTime(game,id,now=performance.now()){
 const run=game.dungeonRun;return run?.id===id?Math.max(0,Math.floor(now-run.start)):null;
}
