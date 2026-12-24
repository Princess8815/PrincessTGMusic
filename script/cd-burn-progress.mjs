export function progressFromLog(job, previous=null) {
  if (!job) return {percent:0, errors:[], id:null, copy:null, phase:null};
  const log=String(job.log||'');
  const lastWrite=[...log.matchAll(/Wrote\s+(\d+(?:\.\d+)?)\s+of\s+(\d+(?:\.\d+)?)\s+MB\b/gi)].at(-1);
  const lastStart=[...log.matchAll(/PTG_DISC_START\s+(\d+)\s+(\d+)/g)].at(-1);
  const lastPhase=[...log.matchAll(/PTG_PHASE\s+(?:prepare|simulate|write|verify|reload)/g)].at(-1);
  const boundary=Math.max(lastStart?.index??-1,lastPhase && /(?:prepare|simulate|write|reload)$/.test(lastPhase[0]) ? lastPhase.index : -1);
  const writing=lastWrite && lastWrite.index>boundary;
  const lastVerified=[...log.matchAll(/Copy\s+(\d+)\s+of\s+(\d+)\s+verified\./g)].at(-1);
  const verified=lastVerified && lastVerified.index>Math.max(lastWrite?.index??-1,boundary);
  let percent=writing && Number(lastWrite[2])>0 ? Math.min(99,Math.max(0,Math.floor(100*Number(lastWrite[1])/Number(lastWrite[2])))) : 0;
  const copy=lastStart ? Number(lastStart[1]) : previous?.id===job.id ? previous.copy : null;
  const phase=lastPhase?.[0].split(" ")[1] ?? (previous?.id===job.id ? previous.phase : null);
  const sameStage=previous?.id===job.id && previous.copy===copy && previous.phase===phase;
  if (sameStage && !writing && !verified) percent=previous.percent;
  if (phase==="verify") percent=Math.max(percent,99);
  if (verified || job.exit===0 && !job.running) percent=100;
  const errors=[];
  for(const line of log.split(/\r?\n/)){
    const value=line.trim();
    if(!value || /^\+|^CategoryInfo\s*:|^FullyQualifiedErrorId\s*:|^At .*:\d+/i.test(value))continue;
    if(/^(?:ERROR|FATAL|WARNING)\s*:|^(?:Could not launch|cdrdao failed|Reloaded disc was not|Insert (?:a blank|CD-R)|Disc was written, but|Album exceeds|Disc capacity changed|Invalid (?:job|drive)|No blank compatible CD recognized|No compatible optical drive|Selected drive not found|Cannot (?:calculate|verify)|CD-Text (?:capability check failed|requires)|Audio preparation failed|Batch cancelled|Cancelled|Website confirmation timed out|Temporary cleanup incomplete)/i.test(value)) errors.push(value.slice(0,500));
  }
  if(!job.running && job.exit!==0 && !errors.length) errors.push('Recording stopped (exit '+(job.exit??'unknown')+'). Check the disc before retrying.');
  return {id:job.id,copy,phase,percent,errors:[...new Set(errors)].slice(-8)};
}
