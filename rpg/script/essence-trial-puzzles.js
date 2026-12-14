// Trial puzzle state is run-local: leaving the trials cannot bank a solved seal.
export const SLIDE_SIZE=7, SLIDE_WALLS=Object.freeze([9,11,23,25,37,39]);
export const SLIDE_START=Object.freeze([8,17,40]), SLIDE_GOAL=Object.freeze([4,6,45]);
export const SLIDE_DIRS=Object.freeze([[0,-1],[1,0],[0,1],[-1,0]]);
const wall=new Set(SLIDE_WALLS);
export function slideTrialBlock(blocks,index,direction){
 const axis=SLIDE_DIRS[direction];
 if(!axis||blocks[index]==null)return blocks;
 const [dx,dy]=axis;let pos=blocks[index];
 for(;;){
  const x=pos%SLIDE_SIZE+dx,y=Math.floor(pos/SLIDE_SIZE)+dy,n=y*SLIDE_SIZE+x;
  if(x<0||x>=SLIDE_SIZE||y<0||y>=SLIDE_SIZE||wall.has(n)||blocks.includes(n))break;
  pos=n;
 }
 return pos===blocks[index]?blocks:blocks.map((cell,i)=>i===index?pos:cell);
}
export const blockTrialSolved=blocks=>SLIDE_GOAL.every((target,i)=>blocks[i]===target);
export const TRIAL_COLOR_TARGET=Object.freeze([145,208,70]);
export const TRIAL_COLOR_TOLERANCE=24;
export function trialColorMatches(value){return Math.hypot(...value.map((v,i)=>v-TRIAL_COLOR_TARGET[i]))<=TRIAL_COLOR_TOLERANCE;}
export const TRIAL_LEVER_GATES=Object.freeze({ab:[11,10],bc:[17,7],cd:[11,4],da:[5,7]});
export const TRIAL_LEVER_SWITCHES=Object.freeze({a:[10,9],b:[18,10],c:[18,4],d:[4,4]});
// A linked second Sun handle makes both sides of its shutter reachable.
export const TRIAL_LEVER_HANDLES=Object.freeze([...Object.entries(TRIAL_LEVER_SWITCHES).map(([id,[x,z]])=>({id,key:id,x,z})),{id:"a",key:"a-east",x:12,z:9}].map(Object.freeze));
export const TRIAL_LEVER_NAMES=Object.freeze({a:"Sun",b:"Moon",c:"Star",d:"Dawn"});
export const TRIAL_LEVER_COLORS=Object.freeze({a:0xf1bf75,b:0x95d8f0,c:0xcfb0fa,d:0xace4b7});
export const trialLeverOn=(scene,id)=>Boolean(scene.trialLeverState?.[id]);
export function trialGateOpen(scene,id){
 if(scene.trialSealOpen)return Object.hasOwn(TRIAL_LEVER_GATES,id);
 const a=trialLeverOn(scene,"a"),b=trialLeverOn(scene,"b"),c=trialLeverOn(scene,"c"),d=trialLeverOn(scene,"d");
 return id==="ab"?a:id==="bc"?b&&!a:id==="cd"?b&&c:id==="da"?d:false;
}
export function trialLeverTile(scene,x,z,tile){
 for(const [id,[a,b]] of Object.entries(TRIAL_LEVER_GATES))if(x===a&&z===b)return trialGateOpen(scene,id)?".":"#";
 return tile;
}
export function toggleTrialLever(scene,id){
 if(!Object.hasOwn(TRIAL_LEVER_SWITCHES,id))return null;
 const state=scene.trialLeverState??=Object.create(null);
 return state[id]=!state[id];
}
export const resetTrialLevers=scene=>{delete scene.trialLeverState;};
export function trialLeverReach(scene,player,o){
 const t=scene.tileSize,dx=o.x+.5-player.x/t,dz=o.y+.5-player.y/t,dist=Math.hypot(dx,dz);
 const axis=SLIDE_DIRS[["up","right","down","left"].indexOf(player.facing)];
 if(dist>1.28||axis&&dist>.30&&(dx*axis[0]+dz*axis[1])/dist<.20)return Infinity;
 // Do not let the near-side player operate the far handle through a shutter.
 const px=player.x/t,pz=player.y/t;
 for(let i=1;i<9;i++){
  const x=Math.floor(px+dx*i/9),z=Math.floor(pz+dz*i/9);
  if((scene.visualTile?.(x,z)??scene.tiles[z]?.[x])==="#")return Infinity;
 }
 return dist*t;
}
export const allTrialLeversOn=scene=>Object.keys(TRIAL_LEVER_SWITCHES).every(id=>trialLeverOn(scene,id));

// Tiles are native room coordinates. The platform is flush with the arena.
export const SLIDE_ORIGIN=Object.freeze([8,7]);
export const SLIDE_NAMES=Object.freeze(["Amber","Cyan","Violet"]);
export const SLIDE_COLORS=Object.freeze([0xffad69,0x75e4ed,0xd6adff]);
export const slideCell=pos=>[SLIDE_ORIGIN[0]+pos%SLIDE_SIZE+.5,SLIDE_ORIGIN[1]+Math.floor(pos/SLIDE_SIZE)+.5];
export const trialGuardianAlive=scene=>!!scene?.essenceTrial && scene.essenceTrialIndex>=0 && Boolean(scene.enemies?.some(e=>e.hp>0));
export const slideCells=scene=>scene.trialStoneCells??SLIDE_START;
export function trialStoneAhead(scene,player){
 if(scene.essenceTrialIndex!==0||scene.trialSealOpen||trialGuardianAlive(scene))return null;
 const dir=["up","right","down","left"].indexOf(player.facing);if(dir<0)return null;
 const [dx,dz]=SLIDE_DIRS[dir],t=scene.tileSize,px=player.x/t,pz=player.y/t;
 let closest=null;
 for(const [index,pos] of slideCells(scene).entries()){
  const [x,z]=slideCell(pos),ahead=(x-px)*dx+(z-pz)*dz,lateral=Math.abs((x-px)*dz-(z-pz)*dx);
  if(ahead<.32||ahead>1.24||lateral>.43)continue;
  if(!closest||ahead<closest.ahead)closest={index,dir,ahead};
 }
 return closest;
}
export function trialSlideObstacles(scene,x,z){
 if(scene.essenceTrialIndex!==0||trialGuardianAlive(scene)||x<SLIDE_ORIGIN[0]-1||z<SLIDE_ORIGIN[1]-1||x>SLIDE_ORIGIN[0]+SLIDE_SIZE+1||z>SLIDE_ORIGIN[1]+SLIDE_SIZE+1)return [];
 return [...SLIDE_WALLS.map(pos=>[pos,.83]),...slideCells(scene).map(pos=>[pos,.68])].map(([pos,side])=>{
  const [x,y]=slideCell(pos);return {x,y,w:side,d:side};
 });
}
export function pushRoomStone(scene,{index,dir}){
 const cells=slideCells(scene),next=slideTrialBlock(cells,index,dir);if(next===cells)return false;
 scene.trialStoneCells=next;return true;
}
export function resetRoomStones(scene){delete scene.trialStoneCells;}

export const TRIAL_VALVES=Object.freeze([[10,9],[12,9],[14,9]].map(Object.freeze));
export const TRIAL_DRAIN=Object.freeze([16,9]);
export const TRIAL_CHANNELS=Object.freeze(["Red","Green","Blue"]);
export function toggleRoomValve(scene,index){
 const values=scene.trialColorMix??=[0,0,0],flow=scene.trialValveFlow??=[false,false,false];
 if(!flow[index]&&values[index]>=255)values[index]=0;
 flow[index]=!flow[index];
 return flow[index];
}
export function advanceRoomValves(scene,dt){
 const v=scene.trialColorMix,f=scene.trialValveFlow;
 if(!Number.isFinite(dt)||dt<0||!v||!f)return false;
 for(let i=0;i<3;i++)if(f[i]){v[i]=Math.min(255,v[i]+dt*58.82);if(v[i]>=255)f[i]=false;}
 return !f.some(Boolean)&&trialColorMatches(v);
}
export function resetRoomValves(scene){delete scene.trialColorMix;delete scene.trialValveFlow;}
