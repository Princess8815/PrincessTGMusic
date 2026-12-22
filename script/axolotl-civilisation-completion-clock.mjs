// Only authoritative snapshots change the buildings/research. This gate asks
// for one immediate read at the selected city's actual deadline, coalesces
// simultaneous jobs, and waits after a stale/failed read before trying again.
export function createCompletionRefreshGate(){
  const attempts=new Map();
  function inspect(state,cityId,gameNow,monotonic,{paused=false,catchingUp=false,gameOver=false}={}){
    const jobs=["construction","research"].flatMap(kind=>{
      const job=state?.[kind];
      if(!Number.isSafeInteger(job?.finishesAt))return [];
      return [{key:[cityId,kind,job.id,job.plot,job.field,job.finishesAt].join(":"),at:job.finishesAt}];
    });
    const current=new Set(jobs.map(row=>row.key));
    for(const key of attempts.keys())if(!current.has(key))attempts.delete(key);
    const due=paused||catchingUp||gameOver?[]:jobs.filter(job=>job.at<=gameNow).map(job=>job.key);
    return {due,ready:due.some(key=>monotonic>=(attempts.get(key)?.nextAt??-Infinity))};
  }
  function begin(keys){
    for(const key of keys){
      const prior=attempts.get(key);
      attempts.set(key,{count:(prior?.count??0)+1,nextAt:Infinity});
    }
  }
  function finish(keys,monotonic){
    for(const key of keys){
      const record=attempts.get(key);
      if(record)record.nextAt=monotonic+1000*2**Math.min(3,record.count-1);
    }
  }
  return {inspect,begin,finish};
}
