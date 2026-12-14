export const ESSENCE_WIDTH=31,ESSENCE_HEIGHT=31;
export const ESSENCE_SPAWN=Object.freeze({x:8,y:24}),ESSENCE_EXIT=Object.freeze({x:8,y:25});
const shelves=rows=>Object.freeze(rows.map(Object.freeze));

// Teal: the original forgiving route alongside the traveling boulder.
// Blue: two longer jumps north of the starter cache.
// Gold: a succession of narrow, offset landings over the southeast chasm.
export const ESSENCE_MAIN_SHELVES=shelves([[6,22,5,4],[5,18,5,3],[7,14,5,3],[4,10,5,3],[6,6,5,3],[5,1,6,4]]);
export const ESSENCE_BLUE_SHELVES=shelves([[13,2,3,2],[18,1,3,4]]);
export const ESSENCE_GOLD_SHELVES=shelves([[12,22,3,3],[17,21,2,2],[20,18,2,2],[23,15,2,2],[26,12,3,2]]);
export const ESSENCE_PLATFORMS=Object.freeze([...ESSENCE_MAIN_SHELVES,...ESSENCE_BLUE_SHELVES,...ESSENCE_GOLD_SHELVES]);
export const ESSENCE_CHESTS=Object.freeze([
 {id:"starter",x:7.5,z:2.15,label:"Lantern Cache",essence:3,rodChance:0},
 {id:"blue",x:19.3,z:2.15,label:"Sapphire Cache",essence:7,rodChance:0},
 {id:"gold",x:27.6,z:12.45,label:"Gilded Vault",essence:12,rodChance:5000},
].map(Object.freeze));
export const ESSENCE_CHEST=ESSENCE_CHESTS[0];
export function essenceSupported(x,z){return ESSENCE_PLATFORMS.some(([a,b,w,d])=>x>=a&&x<a+w&&z>=b&&z<b+d);}

const BONUS_PERIOD=21000,BONUS_START=11000,BONUS_DURATION=9000,DOCK_MS=5200,CROSS_MS=3600;
const DOCKS=[[8.5,23.4],[6.45,19.5],[10.45,15.5],[5.5,11.5],[9.5,7.5],[9.65,3.55]];
const NODES=[[5.8,20.35],[11.2,16.4],[4.9,10.65],[7.1,7.25],[6.1,3.3],[21,19]];
const TRACK=[0,1,2,3,4,5,4,3,2,1];
export function essenceRockAt(elapsed){
 const step=DOCK_MS+CROSS_MS,phase=Math.max(0,elapsed),i=Math.floor(phase/step)%TRACK.length,t=Math.max(0,(phase%step-DOCK_MS)/CROSS_MS),blend=t*t*(3-2*t),a=DOCKS[TRACK[i]],b=DOCKS[TRACK[(i+1)%TRACK.length]];
 return {x:a[0]+(b[0]-a[0])*blend,z:a[1]+(b[1]-a[1])*blend,bob:Math.sin(t*Math.PI)*.72,mineable:t===0};
}
export function essenceBonusAt(elapsed){
 const gap=elapsed-BONUS_START;if(gap<0||gap%BONUS_PERIOD>=BONUS_DURATION)return null;
 const id=Math.floor(gap/BONUS_PERIOD),[x,z]=NODES[id%NODES.length];return {id,x,z};
}
