// Preserve the original three-tile-wide village river at the road crossing.
export const WILLOWFIN_CROSSING={first:43,last:46,north:33,south:35};
const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t;
export function preserveCrossingWater(x,z,tile){
 return tile==="W"&&x>=43&&x<46&&z>=28&&z<=37;
}
export function villageBridgeTile(x,z){return x>=43&&x<46&&z>=33&&z<35;}
// Use the existing graded road height as a ceiling, not a riverbed datum.
// Blend into the native river outside the crossing, with no change to
// downstream reservoir geometry.
export function willowfinCrossingWater(centerHeight){
 let datum;
 return (x,z,s)=>{
  if(!s||x<42.25||x>46.75||z<=28||z>=37.75)return s;
  const blend=smooth((z-28)/3.5)*(1-smooth((z-35.5)/2.25));
  if(blend<=0)return s;
  datum??=Math.min(...[33,34].flatMap(j=>[centerHeight(42,j),centerHeight(46,j)]))-.95;
  const height=Math.min(s.height,datum-.055*(z-34));
  return {...s,bridgeCrossing:blend,height:mix(s.height,height,blend),flowX:mix(s.flowX??0,0,blend),flowZ:mix(s.flowZ??1,1,blend),speed:mix(s.speed??.12,.48,blend),depth:Math.max(s.depth,.45+Math.max(0,s.edge)*.65)};
 };
}
