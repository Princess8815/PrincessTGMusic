// Four unmarked routes hidden below the main islands. A cap uses the same
// polygon for both rendering and landings. These routes aren't minimap guides.
export const LOOM_LOW_ROUTES=Object.freeze([
 [[21.20,13.55,1.73,1.78,-1.58],[23.10,13.15,1.18,1.90,-2.07],[23.75,11.10,1.90,1.30,-2.81],[25.63,10.72,1.17,2.06,-3.06],[26.76,8.93,2.22,1.94,-3.71]],
 [[13.50,13.25,1.39,2.04,-1.48],[12.74,11.23,1.86,1.28,-2.13],[10.78,11.13,1.43,1.90,-2.48],[9.45,9.59,2.10,1.35,-3.16],[7.39,9.53,2.28,2.06,-3.73]],
 [[13.10,21.40,1.89,1.47,-1.85],[11.08,21.92,1.34,1.95,-2.13],[10.68,24.06,1.93,1.25,-2.66],[8.75,24.85,1.30,2.02,-3.40],[7.54,26.63,2.16,2.25,-3.93]],
 [[21.12,20.68,1.73,1.56,-1.64],[22.94,21.74,1.22,1.92,-2.13],[24.31,23.05,2.22,1.42,-2.83],[25.58,24.92,1.38,1.88,-3.18],[27.62,25.45,2.18,2.05,-3.64]],
].map(route=>Object.freeze(route.map(Object.freeze))));
export const LOOM_LOW_CAPS=Object.freeze(LOOM_LOW_ROUTES.flat().map(([x,z,w,d,y])=>Object.freeze([x-w/2,z-d/2,x+w/2-1,z+d/2-1,y])));
export const LOOM_LOW_ENDS=Object.freeze(LOOM_LOW_ROUTES.map((route,i)=>{
 const [x,z,w,d,y]=route.at(-1);
 return Object.freeze({x,z,y,fairyX:x+.44,fairyZ:z+.46,index:i});
}));
export const LOOM_LOW_CACHES=Object.freeze(LOOM_LOW_ENDS.map(({x,z,index:i})=>Object.freeze({
 id:"low-"+i,x:x-.39,z:z-.34,label:["Galeglass Cache","Cloudroot Cache","Stormsilk Cache","Starwind Cache"][i],essence:[13,14,16,17][i],rodChance:0,first:0,period:90000,visibleFor:60000,
})));

/** Don't reveal the fairy or caches from the normal routes, even from above. */
export function visibleLoomEnd(scene,player) {
 const t=scene?.tileSize;
 if(!t||!player||player.jumpActive||player.devFlying||player.testFlight)return null;
 const x=player.x/t,z=player.y/t,y=scene.parkourSurfaceAt?.(x,z);
 return LOOM_LOW_ENDS.find(end=>y===end.y&&Math.hypot(x-end.x,z-end.z)<1.45)??null;
}
