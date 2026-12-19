import {HUB_PLATFORMS} from "./essence-trial-world.js";
import {loomRockSupported} from "./loom-rock-art.js";
import {LOOM_LOW_CACHES} from "./loom-low-routes.js";
// All targets live on the same floating rocks as the trial wings. Coordinates
// are world tiles, kept inside their landing surfaces rather than along edges.
export const TRIAL_HUB="essence-trial-hub";
export const LOOM_SOURCE=Object.freeze({x:17.5,z:17.5});
export const LOOM_RING_COLORS=Object.freeze([0xffb268,0x9deebb,0xd6adff]);
const points=rows=>Object.freeze(rows.map(Object.freeze));
const docks=points([[17.5,17.5],[17.5,23],[15.5,26.5],[17.5,31.5],[15.5,26.5],[17.5,23],[17.5,17.5],[23,17.5],[26.5,19.5],[29.8,17.5],[26.5,19.5],[23,17.5],[17.5,17.5],[12,17.5],[8.5,19.5],[5,17.5]]);
const nodes=points([[18.7,15.4],[12,18],[17.5,11.9],[22.7,18.1],[15.5,26.2],[8.4,19.5],[15.5,9],[26.5,19.5],[17.5,31.8],[5,16.4],[17.5,5.5],[29.9,17.6]]);
export const ESSENCE_CHESTS=Object.freeze([
 {id:"starter",x:18.7,z:19.35,label:"Lantern Cache",essence:3,rodChance:0,first:1400,period:13700,visibleFor:6600},
 {id:"blue",x:26.1,z:20,label:"Sapphire Cache",essence:7,rodChance:0,first:6200,period:14400,visibleFor:7900},
 {id:"gold",x:17.5,z:31.75,label:"Gilded Vault",essence:12,rodChance:5000,first:9100,period:15600,visibleFor:9700},
 ...LOOM_LOW_CACHES,
].map(Object.freeze));
const CROSS=2050,DOCK=3120,STEP=CROSS+DOCK;
export function essenceRockAt(elapsed){
 if(elapsed==null)return {...LOOM_SOURCE,bob:0,mineable:true};
 const phase=Math.max(0,elapsed),step=Math.floor(phase/STEP),f=phase%STEP;
 const a=docks[step%docks.length],b=docks[(step+1)%docks.length];
 const t=Math.min(1,f/CROSS),e=t*t*(3-2*t);
 return {x:a[0]+(b[0]-a[0])*e,z:a[1]+(b[1]-a[1])*e,bob:Math.sin(t*Math.PI)*.93,flight:{a,b,e},mineable:f>=CROSS};
}
function landingAt(x,z){
 return HUB_PLATFORMS.findIndex(([left,top,right,bottom],i)=>loomRockSupported(i,x-left,z-top,right-left+1,bottom-top+1));
}
export function essenceBonusAt(elapsed){
 if(elapsed==null||elapsed<850)return [];
 const time=elapsed-850,rock=essenceRockAt(elapsed);
 const occupied=new Set(rock.mineable?[landingAt(rock.x,rock.z)]:[
  landingAt(rock.x,rock.z),landingAt(...rock.flight.a),landingAt(...rock.flight.b),
 ]);

 return [0,1,2].flatMap(lane=>{
  const phase=time-lane*1250,slot=Math.floor(phase/4750);
  if(phase<0||phase%4750>=3630)return [];
  const [x,z]=nodes[(slot+lane*4)%nodes.length];
  const landing=landingAt(x,z);
  if(landing<0||occupied.has(landing)||Math.hypot(rock.x-x,rock.z-z)<.9)return [];
  occupied.add(landing);
  return [{id:slot*3+lane,x,z,expiresIn:3630-phase%4750}];
 });
}
export function essenceChestsAt(elapsed){
 return elapsed==null?[]:ESSENCE_CHESTS.filter(c=>elapsed>=c.first&&(elapsed-c.first)%c.period<c.visibleFor);
}
