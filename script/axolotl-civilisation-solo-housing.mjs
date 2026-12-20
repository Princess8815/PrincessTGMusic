// Apply only to an already hydrated, device-local Solo campaign city.
// Legacy/cloud saves retain their original building types and capacity rules.
const RETIRED=new Set(["hut","bigHouse","mansion","castle"]);
const SAFE_LIMIT=Number.MAX_SAFE_INTEGER;
export const MAX_SOLO_MATERIALIZED_PLOTS=4096;
const count=value=>Number.isSafeInteger(value)&&value>0?value:0;
const plus=(a,b)=>Math.min(SAFE_LIMIT,a+b);
export const isRemovedSoloHousing=id=>RETIRED.has(id);
export function soloHouseCapacity(level){
 return Math.min(SAFE_LIMIT,50*count(level)*(count(level)+1));
}
export function migrateSoloHousing(state){
 const city=state?.city;
 if(!city)return state;
 const base=city.base??{},lots=city.lots??{},housing=city.housing??{},buildings=state.buildings??{};
 const oldOrder=state.construction,retiredOrder=isRemovedSoloHousing(oldOrder?.id);
 // restoreCity inserts base keys in catalog order. Explicit lots override the
 // implicit lot at the same index. Do not reorder those ranges during migration.
 const ranges=Object.entries(base),affectedBase=ranges.some(([id,n])=>isRemovedSoloHousing(id)&&count(n));
 const legacyCount=[state.huts,buildings.bigHouse,housing.mansion,housing.castle].reduce((sum,n)=>plus(sum,count(n)),0);
 const affectedLots=Object.values(lots).some(row=>isRemovedSoloHousing(row?.id));
 if(!affectedBase&&!legacyCount&&!affectedLots&&!retiredOrder)return state;
 const baseCount=ranges.reduce((sum,[,n])=>plus(sum,count(n)),0);
 if(affectedBase&&baseCount>MAX_SOLO_MATERIALIZED_PLOTS)
   throw new RangeError("This legacy city has too many implicit plots to convert safely. The original city is unchanged.");

 const nextLots={...lots};
 let nextBase=base, converted=0;
 if(affectedBase){
   let index=0;
   for(const [id,n] of ranges){
     for(let slot=1;slot<=count(n);slot++,index++){
       if(Object.hasOwn(nextLots,index))continue;
       // Perimeter Walls are represented by city.levels, not an indoor lot.
       if(id==="walls"&&state.economyVersion>=17)continue;
       nextLots[index]={id,level:1,...(id==="barracks"?{slot}:{})};
     }
   }
   nextBase=Object.fromEntries(ranges.map(([id])=>[id,0]));
 }
 for(const [index,row] of Object.entries(nextLots)){
   if(!isRemovedSoloHousing(row?.id))continue;
   nextLots[index]={...row,id:"house",level:Math.max(1,count(row.level))};
   converted++;
 }
 let construction=oldOrder;
 if(retiredOrder){
   let plot=oldOrder.plot;
   if(!Number.isSafeInteger(plot)){
     plot=baseCount;
     while(Object.hasOwn(lots,plot))plot++;
   }
   construction={...oldOrder,id:"house",plot};
 }
 state.huts=0;
 state.buildings={...buildings,house:plus(count(buildings.house),Math.max(legacyCount,converted)),bigHouse:0};
 state.city={...city,base:nextBase,lots:nextLots,housing:{...housing,mansion:0,castle:0}};
 if(retiredOrder)state.construction=construction;
 return state;
}
