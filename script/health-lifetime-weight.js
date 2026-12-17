import {parseDay} from "./health-math.js";

export function recordedWeights(rows,today){
  const points=new Map();
  for(const row of rows){
    if(!parseDay(row?.date)||row.date>today)continue;
    const weight=Number(row.weightLb);
    if(Number.isFinite(weight)&&weight>0&&weight<=1500)points.set(row.date,{date:row.date,weightLb:weight});
    else points.delete(row.date);
  }
  return [...points.values()].sort((a,b)=>a.date.localeCompare(b.date));
}

export function weightPeriods(points,group="month"){
  const size=group==="year"?4:7;
  const groups=new Map();
  for(const point of points){
    const key=point.date.slice(0,size);
    const period=groups.get(key)||{key,firstDate:point.date,count:0,sum:0};
    period.count++;
    period.sum+=point.weightLb;
    groups.set(key,period);
  }
  return [...groups.values()].map(({key,firstDate,count,sum})=>({
    key,date:group==="year"?firstDate:key+"-01",count,weightLb:sum/count
  }));
}

export function weightSummary(points){
  if(!points.length)return null;
  const first=points[0],last=points.at(-1);
  return {first,last,count:points.length,change:last.weightLb-first.weightLb};
}

export async function readWeightPages(fetchPage,{pageSize=250,isCurrent=()=>true}={}){
  const weights=new Map();
  let cursor;
  while(isCurrent()){
    const page=await fetchPage(cursor,pageSize);
    if(!isCurrent())return null;
    for(const snap of page){
      const weight=snap.data().weightLb;
      if(parseDay(snap.id)&&typeof weight==="number"&&Number.isFinite(weight)&&weight>0&&weight<=1500)
        weights.set(snap.id,{date:snap.id,weightLb:weight});
    }
    if(page.length<pageSize)return weights;
    cursor=page.at(-1);
  }
  return null;
}

export function timeOnWeightChart(date){
  const [y,m,d]=date.split("-").map(Number);
  return Date.UTC(y,m-1,d)/86400000;
}
