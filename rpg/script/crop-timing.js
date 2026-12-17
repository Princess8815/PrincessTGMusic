// Crop time is real elapsed time, separate from the save's legacy farm calendar.
export const MOISTURE_POINT_MS=6000;
export const FULL_MOISTURE_MS=100*MOISTURE_POINT_MS;
export function cropDurationMs(def){
 if(!def)return 0;
 const level=Math.max(1,Math.min(1000,Math.trunc(def.level)||1)),days=Math.trunc(def.days)||1;
 // Watered-time requirement always rises by level; old days break ties within a level.
 return (45+(level-1)*10+Math.max(0,Math.min(9,days-1)))*1000;
}
export function cropDurationLabel(ms){
 const seconds=Math.max(0,Math.ceil(ms/1000)),minutes=Math.floor(seconds/60);
 return minutes?minutes+"m "+(seconds%60)+"s":seconds+"s";
}
export function hasCropTiming(plot){return Number.isSafeInteger(plot?.timedAtMs)&&plot.timedAtMs>=0;}
export function soilMoisture(plot,now,legacyDay){
 if(!plot||plot.dead)return 0;
 if(!hasCropTiming(plot))return Number.isInteger(legacyDay)&&plot.watered===legacyDay?100:0;
 return Math.max(0,Math.min(100,Math.ceil(((plot.wetUntilMs??0)-now)/MOISTURE_POINT_MS)));
}
export function migrateCropTiming(plot,def,now,legacyDay){
 if(hasCropTiming(plot))return;
 const percent=soilMoisture(plot,now,legacyDay);
 const duration=cropDurationMs(def),fraction=def?Math.min(1,Math.max(0,plot.growth??0)/def.days):0;
 plot.growthMs=Math.round(duration*fraction);
 plot.wetUntilMs=percent?now+FULL_MOISTURE_MS:0;
 plot.timedAtMs=now;
}
export function advanceCropTiming(plot,def,now,{legacyDay,irrigated=false,raining=false}={}){
 migrateCropTiming(plot,def,now,legacyDay);
 const before=Math.min(now,plot.timedAtMs);
 const duration=cropDurationMs(def),wetThrough=irrigated?now:Math.min(now,plot.wetUntilMs??0);
 if(def&&!plot.dead){
  plot.growthMs=Math.min(duration,Math.max(0,plot.growthMs??0)+Math.max(0,wetThrough-before));
  plot.growth=Math.floor((plot.growthMs/duration)*def.days);
 }
 plot.timedAtMs=now;
 if(!plot.dead&&(irrigated||raining))plot.wetUntilMs=now+FULL_MOISTURE_MS;
}
export function wetCropPlot(plot,def,now,legacyDay){
 advanceCropTiming(plot,def,now,{legacyDay});
 if(!plot.dead)plot.wetUntilMs=now+FULL_MOISTURE_MS;
}
export function seedCropPlot(plot,def,now,legacyDay){
 migrateCropTiming(plot,null,now,legacyDay);
 Object.assign(plot,{crop:def.id,growth:0,growthMs:0,timedAtMs:now,dead:false});
}
export function clearCropPlot(plot,now){
 Object.assign(plot,{crop:null,growth:0,growthMs:0,watered:-1,wetUntilMs:0,timedAtMs:now,dead:false});
}
export function readCropTiming(raw,def,now){
 if(!hasCropTiming(raw))return {};
 const bounded=(n,max)=>Number.isSafeInteger(n)?Math.max(0,Math.min(n,max)):0;
 return {timedAtMs:Math.min(now,raw.timedAtMs),growthMs:bounded(raw.growthMs,cropDurationMs(def)),
  wetUntilMs:bounded(raw.wetUntilMs,now+FULL_MOISTURE_MS)};
}
