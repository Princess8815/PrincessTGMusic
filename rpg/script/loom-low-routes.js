// Four unmarked routes hidden below the main islands. A cap uses the same
// polygon for both rendering and landings. These routes aren't minimap guides.
export const LOOM_LOW_ROUTES=Object.freeze([
 [[20.95,13.65,2.35,2.4,-.52],[22.5,12.15,1.82,1.94,-1.04],[24.15,11.15,2.15,2.30,-1.47],[26.16,10.08,2.03,2.1,-1.87],[28.22,8.73,2.78,2.51,-2.26]],
 [[13.95,13.05,2.16,2.38,-.49],[12.23,11.5,2.15,1.90,-.92],[10.05,11.1,1.86,2.26,-1.46],[8.17,10.12,2.19,2.32,-2.03],[6.15,8.8,2.64,2.81,-2.46]],
 [[13.2,21.07,2.4,2.28,-.60],[11.33,22.49,1.85,1.92,-1.03],[10.12,24.29,2.37,2.26,-1.56],[8.26,25.81,2.06,2.38,-2.0],[6.45,27.2,2.89,2.74,-2.52]],
 [[21.04,20.6,2.3,2.10,-.64],[22.9,21.96,1.97,2.11,-1.08],[24.45,23.78,2.13,2.34,-1.58],[26.35,24.97,2.09,2.25,-2.08],[28.17,26.9,2.75,2.8,-2.64]],
].map(route=>Object.freeze(route.map(Object.freeze))));
export const LOOM_LOW_CAPS=Object.freeze(LOOM_LOW_ROUTES.flat().map(([x,z,w,d,y])=>Object.freeze([x-w/2,z-d/2,x+w/2-1,z+d/2-1,y])));
export const LOOM_LOW_ENDS=Object.freeze(LOOM_LOW_ROUTES.map((route,i)=>{
 const [x,z,w,d,y]=route.at(-1);
 return Object.freeze({x,z,y,fairyX:x+.44,fairyZ:z+.46,index:i});
}));
export const LOOM_LOW_CACHES=Object.freeze(LOOM_LOW_ENDS.map(({x,z,index:i})=>Object.freeze({
 id:"low-"+i,x:x-.39,z:z-.34,label:["Galeglass Cache","Cloudroot Cache","Stormsilk Cache","Starwind Cache"][i],essence:[13,14,16,17][i],rodChance:0,first:0,period:90000,visibleFor:60000,
})));
