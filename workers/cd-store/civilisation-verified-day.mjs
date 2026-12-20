export function verifiedTimeZone(value){
  if(typeof value!=="string"||value.length>64||!/^[A-Za-z0-9_+/-]+$/.test(value))return null;
  try{return new Intl.DateTimeFormat("en",{timeZone:value}).resolvedOptions().timeZone;}catch{return null;}
}
const formats=new Map();
export function verifiedLocalDay(at,timeZone="UTC"){
  let date=formats.get(timeZone);
  if(!date){
    date=new Intl.DateTimeFormat("en",{timeZone,year:"numeric",month:"2-digit",day:"2-digit"});
    if(formats.size>=64)formats.delete(formats.keys().next().value);
    formats.set(timeZone,date);
  }
  const parts=Object.fromEntries(date.formatToParts(at).map(({type,value})=>[type,value]));
  return [parts.year,parts.month,parts.day].join("-");
}
export function verifiedDayBoundary(from,until,timeZone){
  if(until<=from)return Infinity;
  const day=verifiedLocalDay(from,timeZone);
  if(day===verifiedLocalDay(until,timeZone))return Infinity;
  let lo=from,hi=until;
  while(hi-lo>1){const middle=lo+Math.floor((hi-lo)/2);if(verifiedLocalDay(middle,timeZone)===day)lo=middle;else hi=middle;}
  return hi;
}
