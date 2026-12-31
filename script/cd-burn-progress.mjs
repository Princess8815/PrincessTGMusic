export function progressFromLog(job, previous=null) {
  if (!job) return {percent:0, errors:[], id:null, copy:null, copies:null, phase:null, prepPercent:null, prepTotal:null, prepCompleted:0, prepRows:[], writtenMB:null, totalMB:null, verified:false, burnTrack:null, dryRun:false, finalizing:false};
  const log=String(job.log||'');
  const prior=previous?.id===job.id?previous:null;
  const lastStart=[...log.matchAll(/PTG_DISC_START\s+(\d+)\s+(\d+)/g)].at(-1);
  const lastPhase=[...log.matchAll(/PTG_PHASE\s+(prepare|simulate|write|verify|reload)/g)].at(-1);
  const copy=lastStart?Number(lastStart[1]):prior?.copy??null;
  const copies=lastStart?Number(lastStart[2]):prior?.copies??null;
  const phase=lastPhase&&lastPhase.index>(lastStart?.index??-1)?lastPhase[1]:lastStart?null:prior?.phase??null;
  const boundary=Math.max(lastStart?.index??-1,lastPhase?.index??-1);
  const lastWrite=[...log.matchAll(/Wrote\s+(\d+(?:\.\d+)?)\s+of\s+(\d+(?:\.\d+)?)\s+MB\b/gi)].at(-1);
  const lastVerified=[...log.matchAll(/Copy\s+(\d+)\s+of\s+(\d+)\s+verified\./g)].at(-1);
  const sameCopy=prior?.copy===copy;
  const verified=!!(lastVerified&&lastVerified.index>(lastStart?.index??-1)&&(!copy||Number(lastVerified[1])===copy))||!!(sameCopy&&prior?.verified);
  const dryRun=/Dry run passed:/i.test(log)||!!prior?.dryRun;
  const physicalWrite=(phase==="write"||(!lastStart&&!phase))&&lastWrite&&lastWrite.index>boundary&&Number(lastWrite[2])>0;
  let writtenMB=physicalWrite?Number(lastWrite[1]):sameCopy&&["write","verify","reload"].includes(phase)?prior?.writtenMB??null:null;
  let totalMB=physicalWrite?Number(lastWrite[2]):sameCopy&&["write","verify","reload"].includes(phase)?prior?.totalMB??null:null;
  let percent=physicalWrite?Math.min(100,Math.max(0,Math.floor(100*writtenMB/totalMB))):sameCopy&&phase==="write"&&prior?.phase==="write"?prior.percent:0;
  const lastFlush=[...log.matchAll(/Flushing cache\.{0,3}|Writing lead[- ]?out/gi)].at(-1);
  const writeFinished=[...log.matchAll(/Writing finished successfully\./gi)].at(-1);
  if(phase==="verify"||verified||(phase==="write"&&writeFinished&&writeFinished.index>boundary)||(!dryRun&&job.exit===0&&!job.running))percent=100;
  const finalizing=phase==="write"&&(percent===100||!!(lastFlush&&lastFlush.index>boundary)||!!(sameCopy&&prior?.finalizing));
  if(dryRun)percent=0;
  if(percent===100&&totalMB!==null)writtenMB=totalMB;
  // A track counts as completed only after the next track starts, it is copied from cache,
  // or preparation has completed. No invented byte progress during downloads/conversions.
  const albumCount=[...log.matchAll(/^Album: .* - (\d+) tracks\s*$/gmi)].at(-1);
  const prepCount=[...log.matchAll(/PTG_PREP_START\s+(\d+)/g)].at(-1);
  const prepTotal=prepCount?Number(prepCount[1]):albumCount?Number(albumCount[1]):prior?.prepTotal??null;
  const rows=new Map((prior?.prepRows??[]).map(x=>[x.index,{...x}]));
  let prepCompleted=prior?.prepCompleted??0;
  for(const m of log.matchAll(/^(?:Preparing\s+(\d+)\s*:\s*([^\r\n]+)|Using cached audio for track\s+(\d+)|PTG_PREP_TRACK\s+(\d+)\s+(\d+))(?:\r?$)/gmi)){
    const index=Number(m[1]??m[3]??m[4]);if(!Number.isSafeInteger(index)||index<1||index>99)continue;
    const current=rows.get(index)||{index,title:null,cached:false};
    if(m[2])current.title=m[2].trim();if(m[3])current.cached=true;rows.set(index,current);
    prepCompleted=Math.max(prepCompleted,m[1]?index-1:index);
  }
  const prepDone=!!(lastStart||["simulate","write","verify","reload"].includes(phase)||verified||dryRun||/Using permanently prepared album master|Permanent album master ready|PTG_PREP_DONE/i.test(log)||prior?.prepPercent===100);
  if(prepDone&&prepTotal!==null)prepCompleted=prepTotal;
  if(prepTotal!==null)prepCompleted=Math.min(prepCompleted,prepTotal);
  const prepPercent=prepDone?100:prepTotal>0?Math.min(100,Math.floor(100*prepCompleted/prepTotal)):null;
  const prepRows=[...rows.values()].sort((a,b)=>a.index-b.index).map(x=>({...x,state:x.cached?"cached":prepDone||x.index<=prepCompleted?"prepared":"preparing"}));
  const trackMatches=[...log.matchAll(/(?:Writing|Burning)\s+track\s+(\d+)/gi)];
  const track=trackMatches.at(-1);
  const burnTrack=phase==="write"&&track&&track.index>boundary?Number(track[1]):phase==="write"&&sameCopy?prior?.burnTrack??null:null;
  const errors=[];
  for(const line of log.split(/\r?\n/)){
    const value=line.trim();
    if(!value || /^\+|^CategoryInfo\s*:|^FullyQualifiedErrorId\s*:|^At .*:\d+/i.test(value))continue;
    if(/^(?:ERROR|FATAL|WARNING)\s*:|^(?:Could not launch|cdrdao failed|Reloaded disc was not|Insert (?:a blank|CD-R)|Disc was written, but|Album exceeds|Disc capacity changed|Invalid (?:job|drive)|No blank compatible CD recognized|No compatible optical drive|Selected drive not found|Cannot (?:calculate|verify)|CD-Text (?:capability check failed|requires)|Audio preparation failed|Batch cancelled|Cancelled|Website confirmation timed out|Temporary cleanup incomplete)/i.test(value)) errors.push(value.slice(0,500));
  }
  if(!job.running && job.exit!==0 && !errors.length) errors.push('Recording stopped (exit '+(job.exit??'unknown')+'). Check the disc before retrying.');
  return {id:job.id,copy,copies,phase,percent,prepPercent,prepTotal,prepCompleted,prepRows,writtenMB,totalMB,verified,burnTrack,dryRun,finalizing,errors:[...new Set(errors)].slice(-8)};
}
