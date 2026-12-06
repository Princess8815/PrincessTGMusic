// Southwest beach, Farm Expansion 48,51 (near local tile 15,1).
// Separate structure: never write terrain tiles, elevations or water masks.
export const FISHING_DOCK=Object.freeze({x:12,z:66.5,stem:[11,13,65,70],head:[9,15,63,65]});
const boxes=[FISHING_DOCK.stem,FISHING_DOCK.head];
const inside=(b,x,z)=>x>=b[0]&&x<b[1]&&z>=b[2]&&z<b[3];
const rawTile=(w,x,z)=>w.streamGroundTile?.(x,z)??w.visualTile?.(x,z)??w.tiles?.[z]?.[x];
export function onFishingDock(w,x,z){return w.id==="outside"&&boxes.some(b=>inside(b,x,z));}
const cache=new WeakMap();
export function fishingDockPlan(w,ground){
 let q=cache.get(w);if(q&&q.elevation===w.elevationAt&&q.water===w.waterModel&&q.revision===w.terrainRevision)return q;
 let deck=-Infinity;
 for(let z=63.1;z<=69.01;z+=.4)for(let x=9.1;x<15;x+=.4)if(onFishingDock(w,x,z)){
  const water=w.waterModel?.sample(x,z);
  deck=Math.max(deck,ground(x,z)+.065,water?.edge>=0?water.height+.38:-Infinity);
 }
 deck=Math.max(deck,ground(11.5,70)+.04,ground(12.5,70)+.04);
 q={deck,elevation:w.elevationAt,water:w.waterModel,revision:w.terrainRevision};cache.set(w,q);return q;
}
export function fishingDockSurface(w,x,z,ground){
 if(!onFishingDock(w,x,z))return null;
 const {deck}=fishingDockPlan(w,ground);
 if(z<=69)return deck;
 // Short timber gangway ends flush with the original beach.
 return deck+(ground(x,70)-deck)*(z-69);
}
export function fishingDockWater(w,p){
 const t=w.tileSize,x=p.x/t,z=p.y/t;if(!onFishingDock(w,x,z)||z>=69)return null;
 // Search only across a nearby open deck edge, not underneath the planks.
 const dirs=[[1,0],[-1,0],[0,-1],[0,1]],facing={right:[1,0],left:[-1,0],up:[0,-1],down:[0,1]}[p.facing];
 if(facing)dirs.unshift(facing);
 for(const [dx,dz] of dirs){
  for(let d=.125;d<=.875;d+=.125){
   const a=x+dx*d,b=z+dz*d;if(onFishingDock(w,a,b))continue;
   const tx=Math.floor(a),tz=Math.floor(b),s=w.waterModel?.sample(a,b);
   if(rawTile(w,tx,tz)==="W"&&(!w.waterModel||s?.edge>=0))return {x:tx,y:tz};
   break;
  }
 }
 return null;
}
export function drawFishingDock(add,w,ground){
 const {deck}=fishingDockPlan(w,ground),h=(x,z)=>fishingDockSurface(w,x,z,ground)??ground(x,z);
 const woods=[0xa77c48,0xb18a55,0x987044,0xb99460],beam=0x725034,metal=0x505451;
 // Long cross-planked T pier; open edges for casting.
 for(let z=63;z<70;z+=.2){
  const center=z+.1,wide=center<65,x0=wide?9:11,x1=wide?15:13;
  const y=h(12,center),angle=center>69?Math.atan2(ground(12,70)-deck,1):0;
  add("box",woods[Math.round(z*5)%4],12,y-.065,center,x1-x0,.13,.195,0,0,-angle);
  for(const x of [x0+.16,x1-.16])add("box",metal,x,y+.008,center,.035,.014,.035);
 }
 for(const x of [11.2,12.8])add("box",beam,x,deck-.22,67,.16,.22,4);
 for(const z of [63.22,64.78])add("box",beam,12,deck-.22,z,6,.22,.17);
 for(const [x,z] of [[9.2,63.2],[9.2,64.8],[11.5,63.2],[12.5,63.2],[14.8,63.2],[14.8,64.8],[11.2,66],[12.8,66],[11.2,68],[12.8,68]]){
  const y=h(x,z),bottom=Math.min(y-.3,ground(x,z)-.12);
  add("box",beam,x,(y+bottom)/2,z,.21,y-bottom,.21);
  add("box",beam,x,y+.23,z,.18,.46,.18);
  add("box",0x9b784e,x,y+.49,z,.23,.07,.23);
  add("box",metal,x,y-.09,z,.24,.085,.24);
 }
 // Two mooring cleats on the pier.
 for(const x of [9.65,14.35]){add("box",beam,x,deck+.10,64,.30,.20,.12);add("box",metal,x,deck+.21,64,.38,.07,.14);}
}
